import { useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Pressable, View, useWindowDimensions } from 'react-native';
import { CircleCheck, ClipboardCheck, Info, Minus, Route, TriangleAlert } from 'lucide-react-native';
import { spanText, type DetailKind } from '@/components/admin/DashboardDetail';
import { useSizeBeforePaint } from '@/components/admin/kit';
import { Card, Txt } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import { fmt } from '@/lib/format';
import type { PeriodSummary } from '@/types/analytics';
import type { IconType } from '@/types/game';

/** Số có một chữ số thập phân, dấu phẩy như điểm ở trường: 2.4 → "2,4", 8 → "8,0" */
const dec = (n: number) => n.toFixed(1).replace('.', ',');
/** Mốc điểm của mức Tốt / Khá / Đạt (như máy chủ: Điều 9 Thông tư 22/2021/TT-BGDĐT), chỉ để ghi lên khung */
const LEVEL_MARKS = '8,0 / 6,5 / 5,0';
/** "Thông tư 22" không bị ngắt giữa chừng khi chú thích xuống dòng (dấu cách không ngắt) */
const TT22 = 'Thông\u00a0tư\u00a022';

/**
 * Cỡ chữ và khoảng cách theo chỗ cao (px) của phần dưới tiêu đề khung, đo trước lần vẽ đầu. Mọi dòng một hàng, nên chiều cao biết trước:
 * gọn – hai ô (105 px) và ba dòng "Cần chú ý" không có tiêu đề (70 px), cần 183 px; vừa – thêm tiêu đề "Cần chú ý", chữ to hơn, cần 234 px;
 * lớn – chữ lớn, mỗi ô thêm một câu giải thích tối đa hai dòng, cần 334 px.
 */
const ROOMY_AREA = 238;
const BIG_AREA = 340;
type Size = 'compact' | 'roomy' | 'big';
const SIZE: Record<Size, {
  pad: number; padX: number; gap: number; icon: number; glyph: number; label: number; value: number; bar: number; line: number; note: number;
  row: number; rowText: number; rowIcon: number; rowGap: number; title: number;
}> = {
  compact: { pad: 6, padX: 10, gap: 3, icon: 18, glyph: 12, label: 12, value: 20, bar: 6, line: 11, note: 11, row: 22, rowText: 12, rowIcon: 14, rowGap: 2, title: 0 },
  roomy: { pad: 8, padX: 10, gap: 4, icon: 20, glyph: 12, label: 13, value: 22, bar: 6, line: 12, note: 11, row: 26, rowText: 12, rowIcon: 15, rowGap: 4, title: 12 },
  big: { pad: 12, padX: 14, gap: 6, icon: 26, glyph: 15, label: 14, value: 32, bar: 8, line: 13, note: 12, row: 30, rowText: 14, rowIcon: 17, rowGap: 6, title: 14 },
};

/**
 * Một ô: nhãn, số chính (kèm đơn vị), thanh tỉ lệ của số chính trên mức tối đa, hai dòng chia nhóm học sinh, câu giải thích khi còn chỗ.
 * Thanh chỉ để nhìn nhanh (số đã ghi bằng chữ), chữ luôn màu chữ, không dùng màu của thanh.
 */
function Tile({ testID, icon: Icon, color, background, label, value, unit, ratio, lines, caption, size }: {
  testID: string; icon: IconType; color: string; background: string; label: string; value: string; unit: string; ratio: number | null;
  lines: [ReactNode, ReactNode]; caption: string | null; size: Size;
}) {
  const { c } = useTheme();
  const z = SIZE[size];
  const share = ratio == null || !Number.isFinite(ratio) ? 0 : Math.min(1, Math.max(0, ratio));
  return <View testID={testID} style={{ flex: 1, minWidth: 0, borderWidth: 1, borderColor: c.adminLine, borderRadius: 10, paddingVertical: z.pad, paddingHorizontal: z.padX, gap: z.gap, justifyContent: 'center' }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={{ width: z.icon, height: z.icon, borderRadius: z.icon / 3.5, backgroundColor: background, alignItems: 'center', justifyContent: 'center' }}><Icon size={z.glyph} color={color} /></View>
      <Txt size={z.label} f="semibold" color={c.muc2} numberOfLines={1} style={{ flexShrink: 1 }}>{label}</Txt>
    </View>
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 5 }}>
      {/* dòng cao 1,3 lần cỡ chữ: chữ số đậm cỡ 32 cần 41 px, dòng mặc định 39 px cắt mất mép chữ */}
      <Txt testID={`${testID}-value`} size={z.value} f="displayHeavy" color={c.muc} numberOfLines={1} style={{ flexShrink: 0, lineHeight: Math.round(z.value * 1.3) }}>{value}</Txt>
      <Txt size={z.label} color={c.muc3} numberOfLines={1} style={{ flexShrink: 1 }}>{unit}</Txt>
    </View>
    <View testID={`${testID}-bar`} aria-hidden style={{ height: z.bar, borderRadius: z.bar / 2, backgroundColor: background, overflow: 'hidden' }}>
      <View style={{ width: `${Math.round(share * 1000) / 10}%`, height: '100%', borderRadius: z.bar / 2, backgroundColor: color }} />
    </View>
    <View>{lines.map((line, i) => <Txt key={i} testID={`${testID}-line${i + 1}`} size={z.line} color={c.muc2} numberOfLines={1}>{line}</Txt>)}</View>
    {caption ? <Txt testID={`${testID}-caption`} size={z.note} color={c.muc3} numberOfLines={2}>{caption}</Txt> : null}
  </View>;
}

