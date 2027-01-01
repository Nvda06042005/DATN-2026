/**
 * Thư của giáo viên (16/11/2026, migration 070) – mục "Tin nhắn": giáo viên chọn người nhận trong danh sách cùng trường (quản trị viên trường,
 * giáo viên, học sinh; trường nào chỉ thấy người của trường đó), soạn tiêu đề và nội dung, có thể gửi kèm mã tham gia lớp (migration 071).
 * Mọi người nhận được thông báo ở chuông / mục Thông báo; hộp thư đến cho mọi vai trò trong trường.
 * 27/12/2026: bỏ đính kèm câu hỏi / bộ đề / hành trình cùng trang "Duyệt nội dung"; migration 115 bỏ hẳn phần đính kèm của thư cũ (thư và người nhận giữ nguyên).
 * 01/01/2027 (người dùng: "tin nhắn bên trang học sinh làm giống giáo viên"): học sinh cũng soạn thư, xem thư đã gửi (ai đã đọc) và trả lời. Học sinh chỉ gửi
 * thầy cô đang dạy trong trường – không gửi bạn học, không gửi quản trị trường (quản trị trường không có hộp thư; việc tài khoản gửi ở mục Trợ giúp) – tối đa
 * 10 thầy cô mỗi tin nhắn và 20 tin nhắn mỗi ngày, không gửi kèm mã lớp. Hộp thư đến có mã người gửi để bấm "Trả lời", thư của học sinh kèm lớp của em.
 */
import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { notify } from '../classroom/notify';
import { DatabaseService, UserRow } from '../database/database.service';
import { notFound } from './access';

const ROLE_LABEL: Record<string, string> = { school_admin: 'Quản trị trường', teacher: 'Giáo viên', student: 'Học sinh' };
/** Giới hạn tin nhắn của học sinh (01/01/2027): số thầy cô mỗi tin nhắn, số tin nhắn mỗi ngày (theo giờ Việt Nam) */
const STUDENT_MAX_TO = 10;
const STUDENT_DAILY = 20;
const likeTerm = (q?: string) => {
  const term = String(q ?? '').trim().toLowerCase();
  return term ? `%${term.replace(/[\\%_]/g, (c) => `\\${c}`)}%` : null;
};
export interface MessageInput { recipient_ids?: unknown; subject?: unknown; body?: unknown; entity?: unknown; class_id?: unknown }

@Injectable()
export class MessageService {
  constructor(private readonly db: DatabaseService) {}

  /** Soạn, gửi, xem thư đã gửi: giáo viên và (từ 01/01/2027) học sinh của một trường */
  private school(user: UserRow): number {
    if (user.role !== 'teacher' && user.role !== 'student') throw new ForbiddenException('Chức năng dành cho giáo viên và học sinh');
    if (!user.school_id) throw new ForbiddenException('Tài khoản chưa được gán trường');
    return user.school_id;
  }

  /** Người nhận có thể chọn: quản trị viên trường, giáo viên, học sinh đang hoạt động của chính trường (trừ bản thân); học sinh kèm lớp */
  async recipients(user: UserRow, f: { role?: string; q?: string }) {
    const school = this.school(user);
    if (user.role === 'student') return this.teachersFor(user, school, f);
    const params: unknown[] = [school, user.id];
    const where = ["u.school_id = $1", 'u.id <> $2', "u.role IN ('school_admin', 'teacher', 'student')", 'u.is_active = 1', 'u.deleted_at IS NULL'];
    if (f.role && ROLE_LABEL[f.role]) { params.push(f.role); where.push(`u.role = $${params.length}`); }
    const term = likeTerm(f.q);
    if (term) { params.push(term); where.push(`(lower(u.full_name) LIKE $${params.length} OR lower(coalesce(u.user_code, '')) LIKE $${params.length})`); }
    const rows = await this.db.query<{ id: number; full_name: string; role: string; user_code: string | null; classes: string | null }>(
      `SELECT u.id, u.full_name, u.role, u.user_code,
              (SELECT string_agg(c.name, ', ' ORDER BY c.name) FROM app_class_members m JOIN app_classes c ON c.id = m.class_id AND c.is_active WHERE m.user_id = u.id) AS classes
       FROM app_users u WHERE ${where.join(' AND ')}
       ORDER BY CASE u.role WHEN 'school_admin' THEN 0 WHEN 'teacher' THEN 1 ELSE 2 END, u.full_name LIMIT 500`, params);
    return rows.map((r) => ({ ...r, role_label: ROLE_LABEL[r.role] }));
  }

