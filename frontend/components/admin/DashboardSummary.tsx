import { useRef, useState, type ComponentRef } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { ArrowDownRight, ArrowUpRight, CircleCheck, Flag, GraduationCap, MessageCircleQuestion, Minus } from 'lucide-react-native';
import { useSizeBeforePaint } from '@/components/admin/kit';
import { Card, Txt } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import { fmt } from '@/lib/format';
import type { PeriodSummary } from '@/types/analytics';
import type { IconType } from '@/types/game';

/** 2026-12-26 → 26/12/2026 */
const dmy = (day: string) => `${day.slice(8, 10)}/${day.slice(5, 7)}/${day.slice(0, 4)}`;
/** Khoảng ngày ghi gọn: cùng năm thì "27/11 – 26/12/2026", khác năm thì ghi đủ hai năm */
const span = (from: string, to: string) => (from.slice(0, 4) === to.slice(0, 4) ? `${dmy(from).slice(0, 5)} – ${dmy(to)}` : `${dmy(from)} – ${dmy(to)}`);
const pct = (part: number, whole: number): number | null => (whole > 0 ? Math.round((part / whole) * 100) : null);
/**
 * Cỡ ô theo chỗ cao (px) của hai hàng ô: gọn (nhãn, số, mức tăng / giảm), thêm dòng giải thích (từ ROOMY_AREA), chữ lớn (từ BIG_AREA, màn hình lớn).
 * Chiều cao nội dung một ô: gọn 76, thêm giải thích 110, chữ lớn 158 (dòng giải thích tối đa hai dòng), hai hàng cộng khoảng cách 8.
 */
const ROOMY_AREA = 228;
const BIG_AREA = 326;
type Size = 'compact' | 'roomy' | 'big';
const SIZE: Record<Size, { pad: number; gap: number; icon: number; glyph: number; label: number; value: number; note: number }> = {
  compact: { pad: 6, gap: 2, icon: 18, glyph: 12, label: 12, value: 20, note: 11 },
  roomy: { pad: 6, gap: 2, icon: 18, glyph: 12, label: 12, value: 20, note: 11 },
  big: { pad: 12, gap: 5, icon: 26, glyph: 15, label: 14, value: 32, note: 12 },
};

/** Mức tăng / giảm so với khoảng liền trước (khoảng đó ghi ở dòng phụ của khung): mũi tên và chữ "Tăng" / "Giảm" đi cùng màu, không chỉ dựa vào màu */
function Change({ diff, points = false, size = 11 }: { diff: number | null; points?: boolean; size?: number }) {
  const { c } = useTheme();
  const [Icon, color, text] = diff == null ? [Minus, c.muc3, 'Trước đó chưa có số liệu']
    : diff === 0 ? [Minus, c.muc3, 'Không đổi']
    : [diff > 0 ? ArrowUpRight : ArrowDownRight, diff > 0 ? c.mocChu : c.sonChu, `${diff > 0 ? 'Tăng' : 'Giảm'} ${fmt(Math.abs(diff))}${points ? ' điểm %' : ''}`];
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
    <Icon size={size + 2} color={color} />
    <Txt size={size} f="semibold" color={color} numberOfLines={1} style={{ flexShrink: 1 }}>{text}</Txt>
  </View>;
}

/** Câu đọc cho trình đọc màn hình của phần so sánh, ghi rõ khoảng liền trước */
const changeText = (diff: number | null, before: string, points = false) => (diff == null ? `Khoảng ${before} chưa có số liệu để so sánh` : diff === 0 ? `Không đổi so với ${before}`
  : `${diff > 0 ? 'Tăng' : 'Giảm'} ${fmt(Math.abs(diff))}${points ? ' điểm phần trăm' : ''} so với ${before}`);

