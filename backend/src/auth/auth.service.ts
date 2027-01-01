import { BadRequestException, ConflictException, ForbiddenException, HttpException, HttpStatus, Injectable, Logger, NotFoundException, ServiceUnavailableException, UnauthorizedException, UnprocessableEntityException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomInt, randomUUID } from 'crypto';
import { OAuth2Client } from 'google-auth-library';
import { MailService } from '../admin/mail.service';
import { parseSchoolSlug, schoolSlug } from '../admin/school-directory';
import { config } from '../config';
import { currentSchoolLogo } from '../admin/school-brand';
import { SecurityService } from './security.service';
import { TwoFactorService } from '../platform/twofa.service';
import { DatabaseService, Role, searchText, toUser, USER_COLUMNS, UserRow } from '../database/database.service';
import { hashPassword, needsPasswordUpgrade, passwordFingerprint, verifyPassword } from './passwords';

export type PublicUser = Omit<UserRow, 'password_hash' | 'token_version'>;
export const toPublic = ({ password_hash: _hash, token_version: _version, ...user }: UserRow): PublicUser => user;

/** Trang đăng nhập: hai cổng quản trị tách biệt, trang giáo viên, trang học sinh; "app" = giáo viên hoặc học sinh (/portal) */
export type Portal = 'root_admin' | 'school_admin' | 'teacher' | 'student' | 'app';

const ALLOWED: Record<Portal, Role[]> = {
  root_admin: ['root_admin'],
  school_admin: ['school_admin'],
  teacher: ['teacher'],
  student: ['student'],
  app: ['teacher', 'student'],
};

/** Lời nhắn khi đăng nhập nhầm trang; không chỉ đường tới cổng quản trị cho người học */
function wrongPortal(role: Role, portal: Portal): string {
  if (portal === 'root_admin' || portal === 'school_admin') return 'Trang này chỉ dành cho tài khoản quản trị được cấp quyền.';
  if (role === 'root_admin' || role === 'school_admin') return 'Tài khoản quản trị không đăng nhập ở trang học tập.';
  return role === 'teacher'
    ? 'Đây là tài khoản giáo viên – hãy đăng nhập tại trang giáo viên (/giao-vien).'
    : 'Đây là tài khoản học sinh – hãy đăng nhập tại trang học sinh (/hoc-sinh).';
}

/** Chống dò mật khẩu (HK.*.001): khóa tạm 15 phút sau 5 lần sai liên tiếp, tính theo tài khoản dù đăng nhập bằng tên, email hay mã */
const MAX_FAILS = 5;
const LOCK_MS = 15 * 60_000;

/** Quên mật khẩu: mã OTP 6 chữ số hiệu lực 5 phút; mỗi định danh chỉ được yêu cầu 3 lần trong 15 phút (quá số lần vẫn trả lời như bình thường) */
const OTP_TTL_MIN = 5;
const RESET_MAX_ASKS = 3;
const RESET_WINDOW_MS = 15 * 60_000;
const RESET_MAP_LIMIT = 5000;
const ALL_ROLES: Role[] = ['root_admin', 'school_admin', 'teacher', 'student'];
const OTP_INVALID = 'Mã xác thực không đúng hoặc đã hết hạn. Hãy yêu cầu mới.';
/** Sau khi nhập đúng mã, người dùng có 10 phút để đặt mật khẩu mới (phiếu dùng một lần, mất hiệu lực khi yêu cầu mã mới) */
const RESET_TICKET_TTL_S = 600;
/** Quá hạn 5 phút của phiếu bước hai, người dùng vẫn bấm "Gửi lại mã" được thêm chừng này giây (không cần gõ lại mật khẩu); quá nữa phải đăng nhập lại */
const TWO_FACTOR_RESEND_GRACE_S = 30 * 60;
const RESET_TICKET_INVALID = 'Phiên đổi mật khẩu đã hết hạn hoặc đã dùng. Hãy yêu cầu mã xác thực mới.';

const hashToken = (token: string): string => createHash('sha256').update(token).digest('hex');
/** Băm OTP kèm định danh để cùng một mã của hai người không trùng giá trị lưu */
const hashOtp = (id: number | string, otp: string): string => hashToken(`${id}:${otp}`);

