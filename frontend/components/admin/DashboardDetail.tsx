/**
 * Danh sách cụ thể sau số liệu của trang thống kê (18/11/2026, người dùng chọn "bấm số liệu để xem danh sách"): bấm một ô số liệu mở bảng
 * trường / người / lớp / người hoạt động kèm lần hoạt động cuối; bảng "Theo từng trường" thay bốn thẻ tóm tắt cũ của Thống kê hệ thống,
 * bảng "Theo từng lớp" thay bốn thẻ tóm tắt cũ của Thống kê trường (quản trị trường làm tương ứng quản trị tổng).
 * 27/12/2026: danh sách sau mục "Cần chú ý" của khung Chỉ số tổng quan theo khoảng ngày đã chọn – học sinh chưa học, học sinh điểm quiz tổng dưới 5,
 * trường chưa có học sinh học (quản trị tổng).
 * Dữ liệu: GET /api/analytics/details?kind=…[&from=…&to=…] (quản trị trường chỉ thấy trường mình).
 * 27/12/2026 (lần 10): trang tổng quan "Thống kê lớp" của giáo viên dùng cùng hộp với `classScope` – danh sách chỉ gồm học sinh của các lớp đang xem
 * (GET /api/analytics/classes/details?kind=…[&class_id=…]), bấm một em để xem hồ sơ.
 */
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { apiRequest } from '@/api/client';
import { Cell, DataTable, ErrorNote, NameCell, StatusChip, useLoad } from '@/components/admin/kit';
import { ROLE_TEXT, dateText } from '@/components/admin/AccountSheet';
import type { Session } from '@/components/auth';
import { Card, Sheet, Spinner, Txt } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import { fmt } from '@/lib/format';
import type { AuthRole } from '@/types/api';

export type DetailKind = 'schools' | 'students' | 'teachers' | 'classes' | 'active_today' | 'active_7' | 'active_30' | 'idle_students' | 'low_score' | 'idle_schools';
/** Danh sách tính theo khoảng ngày đã chọn (mục "Cần chú ý"); các danh sách khác là số liệu hiện tại */
const RANGED: DetailKind[] = ['idle_students', 'low_score', 'idle_schools'];
export interface DetailRow {
  id: number; name?: string; full_name?: string; user_code?: string | null; role?: AuthRole; school_name?: string | null; school_code?: string; city?: string | null; is_active?: boolean;
  teachers?: number | string; students?: number; active_7?: number; active_30?: number; lessons_30?: number; ai_30?: number; last_activity?: string | null; last_login_at?: string | null;
  classes?: string; grade?: number | null; school_year?: string; events?: number; score?: number; quizzes?: number;
}
export const dashboardDetails = (token: string, kind: DetailKind, p?: { from: string; to: string }) =>
  apiRequest<DetailRow[]>(`/api/analytics/details?kind=${kind}${p ? `&from=${p.from}&to=${p.to}` : ''}`, { token });
/** Danh sách học sinh sau số liệu của trang "Thống kê lớp" (giáo viên): chỉ các lớp đang phụ trách, hoặc một lớp */
export type ClassDetailKind = 'students' | 'active_today' | 'active_7' | 'idle_students' | 'low_score';
export const classDetails = (token: string, kind: ClassDetailKind, p?: { from: string; to: string }, classId?: number | null) =>
  apiRequest<DetailRow[]>(`/api/analytics/classes/details?kind=${kind}${p ? `&from=${p.from}&to=${p.to}` : ''}${classId ? `&class_id=${classId}` : ''}`, { token });
const CLASS_KINDS: DetailKind[] = ['students', 'active_today', 'active_7', 'idle_students', 'low_score'];
/** 2026-12-26 → 26/12/2026 */
const dmy = (day: string) => `${day.slice(8, 10)}/${day.slice(5, 7)}/${day.slice(0, 4)}`;
/** Khoảng ngày ghi gọn: cùng năm thì "27/11 – 26/12/2026", khác năm thì ghi đủ hai năm */
export const spanText = (from: string, to: string) => (from.slice(0, 4) === to.slice(0, 4) ? `${dmy(from).slice(0, 5)} – ${dmy(to)}` : `${dmy(from)} – ${dmy(to)}`);
/** Điểm có một chữ số thập phân, dấu phẩy: 4 → "4,0" */
const dec = (n: number) => n.toFixed(1).replace('.', ',');
/** Danh sách đã tải (kết quả `useLoad`) */
export interface LoadedRows { data: DetailRow[] | null; error: string | null; loading: boolean }