type Tone = 'warn' | 'ok' | 'info' | 'none';
interface NoteData { key: string; tone: Tone; text: ReactNode; label: string; action?: string; kind?: DetailKind }

/** Một dòng "Cần chú ý": biểu tượng và chữ đi cùng (không chỉ dựa vào màu), nút mở danh sách tên khi có người cần nhắc */
function Note({ testID, note, size, touch, onDetail }: { testID: string; note: NoteData; size: Size; touch: boolean; onDetail?: (kind: DetailKind) => void }) {
  const { c } = useTheme();
  const z = SIZE[size];
  const [Icon, color] = note.tone === 'warn' ? [TriangleAlert, c.vangChu] : note.tone === 'ok' ? [CircleCheck, c.mocChu] : note.tone === 'info' ? [Info, c.thongChu] : [Minus, c.muc3];
  const open = note.action && note.kind && onDetail ? () => onDetail(note.kind!) : null;
  return <View testID={testID} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: touch ? 44 : z.row }}>
    <Icon size={z.rowIcon} color={color} />
    <Txt testID={`${testID}-text`} size={z.rowText} color={c.muc} numberOfLines={touch ? undefined : 1} style={{ flex: 1, minWidth: 0 }}>{note.text}</Txt>
    {open ? <Pressable testID={`${testID}-open`} accessibilityRole="button" accessibilityLabel={`${note.action}: ${note.label}`} onPress={open}
      style={({ pressed }) => ({ height: touch ? 44 : z.row, paddingHorizontal: touch ? 12 : 8, borderRadius: 6, borderWidth: 1, borderColor: pressed ? c.son : c.adminLine, backgroundColor: pressed ? c.sonNhat : 'transparent', alignItems: 'center', justifyContent: 'center' })}>
      <Txt size={z.rowText - 1} f="semibold" color={c.son} numberOfLines={1}>{note.action}</Txt>
    </Pressable> : null}
  </View>;
}

/**
 * Khung "Chỉ số tổng quan" của Thống kê hệ thống và Thống kê trường. 27/12/2026 làm lại lần hai: bốn ô có so sánh của 26/12 người dùng thấy "vẫn chưa có ý nghĩa",
 * người dùng chọn "Học tốt không, ai cần nhắc". Trong khoảng ngày đã chọn:
 * - ô "Tiến độ Hành trình": số chặng trung bình mỗi học sinh đã hoàn thành trên số chặng đã công bố (tính tới ngày cuối của khoảng), số em xong Phần 1, số em xong mọi chặng;
 * - ô "Điểm quiz tổng": điểm trung bình thang 10 của các em có làm, số em ở mức Tốt / Khá / Đạt / Chưa đạt theo mốc điểm 8,0 / 6,5 / 5,0 của Thông tư 22;
 * - "Cần chú ý": học sinh chưa học trong khoảng (quản trị tổng: trường chưa có học sinh học), học sinh điểm quiz tổng dưới 5 – có nút mở danh sách tên;
 *   câu hỏi gửi Trợ lý học tập chưa trả lời được. Không có ai cần nhắc thì dòng ghi điều đó, nên luôn đủ ba dòng và khung không đổi chiều cao theo số liệu.
 * Cửa sổ thấp (1366×657, 1280×680): đo chỗ trước lần vẽ đầu, dùng cỡ gọn, chữ không tràn ra ngoài khung. Đang tải lại thì giữ số cũ, mờ đi.
 */