/** Trường hồ sơ mỗi vai trò được tự sửa (HK.HS.010, HK.GV.006, HK.QT.005, HK.AD.005); họ tên, lớp, email học sinh/giáo viên do quản trị quản lý */
const PROFILE_FIELDS: Record<Role, string[]> = {
  student: ['nickname', 'avatar_url', 'bio'],
  teacher: ['phone', 'avatar_url', 'bio'],
  // quản trị viên có thêm email khôi phục (email phụ cùng quản lý tài khoản, nhận mã quên mật khẩu; yêu cầu 13/11/2026)
  school_admin: ['full_name', 'email', 'recovery_email', 'phone', 'avatar_url'],
  root_admin: ['full_name', 'email', 'recovery_email', 'phone', 'avatar_url'],
};
const FIELD_LABEL: Record<string, string> = { full_name: 'họ tên', email: 'email', recovery_email: 'email khôi phục', phone: 'số điện thoại', avatar_url: 'ảnh đại diện', bio: 'giới thiệu', nickname: 'biệt danh' };

export interface GoogleIdentity { email: string; authoritative?: boolean }

@Injectable()
export class AuthService {
  private readonly logger = new Logger('Auth');
  private readonly failed = new Map<string, { fails: number; since: number }>();
  private readonly resetAsks = new Map<string, number[]>();
  private readonly google = new OAuth2Client({ transporterOptions: { timeout: 10_000, retry: false } });

  constructor(
    private readonly db: DatabaseService,
    private readonly jwt: JwtService,
    private readonly mail: MailService,
    private readonly security: SecurityService,
    private readonly twofa: TwoFactorService,
  ) {}

  /** Token JWT (HS256): sub = id tài khoản, sid = trường của tài khoản (lọc dữ liệu theo trường), pfp = dấu vân tay mật khẩu */
  createToken(user: UserRow): string {
    return this.jwt.sign({ sub: user.id, role: user.role, sid: user.school_id, pfp: passwordFingerprint(user.password_hash), ver: user.token_version, jti: randomUUID() });
  }

  /** Trả về tài khoản nếu token hợp lệ, tài khoản còn hoạt động, chưa vào thùng rác, cùng trường và mật khẩu chưa đổi kể từ khi cấp token */
  async authenticate(token: string): Promise<UserRow | null> {
    let payload: { sub?: number; sid?: number | null; pfp?: string; ver?: number; role?: Role };
    try {
      payload = this.jwt.verify(token);
    } catch {
      return null;
    }
    const found = typeof payload.sub === 'number' ? await this.db.sessionUser(payload.sub, hashToken(token)) : null;
    if (!found || found.revoked || !found.schoolActive) return null;
    const { user } = found;
    if (!user.is_active || user.deleted_at || payload.pfp !== passwordFingerprint(user.password_hash)) return null;
    if ((payload.ver ?? 0) !== user.token_version || payload.role !== user.role || (payload.sid ?? null) !== (user.school_id ?? null)) return null;
    return user;
  }

  private checkLock(key: string): void {
    const entry = this.failed.get(key);
    if (!entry || entry.fails < MAX_FAILS) return;
    const elapsed = Date.now() - entry.since;
    if (elapsed < LOCK_MS) {
      throw new HttpException(`Sai quá nhiều lần. Thử lại sau ${Math.ceil((LOCK_MS - elapsed) / 60_000)} phút.`, HttpStatus.TOO_MANY_REQUESTS);
    }
    this.failed.delete(key);
  }

  /** Kiểm tra trạng thái tài khoản sau khi đã xác thực danh tính (mật khẩu hoặc Google) và chọn đúng cổng đăng nhập */
  private async assertCanLogin(user: UserRow, username: string, portal: Portal, schoolCode?: string | null): Promise<void> {
    if (user.deleted_at) { await this.security.login(user, username, portal, 'deleted'); throw new ForbiddenException('Tài khoản đang ở thùng rác. Liên hệ quản trị trường để khôi phục.'); }
    if (!user.is_active) {
      await this.security.login(user, username, portal, 'locked');
      throw new ForbiddenException(user.lock_reason ? `Tài khoản đã bị khóa. Lý do: ${user.lock_reason}` : 'Tài khoản đã bị khóa. Liên hệ quản trị viên.');
    }
    if (!(await this.db.schoolActive(user.school_id))) { await this.security.login(user, username, portal, 'locked'); throw new ForbiddenException('Trường đang tạm ngưng hoạt động. Liên hệ quản trị tổng.'); }
    if (!ALLOWED[portal].includes(user.role)) { await this.security.login(user, username, portal, 'portal'); throw new ForbiddenException(wrongPortal(user.role, portal)); }
    await this.assertSchoolLink(user, username, portal, schoolCode);
  }

