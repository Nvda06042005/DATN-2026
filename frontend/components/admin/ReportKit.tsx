/**
 * Thành phần chung của các dashboard báo cáo (yêu cầu 14/11/2026): Thống kê trường (Lớp và học sinh, Kết quả, Sử dụng và Trợ lý học tập) và Thống kê lớp của giáo viên.
 * 27/12/2026: cả bốn trang chọn khoảng ngày trên lịch như Tổng quan (useDashboardRange của SystemDashboard); bộ chọn "Tùy chọn" cũ ở đây đã bỏ cùng tab Kết quả cũ.
 * Cùng bố cục với trang Tổng quan (SchoolDashboard): tiêu đề hai nửa, nút xuất và làm mới bên phải; một hàng lọc phía trên các biểu đồ; thẻ bo góc phẳng.
 */
import React, { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { RefreshCw } from 'lucide-react-native';
import { DownloadButton, PAGE_SCROLL } from '@/components/admin/kit';
import { Btn, Card, InfoNote, Txt } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import { splitTitle } from '@/lib/title-split';

/** Khung một trang dashboard: tiêu đề hai nửa (như Thống kê trường), dòng mô tả, nút bên phải; một hàng lọc; nội dung cuộn */
export function ReportShell({ testID, title, subtitle, actions, filters, children }: { testID: string; title: string; subtitle: string; actions?: React.ReactNode; filters?: React.ReactNode; children: React.ReactNode }) {
  const { c } = useTheme();
  const [head, tail] = splitTitle(title);
  return (
    <ScrollView testID={testID} style={PAGE_SCROLL} contentContainerStyle={{ flexGrow: 1, padding: 10, paddingBottom: 16, gap: 8, width: '100%', maxWidth: 1680, alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <View style={{ flexShrink: 1, minWidth: 220 }}>
          <Txt f="displayHeavy" size={22} color={c.logoInk} accessibilityRole="header" style={{ lineHeight: 28 }}>{head} {tail ? <Txt f="serifItalic" size={22} color={c.logoRed} style={{ lineHeight: 28 }}>{tail}</Txt> : null}</Txt>
          <Txt size={12} color={c.muc3}>{subtitle}</Txt>
        </View>
        {actions ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>{actions}</View> : null}
      </View>
      {filters ? <Card flat pad={10} style={{ borderRadius: 12, gap: 8 }}>{filters}</Card> : null}
      {children}
    </ScrollView>
  );
}

/**
 * Nút xuất báo cáo PDF (thể thức văn bản như danh sách Giáo viên / Học sinh / Lớp học; 14/11/2026 bỏ xuất Excel) và nút làm mới.
 * pdfReady = false: nút có mặt nhưng tắt (dữ liệu chưa về), để hàng nút không đổi cỡ rồi nhảy xuống dòng khi dữ liệu về (11/12/2026).
 */
export function ReportActions({ pdf, pdfReady = true, filename, onRefresh, busy, idPrefix }: { pdf?: () => Promise<Blob>; pdfReady?: boolean; filename: string; onRefresh: () => void; busy: boolean; idPrefix: string }) {
  return <>
    {pdf ? <DownloadButton title="Xuất PDF" fetchBlob={pdf} filename={`${filename}.pdf`} disabled={!pdfReady} /> : null}
    <Btn title="Làm mới" icon={RefreshCw} tone="giay" size="sm" onPress={onRefresh} loading={busy} testID={`${idPrefix}-refresh`} />
  </>;
}

/** Thẻ của dashboard: tiêu đề nhỏ, ghi chú bên phải */
export function Panel({ title, note, right, children, testID, style }: { title: string; note?: string; right?: React.ReactNode; children: React.ReactNode; testID?: string; style?: object }) {
  const { c } = useTheme();
  return (
    <Card flat pad={12} style={{ borderRadius: 12, gap: 8, minWidth: 0, ...style }} testID={testID}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', columnGap: 8 }}>
        <Txt f="bold" size={14} accessibilityRole="header" style={{ flexShrink: 0 }}>{title}</Txt>
        {right ?? (note ? <Txt size={11} color={c.muc3} numberOfLines={1} style={{ flexShrink: 1 }}>{note}</Txt> : null)}
      </View>
      {children}
    </Card>
  );
}

/** Hàng thẻ chia đều (màn hình rộng) hoặc xuống dòng (màn hình hẹp) */
export function CardRow({ wide, children, basis = 300 }: { wide: boolean; children: React.ReactNode; basis?: number }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
    {React.Children.toArray(children).map((child, i) => <View key={i} style={{ flexGrow: 1, flexBasis: wide ? 0 : basis, minWidth: wide ? 220 : 260 }}>{child}</View>)}
  </View>;
}

/**
 * Thanh ngang so sánh (0–100%): nhãn, thanh mảnh bo đầu, số bên phải. Màu chỉ để nhận dạng, số luôn ghi bằng chữ. `format`: cách ghi số (vd. điểm "6,5/10").
 * `highlight`: dòng đang xem (chữ đậm, thanh màu đậm hơn).
 */
export function BarRow({ label, sub, value, color, highlight, max = 100, suffix = '%', format, testID }: { label: string; sub?: string; value: number | null; color: string; highlight?: boolean; max?: number; suffix?: string; format?: (v: number) => string; testID?: string }) {
  const text = (v: number) => (format ? format(v) : `${v}${suffix}`);
  const { c } = useTheme();
  const w = value == null ? 0 : Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100));
  return (
    <View testID={testID} accessible accessibilityLabel={`${label}${sub ? `, ${sub}` : ''}: ${value == null ? 'chưa có số liệu' : text(value)}`} style={{ gap: 3 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Txt size={12} f={highlight ? 'bold' : 'medium'} color={highlight ? c.muc : c.muc2} numberOfLines={1} style={{ flex: 1 }}>{label}{sub ? <Txt size={11} color={c.muc3}> · {sub}</Txt> : null}</Txt>
        <Txt f="bold" size={13}>{value == null ? '–' : text(value)}</Txt>
      </View>
      <View style={{ height: 6, borderRadius: 3, backgroundColor: c.adminLine }}>
        {w > 0 ? <View style={{ width: `${w}%`, height: 6, borderRadius: 3, backgroundColor: color, opacity: highlight === false ? 0.55 : 1 }} /> : null}
      </View>
    </View>
  );
}

/** Lâu chưa tải xong (máy chủ miễn phí khởi động lại sau khi nghỉ): báo rõ và cho thử lại thay vì chỉ hiện "Đang tải…" */
export function SlowNote({ loading, onRetry, after = 10_000 }: { loading: boolean; onRetry: () => void; after?: number }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!loading) { setSlow(false); return undefined; }
    const t = setTimeout(() => setSlow(true), after);
    return () => clearTimeout(t);
  }, [loading, after]);
  if (!slow) return null;
  return (
    <InfoNote>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
        <Txt size={13} style={{ flex: 1, minWidth: 220 }}>Máy chủ đang khởi động hoặc đang bận (máy chủ tạm nghỉ khi ít người dùng, lần mở đầu tiên có thể mất 30–60 giây). Số liệu sẽ tự hiện khi tải xong.</Txt>
        <Btn title="Thử lại" icon={RefreshCw} tone="giay" size="sm" onPress={onRetry} testID="report-retry" />
      </View>
    </InfoNote>
  );
}
