/**
 * Bản đồ tương tác dùng chung cho câu hỏi đặt địa danh (QuizPlayer: Kỳ thi, Làm thử bộ đề, Bài học)
 * đồng bộ 100% với 3 bản đồ minh họa Đông A ở menu Học (1258, 1285, 1287–1288).
 * Quy đổi hai chiều giữa tọa độ tỉ lệ (0..1) trên bản đồ minh họa và vĩ độ/kinh độ (lat, lng)
 * để máy chủ vẫn chấm đúng khoảng cách địa lý (radius_km) mà không phụ thuộc OpenStreetMap.
 */
import React, { useMemo, useState } from 'react';
import { Image, Platform, Pressable, View, type GestureResponderEvent, type ImageSourcePropType } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';
import { HALL_ART } from '@/components/portal/HallMedia';
import { Txt } from '@/components/ui';

export type DongACampaignNo = 1 | 2 | 3;

interface Anchor {
  label: string;
  lat: number;
  lng: number;
  x: number;
  y: number;
}

const MAPS: Record<DongACampaignNo, { src: ImageSourcePropType; w: number; h: number; title: string; anchors: readonly Anchor[] }> = {
  1: {
    src: HALL_ART.map1,
    w: 1024,
    h: 717,
    title: 'Kháng chiến lần 1 · 1258',
    anchors: [
      { label: 'Quy Hóa', lat: 21.85, lng: 104.88, x: 0.115, y: 0.345 },
      { label: 'Bạch Hạc', lat: 21.30, lng: 105.42, x: 0.455, y: 0.448 },
      { label: 'Phù Lỗ', lat: 21.21, lng: 105.83, x: 0.700, y: 0.550 },
      { label: 'Thăng Long', lat: 21.03, lng: 105.85, x: 0.562, y: 0.745 },
      { label: 'Đông Bộ Đầu', lat: 21.04, lng: 105.87, x: 0.785, y: 0.752 },
    ],
  },
  2: {
    src: HALL_ART.map2,
    w: 691,
    h: 1024,
    title: 'Kháng chiến lần 2 · 1285',
    anchors: [
      { label: 'Thu Vật', lat: 21.70, lng: 105.05, x: 0.095, y: 0.125 },
      { label: 'Bạch Hạc', lat: 21.30, lng: 105.42, x: 0.220, y: 0.128 },
      { label: 'Chi Lăng', lat: 21.66, lng: 106.59, x: 0.425, y: 0.120 },
      { label: 'Vạn Kiếp', lat: 21.10, lng: 106.40, x: 0.488, y: 0.205 },
      { label: 'Nội Bàng', lat: 21.36, lng: 106.64, x: 0.820, y: 0.195 },
      { label: 'Thăng Long', lat: 21.03, lng: 105.85, x: 0.295, y: 0.292 },
      { label: 'Chương Dương', lat: 20.82, lng: 105.92, x: 0.525, y: 0.312 },
      { label: 'Hàm Tử', lat: 20.80, lng: 105.95, x: 0.525, y: 0.375 },
      { label: 'Tây Kết', lat: 20.75, lng: 105.97, x: 0.555, y: 0.432 },
      { label: 'Thiên Trường', lat: 20.43, lng: 106.17, x: 0.355, y: 0.422 },
      { label: 'Trường Yên', lat: 20.28, lng: 105.91, x: 0.300, y: 0.530 },
      { label: 'Thanh Hóa', lat: 19.80, lng: 105.78, x: 0.315, y: 0.655 },
      { label: 'Hoan', lat: 18.67, lng: 105.68, x: 0.415, y: 0.810 },
      { label: 'Ô Lý', lat: 16.46, lng: 107.59, x: 0.625, y: 0.940 },
    ],
  },
  3: {
    src: HALL_ART.map3,
    w: 1024,
    h: 766,
    title: 'Kháng chiến lần 3 · 1287–1288',
    anchors: [
      { label: 'Chi Lăng', lat: 21.66, lng: 106.59, x: 0.420, y: 0.172 },
      { label: 'Nội Bàng', lat: 21.36, lng: 106.64, x: 0.526, y: 0.305 },
      { label: 'Vạn Kiếp', lat: 21.10, lng: 106.40, x: 0.422, y: 0.625 },
      { label: 'Thăng Long', lat: 21.03, lng: 105.85, x: 0.118, y: 0.742 },
      { label: 'Trúc Động', lat: 20.99, lng: 106.60, x: 0.606, y: 0.758 },
      { label: 'Sông Bạch Đằng', lat: 20.95, lng: 106.80, x: 0.768, y: 0.785 },
      { label: 'Vân Đồn', lat: 21.06, lng: 107.43, x: 0.935, y: 0.755 },
    ],
  },
};

