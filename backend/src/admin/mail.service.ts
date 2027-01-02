/**
 * Hàng đợi email trên PostgreSQL (bảng app_email_outbox): tiến trình nền khóa từng lô bằng FOR UPDATE SKIP LOCKED, gửi qua
 * SMTP (Nodemailer), lỗi thì thử lại có giãn cách. Không cần Redis: thư được ghi trong cùng giao dịch tạo tài khoản nên không
 * mất thư khi máy chủ khởi động lại. Nội dung có mật khẩu mặc định được mã hóa AES-256-GCM và xóa ngay khi gửi xong.
 * Chưa cấu hình SMTP thì thư nằm chờ; quản trị tải danh sách tài khoản (CSV) để phát tay.
 */
import { HttpException, Injectable, Logger, OnModuleDestroy, OnModuleInit, ServiceUnavailableException } from '@nestjs/common';
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'crypto';
import { createTransport, Transport, Transporter } from 'nodemailer';
import { config } from '../config';
import { DatabaseService, Q } from '../database/database.service';
import { DEFAULT_TEMPLATES, fill, TemplateKey } from '../platform/templates';
import { schoolSlug } from './school-directory';

export type MailKind = 'bulk' | 'delta' | 'class' | 'feedback' | 'notice';

/** Mẫu đã chỉnh trong trang quản trị (HK.AD.068), nếu có */
export type TemplateOverrides = Partial<Record<TemplateKey, { subject: string; body: string }>>;

/** Dữ liệu dựng thư: thông tin đăng nhập kèm mật khẩu tạm (tài khoản mới hoặc đặt lại mật khẩu) */
export type AccountPayload = { type: 'account'; full_name: string; username: string; password: string; role: 'root_admin' | 'school_admin' | 'teacher' | 'student'; school: string; reset?: boolean; login_path?: string };
/** Thư nhận xét học tập giáo viên gửi (Sprint 10, HK.GV.072): nội dung văn bản thuần, không có mật khẩu */
export type NotePayload = { type: 'note'; text: string };
export type MailPayload = AccountPayload | NotePayload;

const ROLE_LABEL = { root_admin: 'quản trị tổng', school_admin: 'quản trị viên trường học', teacher: 'giáo viên', student: 'học sinh' } as const;
/** Trang đăng nhập của từng vai trò */
const LOGIN_PATH = { root_admin: '/admin', school_admin: '/portal?role=school_admin', teacher: '/portal?role=teacher', student: '/portal?role=student' } as const;

/** Giãn cách giữa các lần thử lại (phút) */
const BACKOFF_MIN = [1, 5, 15, 60];
const MAX_ATTEMPTS = 5;
const BATCH = 20;

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]!);

/** Địa chỉ trần trong "Tên <địa-chỉ>" (hoặc chính chuỗi nếu chỉ có địa chỉ) và tên hiển thị */
const bareAddress = (s: string): string => (/<([^<>]+)>/.exec(s)?.[1] ?? s).trim();
const displayName = (s: string): string => (/^\s*"?([^"<]*?)"?\s*</.exec(s)?.[1] ?? '').trim();

const relayError = (code: string): Error => Object.assign(new Error('Cầu gửi thư lỗi'), { code });

/**
 * Cầu gửi thư qua HTTPS (Google Apps Script, xem backend/mail-relay.gs): Render Free chặn cổng SMTP 25/465/587 nhưng cho HTTPS, nên backend
 * POST nội dung thư tới Web App của chủ Gmail và script gửi bằng MailApp (thư đi từ Gmail đó). Là transport tùy biến của Nodemailer để mọi chỗ
 * gọi sendMail/verify giữ nguyên. Lỗi chỉ mang mã (ERELAYCONNECT/ERELAYRESPONSE/ERELAYAUTH/ERELAYSEND/ERELAYRECIPIENT), không kèm phản hồi thô.
 */