export const DETAIL_TITLE: Record<DetailKind, string> = {
  schools: 'Các trường', students: 'Học sinh', teachers: 'Giáo viên', classes: 'Lớp đang hoạt động',
  active_today: 'Người hoạt động hôm nay', active_7: 'Người hoạt động 7 ngày qua', active_30: 'Người hoạt động 30 ngày qua',
  idle_students: 'Học sinh chưa học', low_score: 'Học sinh điểm quiz tổng dưới 5', idle_schools: 'Trường chưa có học sinh học',
};
/** Tên hộp trên trang "Thống kê lớp": chỉ có học sinh */
const CLASS_TITLE: Partial<Record<DetailKind, string>> = { active_today: 'Học sinh học hôm nay', active_7: 'Học sinh học 7 ngày qua' };
/** Phạm vi của trang "Thống kê lớp": một lớp (classId) hoặc mọi lớp đang phụ trách (null); label ghi lên hộp, vd. "Lớp 7A1" */
export interface ClassScope { classId: number | null; label: string }

const when = (iso: string | null | undefined) => (iso ? dateText(iso) : 'Chưa có');

/** Bảng theo từng trường (giáo viên, học sinh, người hoạt động, bài học, câu hỏi học sinh gửi Trợ lý học tập) */
export function SchoolsTable({ rows, compact = false, empty = 'Chưa có trường nào.' }: { rows: DetailRow[]; compact?: boolean; empty?: string }) {
  const { c } = useTheme();
  return <DataTable paginate={!compact} rows={rows} rowKey={(r) => r.id} empty={empty}
    columns={[
      { key: 'name', label: 'Trường', flex: 2, render: (r) => <NameCell main={r.name ?? ''} sub={[r.school_code, r.city].filter(Boolean).join(' · ')} /> },
      { key: 'status', label: 'Trạng thái', render: (r) => <StatusChip kind={r.is_active ? 'on' : 'off'} text={r.is_active ? 'Hoạt động' : 'Vô hiệu hóa'} /> },
      { key: 'teachers', label: 'Giáo viên', flex: 0.7, render: (r) => <Txt size={14}>{fmt(Number(r.teachers ?? 0))}</Txt> },
      { key: 'students', label: 'Học sinh', flex: 0.7, render: (r) => <Txt size={14}>{fmt(r.students ?? 0)}</Txt> },
      { key: 'active', label: 'Hoạt động 7 / 30 ngày', render: (r) => <Txt size={14}>{fmt(r.active_7 ?? 0)} / {fmt(r.active_30 ?? 0)} người</Txt> },
      { key: 'lessons', label: 'Bài học 30 ngày', flex: 0.8, render: (r) => <Txt size={14}>{fmt(r.lessons_30 ?? 0)}</Txt> },
      { key: 'ai', label: 'Câu hỏi Trợ lý học tập 30 ngày', render: (r) => <Txt size={14}>{fmt(r.ai_30 ?? 0)}</Txt> },
      { key: 'last', label: 'Hoạt động gần nhất', render: (r) => <Txt size={13} color={c.muc2}>{when(r.last_activity)}</Txt> },
    ]} />;
}

