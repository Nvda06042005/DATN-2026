/**
 * Biểu đồ Mạng nhện (Spider / Radar Chart) 5 trục bằng react-native-svg,
 * hỗ trợ:
 *  - Vòng mục tiêu tham chiếu (70% / 80% / 90%) bằng nét mảnh màu vàng kim
 *  - Lớp 1 (Trước khi học / Đầu vào): đường nét đứt rõ ràng
 *  - Lớp 2 (Sau khi học / Đầu ra): vùng tô màu nổi bật để so sánh Trước – Sau trực quan
 */
import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, G, Line, Polygon, Text as SvgText } from 'react-native-svg';
import { STUDENT } from '@/components/portal/StudentDesign';
import { Txt } from '@/components/ui';
import { RADAR_AXES } from '@/lib/adaptive-path';

export interface SpiderChartProps {
  /** Giá trị lớp Trước / Đầu vào (5 trục, 0..100). Truyền null nếu chưa có dữ liệu. */
  beforeValues: readonly number[] | null;
  /** Giá trị lớp Sau / Đầu ra (5 trục, 0..100). Khi có sẽ chồng lên lớp Trước. */
  afterValues?: readonly number[] | null;
  /** Ngưỡng mục tiêu tham chiếu (70, 80 hoặc 90). */
  targetPct?: number;
  /** Nhãn tùy chỉnh cho lớp Trước */
  beforeLabel?: string;
  /** Nhãn tùy chỉnh cho lớp Sau */
  afterLabel?: string;
  size?: number;
  /**
   * Trục riêng (13/12/2026, trang kết quả chặng: câu hỏi video, xếp diễn biến, quiz tổng, trận đánh, mục tiêu). Không truyền thì dùng 5 trục năng lực của
   * Trợ lý học tập. Số giá trị phải bằng số trục.
   */
  axes?: ReadonlyArray<{ key: string; label: string; sub: string }>;
}

const SHORT_LABELS: readonly string[] = [
  'Phần 1',
  'Phần 2',
  'Phần 3',
  'Nhân vật',
  'Mốc sử',
];

const SUB_LABELS: readonly string[] = [
  '(1258)',
  '(1285)',
  '(1287–88)',
  '& Kế sách',
  '& Ý nghĩa',
];

function polarPoint(cx: number, cy: number, radius: number, index: number, total: number): { x: number; y: number } {
  const angle = -Math.PI / 2 + (index * 2 * Math.PI) / total;
  return {
    x: cx + radius * Math.cos(angle),
    y: cy + radius * Math.sin(angle),
  };
}

function buildPolygonPoints(
  values: readonly number[],
  cx: number,
  cy: number,
  maxR: number,
): string {
  const n = values.length;
  return values
    .map((raw, i) => {
      const clamped = Math.max(4, Math.min(100, raw));
      const p = polarPoint(cx, cy, (clamped / 100) * maxR, i, n);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    })
    .join(' ');
}