const norm = (s: string): string => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();

/** Chọn đúng bản đồ minh họa (Lần 1 / 2 / 3) dựa vào tên địa danh của câu hỏi */
export function pickDongACampaign(labels: ReadonlyArray<string>): DongACampaignNo {
  const joined = labels.map(norm).join(' | ');
  if (/van don|cua luc|bach dang|truc dong/.test(joined)) return 3;
  if (/quy hoa|binh le|phu lo|dong bo dau/.test(joined)) return 1;
  return 2;
}

/** Kiểm tra mọi tọa độ có nằm trong vùng Đại Việt (miền Bắc – Bắc Trung Bộ) của 3 bản đồ Đông A hay không */
export function fitsDongAMap(points: ReadonlyArray<{ lat: number; lng: number }>): boolean {
  if (!points.length) return true;
  return points.every((p) => p.lat >= 15.8 && p.lat <= 22.8 && p.lng >= 104.0 && p.lng <= 108.5);
}

/** Quy đổi (lat, lng) -> tọa độ tỉ lệ (0..1) trên bản đồ minh họa Đông A */
export function latLngToDongAXY(no: DongACampaignNo, lat: number, lng: number): { x: number; y: number } {
  const anchors = MAPS[no].anchors;
  let wSum = 0;
  let xSum = 0;
  let ySum = 0;
  for (const a of anchors) {
    const d = Math.hypot(lat - a.lat, lng - a.lng);
    if (d < 0.03) return { x: a.x, y: a.y };
    const w = 1 / (d ** 4);
    wSum += w;
    xSum += w * a.x;
    ySum += w * a.y;
  }
  return {
    x: Math.max(0.04, Math.min(0.96, xSum / Math.max(1e-9, wSum))),
    y: Math.max(0.06, Math.min(0.94, ySum / Math.max(1e-9, wSum))),
  };
}

/** Quy đổi điểm chạm (0..1) trên bản đồ minh họa Đông A -> (lat, lng) để máy chủ chấm theo bán kính */
export function dongAXYToLatLng(no: DongACampaignNo, nx: number, ny: number): { lat: number; lng: number } {
  const anchors = MAPS[no].anchors;
  let wSum = 0;
  let latSum = 0;
  let lngSum = 0;
  for (const a of anchors) {
    const d = Math.hypot(nx - a.x, ny - a.y);
    if (d < 0.045) return { lat: a.lat, lng: a.lng };
    const w = 1 / (d ** 4);
    wSum += w;
    latSum += w * a.lat;
    lngSum += w * a.lng;
  }
  return {
    lat: Math.round((latSum / Math.max(1e-9, wSum)) * 1e4) / 1e4,
    lng: Math.round((lngSum / Math.max(1e-9, wSum)) * 1e4) / 1e4,
  };
}

export interface DongAMapPin {
  id: string;
  lat: number;
  lng: number;
  label: string;
  tone: 'son' | 'ngoc' | 'thuy';
}

export interface DongAMapZone {
  lat: number;
  lng: number;
  radiusKm: number;
}

export interface DongAMapLine {
  from: [number, number];
  to: [number, number];
}

const PIN_COLOR = {
  son: { bg: '#b91c1c', ring: '#fee2e2' },
  ngoc: { bg: '#15803d', ring: '#dcfce7' },
  thuy: { bg: '#0369a1', ring: '#e0f2fe' },
} as const;