  /** Đăng nhập qua đường dẫn riêng của trường: chỉ tài khoản thuộc đúng trường đó được vào (tài khoản trường khác và quản trị tổng thì không) */
  private async assertSchoolLink(user: UserRow, username: string, portal: Portal, schoolCode?: string | null): Promise<void> {
    if (!schoolCode) return;
    const school = (await this.db.query<{ id: number }>('SELECT id FROM app_schools WHERE school_code = $1', [schoolCode]))[0];
    if (school && user.school_id === school.id) return;
    await this.security.login(user, username, portal, 'portal');
    throw new ForbiddenException('Tài khoản này không thuộc trường của đường dẫn này. Hãy dùng đúng đường dẫn của trường bạn.');
  }

  /** Thông tin công khai tối thiểu để vẽ trang đăng nhập riêng của trường (tên, khu vực, logo); không lộ người dùng hay số liệu */
  async schoolByLink(slug: string) {
    const parsed = parseSchoolSlug(slug);
    if (!parsed) throw new NotFoundException('Đường dẫn trường không đúng.');
    const school = (await this.db.query<{ school_code: string; directory_code: string | null; name: string; region: string | null; city: string | null; logo_url: string | null; is_active: boolean }>(
      'SELECT school_code, directory_code, name, region, city, logo_url, is_active FROM app_schools WHERE school_code = $1', [parsed.code]))[0];
    if (!school) throw new NotFoundException('Không tìm thấy trường với đường dẫn này.');
    const { directory_code: _reference, ...publicSchool } = currentSchoolLogo(school);
    return { ...publicSchool, slug: schoolSlug(school) };
  }

  /** Ghi nhận đăng nhập thành công trong một giao dịch, rồi cấp token; phát hiện tài khoản vừa bị đổi trong lúc đăng nhập */
  private async issueSession(user: UserRow, username: string, portal: Portal, upgraded: string | null) {
    const fresh = await this.db.tx(async q => {
      const [rows, schoolOpen] = await Promise.all([q(`SELECT ${USER_COLUMNS} FROM app_users WHERE id = $1 FOR UPDATE`, [user.id]), this.db.schoolActive(user.school_id, q)]);
      const current = rows.length ? toUser(rows[0]) : null;
      if (!current || !current.is_active || current.deleted_at || current.password_hash !== user.password_hash || current.role !== user.role || current.school_id !== user.school_id || current.token_version !== user.token_version) throw new UnauthorizedException('Tài khoản vừa thay đổi. Hãy đăng nhập lại.');
      if (!schoolOpen) throw new ForbiddenException('Trường đang tạm ngưng hoạt động.');
      // băm lại cùng mật khẩu với độ khó mới: giữ nguyên lựa chọn "Hủy" ở cửa sổ đổi mật khẩu tạm (không dùng setPassword)
      if (upgraded) await q('UPDATE app_users SET password_hash = $1, token_version = token_version + 1 WHERE id = $2', [upgraded, user.id]);
      const [saved] = await Promise.all([q(`UPDATE app_users SET last_login_at = now() WHERE id = $1 RETURNING ${USER_COLUMNS}`, [user.id]), this.security.login(current, username, portal, 'success', q)]);
      return toUser(saved[0]);
    });
    return { token: this.createToken(fresh), user: toPublic(fresh) };
  }

  async login(rawUsername: string, password: string, portal: Portal, schoolCode?: string | null) {
    const username = rawUsername.trim().toLowerCase();
    const user = await this.db.findForLogin(username);
    // Khóa theo tài khoản (không theo chuỗi gõ) để đổi qua lại giữa tên đăng nhập, email và mã không né được giới hạn
    const lockKey = user ? `u${user.id}` : `n:${username}`;
    try { this.checkLock(lockKey); } catch (error) { await this.security.login(user, username, portal, 'rate_limit'); throw error; }
    if (!user || !(await verifyPassword(password, user.password_hash))) {
      this.failed.set(lockKey, { fails: (this.failed.get(lockKey)?.fails ?? 0) + 1, since: Date.now() });
      await this.security.login(user, username, portal, 'credentials');
      throw new UnauthorizedException('Sai tên đăng nhập hoặc mật khẩu');
    }
    await this.assertCanLogin(user, username, portal, schoolCode);
    this.failed.delete(lockKey);
    const second = await this.twoFactorChallenge(user, portal, schoolCode);
    if (second) return second;
    const upgraded = needsPasswordUpgrade(user.password_hash) && Buffer.byteLength(password, 'utf8') <= 72 ? await hashPassword(password) : null;
    return this.issueSession(user, username, portal, upgraded);
  }