/** Một ô: nhãn, số chính (kèm đơn vị), dòng giải thích khi còn chỗ, mức tăng / giảm. Mỗi dòng một hàng, không xuống dòng, nên ô gọn luôn cao bằng nhau */
function Tile({ testID, icon: Icon, color, background, label, value, unit, note, diff, before, points, size }: {
  testID: string; icon: IconType; color: string; background: string; label: string; value: string; unit?: string; note: string; diff: number | null; before: string; points?: boolean; size: Size;
}) {
  const { c } = useTheme();
  const z = SIZE[size];
  return <View testID={testID} accessible accessibilityLabel={`${label}: ${value}${unit ? ` ${unit}` : ''}. ${note}. ${changeText(diff, before, points)}.`}
    style={{ flex: 1, minWidth: 0, borderWidth: 1, borderColor: c.adminLine, borderRadius: 10, paddingVertical: z.pad, paddingHorizontal: size === 'big' ? 14 : 10, gap: z.gap, justifyContent: 'center' }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={{ width: z.icon, height: z.icon, borderRadius: z.icon / 3.5, backgroundColor: background, alignItems: 'center', justifyContent: 'center' }}><Icon size={z.glyph} color={color} /></View>
      <Txt size={z.label} f="semibold" color={c.muc2} numberOfLines={1} style={{ flexShrink: 1 }}>{label}</Txt>
    </View>
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 5 }}>
      {/* dòng cao 1,3 lần cỡ chữ: chữ số đậm cỡ 32 cần 41 px, dòng mặc định 39 px cắt mất mép chữ */}
      <Txt size={z.value} f="displayHeavy" color={c.muc} numberOfLines={1} style={{ flexShrink: 0, lineHeight: Math.round(z.value * 1.3) }}>{value}</Txt>
      {unit ? <Txt size={z.label} color={c.muc3} numberOfLines={1} style={{ flexShrink: 1 }}>{unit}</Txt> : null}
    </View>
    {size !== 'compact' ? <Txt size={z.note} color={c.muc3} numberOfLines={2}>{note}</Txt> : null}
    <Change diff={diff} points={points} size={z.note} />
  </View>;
}

/**
 * Khung "Chỉ số tổng quan" của Thống kê hệ thống và Thống kê trường (26/12/2026 thay ba đồng hồ nửa vòng – người dùng: "Này vô nghĩa cần làm lại").
 * Bốn ô trong khoảng ngày đã chọn: học sinh vào học (trên số học sinh có tài khoản), chặng Hành trình Đông A hoàn thành, tỉ lệ trả lời đúng, câu hỏi gửi Tiểu Tướng.
 * Mỗi ô có số chính và mức tăng / giảm so với khoảng liền trước dài bằng nó (khoảng đó ghi ở dòng phụ); còn chỗ thì thêm một dòng nói số đó đếm gì.
 * Không còn ngưỡng tự đặt và nhãn đánh giá ("Cần thúc đẩy", "Ổn định") hay tỉ lệ nội dung đã xuất bản (nội dung học sinh học nay nằm trong migration, không qua duyệt xuất bản).
 * Cửa sổ thấp (1366×657, 1280×680) hàng biểu đồ chỉ cao 236 px: đo chỗ trước lần vẽ đầu và dùng ô gọn, chữ không tràn ra ngoài ô.
 * Đang tải lại thì giữ số cũ, mờ đi (không nhảy bố cục).
 */
