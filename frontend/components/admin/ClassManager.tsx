/**
 * Lớp học của giáo viên: các lớp quản trị trường phân công (sĩ số, mã tham gia), mã tham gia và đóng/mở tham gia, đơn đổi giáo viên; trong lớp chỉ còn
 * học sinh. 16/11/2026: theo yêu cầu đã bỏ các mục Đội, Luật lớp, Trận đánh, Thưởng/phạt, Bài tập, Tiến độ, Thông báo và việc giáo viên tự thêm / nhập học sinh
 * (quản trị trường xếp lớp, học sinh vào bằng mã); chưa được phân công thì trang trống.
 * 27/12/2026 (lần 11, người dùng: "Hình ảnh 1 cần làm lại đi nè"): trang lớp làm lại – thẻ mã tham gia gọn có nút Sao chép mã và Cập nhật mã (mã theo quy ước
 * DongA + lớp + giáo viên + HK + năm học từ 19/11/2026, nên bỏ nút đổi sang mã ngẫu nhiên), học sinh theo việc học 30 ngày qua như Thống kê lớp
 * (ClassStudents: bốn ô, nút lọc Chưa học / Dưới 5 điểm, hồ sơ, Gửi nhận xét, xóa khỏi lớp) và nút "Xem Thống kê lớp" mở Thống kê lớp với đúng lớp này.
 */
import React, { useState } from 'react';
import { Image, Platform, View } from 'react-native';
import { Archive, ArrowLeft, Check, Copy, RefreshCw, RotateCcw, Trash2, UserPlus } from 'lucide-react-native';
import * as api from '@/api/classroomApi';
import { ClassStudents } from '@/components/admin/ClassPeople';
import { ErrorNote, Page, PageHeader, StatusChip, useAction, useLoad } from '@/components/admin/kit';
import type { Session } from '@/components/auth';
import { Btn, Card, Chip, ConfirmSheet, Spinner, ToggleRow, Txt, useToast } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import { copyText } from '@/lib/clipboard';
import type { ClassDetail, ClassRow } from '@/types/classroom';
import { TeacherChangeForm } from './ClassTeacherChange';