  /** Mật khẩu và Google đều phải qua bước hai của tài khoản đã bật 2FA, chưa được cấp phiên. */
  private async twoFactorChallenge(user: UserRow, portal: Portal, schoolCode?: string | null) {
    const second = await this.twofa.requirement(user);
    if (!second) return null;
    // gửi thư hỏng (cả hai hộp thư) vẫn sang bước nhập mã: còn mã dự phòng và nút Gửi lại mã; `sent_to` rỗng để giao diện báo rõ
    const sentTo = second.method === 'email' ? await this.twofa.sendEmailCode(user).catch(() => '') : null;
    const challenge = this.jwt.sign({ sub: user.id, purpose: '2fa', portal, ...(schoolCode ? { sc: schoolCode } : {}), pfp: passwordFingerprint(user.password_hash) }, { expiresIn: '5m' });
    return { two_factor: true as const, method: second.method, challenge, expires_in: 300, ...(sentTo === null ? {} : { sent_to: sentTo }) };
  }

  /**
   * Gửi lại mã email của bước hai khi mã cũ đã hết hạn: nhận phiếu thử thách của lần nhập mật khẩu (chữ ký vẫn phải đúng, hết hạn 5 phút được chấp nhận trong
   * TWO_FACTOR_RESEND_GRACE_S) và trả phiếu mới 5 phút kèm mã mới trong thư. Chỉ cho tài khoản dùng mã qua email; thư vẫn bị giãn 30 giây giữa hai lần gửi,
   * bộ đếm nhập sai theo tài khoản không bị đặt lại. Phiếu cũ không dùng được để xác thực (completeTwoFactor vẫn kiểm tra hạn).
   */
  async resendTwoFactorCode(challenge: string, portal: Portal) {
    const expired = new UnauthorizedException('Phiên xác thực đã hết hạn. Hãy đăng nhập lại.');
    let payload: { sub?: number; purpose?: string; portal?: string; sc?: string; pfp?: string; exp?: number };
    try { payload = this.jwt.verify(challenge, { ignoreExpiration: true }); } catch { throw expired; }
    if (payload.purpose !== '2fa' || payload.portal !== portal || typeof payload.sub !== 'number' || typeof payload.exp !== 'number') throw expired;
    if (Date.now() / 1000 > payload.exp + TWO_FACTOR_RESEND_GRACE_S) throw expired;
    const user = await this.db.getById(payload.sub);
    if (!user || payload.pfp !== passwordFingerprint(user.password_hash)) throw expired;
    await this.assertCanLogin(user, user.username, portal, payload.sc);
    const next = await this.twoFactorChallenge(user, portal, payload.sc);
    if (!next || next.method !== 'email') throw new BadRequestException('Tài khoản này nhận mã từ ứng dụng xác thực, không có mã để gửi lại.');
    return next;
  }

  /** Bước 2 của đăng nhập có xác thực hai lớp: mã thử thách + mã 6 chữ số (hoặc mã dự phòng) → phiên đăng nhập */
  async completeTwoFactor(challenge: string, code: string, portal: Portal) {
    const expired = new UnauthorizedException('Phiên xác thực đã hết hạn. Hãy đăng nhập lại.');
    let payload: { sub?: number; purpose?: string; portal?: string; sc?: string; pfp?: string };
    try { payload = this.jwt.verify(challenge); } catch { throw expired; }
    if (payload.purpose !== '2fa' || payload.portal !== portal || typeof payload.sub !== 'number') throw expired;
    const user = await this.db.getById(payload.sub);
    if (!user || payload.pfp !== passwordFingerprint(user.password_hash)) throw expired;
    await this.assertCanLogin(user, user.username, portal, payload.sc);
    if (!(await this.twofa.verify(user, code))) {
      await this.security.login(user, user.username, portal, 'two_factor');
      throw new UnauthorizedException('Mã xác thực không đúng hoặc đã hết hạn');
    }
    return this.issueSession(user, user.username, portal, null);
  }