  /** Người nhận của học sinh (01/01/2027): thầy cô đang hoạt động trong trường, kèm các lớp thầy cô đang dạy; thầy cô dạy lớp của em ("Thầy cô của em",
   *  `role=mine`) xếp trước */
  private async teachersFor(user: UserRow, school: number, f: { role?: string; q?: string }) {
    const mine = `EXISTS (SELECT 1 FROM app_current_class_teachers t JOIN app_class_members m ON m.class_id = t.class_id AND m.user_id = $2
                          JOIN app_classes c ON c.id = t.class_id AND c.is_active WHERE t.teacher_id = u.id)`;
    const params: unknown[] = [school, user.id];
    const where = ['u.school_id = $1', "u.role = 'teacher'", 'u.is_active = 1', 'u.deleted_at IS NULL'];
    if (f.role === 'mine') where.push(mine);
    const term = likeTerm(f.q);
    if (term) { params.push(term); where.push(`(lower(u.full_name) LIKE $${params.length} OR lower(coalesce(u.user_code, '')) LIKE $${params.length})`); }
    const rows = await this.db.query<{ id: number; full_name: string; role: string; user_code: string | null; classes: string | null; mine: boolean }>(
      `SELECT u.id, u.full_name, u.role, u.user_code,
              (SELECT string_agg(DISTINCT c.name, ', ' ORDER BY c.name) FROM app_current_class_teachers t JOIN app_classes c ON c.id = t.class_id AND c.is_active WHERE t.teacher_id = u.id) AS classes,
              ${mine} AS mine
       FROM app_users u WHERE ${where.join(' AND ')}
       ORDER BY mine DESC, u.full_name LIMIT 500`, params);
    return rows.map((r) => ({ ...r, role_label: ROLE_LABEL[r.role] }));
  }

  /** Gửi thư: kiểm tra người nhận cùng trường, lưu thư, báo từng người nhận. Học sinh chỉ gửi thầy cô, có giới hạn (01/01/2027) */
  async send(user: UserRow, input: MessageInput) {
    const school = this.school(user);
    const student = user.role === 'student';
    // tab cũ (trước 27/12/2026) còn gửi kèm nội dung: báo rõ thay vì lặng lẽ bỏ phần đính kèm
    if (input.entity !== undefined && input.entity !== null && input.entity !== '') throw new BadRequestException('Tin nhắn không còn gửi kèm câu hỏi, bộ đề hay hành trình; hãy tải lại trang');
    const ids = [...new Set((Array.isArray(input.recipient_ids) ? input.recipient_ids : []).map(Number).filter((n) => Number.isInteger(n) && n > 0))];
    if (!ids.length) throw new BadRequestException(student ? 'Em hãy chọn thầy cô nhận tin nhắn' : 'Hãy chọn ít nhất một người nhận');
    if (ids.length > (student ? STUDENT_MAX_TO : 500)) throw new BadRequestException(student ? `Mỗi tin nhắn em gửi tối đa ${STUDENT_MAX_TO} thầy cô` : 'Mỗi thư gửi tối đa 500 người');
    const subject = String(input.subject ?? '').replace(/\s+/g, ' ').trim();
    if (!subject || subject.length > 150) throw new BadRequestException('Tiêu đề từ 1 đến 150 ký tự');
    const body = String(input.body ?? '').replace(/\r\n/g, '\n').trim() || null;
    if (body && body.length > 2000) throw new BadRequestException('Nội dung tối đa 2000 ký tự');
    // gửi kèm mã tham gia lớp (migration 071): chỉ lớp giáo viên đang phụ trách; học sinh không gửi kèm mã lớp
    const classId = input.class_id ? Number(input.class_id) : null;
    if (student && classId !== null) throw new BadRequestException('Tin nhắn của học sinh không gửi kèm mã tham gia lớp');
    if (classId !== null && (!Number.isInteger(classId) || classId < 1)) throw new BadRequestException('Lớp gửi kèm mã không hợp lệ');
    const [people, today] = await Promise.all([
      this.db.query<{ id: number }>('SELECT id FROM app_users WHERE id = ANY($1) AND school_id = $2 AND role = ANY($4) AND is_active = 1 AND deleted_at IS NULL AND id <> $3',
        [ids, school, user.id, student ? ['teacher'] : ['school_admin', 'teacher', 'student']]),
      student ? this.db.query<{ n: number }>("SELECT count(*)::int AS n FROM hk_messages WHERE sender_id = $1 AND created_at >= (date_trunc('day', now() AT TIME ZONE 'Asia/Ho_Chi_Minh') AT TIME ZONE 'Asia/Ho_Chi_Minh')", [user.id]) : Promise.resolve([{ n: 0 }]),
    ]);
    if (people.length !== ids.length) throw new BadRequestException(student ? 'Em chỉ gửi được tin nhắn cho thầy cô đang dạy trong trường' : 'Có người nhận không thuộc trường của bạn hoặc tài khoản đã khóa');
    if (today[0].n >= STUDENT_DAILY) throw new BadRequestException(`Hôm nay em đã gửi ${STUDENT_DAILY} tin nhắn, mai em gửi tiếp nhé`);
    if (classId !== null && !(await this.db.query('SELECT 1 FROM app_current_class_teachers t JOIN app_classes c ON c.id = t.class_id AND c.is_active WHERE t.class_id = $1 AND t.teacher_id = $2', [classId, user.id])).length) {
      throw new BadRequestException('Chỉ gửi được mã của lớp bạn đang phụ trách');
    }
    const id = await this.db.tx(async (q) => {
      const mid = (await q<{ id: number }>('INSERT INTO hk_messages (school_id, sender_id, subject, body, class_id) VALUES ($1, $2, $3, $4, $5) RETURNING id',
        [school, user.id, subject, body, classId]))[0].id;
      await q('INSERT INTO hk_message_recipients (message_id, user_id, school_id) SELECT $1, unnest($2::int[]), $3', [mid, ids, school]);
      await notify(q, ids, { kind: 'message', title: `Thư mới: ${subject}`, body: `${user.full_name}: ${body ?? '(không có nội dung)'}`, by: user.id, school_id: school, ref: { message_id: mid } });
      return mid;
    });
    return this.detail(user, id);
  }