const ClassView: React.FC<{ session: Session; id: number; onBack: () => void; onChanged: () => void; onStats?: (id: number) => void }> = ({ session, id, onBack, onChanged, onStats }) => {
  const { c } = useTheme();
  const toast = useToast();
  const { token } = session;
  const detail = useLoad(() => api.classDetail(token, id), [token, id], session.expired);
  const { busy, run } = useAction(session.expired);
  const [code, setCode] = useState(false);
  const [copied, setCopied] = useState(false);
  const [archive, setArchive] = useState(false);
  const [remove, setRemove] = useState(false);
  const [teacherChange, setTeacherChange] = useState(false);
  const cls = detail.data;
  const apply = (next: ClassDetail) => { detail.setData(next); onChanged(); };
  const refresh = () => { detail.reload(); onChanged(); };
  const long = (cls?.join_code?.length ?? 0) > 8;
  const teachers = cls ? cls.teachers.map((t) => t.full_name).join(', ') : '';
  const copy = async () => {
    if (!cls?.join_code) return;
    const ok = await copyText(cls.join_code);
    setCopied(ok);
    toast(ok ? 'Đã sao chép mã tham gia lớp' : 'Không sao chép tự động được, hãy chọn mã và chép thủ công.');
  };
  // mã theo quy ước: chỉ đổi khi sang học kỳ mới hoặc đổi giáo viên phụ trách; mã vẫn đúng thì báo không đổi
  const updateCode = async () => {
    const before = cls?.join_code;
    const next = await run(() => api.regenerateCode(token, id));
    setCode(false);
    if (!next) return;
    apply(next);
    setCopied(false);
    toast(next.join_code === before ? 'Mã đã đúng quy ước nên giữ nguyên.' : 'Đã cập nhật mã tham gia lớp');
  };
  return (
    <Page>
      <Btn icon={ArrowLeft} title="Danh sách lớp" tone="giay" size="sm" onPress={onBack} />
      <ErrorNote message={detail.error} />
      {teacherChange ? <TeacherChangeForm session={session} classId={id} onClose={() => setTeacherChange(false)} /> : null}
      {detail.loading && !cls ? <Spinner /> : null}
      {cls ? (
        <>
          <PageHeader title={`Lớp ${cls.name}`} subtitle={`Khối ${cls.grade ?? '?'} · Năm học ${cls.school_year}${teachers ? ` · Giáo viên phụ trách: ${teachers}` : ''}`}
            actions={<>
              <Btn title="Đề nghị đổi giáo viên" tone="giay" size="sm" testID="teacher-change-open" disabled={!cls.is_active || cls.year_status === 'ended'} onPress={() => setTeacherChange(true)} />
              {cls.own ? <Btn icon={cls.is_active ? Archive : RotateCcw} title={cls.is_active ? 'Lưu trữ' : 'Khôi phục'} tone="giay" size="sm" onPress={() => setArchive(true)} /> : null}
              {cls.own ? <Btn icon={Trash2} title="Xóa lớp" tone="giay" size="sm" onPress={() => setRemove(true)} /> : null}
            </>} />
          {cls.cover_url ? <Image source={{ uri: cls.cover_url }} accessibilityLabel={`Ảnh bìa lớp ${cls.name}`} resizeMode="cover" style={{ width: '100%', height: 120, borderRadius: 8, backgroundColor: c.dichNhat }} /> : null}
          {cls.description ? <Txt size={14} color={c.muc2}>{cls.description}</Txt> : null}
          {!cls.is_active ? <StatusChip kind="warn" text="Lớp đã lưu trữ: chỉ xem, không thêm hay xóa học sinh" /> : null}
          <Card flat pad={14} style={{ gap: 10 }} testID="class-code-card">
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <View style={{ flexGrow: 1, flexBasis: 280, minWidth: 0, gap: 2 }}>
                <Txt size={12} f="semibold" color={c.muc2}>Mã tham gia lớp</Txt>
                <Txt f="bold" size={long ? 20 : 28} selectable style={{ letterSpacing: long ? 0.5 : 6 }} testID="class-code">{cls.join_code}</Txt>
                <Txt size={12} color={c.muc3}>Gửi mã cho học sinh qua Tin nhắn; học sinh mở mục Khóa học, chọn lớp rồi nhập mã.</Txt>
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {Platform.OS === 'web' ? <Btn icon={copied ? Check : Copy} title={copied ? 'Đã sao chép' : 'Sao chép mã'} tone="son" size="sm" onPress={copy} testID="class-code-copy" /> : null}
                <Btn icon={RefreshCw} title="Cập nhật mã" tone="giay" size="sm" onPress={() => setCode(true)} disabled={!cls.is_active} testID="class-code-update" />
              </View>
            </View>
            <ToggleRow icon={UserPlus} label="Cho học sinh tự tham gia bằng mã" desc={cls.join_open ? 'Đang mở: học sinh nhập đúng mã là vào lớp' : 'Đang đóng: học sinh không vào lớp bằng mã được'} checked={cls.join_open}
              onChange={async (open) => { const next = await run(() => api.setJoinOpen(token, id, open), open ? 'Đã mở tham gia' : 'Đã đóng tham gia'); if (next) apply(next); }} />
          </Card>
          <ClassStudents session={session} cls={cls} onChanged={refresh} onStats={onStats && cls.is_active ? () => onStats(cls.id) : undefined} />
        </>
      ) : null}
      <ConfirmSheet open={code} title="Cập nhật mã tham gia?" message="Mã tham gia lớp theo quy ước DongA + lớp + giáo viên phụ trách + học kỳ + năm học. Cập nhật khi sang học kỳ mới hoặc đổi giáo viên: nếu mã đổi, mã cũ không còn dùng được. Học sinh đã trong lớp không bị ảnh hưởng." confirmLabel="Cập nhật mã" busy={busy} onCancel={() => setCode(false)}
        onConfirm={updateCode} />
      <ConfirmSheet open={archive} title={cls?.is_active ? 'Lưu trữ lớp?' : 'Khôi phục lớp?'} message={cls?.is_active ? 'Lớp lưu trữ chỉ để xem: không thêm học sinh, không giao bài, học sinh không vào lớp bằng mã.' : 'Lớp sẽ hoạt động trở lại.'} confirmLabel={cls?.is_active ? 'Lưu trữ' : 'Khôi phục'} tone="dong" busy={busy} onCancel={() => setArchive(false)}
        onConfirm={async () => { const next = await run(() => api.archiveClass(token, id, !cls?.is_active), cls?.is_active ? 'Đã lưu trữ lớp' : 'Đã khôi phục lớp'); setArchive(false); if (next) apply(next); }} />
      <ConfirmSheet open={remove} title="Xóa lớp?" message="Chỉ xóa được lớp do bạn tạo và chưa có dữ liệu học (hành trình, bài tập, thưởng/phạt). Nếu đã có dữ liệu, hãy lưu trữ lớp." confirmLabel="Xóa lớp" busy={busy} onCancel={() => setRemove(false)}
        onConfirm={async () => { const ok = await run(async () => { await api.deleteClass(token, id); return true; }, 'Đã xóa lớp'); setRemove(false); if (ok) { onChanged(); onBack(); } }} />
    </Page>
  );
};