export const SpiderChart: React.FC<SpiderChartProps> = ({
  beforeValues,
  afterValues = null,
  targetPct = 70,
  beforeLabel = 'Lúc đầu',
  afterLabel = 'Sau khi học',
  size = 340,
  axes,
}) => {
  const AXES = axes ?? RADAR_AXES.map((a, i) => ({ key: a.key, label: SHORT_LABELS[i], sub: SUB_LABELS[i] }));
  const count = AXES.length;
  const vbW = 368;
  const vbH = 304;
  const cx = vbW / 2;
  const cy = vbH / 2 + 8;
  const maxR = 88;
  const rings = [25, 50, 75, 100];
  const renderW = Math.max(260, size);
  const renderH = Math.round((renderW * vbH) / vbW);

  const hasBefore = Boolean(beforeValues && beforeValues.length === count);
  const hasAfter = Boolean(afterValues && afterValues.length === count);

  const targetPoints = buildPolygonPoints(
    Array.from({ length: count }, () => targetPct),
    cx,
    cy,
    maxR,
  );

  const beforePoints = hasBefore && beforeValues ? buildPolygonPoints(beforeValues, cx, cy, maxR) : null;
  const afterPoints = hasAfter && afterValues ? buildPolygonPoints(afterValues, cx, cy, maxR) : null;

  return (
    <View style={{ alignItems: 'center', gap: 10, width: '100%' }} testID="ai-spider-chart">
      <Svg width={renderW} height={renderH} viewBox={`0 0 ${vbW} ${vbH}`}>
        {/* Các vòng lưới đồng tâm 25% - 100% */}
        {rings.map((rPct) => {
          const pts = buildPolygonPoints(
            Array.from({ length: count }, () => rPct),
            cx,
            cy,
            maxR,
          );
          return (
            <Polygon
              key={rPct}
              points={pts}
              fill={rPct === 100 ? 'rgba(227, 241, 248, 0.32)' : 'none'}
              stroke={STUDENT.line2}
              strokeWidth={rPct === 100 ? 1.4 : 1}
              strokeOpacity={rPct === 100 ? 0.9 : 0.65}
            />
          );
        })}

        {/* Các trục tỏa ra 5 đỉnh */}
        {AXES.map((axis, i) => {
          const end = polarPoint(cx, cy, maxR, i, count);
          return (
            <Line
              key={axis.key}
              x1={cx}
              y1={cy}
              x2={end.x}
              y2={end.y}
              stroke={STUDENT.line2}
              strokeWidth={1}
              strokeOpacity={0.75}
            />
          );
        })}

        {/* Vòng ngưỡng mục tiêu (70% / 80% / 90%) */}
        <Polygon
          points={targetPoints}
          fill="none"
          stroke={STUDENT.goldDeep}
          strokeWidth={1.4}
          strokeDasharray="4,4"
          strokeOpacity={0.85}
        />

        {/* Lớp 1: Đầu vào (Trước khi học) */}
        {beforePoints && beforeValues ? (
          <G>
            <Polygon
              points={beforePoints}
              fill={hasAfter ? 'rgba(209, 59, 46, 0.10)' : 'rgba(29, 134, 214, 0.22)'}
              stroke={hasAfter ? STUDENT.red : STUDENT.blue}
              strokeWidth={2.2}
              strokeDasharray={hasAfter ? '5,4' : undefined}
              strokeLinejoin="round"
            />
            {beforeValues.map((v, i) => {
              const p = polarPoint(cx, cy, (Math.max(4, Math.min(100, v)) / 100) * maxR, i, count);
              return (
                <Circle
                  key={`b-${i}`}
                  cx={p.x}
                  cy={p.y}
                  r={hasAfter ? 3.5 : 4.2}
                  fill="#ffffff"
                  stroke={hasAfter ? STUDENT.red : STUDENT.blue}
                  strokeWidth={2}
                />
              );
            })}
          </G>
        ) : null}

        {/* Lớp 2: Đầu ra (Sau khi học) — chồng lên lớp Trước */}
        {afterPoints && afterValues ? (
          <G>
            <Polygon
              points={afterPoints}
              fill="rgba(46, 158, 72, 0.26)"
              stroke={STUDENT.greenInk}
              strokeWidth={2.6}
              strokeLinejoin="round"
            />
            {afterValues.map((v, i) => {
              const p = polarPoint(cx, cy, (Math.max(4, Math.min(100, v)) / 100) * maxR, i, count);
              return (
                <Circle
                  key={`a-${i}`}
                  cx={p.x}
                  cy={p.y}
                  r={4.5}
                  fill={STUDENT.green}
                  stroke="#ffffff"
                  strokeWidth={1.8}
                />
              );
            })}
          </G>
        ) : null}

        {/* Nhãn 5 trục + số % thực tế */}
        {AXES.map((axis, i) => {
          const labelR = i === 0 ? maxR + 24 : maxR + 18;
          const p = polarPoint(cx, cy, labelR, i, count);
          const anchor = Math.abs(p.x - cx) < 12 ? 'middle' : p.x > cx ? 'start' : 'end';
          // nhãn ở nửa dưới (trục chỉ xuống) đẩy xuống một chút cho khỏi đè đỉnh hình
          const dyBase = i === 0 ? -12 : p.y > cy + 10 ? 6 : -2;
          const primaryVal = hasAfter && afterValues ? afterValues[i] : hasBefore && beforeValues ? beforeValues[i] : null;
          return (
            <G key={`lbl-${axis.key}`}>
              <SvgText
                x={p.x}
                y={p.y + dyBase}
                fontSize={11}
                fontWeight="700"
                fill={STUDENT.ink}
                textAnchor={anchor}
              >
                {axis.label}
              </SvgText>
              <SvgText
                x={p.x}
                y={p.y + dyBase + 13}
                fontSize={10}
                fontWeight="600"
                fill={primaryVal !== null ? (primaryVal >= targetPct ? STUDENT.greenInk : STUDENT.red) : STUDENT.muted}
                textAnchor={anchor}
              >
                {primaryVal !== null ? `${axis.sub} · ${primaryVal}%` : axis.sub}
              </SvgText>
            </G>
          );
        })}
      </Svg>

      {/* Chú giải gọn 1 hàng */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12 }}>
        {hasBefore ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <View
              style={{
                width: 14,
                height: 3,
                borderRadius: 2,
                backgroundColor: hasAfter ? STUDENT.red : STUDENT.blue,
              }}
            />
            <Txt size={11.5} f="semibold" color={STUDENT.ink}>{beforeLabel}</Txt>
          </View>
        ) : null}
        {hasAfter ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <View
              style={{
                width: 12,
                height: 12,
                borderRadius: 3,
                backgroundColor: 'rgba(46, 158, 72, 0.28)',
                borderWidth: 1.5,
                borderColor: STUDENT.greenInk,
              }}
            />
            <Txt size={11.5} f="bold" color={STUDENT.greenInk}>{afterLabel}</Txt>
          </View>
        ) : null}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <View
            style={{
              width: 14,
              height: 0,
              borderTopWidth: 1.5,
              borderStyle: 'dashed',
              borderColor: STUDENT.goldDeep,
            }}
          />
          <Txt size={11.5} color={STUDENT.muted}>Mục tiêu {targetPct}%</Txt>
        </View>
      </View>
    </View>
  );
};