  /** Thư viện Google kiểm tra chữ ký, issuer, hạn dùng và audience; email phải được xác minh. */
  async verifyGoogleToken(idToken: string): Promise<GoogleIdentity> {
    if (!config.googleClientId) throw new ServiceUnavailableException('Chưa cấu hình đăng nhập bằng Google.');
    if (!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(idToken)) throw new UnauthorizedException('Đăng nhập Google không hợp lệ.');
    try {
      const ticket = await this.google.verifyIdToken({ idToken, audience: config.googleClientId });
      const body = ticket.getPayload();
      if (!body?.sub || !body.email || body.email_verified !== true) throw new UnauthorizedException('Đăng nhập Google không hợp lệ.');
      const email = body.email.toLowerCase();
      return { email, authoritative: email.endsWith('@gmail.com') || Boolean(body.hd) };
    } catch (error) {
      const failure = error as { code?: string; response?: { status?: number } };
      if (['ENOTFOUND', 'EAI_AGAIN', 'ETIMEDOUT', 'ECONNRESET'].includes(failure.code ?? '') || (failure.response?.status ?? 0) >= 500) throw new ServiceUnavailableException('Không kết nối được Google. Thử lại sau.');
      throw new UnauthorizedException('Đăng nhập Google không hợp lệ.');
    }
  }

  /** Chỉ mở tài khoản được cấp, không tạo/nâng quyền. Quản lý tổng cần email do Google quản lý (Gmail/Workspace). */
  async googleLogin(idToken: string, portal: Portal, schoolCode?: string | null) {
    const identity = await this.verifyGoogleToken(idToken);
    const user = await this.db.findByEmail(identity.email);
    const reject = async (): Promise<never> => {
      await this.security.login(user, identity.email, portal, 'credentials');
      throw new UnauthorizedException(portal === 'root_admin'
        ? 'Hãy dùng Gmail hoặc Google Workspace có email trùng hồ sơ quản lý tổng được cấp, hoặc đăng nhập bằng mật khẩu.'
        : 'Email Google này chưa gắn với tài khoản được cấp. Hãy nhờ quản lý cập nhật email hoặc đăng nhập bằng mật khẩu.');
    };
    if (!user || (user.role === 'root_admin' && portal !== 'root_admin')) return reject();
    if (portal === 'root_admin' && (user.role !== 'root_admin' || !identity.authoritative)) return reject();
    await this.assertCanLogin(user, identity.email, portal, schoolCode);
    const second = await this.twoFactorChallenge(user, portal, schoolCode);
    if (second) return second;
    return this.issueSession(user, identity.email, portal, null);
  }

  async logout(token: string): Promise<void> {
    const payload = this.jwt.verify<{ exp: number }>(token);
    await this.db.query('INSERT INTO app_revoked_tokens (token_hash, expires_at) VALUES ($1, to_timestamp($2)) ON CONFLICT DO NOTHING', [hashToken(token), payload.exp]);
    await this.db.query('DELETE FROM app_revoked_tokens WHERE expires_at <= now()');
  }

  async changePassword(user: UserRow, currentPassword: string, newPassword: string) {
    if (!(await verifyPassword(currentPassword, user.password_hash))) throw new BadRequestException('Mật khẩu hiện tại không đúng');
    if (newPassword === currentPassword) throw new BadRequestException('Mật khẩu mới phải khác mật khẩu cũ');
    const passwordHash = await hashPassword(newPassword);
    const updated = await this.db.tx(async q => {
      // chỉ lưu bản băm: không ai xem được mật khẩu người dùng tự đặt (migration 106)
      const rows = await q('UPDATE app_users SET password_hash = $1, must_change_password = 0, password_prompt_skipped_at = NULL, token_version = token_version + 1 WHERE id = $2 AND password_hash = $3 AND token_version = $4 AND is_active = 1 AND deleted_at IS NULL RETURNING id', [passwordHash, user.id, user.password_hash, user.token_version]);
      if (!rows.length) throw new UnauthorizedException('Phiên đã thay đổi. Hãy đăng nhập lại.');
      return (await this.db.getById(user.id, q))!;
    });
    // Token cũ mất hiệu lực vì dấu vân tay mật khẩu đổi -> cấp token mới
    return { token: this.createToken(updated), user: toPublic(updated) };
  }