/** Bảng theo từng lớp (sĩ số, giáo viên phụ trách, học sinh hoạt động, bài học, câu hỏi học sinh gửi Trợ lý học tập) */
export function ClassesTable({ rows, root = false }: { rows: DetailRow[]; root?: boolean }) {
  const { c } = useTheme();
  return <DataTable rows={rows} rowKey={(r) => r.id} empty="Chưa có lớp nào đang hoạt động."
    columns={[
      { key: 'name', label: 'Lớp', flex: 1.1, render: (r) => <NameCell main={r.name ?? ''} sub={`Khối ${r.grade ?? '?'} · ${r.school_year ?? ''}`} /> },
      ...(root ? [{ key: 'school', label: 'Trường', flex: 1.4, render: (r: DetailRow) => <Txt size={14}>{r.school_name ?? '—'}</Txt> }] : []),
      { key: 'students', label: 'Sĩ số', flex: 0.6, render: (r) => <Txt size={14}>{fmt(r.students ?? 0)}</Txt> },
      { key: 'teachers', label: 'Giáo viên phụ trách', flex: 1.3, render: (r) => <Txt size={13} color={r.teachers ? c.muc : c.muc3}>{String(r.teachers || 'Chưa phân công')}</Txt> },
      { key: 'active', label: 'Học sinh hoạt động 7 / 30 ngày', render: (r) => <Txt size={14}>{fmt(r.active_7 ?? 0)} / {fmt(r.active_30 ?? 0)}</Txt> },
      { key: 'lessons', label: 'Bài học 30 ngày', flex: 0.8, render: (r) => <Txt size={14}>{fmt(r.lessons_30 ?? 0)}</Txt> },
      { key: 'ai', label: 'Câu hỏi Trợ lý học tập 30 ngày', render: (r) => <Txt size={14}>{fmt(r.ai_30 ?? 0)}</Txt> },
      { key: 'last', label: 'Hoạt động gần nhất', render: (r) => <Txt size={13} color={c.muc2}>{when(r.last_activity)}</Txt> },
    ]} />;
}

/**
 * Hộp danh sách cụ thể sau một số liệu. `classScope` (trang "Thống kê lớp" của giáo viên): chỉ học sinh của các lớp đang xem, cột Lớp cho mọi danh sách;
 * `onPerson`: bấm một dòng để mở hồ sơ; `children`: hộp con (hồ sơ học sinh) mở chồng lên hộp này.
 */
export function DashboardDetailSheet({ session, kind, period, onClose, classScope, onPerson, children }: {
  session: Session; kind: DetailKind; period?: { from: string; to: string }; onClose: () => void; classScope?: ClassScope; onPerson?: (id: number) => void; children?: ReactNode;
}) {
  const { c } = useTheme();
  // danh sách của mục "Cần chú ý" lấy đúng khoảng ngày của khung Chỉ số tổng quan
  const p = RANGED.includes(kind) ? period : undefined;
  const scoped = !!classScope && CLASS_KINDS.includes(kind);
  const classId = classScope?.classId ?? null;
  const list = useLoad(() => (scoped ? classDetails(session.token, kind as ClassDetailKind, p, classId) : dashboardDetails(session.token, kind, p)),
    [session.token, kind, p?.from, p?.to, scoped, classId], session.expired);
  const rows = list.data ?? [];
  const root = session.user.role === 'root_admin' && !scoped;
  const pupils = scoped || kind === 'idle_students' || kind === 'low_score';
  const people = kind === 'students' || kind === 'teachers' || kind.startsWith('active') || pupils;
  const unit = kind === 'schools' || kind === 'idle_schools' ? 'trường' : kind === 'classes' ? 'lớp' : pupils ? 'học sinh' : 'người';
  const where = scoped && classScope ? ` · ${classScope.label}` : '';
  const subtitle = list.data ? `${fmt(rows.length)} ${unit}${where}${p ? ` · ${spanText(p.from, p.to)}` : ''}${rows.length >= 1000 ? ' (hiện 1.000 dòng đầu)' : ''}` : undefined;
  const empty = kind === 'idle_students' ? 'Học sinh nào cũng có học trong khoảng này.' : kind === 'low_score' ? 'Không em nào điểm quiz tổng dưới 5 trong khoảng này.'
    : scoped && kind === 'active_today' ? 'Hôm nay chưa có em nào học.' : scoped && kind === 'active_7' ? 'Chưa có em nào học trong 7 ngày qua.'
    : scoped ? 'Chưa có học sinh.' : kind.startsWith('active') ? 'Chưa có ai hoạt động trong khoảng này.' : 'Chưa có ai.';
  const title = (scoped ? CLASS_TITLE[kind] : undefined) ?? DETAIL_TITLE[kind];
  return <Sheet open onClose={onClose} wide title={title} subtitle={subtitle}>
    <ErrorNote message={list.error} />
    {list.loading && !list.data ? <Spinner label="Đang tải danh sách…" /> : null}
    {list.data ? (kind === 'schools' || kind === 'idle_schools' ? <SchoolsTable rows={rows} empty={kind === 'idle_schools' ? 'Trường nào cũng có học sinh học trong khoảng này.' : undefined} />
      : kind === 'classes' ? <ClassesTable rows={rows} root={root} />
      : people ? <DataTable rows={rows} rowKey={(r) => r.id} empty={empty} onRowPress={onPerson ? (r) => onPerson(r.id) : undefined}
        columns={[
          { key: 'name', label: 'Họ và tên', flex: 1.6, render: (r) => <NameCell main={r.full_name ?? ''} sub={r.user_code ?? undefined} /> },
          ...(kind.startsWith('active') && !scoped ? [{ key: 'role', label: 'Vai trò', render: (r: DetailRow) => <Txt size={13}>{r.role ? ROLE_TEXT[r.role] : '—'}</Txt> }] : []),
          ...(root ? [{ key: 'school', label: 'Trường', flex: 1.4, render: (r: DetailRow) => <Txt size={14}>{r.school_name ?? '—'}</Txt> }] : []),
          ...(kind === 'students' || kind === 'teachers' || pupils ? [{ key: 'classes', label: 'Lớp', render: (r: DetailRow) => <Txt size={13} color={r.classes ? c.muc : c.muc3}>{r.classes || 'Chưa vào lớp'}</Txt> }] : []),
          ...(kind === 'low_score' ? [
            { key: 'score', label: 'Điểm quiz tổng', flex: 0.8, render: (r: DetailRow) => <Txt size={14} f="semibold">{r.score == null ? '—' : `${dec(r.score)} / 10`}</Txt> },
            { key: 'quizzes', label: 'Chặng đã làm', flex: 0.7, render: (r: DetailRow) => <Txt size={14}>{fmt(r.quizzes ?? 0)} chặng</Txt> },
          ] : []),
          ...(kind.startsWith('active') ? [{ key: 'events', label: 'Số lượt', flex: 0.6, render: (r: DetailRow) => <Txt size={14}>{fmt(r.events ?? 0)}</Txt> }] : []),
          { key: 'last', label: 'Hoạt động gần nhất', render: (r) => <Cell main={when(r.last_activity)} sub={r.last_login_at ? `Đăng nhập: ${dateText(r.last_login_at)}` : undefined} /> },
        ]} />
      : null) : null}
    {list.data && onPerson && rows.length ? <Txt size={11} color={c.muc3}>Bấm tên một em để xem hồ sơ học tập.</Txt> : null}
    {children}
  </Sheet>;
}