export function DashboardSummary({ id, data, loading, wide }: { id: string; data: PeriodSummary | null; loading: boolean; wide: boolean }) {
  const { c } = useTheme();
  const { width, height } = useWindowDimensions();
  const box = useRef<ComponentRef<typeof View> | null>(null);
  const [area, setArea] = useState(0);
  useSizeBeforePaint(box, (_w, h) => setArea(h), [wide, width, height, data != null]);
  // xếp chồng (điện thoại, cửa sổ hẹp) thì ô cao theo nội dung, luôn đủ chỗ cho dòng giải thích
  const size: Size = !wide ? 'roomy' : area >= BIG_AREA ? 'big' : area >= ROOMY_AREA ? 'roomy' : 'compact';
  const s = data;
  const wait = '…';
  const before = s ? span(s.prev.from, s.prev.to) : '';
  const learners = s ? pct(s.learners.now, s.students) : null;
  const accuracy = s ? pct(s.answers.now.correct, s.answers.now.total) : null;
  const accuracyBefore = s ? pct(s.answers.prev.correct, s.answers.prev.total) : null;
  const answered = s ? s.ai.now.answers - s.ai.now.refused : 0;
  const tiles = [
    <Tile key="learners" testID={`${id}-learners`} icon={GraduationCap} color={c.thuyChu} background={c.thuyNhat} label="Học sinh vào học" size={size} before={before}
      value={s ? fmt(s.learners.now) : wait} unit={s ? `/ ${fmt(s.students)}` : undefined}
      note={!s ? 'Đang tải…' : s.students === 0 ? 'Chưa có học sinh nào' : `${learners}% học sinh có ít nhất một hoạt động học`}
      diff={s ? s.learners.now - s.learners.prev : null} />,
    <Tile key="stages" testID={`${id}-stages`} icon={Flag} color={c.vangChu} background={c.vangNhat} label="Chặng hoàn thành" size={size} before={before}
      value={s ? fmt(s.stages.now) : wait} unit={s ? 'lượt' : undefined}
      note={!s ? 'Đang tải…' : s.stages.now === 0 ? 'Chưa có chặng nào hoàn thành lần đầu' : `${fmt(s.stages.students)} học sinh hoàn thành · Hành trình Đông A`}
      diff={s ? s.stages.now - s.stages.prev : null} />,
    <Tile key="accuracy" testID={`${id}-accuracy`} icon={CircleCheck} color={c.mocChu} background={c.mocNhat} label="Trả lời đúng" size={size} before={before}
      value={!s ? wait : accuracy == null ? '–' : `${accuracy}%`} unit={s && s.answers.now.total > 0 ? `${fmt(s.answers.now.correct)}/${fmt(s.answers.now.total)} câu` : undefined}
      note={!s ? 'Đang tải…' : s.answers.now.total === 0 ? 'Chưa có câu trả lời nào' : 'Câu trả lời của học sinh ở quiz, ôn tập, thách đấu'}
      diff={accuracy == null || accuracyBefore == null ? null : accuracy - accuracyBefore} points />,
    <Tile key="ai" testID={`${id}-ai`} icon={MessageCircleQuestion} color={c.thongChu} background={c.thongNhat} label="Câu hỏi Tiểu Tướng" size={size} before={before}
      value={s ? fmt(s.ai.now.questions) : wait} unit={s ? 'câu' : undefined}
      note={!s ? 'Đang tải…' : s.ai.now.answers === 0 ? 'Chưa có câu hỏi nào' : `Trả lời được ${fmt(answered)} / ${fmt(s.ai.now.answers)} câu (${pct(answered, s.ai.now.answers)}%)`}
      diff={s ? s.ai.now.questions - s.ai.prev.questions : null} />,
  ];
  return <Card flat pad={12} style={{ flex: wide ? 1.3 : undefined, minWidth: 0, borderRadius: 12, gap: 8 }} testID={id}>
    <View>
      <Txt f="bold" size={14} accessibilityRole="header">Chỉ số tổng quan</Txt>
      {/* cùng một dòng lúc chờ và lúc có số liệu: không đổi chiều cao khi số liệu về */}
      <Txt size={11} color={c.muc3} numberOfLines={1}>{s ? `${span(s.from, s.to)} · so với ${before}` : 'Đang tải số liệu…'}</Txt>
    </View>
    <View ref={box} onLayout={(event) => setArea(event.nativeEvent.layout.height)}
      style={{ flex: wide ? 1 : undefined, minHeight: 0, gap: 8, opacity: loading && s ? 0.55 : 1 }} accessibilityState={{ busy: loading }}>
      <View style={{ flex: wide ? 1 : undefined, flexDirection: 'row', gap: 8 }}>{tiles.slice(0, 2)}</View>
      <View style={{ flex: wide ? 1 : undefined, flexDirection: 'row', gap: 8 }}>{tiles.slice(2)}</View>
    </View>
  </Card>;
}
