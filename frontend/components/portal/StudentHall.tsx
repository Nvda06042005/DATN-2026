/**
 * Bảng màu và tiêu đề dùng chung của trang học sinh Hào Khí Đông A.
 *
 * 30/11/2026 (người dùng: "chỗ trang chủ bên trang học sinh không có nha, xóa đi – trang chủ chính là ở ngoài web"):
 * sảnh "Trang chủ" riêng của học sinh (HallLandingScreen: Hoàng thành VÀO TRẬN, giới thiệu, nhân vật, Bảng vàng, thư viện tranh,
 * hướng dẫn, thang danh hiệu) đã xóa. Nút "Trang chủ" và logo trên thanh đầu trang học sinh mở trang chủ chung của website (/);
 * vừa đăng nhập thì vào Bảng điều khiển. Tệp này chỉ còn phần các màn khác dùng lại: bảng màu `HALL`, tiêu đề `HallTitle`
 * và thang danh hiệu (`RANKS`, `scholarRank` ở lib/scholar-rank.ts).
 *
 * Danh hiệu là cách hiển thị tiến độ do máy chủ trả về (/api/saga/home) – không trao thưởng, không lưu gì ở giao diện:
 *   Học trò (bắt đầu) → Học trò chăm chỉ (xong Phần 1 · 1258) → Học trò giỏi (xong Phần 2 · 1285) → Học trò xuất sắc (xong Phần 3 · 1287–1288)
 *   → Trạng nguyên (đủ sao tối đa của cả ba phần).
 */
import React from 'react';
import { View, useWindowDimensions } from 'react-native';
import { PLATE } from '@/components/portal/SagaKit';
import { Txt } from '@/components/ui';
import { RANKS, scholarRank, type RankState } from '@/lib/scholar-rank';

/** Bảng màu học sinh: xanh navy đậm, đỏ son, vàng kim, giấy dó và nền sáng trung tính */
export const HALL = {
  navy: '#05162b',
  navyFooter: '#07294d',
  accentBlue: '#1890ff',
  teal: '#008e9b',
  coral: '#eb7a64',
  rust: '#c34a36',
  lightBg: '#f4f5f7',
  red: '#b8261b',
  redDeep: '#8f1f17',
  lacquer: '#5b1a14',
  gold: '#e7b64c',
  goldBright: '#ffc75f',
  goldHover: '#f9f871',
  goldSoft: '#f6dc97',
  ribbon: '#cca574',
  /** 06/12/2026: nền, chữ theo gam cảnh Hoàng thành (SKY_COURT) thay giấy dó / chữ nâu */
  paper: '#eef8fc',
  paperLine: '#cfe5ef',
  ink: '#1f3328',
  muted: '#4d6155',
  wood: '#462d1b',
};

export { RANKS, scholarRank, type RankState };

/** Tiêu đề phần dùng lại ở Lộ trình, Nhiệm vụ & Cửa hàng */
export const HallTitle: React.FC<{ eyebrow: string; ink: string; red: string; sub?: string; center?: boolean }> = ({ eyebrow, ink, red, sub, center = false }) => {
  const { width } = useWindowDimensions();
  const size = width < 600 ? 24 : 30;
  return (
    <View style={[PLATE, { gap: 4, maxWidth: '100%', alignSelf: center ? 'center' : 'flex-start', alignItems: center ? 'center' : 'flex-start' }]}>
      <Txt f="bold" size={12} color={HALL.red} style={{ letterSpacing: 1.8 }}>{eyebrow}</Txt>
      <Txt f="heavy" size={size} color={HALL.ink} center={center} accessibilityRole="header" style={{ lineHeight: size + 9 }}>
        {ink} <Txt f="serifItalic" size={size + 2} color={HALL.red}>{red}</Txt>
      </Txt>
      {sub ? <Txt size={15} color={HALL.muted} center={center} style={{ lineHeight: 23, maxWidth: 720 }}>{sub}</Txt> : null}
    </View>
  );
};