/** Khung bản đồ minh họa Đông A hỗ trợ chọn vị trí (PlacementInput) và đối chiếu đáp án (RevealMap) */
export const DongAInteractiveMap: React.FC<{
  campaignNo: DongACampaignNo;
  pins: ReadonlyArray<DongAMapPin>;
  zones?: ReadonlyArray<DongAMapZone>;
  lines?: ReadonlyArray<DongAMapLine>;
  onMapPress?: (lat: number, lng: number) => void;
  label: string;
  maxHeight?: number;
}> = ({ campaignNo, pins, zones = [], lines = [], onMapPress, label, maxHeight = 460 }) => {
  const spec = MAPS[campaignNo];
  const [size, setSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const ratio = spec.w / spec.h;
  const maxW = Math.round(maxHeight * ratio);

  const pinPts = useMemo(() => pins.map((p) => ({ ...p, ...latLngToDongAXY(campaignNo, p.lat, p.lng) })), [campaignNo, pins]);
  const zonePts = useMemo(() => zones.map((z) => ({ ...z, ...latLngToDongAXY(campaignNo, z.lat, z.lng) })), [campaignNo, zones]);
  const linePts = useMemo(() => lines.map((l) => ({
    a: latLngToDongAXY(campaignNo, l.from[0], l.from[1]),
    b: latLngToDongAXY(campaignNo, l.to[0], l.to[1]),
  })), [campaignNo, lines]);

  const handlePress = (e: GestureResponderEvent): void => {
    if (!onMapPress) return;
    const ne = e.nativeEvent as GestureResponderEvent['nativeEvent'] & { offsetX?: number; offsetY?: number; clientX?: number; clientY?: number };
    let curW = size.w;
    let curH = size.h;
    let lx = typeof ne.locationX === 'number' && !Number.isNaN(ne.locationX) ? ne.locationX : (ne.offsetX ?? 0);
    let ly = typeof ne.locationY === 'number' && !Number.isNaN(ne.locationY) ? ne.locationY : (ne.offsetY ?? 0);
    if (Platform.OS === 'web') {
      const target = (e as unknown as { currentTarget?: { getBoundingClientRect?: () => { left: number; top: number; width: number; height: number } } }).currentTarget;
      const rect = target?.getBoundingClientRect?.();
      if (rect && rect.width > 0 && rect.height > 0) {
        curW = rect.width;
        curH = rect.height;
        if (typeof ne.clientX === 'number' && typeof ne.clientY === 'number') {
          lx = ne.clientX - rect.left;
          ly = ne.clientY - rect.top;
        }
      }
    }
    if (curW <= 0 || curH <= 0) return;
    const nx = Math.max(0.02, Math.min(0.98, lx / curW));
    const ny = Math.max(0.02, Math.min(0.98, ly / curH));
    const { lat, lng } = dongAXYToLatLng(campaignNo, nx, ny);
    onMapPress(lat, lng);
  };

  return (
    <View style={{ alignItems: 'center', width: '100%' }}>
      <Pressable
        onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
        onPress={handlePress}
        disabled={!onMapPress}
        accessibilityRole={onMapPress ? 'button' : 'image'}
        accessibilityLabel={`${label} (${spec.title})`}
        testID={`donga-map-${campaignNo}`}
        style={{
          width: '100%', maxWidth: maxW, aspectRatio: ratio, borderRadius: 16, overflow: 'hidden',
          borderWidth: 2, borderColor: '#d9c49e', backgroundColor: '#f5ead6',
          ...(onMapPress && Platform.OS === 'web' ? ({ cursor: 'crosshair' } as object) : {}),
        }}>
        <Image source={spec.src} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
        {(zonePts.length > 0 || linePts.length > 0) ? (
          <Svg width="100%" height="100%" viewBox={`0 0 ${spec.w} ${spec.h}`} style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none">
            {zonePts.map((z, i) => {
              const r = Math.max(36, Math.min(72, Math.round(spec.w * 0.055 * (z.radiusKm / 30))));
              return <Circle key={`z${i}`} cx={z.x * spec.w} cy={z.y * spec.h} r={r} fill="rgba(21,128,61,0.22)" stroke="#15803d" strokeWidth={4} strokeDasharray="9 7" />;
            })}
            {linePts.map((l, i) => (
              <Line key={`l${i}`} x1={l.a.x * spec.w} y1={l.a.y * spec.h} x2={l.b.x * spec.w} y2={l.b.y * spec.h} stroke="#b91c1c" strokeWidth={4} strokeDasharray="10 7" />
            ))}
          </Svg>
        ) : null}
        {pinPts.map((p) => {
          const palette = PIN_COLOR[p.tone];
          const placeBelow = p.y < 0.14;
          const alignRight = p.x > 0.78;
          const alignLeft = p.x < 0.22;
          return (
            <React.Fragment key={p.id}>
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute', left: `${p.x * 100}%`, top: `${p.y * 100}%`,
                  marginLeft: -11, marginTop: -11,
                  width: 22, height: 22, borderRadius: 11,
                  backgroundColor: palette.bg, borderWidth: 3, borderColor: '#ffffff',
                }}
              />
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute', left: `${p.x * 100}%`, top: `${p.y * 100}%`,
                  marginLeft: alignRight ? -135 : alignLeft ? -15 : -75,
                  marginTop: placeBelow ? 16 : -38,
                  width: 150,
                  alignItems: alignRight ? 'flex-end' : alignLeft ? 'flex-start' : 'center',
                }}>
                <View style={{
                  paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8,
                  backgroundColor: 'rgba(255,253,247,0.95)', borderWidth: 1.5, borderColor: palette.bg,
                }}>
                  <Txt f="bold" size={11.5} color={palette.bg} numberOfLines={1}>{p.label}</Txt>
                </View>
              </View>
            </React.Fragment>
          );
        })}
      </Pressable>
    </View>
  );
};