  /**
   * Bấm "Hủy" ở cửa sổ đổi mật khẩu tạm (01/01/2027, người dùng: "có hủy bấm hủy tất là bỏ qua á", "Không hỏi lại nữa"): ghi thời điểm,
   * tài khoản vào trang luôn và dùng mọi chức năng với mật khẩu tạm; lần đăng nhập sau không hỏi lại. Token không đổi.
   */
  async skipPasswordPrompt(user: UserRow) {
    await this.db.query('UPDATE app_users SET password_prompt_skipped_at = COALESCE(password_prompt_skipped_at, now()) WHERE id = $1 AND must_change_password = 1', [user.id]);
    return toPublic((await this.db.getById(user.id))!);
  }

  /** Bước xác nhận hồ sơ ở lần đăng nhập đầu tiên (HK.HS.004): học sinh kiểm tra họ tên, lớp, trường rồi xác nhận (kèm nhập email nếu hồ sơ chưa có) */
  async confirmProfile(user: UserRow, email?: string | null) {
    const clean = email?.trim().toLowerCase() || null;
    if (clean) await this.assertEmailFree(clean, user.id);
    await this.db.query('UPDATE app_users SET profile_confirmed_at = now(), email = COALESCE($2, email) WHERE id = $1', [user.id, clean]);
    const fresh = (await this.db.getById(user.id))!;
    await this.db.query('UPDATE app_users SET search_text = $1 WHERE id = $2', [searchText(fresh.full_name, fresh.username, fresh.user_code, fresh.email, fresh.class_name), user.id]);
    return this.profile((await this.db.getById(user.id))!);
  }

  /** Mỗi email chỉ thuộc một tài khoản còn dùng được: đăng nhập bằng email, quên mật khẩu và đăng nhập Google đều dựa vào điều này */
  private async assertEmailFree(email: string, exceptId: number | null): Promise<void> {
    const rows = await this.db.query('SELECT 1 FROM app_users WHERE (lower(email) = $1 OR lower(recovery_email) = $1) AND deleted_at IS NULL AND ($2::integer IS NULL OR id <> $2)', [email, exceptId]);
    if (rows.length) throw new ConflictException('Email này đã được dùng cho một tài khoản khác');
  }

  /** Quá số lần yêu cầu trong cửa sổ thời gian thì thôi (ghi nhận lần này nếu chưa quá) */
  private tooManyResets(key: string): boolean {
    const now = Date.now();
    if (this.resetAsks.size > RESET_MAP_LIMIT) this.resetAsks.clear();
    const recent = (this.resetAsks.get(key) ?? []).filter((t) => now - t < RESET_WINDOW_MS);
    if (recent.length >= RESET_MAX_ASKS) {
      this.resetAsks.set(key, recent);
      return true;
    }
    this.resetAsks.set(key, [...recent, now]);
    return false;
  }

  /**
   * Quên mật khẩu (HK.*.005), mọi vai trò: gửi mã OTP 6 chữ số tới email đã khai báo của tài khoản (quản trị viên: cả email chính và email khôi phục). Luôn trả lời giống nhau dù tài khoản có
   * tồn tại hay không (không lộ tài khoản nào có thật); phần tạo mã và gửi thư chạy nền để thời gian trả lời không tiết lộ điều đó.
   */
  async forgotPassword(identifier: string): Promise<void> {
    if (!this.mail.configured) throw new ServiceUnavailableException('Máy chủ chưa cấu hình gửi thư nên chưa gửi được mã xác thực. Hãy liên hệ người quản lý hệ thống.');
    const key = identifier.trim().toLowerCase();
    if (!key || this.tooManyResets(key)) return;
    const user = await this.db.findForPasswordReset(key, ALL_ROLES);
    if (user?.email) void this.issueOtp(user).catch(() => this.logger.warn('Không gửi được thư mã xác thực'));
  }

  /** Một mã cho mỗi lần xin; gửi tới email chính và email khôi phục (nếu có), mã nào cũng là cùng một mã */
  private async issueOtp(user: UserRow): Promise<void> {
    const otp = String(randomInt(0, 1_000_000)).padStart(6, '0');
    await this.db.createPasswordReset(user.id, hashOtp(user.id, otp), OTP_TTL_MIN);
    const to = [...new Set([user.email, user.recovery_email].filter((e): e is string => Boolean(e)).map((e) => e.toLowerCase()))];
    const results = await Promise.allSettled(to.map((email) => this.mail.sendPasswordOtp(email, user.full_name, otp, OTP_TTL_MIN)));
    const failed = results.find((r) => r.status === 'rejected') as PromiseRejectedResult | undefined;
    if (failed && results.every((r) => r.status === 'rejected')) throw failed.reason;
  }