  /** Hộp thư đến (mọi vai trò trong trường): tin nhắn gửi cho mình, người gửi (mã người gửi để trả lời; thư của học sinh kèm lớp của em), đã đọc chưa,
   *  lớp và mã tham gia nếu tin nhắn kèm mã lớp */
  async inbox(user: UserRow) {
    if (!user.school_id) return [];
    return this.db.query(
      `SELECT m.id, m.subject, m.body, m.created_at, m.class_id, c.name AS class_name, c.join_code, c.join_open, u.full_name AS sender, u.role AS sender_role, r.read_at,
              m.sender_id, u.user_code AS sender_code,
              CASE WHEN u.role = 'student' THEN (SELECT string_agg(k.name, ', ' ORDER BY k.name) FROM app_class_members cm JOIN app_classes k ON k.id = cm.class_id AND k.is_active WHERE cm.user_id = u.id) END AS sender_classes
       FROM hk_message_recipients r JOIN hk_messages m ON m.id = r.message_id LEFT JOIN app_users u ON u.id = m.sender_id LEFT JOIN app_classes c ON c.id = m.class_id AND c.is_active
       WHERE r.user_id = $1 ORDER BY m.created_at DESC, m.id DESC LIMIT 300`, [user.id]);
  }

  /** Đọc một tin nhắn trong hộp thư đến: đánh dấu đã đọc (cả thông báo của tin nhắn đó) */
  async read(user: UserRow, id: number) {
    const hit = (await this.db.query<{ message_id: number }>('UPDATE hk_message_recipients SET read_at = COALESCE(read_at, now()) WHERE message_id = $1 AND user_id = $2 RETURNING message_id', [id, user.id]))[0];
    if (!hit) throw notFound('tin nhắn');
    await this.db.query("UPDATE app_notifications SET read_at = now() WHERE user_id = $1 AND read_at IS NULL AND kind = 'message' AND (ref->>'message_id')::int = $2", [user.id, id]);
    return { ok: true };
  }

  /** Thư đã gửi của giáo viên / học sinh, mới nhất trước, kèm số người nhận / đã đọc */
  async sent(user: UserRow) {
    this.school(user);
    return this.db.query(
      `SELECT m.id, m.subject, m.body, m.class_id, m.created_at,
              (SELECT count(*)::int FROM hk_message_recipients r WHERE r.message_id = m.id) AS recipients,
              (SELECT count(*)::int FROM hk_message_recipients r WHERE r.message_id = m.id AND r.read_at IS NOT NULL) AS read,
              (SELECT string_agg(u.full_name, ', ' ORDER BY CASE u.role WHEN 'school_admin' THEN 0 WHEN 'teacher' THEN 1 ELSE 2 END, u.full_name) FROM (SELECT u.full_name, u.role FROM hk_message_recipients r JOIN app_users u ON u.id = r.user_id WHERE r.message_id = m.id ORDER BY u.full_name LIMIT 4) u) AS names
       FROM hk_messages m
       WHERE m.sender_id = $1 ORDER BY m.created_at DESC, m.id DESC LIMIT 300`, [user.id]);
  }

  /** Một thư đã gửi: người nhận (tên, vai trò, mã, đã đọc) và lớp gửi kèm mã (nếu có) */
  async detail(user: UserRow, id: number) {
    this.school(user);
    const m = (await this.db.query<Record<string, any>>(
      `SELECT m.id, m.school_id, m.sender_id, m.subject, m.body, m.class_id, c.name AS class_name, c.join_code, m.created_at
       FROM hk_messages m LEFT JOIN app_classes c ON c.id = m.class_id AND c.is_active WHERE m.id = $1 AND m.sender_id = $2`, [id, user.id]))[0];
    if (!m) throw notFound('thư');
    const recipients = (await this.db.query<{ id: number; full_name: string; role: string; user_code: string | null; read_at: string | null }>(
      `SELECT u.id, u.full_name, u.role, u.user_code, r.read_at FROM hk_message_recipients r JOIN app_users u ON u.id = r.user_id WHERE r.message_id = $1
       ORDER BY CASE u.role WHEN 'school_admin' THEN 0 WHEN 'teacher' THEN 1 ELSE 2 END, u.full_name`, [id])).map((r) => ({ ...r, role_label: ROLE_LABEL[r.role] }));
    return { ...m, recipients };
  }
}