function relayTransport(url: string, secret: string, from: string, onQuota: (left: number) => void): Transport {
  const call = async (payload: Record<string, unknown>): Promise<void> => {
    let res: Response;
    try {
      res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ secret, ...payload }), signal: AbortSignal.timeout(25_000) });
    } catch {
      throw relayError('ERELAYCONNECT');
    }
    let body: { ok?: boolean; error?: string; quota?: number } | null = null;
    try {
      body = (await res.json()) as { ok?: boolean; error?: string; quota?: number };
    } catch {
      throw relayError('ERELAYRESPONSE');
    }
    if (typeof body?.quota === 'number') onQuota(body.quota); // số người nhận còn gửi được trong ngày (Gmail cá nhân khoảng 100)
    if (!res.ok || !body?.ok) throw relayError(body?.error === 'unauthorized' ? 'ERELAYAUTH' : 'ERELAYSEND');
  };
  return {
    name: 'apps-script-relay',
    version: '1',
    send(mail, done) {
      const { to, subject, text, html } = mail.data;
      const recipient = typeof to === 'string' ? bareAddress(to) : '';
      if (!/^[^@\s<>]+@[^@\s<>]+\.[^@\s<>]+$/.test(recipient)) return done(relayError('ERELAYRECIPIENT'), undefined);
      call({ to: recipient, subject: String(subject ?? ''), text: String(text ?? ''), html: typeof html === 'string' ? html : undefined, name: displayName(from) || undefined }).then(
        () => done(null, { messageId: `<relay-${Date.now()}@apps-script>`, envelope: { from: bareAddress(from), to: [recipient] }, accepted: [recipient], rejected: [], pending: [], response: 'relay ok' }),
        (err: Error) => done(err, undefined),
      );
    },
    /** Kiểm tra địa chỉ và khóa bí mật mà không gửi thư */
    verify: async () => {
      await call({ action: 'verify' });
      return true as const;
    },
  };
}