/**
 * Thẻ "Theo từng lớp" ở cuối Thống kê trường (thay bốn thẻ tóm tắt, 18/11/2026). Danh sách do trang tải (11/12/2026): trang chờ có danh sách
 * rồi mới vẽ, vì bảng về sau làm hàng biểu đồ phía trên co lại.
 */
export function ClassesCard({ list }: { list: LoadedRows }) {
  const { c } = useTheme();
  return <Card flat pad={12} style={{ borderRadius: 12, gap: 8 }} testID="dashboard-classes">
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
      <Txt f="bold" size={14} accessibilityRole="header">Theo từng lớp</Txt>
      <Txt size={11} color={c.muc3}>Hoạt động tính theo học sinh của lớp có thao tác học, thi, hỏi Trợ lý học tập</Txt>
    </View>
    <ErrorNote message={list.error} />
    {list.loading && !list.data ? <Spinner label="Đang tải…" /> : null}
    {list.data ? <ClassesTable rows={list.data} /> : null}
  </Card>;
}

/** Thẻ "Theo từng trường" ở cuối Thống kê hệ thống (thay bốn thẻ tóm tắt). Danh sách do trang tải, như `ClassesCard` (11/12/2026). */
export function SchoolsCard({ list }: { list: LoadedRows }) {
  const { c } = useTheme();
  return <Card flat pad={12} style={{ borderRadius: 12, gap: 8 }} testID="dashboard-schools">
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
      <Txt f="bold" size={14} accessibilityRole="header">Theo từng trường</Txt>
      <Txt size={11} color={c.muc3}>Hoạt động tính theo người có thao tác học, thi, hỏi Trợ lý học tập</Txt>
    </View>
    <ErrorNote message={list.error} />
    {list.loading && !list.data ? <Spinner label="Đang tải…" /> : null}
    {list.data ? <SchoolsTable rows={list.data} /> : null}
  </Card>;
}
