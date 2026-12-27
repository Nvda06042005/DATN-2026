/**
 * Thư của giáo viên (16/11/2026, migration 070) – mục "Tin nhắn": giáo viên chọn người nhận trong danh sách cùng trường (quản trị viên trường,
 * giáo viên, học sinh; trường nào chỉ thấy người của trường đó), soạn tiêu đề và nội dung, có thể gửi kèm mã tham gia lớp (migration 071).
 * Mọi người nhận được thông báo ở chuông / mục Thông báo; hộp thư đến cho mọi vai trò trong trường.
 * 27/12/2026: bỏ đính kèm câu hỏi / bộ đề / hành trình cùng trang "Duyệt nội dung"; migration 115 bỏ hẳn phần đính kèm của thư cũ (thư và người nhận giữ nguyên).
 */
import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { notify } from '../classroom/notify';
import { DatabaseService, UserRow } from '../database/database.service';
import { notFound } from './access';

const ROLE_LABEL: Record<string, string> = { school_admin: 'Quản trị trường', teacher: 'Giáo viên', student: 'Học sinh' };
export interface MessageInput { recipient_ids?: unknown; subject?: unknown; body?: unknown; entity?: unknown; class_id?: unknown }

@Injectable()
export class MessageService {
  constructor(private readonly db: DatabaseService) {}

  private school(user: UserRow): number {
    if (user.role !== 'teacher') throw new ForbiddenException('Chức năng dành cho giáo viên');
    if (!user.school_id) throw new ForbiddenException('Tài khoản chưa được gán trường');
    return user.school_id;
  }

  /** Người nhận có thể chọn: quản trị viên trường, giáo viên, học sinh đang hoạt động của chính trường (trừ bản thân); học sinh kèm lớp */
  async recipients(user: UserRow, f: { role?: string; q?: string }) {
    const school = this.school(user);
    const params: unknown[] = [school, user.id];
    const where = ["u.school_id = $1", 'u.id <> $2', "u.role IN ('school_admin', 'teacher', 'student')", 'u.is_active = 1', 'u.deleted_at IS NULL'];
    if (f.role && ROLE_LABEL[f.role]) { params.push(f.role); where.push(`u.role = $${params.length}`); }
    const term = String(f.q ?? '').trim().toLowerCase();
    if (term) { params.push(`%${term.replace(/[\\%_]/g, (c) => `\\${c}`)}%`); where.push(`(lower(u.full_name) LIKE $${params.length} OR lower(coalesce(u.user_code, '')) LIKE $${params.length})`); }
    const rows = await this.db.query<{ id: number; full_name: string; role: string; user_code: string | null; classes: string | null }>(
      `SELECT u.id, u.full_name, u.role, u.user_code,
              (SELECT string_agg(c.name, ', ' ORDER BY c.name) FROM app_class_members m JOIN app_classes c ON c.id = m.class_id AND c.is_active WHERE m.user_id = u.id) AS classes
       FROM app_users u WHERE ${where.join(' AND ')}
       ORDER BY CASE u.role WHEN 'school_admin' THEN 0 WHEN 'teacher' THEN 1 ELSE 2 END, u.full_name LIMIT 500`, params);
    return rows.map((r) => ({ ...r, role_label: ROLE_LABEL[r.role] }));
  }

  /** Gửi thư: kiểm tra người nhận cùng trường, lưu thư, báo từng người nhận */
  async send(user: UserRow, input: MessageInput) {
    const school = this.school(user);
    // tab cũ (trước 27/12/2026) còn gửi kèm nội dung: báo rõ thay vì lặng lẽ bỏ phần đính kèm
    if (input.entity !== undefined && input.entity !== null && input.entity !== '') throw new BadRequestException('Tin nhắn không còn gửi kèm câu hỏi, bộ đề hay hành trình; hãy tải lại trang');
    const ids = [...new Set((Array.isArray(input.recipient_ids) ? input.recipient_ids : []).map(Number).filter((n) => Number.isInteger(n) && n > 0))];
    if (!ids.length) throw new BadRequestException('Hãy chọn ít nhất một người nhận');
    if (ids.length > 500) throw new BadRequestException('Mỗi thư gửi tối đa 500 người');
    const subject = String(input.subject ?? '').replace(/\s+/g, ' ').trim();
    if (!subject || subject.length > 150) throw new BadRequestException('Tiêu đề từ 1 đến 150 ký tự');
    const body = String(input.body ?? '').replace(/\r\n/g, '\n').trim() || null;
    if (body && body.length > 2000) throw new BadRequestException('Nội dung tối đa 2000 ký tự');
    const people = await this.db.query<{ id: number }>(
      "SELECT id FROM app_users WHERE id = ANY($1) AND school_id = $2 AND role IN ('school_admin', 'teacher', 'student') AND is_active = 1 AND deleted_at IS NULL AND id <> $3", [ids, school, user.id]);
    if (people.length !== ids.length) throw new BadRequestException('Có người nhận không thuộc trường của bạn hoặc tài khoản đã khóa');
    // gửi kèm mã tham gia lớp (migration 071): chỉ lớp giáo viên đang phụ trách
    const classId = input.class_id ? Number(input.class_id) : null;
    if (classId !== null && (!Number.isInteger(classId) || classId < 1)) throw new BadRequestException('Lớp gửi kèm mã không hợp lệ');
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

  /** Hộp thư đến (mọi vai trò trong trường): tin nhắn gửi cho mình, người gửi, đã đọc chưa, lớp và mã tham gia nếu tin nhắn kèm mã lớp */
  async inbox(user: UserRow) {
    if (!user.school_id) return [];
    return this.db.query(
      `SELECT m.id, m.subject, m.body, m.created_at, m.class_id, c.name AS class_name, c.join_code, c.join_open, u.full_name AS sender, u.role AS sender_role, r.read_at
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

  /** Thư đã gửi của giáo viên, mới nhất trước, kèm số người nhận / đã đọc */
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