@Injectable()
export class MailService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger('Mail');
  private transport: Transporter | null = null;
  private timer: NodeJS.Timeout | null = null;
  private running = false;
  private nextTestAt = 0;
  /** Tình trạng gửi thư để tra nhanh ở /api/health (không có địa chỉ, khóa hay nội dung thư) */
  private readonly state: { via: 'relay' | 'smtp' | 'json' | null; quota_left: number | null; last_ok_at: string | null; last_ms: number | null; last_error: string | null } =
    { via: null, quota_left: null, last_ok_at: null, last_ms: null, last_error: null };
  /** Khóa mã hóa nội dung thư, suy ra từ AUTH_SECRET_KEY (không cần thêm biến bí mật) */
  private readonly key = createHash('sha256').update(`dong-a-outbox:${config.authSecret}`).digest();
  /** Thư đã "gửi" khi MAIL_TRANSPORT=json (kiểm thử, chạy thử trên máy) */
  readonly sent: Array<{ to: string; subject: string; text: string }> = [];

  constructor(private readonly db: DatabaseService) {}

  private tplCache: { at: number; value: TemplateOverrides } | null = null;
  private fromCache: { at: number; value: string | null } | null = null;

  /** Mẫu thư đã chỉnh (đệm 20 giây; xóa đệm ngay khi quản trị lưu mẫu) */
  async overrides(): Promise<TemplateOverrides> {
    if (this.tplCache && Date.now() - this.tplCache.at < 20_000) return this.tplCache.value;
    let value: TemplateOverrides = {};
    try {
      value = Object.fromEntries((await this.db.query<{ key: TemplateKey; subject: string; body: string }>('SELECT key, subject, body FROM hk_message_templates')).map((r) => [r.key, { subject: r.subject, body: r.body }]));
    } catch { /* bảng chưa có hoặc cơ sở dữ liệu chưa sẵn sàng: dùng mẫu mặc định */ }
    this.tplCache = { at: Date.now(), value };
    return value;
  }

  invalidateTemplates(): void { this.tplCache = null; this.fromCache = null; }

  /** Địa chỉ gửi: cấu hình hệ thống (HK.AD.065) nếu có, không thì biến môi trường MAIL_FROM */
  async fromAddress(): Promise<string> {
    if (!this.fromCache || Date.now() - this.fromCache.at > 20_000) {
      let value: string | null = null;
      try { value = (await this.db.query<{ mail_from: string | null }>('SELECT mail_from FROM hk_system_settings WHERE id = 1'))[0]?.mail_from ?? null; } catch { /* dùng MAIL_FROM */ }
      this.fromCache = { at: Date.now(), value };
    }
    return this.fromCache.value?.trim() || config.mailFrom;
  }

  /** Ghi một lần gửi thư thất bại vào nhật ký lỗi (HK.AD.076); không bao giờ làm hỏng việc gửi */
  private async logFailure(message: string): Promise<void> {
    try { await this.db.query("INSERT INTO hk_error_log (source, message) VALUES ('email', $1)", [message.slice(0, 500)]); } catch { /* nhật ký lỗi không được gây lỗi mới */ }
  }

  get configured(): boolean {
    return this.transport !== null;
  }

  health() {
    return { ...this.state };
  }

  /** Gửi một thư và ghi lại thời gian / lỗi gần nhất; lỗi chỉ giữ mã ngắn */
  private async deliver(message: { from: string; to: string; subject: string; text: string; html: string }): Promise<void> {
    const started = Date.now();
    try {
      await this.transport!.sendMail(message);
      Object.assign(this.state, { last_ok_at: new Date().toISOString(), last_ms: Date.now() - started, last_error: null });
    } catch (exc) {
      this.state.last_error = String((exc as { code?: string })?.code ?? 'UNKNOWN').replace(/[^A-Z0-9_]/g, '').slice(0, 30) || 'UNKNOWN';
      throw exc;
    }
  }

  get workerEnabled(): boolean {
    return this.configured && config.mailWorker;
  }

  get testRecipient(): string | null {
    return this.configured ? config.mailFrom : null;
  }

  async onModuleInit(): Promise<void> {
    // Cổng 2525 dùng STARTTLS; không gửi thông tin đăng nhập qua kết nối không mã hóa.
    const smtpOptions = { requireTLS: true, connectionTimeout: 20_000, greetingTimeout: 15_000, socketTimeout: 60_000 };
    const relay = config.mailTransport !== 'json' && Boolean(config.mailRelayUrl && config.mailRelaySecret);
    if (config.mailTransport === 'json') this.transport = createTransport({ jsonTransport: true });
    else if (relay) this.transport = createTransport(relayTransport(config.mailRelayUrl, config.mailRelaySecret, config.mailFrom, (left) => { this.state.quota_left = left; }));
    else if (config.smtpUrl) this.transport = createTransport({ url: config.smtpUrl, ...smtpOptions });
    else if (config.smtpHost) {
      this.transport = createTransport({
        ...smtpOptions,
        host: config.smtpHost,
        port: config.smtpPort,
        secure: config.smtpPort === 465,
        auth: config.smtpUser ? { user: config.smtpUser, pass: config.smtpPass } : undefined,
      });
    }
    if (!this.transport) {
      this.logger.warn('Chưa cấu hình gửi thư (SMTP hoặc MAIL_RELAY_URL) – thư tài khoản nằm trong hàng đợi, tải danh sách CSV ở trang quản trị để phát tay');
      return;
    }
    this.state.via = config.mailTransport === 'json' ? 'json' : relay ? 'relay' : 'smtp';
    if (config.mailTransport !== 'json') {
      try {
        // verify chỉ kiểm tra DNS/TCP/TLS và xác thực (hoặc địa chỉ và khóa của cầu gửi thư), không gửi email hay lấy thư khỏi hàng đợi.
        await this.transport.verify();
        this.logger.log(relay ? 'Cầu gửi thư (Apps Script): kết nối và xác thực thành công' : 'SMTP: kết nối TLS và xác thực thành công');
      } catch (exc) {
        const code = String((exc as { code?: string })?.code ?? 'UNKNOWN');
        const safe = /^[A-Z0-9_]+$/.test(code) ? code : 'UNKNOWN';
        this.state.last_error = safe;
        // Không ghi lỗi thô vì có thể chứa thông tin máy chủ, tài khoản SMTP hoặc khóa của cầu gửi thư.
        this.logger.warn(relay ? `Cầu gửi thư chưa xác thực được (${safe}); kiểm tra MAIL_RELAY_URL, MAIL_RELAY_SECRET và bản triển khai Apps Script` : `SMTP chưa xác thực được (${safe}); kiểm tra cấu hình gửi thư trên Render`);
      }
    }
    if (config.mailWorker) this.timer = setInterval(() => void this.tick().catch(() => undefined), 4000);
  }

  /** Gửi ngay sau khi xếp thư (không chờ lượt 4 giây kế tiếp) */
  kick(): void {
    if (this.transport && config.mailWorker) void this.tick().catch(() => undefined);
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.transport?.close();
  }

  /** Chỉ route quản trị tổng gọi: gửi về chính MAIL_FROM, độc lập với hàng đợi tài khoản. */
  async sendTest(): Promise<{ accepted: true; recipient: string }> {
    if (!this.transport || !config.mailFrom) throw new ServiceUnavailableException('Máy chủ chưa cấu hình gửi thư.');
    if (Date.now() < this.nextTestAt) throw new HttpException('Vui lòng chờ 60 giây giữa các lần gửi thư kiểm tra.', 429);
    this.nextTestAt = Date.now() + 60_000;
    const subject = '[Đông A EDU] Kiểm tra gửi email';
    const text = `Đây là thư kiểm tra cấu hình gửi email của Đông A EDU, được yêu cầu từ cổng quản trị tổng.\nWebsite: ${config.appUrl}\nNếu bạn nhận được thư này, đường gửi email từ backend đến hộp thư đã hoạt động.`;
    try {
      await this.transport.sendMail({ from: config.mailFrom, to: config.mailFrom, subject, text, html: `<p>${escapeHtml(text).replace(/\n/g, '</p><p>')}</p>` });
      if (config.mailTransport === 'json') this.sent.push({ to: config.mailFrom, subject, text });
      this.logger.log('Gửi thư: máy chủ thư (SMTP hoặc cầu Apps Script) đã nhận thư kiểm tra');
      return { accepted: true, recipient: config.mailFrom };
    } catch (exc) {
      const code = String((exc as { code?: string })?.code ?? 'UNKNOWN');
      this.logger.warn(`Gửi thư kiểm tra thất bại (${/^[A-Z0-9_]+$/.test(code) ? code : 'UNKNOWN'})`);
      throw new ServiceUnavailableException('Không gửi được thư kiểm tra. Kiểm tra trạng thái SMTP trên máy chủ.');
    }
  }

  /** Thư chứa mã OTP (quên mật khẩu, đăng ký tự học, đăng nhập quản trị hai lớp): gửi thẳng, không qua hàng đợi vì có mã; mã 6 chữ số, hiệu lực vài phút, chỉ dùng được một lần */
  async sendPasswordOtp(to: string, fullName: string, otp: string, minutes: number, purpose: 'reset' | 'signup' | 'login' | 'login_member' = 'reset'): Promise<void> {
    if (!this.transport) throw new ServiceUnavailableException('Máy chủ chưa cấu hình gửi thư.');
    const text = {
      reset: { muc_dich: 'đặt lại mật khẩu', yeu_cau: 'đặt lại mật khẩu cho tài khoản của bạn', luu_y: 'Nếu không phải bạn yêu cầu, hãy bỏ qua thư này: mật khẩu hiện tại vẫn giữ nguyên.' },
      signup: { muc_dich: 'đăng ký tài khoản tự học', yeu_cau: 'đăng ký tài khoản tự học bằng địa chỉ email này', luu_y: 'Nếu không phải bạn yêu cầu, hãy bỏ qua thư này: sẽ không có tài khoản nào được tạo.' },
      login: { muc_dich: 'đăng nhập quản trị', yeu_cau: 'đăng nhập tài khoản quản trị của bạn', luu_y: 'Nếu không phải bạn đăng nhập, hãy đổi mật khẩu ngay và báo cho quản trị viên tổng.' },
      // giáo viên, học sinh bật xác thực hai lớp (02/01/2027): thư không gọi là tài khoản quản trị
      login_member: { muc_dich: 'đăng nhập', yeu_cau: 'đăng nhập tài khoản của bạn', luu_y: 'Nếu không phải bạn đăng nhập, hãy đổi mật khẩu ngay và báo cho quản trị trường.' },
    }[purpose];
    const tpl = (await this.overrides()).otp ?? DEFAULT_TEMPLATES.otp;
    const vars = { ten: fullName, ma: otp, phut: minutes, ...text };
    const title = fill(tpl.subject, vars);
    const subject = title.includes(otp) ? title : `${otp} – ${title}`; // mẫu quản trị đã chỉnh mà tiêu đề không có mã: thêm mã lên đầu
    const lines = fill(tpl.body, vars).split('\n');
    const html = lines.map((l) => (l.includes(otp) ? `<p>${escapeHtml(l).replace(escapeHtml(otp), `<b style="font-size:20px;letter-spacing:3px">${escapeHtml(otp)}</b>`)}</p>` : l ? `<p>${escapeHtml(l)}</p>` : '')).join('');
    const from = await this.fromAddress();
    try {
      await this.deliver({ from, to, subject, text: lines.join('\n'), html });
    } catch (exc) {
      await this.logFailure(`Gửi thư mã xác thực thất bại (${String((exc as { code?: string })?.code ?? 'UNKNOWN').replace(/[^A-Z0-9_]/g, '').slice(0, 30) || 'UNKNOWN'})`);
      throw exc;
    }
    if (config.mailTransport === 'json') this.sent.push({ to, subject, text: lines.join('\n') });
  }

  encrypt(payload: MailPayload): string {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.key, iv);
    const body = Buffer.concat([cipher.update(JSON.stringify(payload), 'utf8'), cipher.final()]);
    return Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64');
  }

  decrypt(text: string | null): MailPayload | null {
    if (!text) return null;
    try {
      const raw = Buffer.from(text, 'base64');
      const decipher = createDecipheriv('aes-256-gcm', this.key, raw.subarray(0, 12));
      decipher.setAuthTag(raw.subarray(12, 28));
      return JSON.parse(Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString('utf8')) as MailPayload;
    } catch {
      return null;
    }
  }

  /** Ghi thư vào hàng đợi (trong giao dịch của người gọi, cùng phạm vi trường) */
  async enqueue(q: Q, e: { school_id: number | null; user_id: number; batch_id: number | null; kind: MailKind; to: string; subject: string; payload: MailPayload }): Promise<void> {
    await q(
      'INSERT INTO app_email_outbox (school_id, user_id, batch_id, kind, to_email, subject, body_encrypted) VALUES ($1, $2, $3, $4, $5, $6, $7)',
      [e.school_id, e.user_id, e.batch_id, e.kind, e.to, e.subject, this.encrypt(e.payload)],
    );
  }

  render(payload: MailPayload, tpl: TemplateOverrides = {}): { text: string; html: string } {
    if (payload.type === 'note') { const rows = payload.text.split('\n'); return { text: payload.text, html: rows.map((l) => (l ? `<p>${escapeHtml(l)}</p>` : '')).join('') }; }
    const login = `${config.appUrl}${payload.login_path ?? LOGIN_PATH[payload.role]}`;
    const body = (tpl.temp_password ?? DEFAULT_TEMPLATES.temp_password).body;
    const lines = fill(body, {
      ten: payload.full_name,
      mo_dau: payload.reset ? `Mật khẩu tài khoản ${ROLE_LABEL[payload.role]} của bạn${payload.role === 'root_admin' ? '' : ` tại ${payload.school}`} trên Đông A EDU đã được đặt lại.` : `${payload.school} đã cấp cho bạn tài khoản ${ROLE_LABEL[payload.role]} trên Đông A EDU.`,
      tai_khoan: payload.username, mat_khau: payload.password, duong_dan: login, vai_tro: ROLE_LABEL[payload.role], truong: payload.school,
    }).split('\n');
    return { text: lines.join('\n'), html: lines.map((l) => (l ? `<p>${escapeHtml(l)}</p>` : '')).join('') };
  }

  /** Xử lý một lô thư đến hạn; trả về số thư gửi thành công */
  async tick(): Promise<number> {
    if (!this.transport || this.running || !this.db.ready) return 0;
    this.running = true;
    let sent = 0;
    try {
      const jobs = await this.db.query<{ id: number; kind: MailKind; to_email: string; subject: string; body_encrypted: string | null; attempts: number; user_id: number | null }>(
        `UPDATE app_email_outbox SET status = 'sending', locked_at = now(), attempts = attempts + 1
         WHERE id IN (
           SELECT id FROM app_email_outbox
           WHERE (status = 'queued' AND next_attempt_at <= now()) OR (status = 'sending' AND locked_at < now() - interval '10 minutes')
           ORDER BY id LIMIT ${BATCH} FOR UPDATE SKIP LOCKED)
         RETURNING id, kind, to_email, subject, body_encrypted, attempts, user_id`,
      );
      for (const job of jobs) {
        const payload = this.decrypt(job.body_encrypted);
        if (!payload) {
          await this.db.query("UPDATE app_email_outbox SET status = 'failed', last_error = $2, body_encrypted = NULL WHERE id = $1", [job.id, 'Không giải mã được nội dung (khóa máy chủ đã đổi)']);
          continue;
        }
        if (payload.type === 'account' && job.user_id) {
          // Người dùng đã đổi mật khẩu hoặc tài khoản vào thùng rác: mật khẩu mặc định không còn dùng được, không gửi nữa
          const u = await this.db.query<{ must_change_password: number; deleted_at: Date | null; school_code: string | null; name: string; region: string | null }>(
            'SELECT u.must_change_password, u.deleted_at, s.school_code, s.name, s.region FROM app_users u LEFT JOIN app_schools s ON s.id = u.school_id WHERE u.id = $1', [job.user_id]);
          if (!u.length || !u[0].must_change_password || u[0].deleted_at) {
            await this.db.query("UPDATE app_email_outbox SET status = 'cancelled', body_encrypted = NULL, locked_at = NULL WHERE id = $1", [job.id]);
            continue;
          }
          // Dựng theo trường hiện tại khi gửi, kể cả thư đang đợi từ trước khi trường đổi tên.
          if (u[0].school_code && payload.role !== 'root_admin') {
            payload.school = u[0].name;
            payload.login_path = `/${schoolSlug({ school_code: u[0].school_code, name: u[0].name, region: u[0].region })}?role=${payload.role}`;
          }
        }
        const { text, html } = this.render(payload, await this.overrides());
        try {
          await this.deliver({ from: await this.fromAddress(), to: job.to_email, subject: job.subject, text, html });
          if (config.mailTransport === 'json') this.sent.push({ to: job.to_email, subject: job.subject, text });
          await this.db.query("UPDATE app_email_outbox SET status = 'sent', sent_at = now(), body_encrypted = NULL, last_error = NULL, locked_at = NULL WHERE id = $1", [job.id]);
          sent += 1;
        } catch (exc) {
          const final = job.attempts >= MAX_ATTEMPTS;
          if (final) await this.logFailure(`Thư tới người dùng ${job.user_id ?? '?'} thất bại sau ${MAX_ATTEMPTS} lần thử (${/^[A-Z0-9_]+$/.test(String((exc as { code?: string })?.code)) ? (exc as { code?: string }).code : 'UNKNOWN'})`);
          const wait = BACKOFF_MIN[Math.min(BACKOFF_MIN.length - 1, job.attempts - 1)];
          await this.db.query(
            `UPDATE app_email_outbox SET status = $2, last_error = $3, locked_at = NULL, next_attempt_at = now() + ($4 || ' minutes')::interval${final ? ', body_encrypted = NULL' : ''} WHERE id = $1`,
            [job.id, final ? 'failed' : 'queued', String((exc as Error)?.message ?? 'SMTP lỗi').slice(0, 300), String(wait)],
          );
        }
      }
    } finally {
      this.running = false;
    }
    return sent;
  }
}