  /**
   * Quên mật khẩu, bước 2: kiểm tra mã OTP trong thư (sai quá 5 lần thì mã bị vô hiệu như trước). Mã đúng thì cấp phiếu đổi mật khẩu có hạn 10 phút
   * (JWT mục đích "pwreset" gắn với đúng mã đã xác nhận, không dùng được làm phiên đăng nhập); chưa đổi mật khẩu ở bước này.
   */
  async verifyResetCode(identifier: string, otp: string): Promise<{ reset_token: string; expires_in: number }> {
    const user = await this.db.findForPasswordReset(identifier.trim().toLowerCase(), ALL_ROLES);
    const resetId = user ? await this.db.checkPasswordOtp(user.id, hashOtp(user.id, otp)) : null;
    if (!user || resetId === null) throw new BadRequestException(OTP_INVALID);
    return { reset_token: this.jwt.sign({ sub: user.id, purpose: 'pwreset', rid: resetId }, { expiresIn: RESET_TICKET_TTL_S }), expires_in: RESET_TICKET_TTL_S };
  }

  /** Quên mật khẩu, bước 3: đặt mật khẩu mới bằng phiếu của bước 2; mã OTP tương ứng được dùng ngay (một lần), các phiên cũ mất hiệu lực vì dấu vân tay mật khẩu đổi */
  async resetPasswordWithTicket(ticket: string, newPassword: string): Promise<void> {
    let payload: { sub?: number; purpose?: string; rid?: number };
    try { payload = this.jwt.verify(ticket); } catch { throw new BadRequestException(RESET_TICKET_INVALID); }
    if (payload.purpose !== 'pwreset' || typeof payload.sub !== 'number' || typeof payload.rid !== 'number') throw new BadRequestException(RESET_TICKET_INVALID);
    const passwordHash = await hashPassword(newPassword);
    if (!(await this.db.consumePasswordReset(payload.rid, payload.sub))) throw new BadRequestException(RESET_TICKET_INVALID);
    await this.db.setPassword(payload.sub, passwordHash, false);
    this.failed.delete(`u${payload.sub}`);
  }

  /** Đặt mật khẩu mới bằng OTP trong một bước (cách cũ, giữ cho tab đã mở trước khi tách bước): mã dùng một lần, sai quá 5 lần thì bị vô hiệu; các phiên đăng nhập cũ mất hiệu lực vì dấu vân tay mật khẩu đổi */
  async resetPassword(identifier: string, otp: string, newPassword: string): Promise<void> {
    const passwordHash = await hashPassword(newPassword);
    const user = await this.db.findForPasswordReset(identifier.trim().toLowerCase(), ALL_ROLES);
    if (!user || !(await this.db.consumePasswordOtp(user.id, hashOtp(user.id, otp)))) throw new BadRequestException(OTP_INVALID);
    await this.db.setPassword(user.id, passwordHash, false);
    this.failed.delete(`u${user.id}`);
  }