const ClassCard: React.FC<{ row: ClassRow; onPress: () => void }> = ({ row, onPress }) => {
  const { c } = useTheme();
  return (
    <Card flat pad={0} style={{ flexGrow: 1, flexBasis: 300, minWidth: 260, overflow: 'hidden' }}>
      <View style={{ padding: 14, gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <Txt f="displayHeavy" size={22} style={{ flex: 1 }}>{row.name}</Txt>
          <Chip text={`Khối ${row.grade ?? '?'}`} bg={c.thuyNhat} fg={c.thuyChu} />
          {!row.is_active ? <Chip text="Đã lưu trữ" bg={c.vangNhat} fg={c.vangChu} /> : null}
        </View>
        <Txt size={13} color={c.muc2}>{row.school_year} · {row.students} học sinh</Txt>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
          <Txt size={12} color={c.muc3}>Mã lớp</Txt>
          <Txt f="bold" size={(row.join_code?.length ?? 0) > 8 ? 14 : 20} style={{ letterSpacing: (row.join_code?.length ?? 0) > 8 ? 0 : 4 }}>{row.join_code}</Txt>
          {!row.join_open ? <Chip text="Đóng tham gia" bg={c.sonNhat} fg={c.sonChu} /> : null}
        </View>
        {row.pending_leaves ? <StatusChip kind="warn" text={`${row.pending_leaves} xin rời lớp`} /> : null}
        <Btn title="Xem lớp" tone="son" size="sm" onPress={onPress} testID={`class-open-${row.id}`} />
      </View>
    </Card>
  );
};

export const ClassManager: React.FC<{ session: Session; onStats?: (id: number) => void }> = ({ session, onStats }) => {
  const list = useLoad(() => api.teacherClasses(session.token), [session.token], session.expired);
  const [open, setOpen] = useState<number | null>(null);
  if (open !== null) return <ClassView session={session} id={open} onBack={() => setOpen(null)} onChanged={list.reload} onStats={onStats} />;
  return (
    <Page>
      {/* 16/11/2026: lớp do quản trị trường tạo và phân công (một lớp một giáo viên); giáo viên không tự tạo lớp */}
      <PageHeader title={`Xin chào, ${session.user.nickname || session.user.full_name}`} subtitle={list.data && !list.data.length ? 'Chưa có lớp nào được phân công.' : 'Các lớp quản trị trường phân công cho bạn và mã tham gia để học sinh vào lớp.'} />
      <ErrorNote message={list.error} />
      {list.loading && !list.data ? <Spinner /> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
        {(list.data ?? []).map((row) => <ClassCard key={row.id} row={row} onPress={() => setOpen(row.id)} />)}
      </View>
    </Page>
  );
};