export function DashboardSummary({ id, data, loading, wide, onDetail, noStudents = 'Trường chưa có học sinh' }: {
  id: string; data: PeriodSummary | null; loading: boolean; wide: boolean; onDetail?: (kind: DetailKind) => void;
  /** Dòng đầu của "Cần chú ý" khi không có học sinh (trang "Thống kê lớp": "Lớp chưa có học sinh") */
  noStudents?: string;
}) {
  const { c } = useTheme();
  const { width, height } = useWindowDimensions();
  const box = useRef<ComponentRef<typeof View> | null>(null);
  const [area, setArea] = useState(0);
  useSizeBeforePaint(box, (_w, h) => setArea(h), [wide, width, height, data != null]);
  // xếp chồng (điện thoại, cửa sổ hẹp): khung cao theo nội dung, luôn có câu giải thích; nút cao 44 px cho ngón tay
  const size: Size = !wide ? 'roomy' : area >= BIG_AREA ? 'big' : area >= ROOMY_AREA ? 'roomy' : 'compact';
  const captions = size === 'big' || !wide;
  const touch = !wide;
  const stackTiles = !wide && width < 560;
  const z = SIZE[size];
  const s = data;
  const bold = (text: string) => <Txt size={z.line} f="bold" color={c.muc}>{text}</Txt>;
  const strong = (text: string) => <Txt size={z.rowText} f="bold" color={c.muc}>{text}</Txt>;
  const root = !!s && s.schools !== null;
  const range = s ? spanText(s.from, s.to) : '';

  // ---- ô tiến độ
  const part1 = s?.progress.parts.find((p) => p.part === 1) ?? null;
  const progressValue = !s ? '…' : s.progress.avg == null ? '–' : dec(s.progress.avg);
  const progressShare = s && s.progress.avg != null && s.stages ? s.progress.avg / s.stages : null;
  const progressUnit = !s ? '' : `/ ${fmt(s.stages)} chặng${progressShare != null ? ` · ${Math.round(progressShare * 100)}%` : ''}`;
  const progressLines: [ReactNode, ReactNode] = !s ? ['Đang tải…', '\u00a0']
    : s.students === 0 ? ['Chưa có học sinh', `${fmt(s.stages)} chặng đã công bố`]
    : [<>{bold(fmt(part1?.students ?? 0))} em xong Phần 1</>, <>{bold(fmt(s.progress.finished_all))} em xong cả {fmt(s.stages)} chặng</>];
  const progressCaption = !captions || !s || s.progress.gained == null ? null
    : s.progress.gained > 0 ? `Trung bình mỗi em học thêm ${dec(s.progress.gained)} chặng trong khoảng này` : 'Chưa có chặng nào được hoàn thành thêm trong khoảng này';

  // ---- ô điểm quiz tổng
  const q = s?.quiz;
  const quizValue = !q ? '…' : q.avg == null ? '–' : dec(q.avg);
  const quizLines: [ReactNode, ReactNode] = !q ? ['Đang tải…', '\u00a0']
    : q.students === 0 ? ['Chưa có bài quiz tổng', 'trong khoảng này']
    : [<>Tốt {bold(fmt(q.levels.tot))} · Khá {bold(fmt(q.levels.kha))}</>, <>Đạt {bold(fmt(q.levels.dat))} · Chưa đạt {bold(fmt(q.levels.chua_dat))}</>];
  const quizCaption = !captions || !q ? null
    : q.students === 0 ? `Mốc Tốt / Khá / Đạt: ${LEVEL_MARKS} (${TT22})` : `${fmt(q.students)} em làm quiz tổng · mốc ${LEVEL_MARKS} theo ${TT22}`;

  // ---- ba dòng "Cần chú ý" (luôn đủ ba dòng)
  const notes: NoteData[] = !s ? ['first', 'quiz', 'ai'].map((key) => ({ key, tone: 'none' as Tone, text: loading ? 'Đang tải…' : 'Chưa có số liệu', label: '' })) : [
    root
      ? (s.schools === 0 ? { key: 'first', tone: 'none', text: 'Chưa có trường nào đang hoạt động', label: '' }
        : (s.attention.idle_schools ?? 0) > 0 ? { key: 'first', tone: 'warn', text: <>{strong(`${fmt(s.attention.idle_schools ?? 0)}/${fmt(s.schools ?? 0)}`)} trường chưa có học sinh học</>,
          label: `${fmt(s.attention.idle_schools ?? 0)} trên ${fmt(s.schools ?? 0)} trường chưa có học sinh học, ${range}`, action: 'Xem trường', kind: 'idle_schools' }
        : { key: 'first', tone: 'ok', text: 'Trường nào cũng có học sinh học', label: '' })
      : (s.students === 0 ? { key: 'first', tone: 'none', text: noStudents, label: '' }
        : s.attention.idle_students > 0 ? { key: 'first', tone: 'warn', text: <>{strong(`${fmt(s.attention.idle_students)}/${fmt(s.students)}`)} học sinh chưa học</>,
          label: `${fmt(s.attention.idle_students)} trên ${fmt(s.students)} học sinh chưa học, ${range}`, action: 'Xem tên', kind: 'idle_students' }
        : { key: 'first', tone: 'ok', text: 'Học sinh nào cũng có học', label: '' }),
    s.quiz.students === 0 ? { key: 'quiz', tone: 'none', text: 'Chưa có bài quiz tổng nào', label: '' }
      : s.attention.low_score > 0 ? { key: 'quiz', tone: 'warn', text: <>{strong(fmt(s.attention.low_score))} học sinh điểm quiz tổng dưới 5</>,
        label: `${fmt(s.attention.low_score)} học sinh điểm quiz tổng dưới 5, ${range}`, action: 'Xem tên', kind: 'low_score' }
      : { key: 'quiz', tone: 'ok', text: 'Không em nào điểm quiz tổng dưới 5', label: '' },
    s.ai.questions === 0 ? { key: 'ai', tone: 'none', text: 'Chưa có câu hỏi gửi Trợ lý học tập', label: '' }
      : s.ai.refused > 0 ? { key: 'ai', tone: 'info', text: <>{strong(`${fmt(s.ai.refused)}/${fmt(s.ai.questions)}`)} câu hỏi Trợ lý học tập chưa trả lời được</>, label: '' }
      : { key: 'ai', tone: 'ok', text: `Trợ lý học tập trả lời được cả ${fmt(s.ai.questions)} câu hỏi`, label: '' },
  ];
  const subtitle = !s ? 'Đang tải số liệu…' : `${range} · ${fmt(s.students)} học sinh${root ? ` · ${fmt(s.schools ?? 0)} trường` : ''}`;

  return <Card flat pad={12} style={{ flex: wide ? 1.5 : undefined, minWidth: 0, borderRadius: 12, gap: 8 }} testID={id}>
    <View>
      <Txt f="bold" size={14} accessibilityRole="header">Chỉ số tổng quan</Txt>
      {/* cùng một dòng lúc chờ và lúc có số liệu: không đổi chiều cao khi số liệu về */}
      <Txt testID={`${id}-range`} size={11} color={c.muc3} numberOfLines={1}>{subtitle}</Txt>
    </View>
    <View ref={box} onLayout={(event) => setArea(event.nativeEvent.layout.height)}
      style={{ flex: wide ? 1 : undefined, minHeight: 0, gap: 8, opacity: loading && s ? 0.55 : 1 }} accessibilityState={{ busy: loading }}>
      <View style={{ flex: wide ? 1 : undefined, flexDirection: stackTiles ? 'column' : 'row', gap: 8 }}>
        <Tile testID={`${id}-progress`} icon={Route} color={c.vangChu} background={c.vangNhat} label="Tiến độ Hành trình" size={size}
          value={progressValue} unit={progressUnit} ratio={progressShare} lines={progressLines} caption={progressCaption} />
        <Tile testID={`${id}-quiz`} icon={ClipboardCheck} color={c.mocChu} background={c.mocNhat} label="Điểm quiz tổng" size={size}
          value={quizValue} unit="/ 10" ratio={q?.avg != null ? q.avg / 10 : null} lines={quizLines} caption={quizCaption} />
      </View>
      <View testID={`${id}-attention`} style={{ gap: z.rowGap }}>
        {z.title || !wide ? <Txt f="semibold" size={z.title || 12} color={c.muc2} accessibilityRole="header">Cần chú ý</Txt> : null}
        {notes.map((note) => <Note key={note.key} testID={`${id}-note-${note.key}`} note={note} size={size} touch={touch} onDetail={onDetail} />)}
      </View>
    </View>
  </Card>;
}