  // ------------------------------------------------------------------ hồ sơ cá nhân
  /** Hồ sơ của chính người dùng: thông tin cá nhân, trường, năm học hiện tại, các lớp (giáo viên: lớp phụ trách; học sinh: lớp đã tham gia) */
  async profile(user: UserRow) {
    if (!this.db.ready) {
      const mockSchool = { id: 1, school_code: 'DA7', name: 'Trường THCS Đông A', logo_url: null, city: 'Hà Nội' };
      const mockYear = { id: 1, label: '2025-2026' };
      const mockClasses = [
        { id: 101, class_code: '7A1', name: 'Lớp 7A1 - Lịch sử Đại Việt', grade: 7, school_year: '2025-2026', is_active: true, join_code: 'DA7A1X' },
        { id: 102, class_code: '7A2', name: 'Lớp 7A2 - Lịch sử Thế giới & Việt Nam', grade: 7, school_year: '2025-2026', is_active: true, join_code: 'DA7A2Y' },
      ];
      return { user: toPublic(user), school: mockSchool, school_year: mockYear, classes: mockClasses, editable: PROFILE_FIELDS[user.role], needs_profile_confirmation: false };
    }
    const [schools, years, classes] = await Promise.all([
      user.school_id ? this.db.query<{id: number; school_code: string; directory_code: string | null; name: string; logo_url: string | null; city: string | null}>('SELECT id, school_code, directory_code, name, logo_url, city FROM app_schools WHERE id = $1', [user.school_id]) : [],
      user.school_id ? this.db.query("SELECT id, label FROM app_school_years WHERE school_id = $1 AND status = 'active'", [user.school_id]) : [],
      user.role === 'teacher'
        ? this.db.query(`SELECT c.id, c.class_code, c.name, c.grade, c.school_year, c.is_active, c.join_code FROM app_current_class_teachers t JOIN app_classes c ON c.id = t.class_id
            WHERE t.teacher_id = $1 AND c.school_id = $2 ORDER BY c.school_year DESC, c.name`, [user.id, user.school_id])
        : user.role === 'student'
          ? this.db.query(`SELECT c.id, c.class_code, c.name, c.grade, c.school_year, c.is_active,
              COALESCE((SELECT json_agg(u.full_name ORDER BY u.full_name) FROM app_current_class_teachers t JOIN app_users u ON u.id = t.teacher_id WHERE t.class_id = c.id), '[]'::json) AS teachers
              FROM app_class_members m JOIN app_classes c ON c.id = m.class_id WHERE m.user_id = $1 ORDER BY c.school_year DESC, c.name`, [user.id])
          : [],
    ]);
    const school = schools[0] ? currentSchoolLogo(schools[0]) : null, year = years[0] ?? null;
    return { user: toPublic(user), school, school_year: year, classes, editable: PROFILE_FIELDS[user.role], needs_profile_confirmation: user.role === 'student' && !user.profile_confirmed_at };
  }

  /** Tự sửa hồ sơ trong các trường vai trò được phép; trường khác bị từ chối rõ ràng thay vì bỏ qua âm thầm */
  async updateProfile(user: UserRow, patch: Record<string, string | null | undefined>) {
    const allowed = PROFILE_FIELDS[user.role];
    const entries = Object.entries(patch).filter(([, v]) => v !== undefined) as Array<[string, string | null]>;
    for (const [key] of entries) if (!allowed.includes(key)) throw new UnprocessableEntityException(`Bạn không tự sửa được ${FIELD_LABEL[key] ?? key}; hãy nhờ quản trị viên.`);
    const clean = entries.map(([k, v]) => [k, typeof v === 'string' ? (v.trim().replace(/\s+/g, ' ') || null) : null] as [string, string | null]);
    if (clean.some(([k, v]) => k === 'full_name' && v === null)) throw new UnprocessableEntityException('Họ tên không được để trống');
    const email = clean.find(([k]) => k === 'email')?.[1];
    if (email) await this.assertEmailFree(email.toLowerCase(), user.id);
    const recovery = clean.find(([k]) => k === 'recovery_email');
    if (recovery?.[1]) {
      // email khôi phục: đúng định dạng, khác email chính (sau khi sửa) và không trùng email của tài khoản khác
      const value = recovery[1].toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) || value.length > 254) throw new UnprocessableEntityException('Email khôi phục không hợp lệ');
      const main = (email !== undefined ? email : user.email)?.toLowerCase() ?? null;
      if (value === main) throw new UnprocessableEntityException('Email khôi phục phải khác email chính');
      await this.assertEmailFree(value, user.id);
    }
    const keptRecovery = (recovery ? recovery[1] : user.recovery_email)?.toLowerCase() ?? null;
    if (email && keptRecovery && email.toLowerCase() === keptRecovery) throw new UnprocessableEntityException('Email chính phải khác email khôi phục');
    if (clean.length) {
      const sets = clean.map(([k], i) => `${k} = $${i + 2}`);
      await this.db.query(`UPDATE app_users SET ${sets.join(', ')} WHERE id = $1`, [user.id, ...clean.map(([k, v]) => ((k === 'email' || k === 'recovery_email') && v ? v.toLowerCase() : v))]);
      const fresh = (await this.db.getById(user.id))!;
      await this.db.query('UPDATE app_users SET search_text = $1 WHERE id = $2', [searchText(fresh.full_name, fresh.username, fresh.user_code, fresh.email, fresh.class_name), user.id]);
    }
    return this.profile((await this.db.getById(user.id))!);
  }
}
