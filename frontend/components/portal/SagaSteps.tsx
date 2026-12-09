/**
 * Thanh "em đang ở bước nào" của một chặng (09/12/2026, người dùng gửi ảnh: "mục để biết mình đang ở đâu, có nút trước sau nè, áp dụng cho toàn bộ chặng 1-5"):
 * năm bước nối nhau – bước đang làm màu đỏ, bước đã xong có dấu tích, bước chưa mở có ổ khóa – cùng hai nút Bước trước / Bước sau.
 * Bước sau chỉ mở khi máy chủ báo bước đó đã mở (em xong bước đang làm), nên không bỏ qua được bước nào; bấm thẳng vào một bước đã mở cũng được.
 * Màn hẹp: một dòng "Bước n/5 · tên bước", năm chấm và hai nút mũi tên. Bước 2 gồm học thẻ rồi làm quiz tổng; chặng không có trận thì bước 4 là tự chọn.
 */
import React from 'react';
import { Pressable, View, useWindowDimensions } from 'react-native';
import { BookOpen, Check, ChevronLeft, ChevronRight, GalleryHorizontalEnd, ListOrdered, Lock, Swords, Trophy } from 'lucide-react-native';
import * as saga from '@/lib/saga-api';
import type { Session } from '@/components/auth';
import { PLATE, useLoad, type SagaNav, type SagaStep } from '@/components/portal/SagaKit';
import { STUDENT as S } from '@/components/portal/StudentDesign';
import { Txt } from '@/components/ui';
import type { IconType } from '@/types/game';
import type { StageDetail, StepState } from '@/types/saga';

export type StageStepNo = 1 | 2 | 3 | 4 | 5;
/** Năm bước của chặng (09/12/2026): bước 2 = học thẻ rồi quiz tổng, bước 3 = Xếp diễn biến */
export const STAGE_STEPS: ReadonlyArray<{ n: StageStepNo; title: string; short: string; icon: IconType }> = [
  { n: 1, title: 'Nghe kể chuyện', short: 'Kể chuyện', icon: BookOpen },
  { n: 2, title: 'Học thẻ kiến thức', short: 'Học thẻ', icon: GalleryHorizontalEnd },
  { n: 3, title: 'Xếp diễn biến', short: 'Xếp diễn biến', icon: ListOrdered },
  { n: 4, title: 'Vào trận đánh', short: 'Trận đánh', icon: Swords },
  { n: 5, title: 'Xem kết quả', short: 'Kết quả', icon: Trophy },
];
/** Màn của đường dẫn → số bước */
export const STEP_OF_VIEW: Record<SagaStep, StageStepNo> = { lenh: 1, hoc: 2, luyen: 2, 'dien-bien': 3, tran: 4, 'tong-ket': 5 };
export type StepLook = StepState | 'optional';

/** Trạng thái một bước theo máy chủ: bước 2 xong khi đã học hết thẻ và qua quiz tổng; chặng không có trận thì bước 4 là tự chọn */
export function stageStepState(d: StageDetail, n: StageStepNo): StepLook {
  const s = d.steps;
  if (d.state === 'locked') return 'locked';
  if (n === 1) return s.order;
  if (n === 2) return s.lesson === 'done' && s.practice === 'done' ? 'done' : s.lesson === 'locked' ? 'locked' : 'ready';
  if (n === 3) return s.timeline;
  if (n === 4) return s.battle === 'none' ? (s.timeline === 'done' ? 'optional' : 'locked') : s.battle;
  return s.summary;
}

/** Màn mở khi bấm một bước: bước 2 vào thẳng quiz tổng khi em đã học xong thẻ mà chưa qua quiz */
export function stageStepView(d: StageDetail, n: StageStepNo): SagaStep {
  if (n === 1) return 'lenh';
  if (n === 2) return d.steps.lesson === 'done' && d.steps.practice !== 'done' ? 'luyen' : 'hoc';
  return n === 3 ? 'dien-bien' : n === 4 ? 'tran' : 'tong-ket';
}

const WORD: Record<StepLook, string> = { done: 'đã xong', ready: 'đang mở', locked: 'chưa mở', none: 'không có', optional: 'tự chọn' };

/** Vòng tròn của một bước */
const Dot: React.FC<{ n: StageStepNo; look: StepLook; now: boolean; size: number; icon: IconType }> = ({ n, look, now, size, icon: Icon }) => {
  const done = look === 'done';
  const bg = now ? S.red : done ? S.green : look === 'locked' ? '#e3edf2' : S.white;
  const line = now ? S.redDeep : done ? S.greenDeep : look === 'locked' ? '#b8c9d2' : S.red;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, borderWidth: now ? 3 : 2, borderColor: line, borderStyle: look === 'optional' ? 'dashed' : 'solid', alignItems: 'center', justifyContent: 'center' }}>
      {done && !now ? <Check size={size * 0.5} color="#ffffff" strokeWidth={3.2} />
        : look === 'locked' ? <Lock size={size * 0.4} color="#5c7064" strokeWidth={2.6} />
          : now ? <Icon size={size * 0.48} color="#ffffff" strokeWidth={2.6} /> : <Txt f="heavy" size={size * 0.42} color={S.red}>{n}</Txt>}
    </View>
  );
};

/** Nút Bước trước / Bước sau */
const Arrow: React.FC<{ dir: 'prev' | 'next'; label: string; hint: string; disabled: boolean; compact: boolean; onPress: () => void }> = ({ dir, label, hint, disabled, compact, onPress }) => (
  <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={hint} accessibilityState={{ disabled }} testID={`steps-${dir}`} hitSlop={4}
    style={({ pressed }) => ({
      minHeight: 44, minWidth: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: compact ? 8 : 14, borderRadius: 14,
      borderWidth: 2, borderBottomWidth: pressed || disabled ? 2 : 4, marginTop: pressed && !disabled ? 2 : 0,
      borderColor: disabled ? '#cfdde4' : dir === 'next' ? S.redDeep : S.line2, backgroundColor: disabled ? '#eef4f7' : dir === 'next' ? S.red : S.white,
    })}>
    {dir === 'prev' ? <ChevronLeft size={20} color={disabled ? '#8fa3ad' : S.ink} strokeWidth={2.8} /> : null}
    {compact ? null : <Txt f="heavy" size={14} color={disabled ? '#6f8590' : dir === 'next' ? '#ffffff' : S.ink}>{label}</Txt>}
    {dir === 'next' ? <ChevronRight size={20} color={disabled ? '#8fa3ad' : '#ffffff'} strokeWidth={2.8} /> : null}
  </Pressable>
);

export const StageSteps: React.FC<{
  session: Session; nav: SagaNav; stageId: number; campaignNo: number; at: StageStepNo;
  /** chi tiết chặng màn đang có sẵn (đỡ một lần gọi máy chủ); thay đổi `reload` để tải lại khi em vừa xong một phần của bước */
  detail?: StageDetail | null; reload?: number;
}> = ({ session, nav, stageId, campaignNo, at, detail, reload = 0 }) => {
  const { width } = useWindowDimensions();
  const given = Boolean(detail);
  const own = useLoad<StageDetail>(session, (t) => (detail ? Promise.resolve(detail) : saga.stage(t, stageId)), [stageId, reload, given]);
  const d = detail ?? own.data;
  if (!d) return null;
  const compact = width < 720;
  const dotW = width < 360 ? 26 : 34; // màn 320 px vẫn vừa giữa hai nút mũi tên
  const looks = STAGE_STEPS.map((x) => stageStepState(d, x.n));
  const open = (n: StageStepNo): void => { if (n !== at || stageStepView(d, n) !== nav.route.v) nav.go('chien-dich', { c: campaignNo, s: stageId, v: stageStepView(d, n) }, 'replace'); };
  const prev = at > 1 ? ((at - 1) as StageStepNo) : null;
  const next = at < 5 ? ((at + 1) as StageStepNo) : null;
  const nextOpen = next !== null && looks[next - 1] !== 'locked' && looks[next - 1] !== 'none';
  const cur = STAGE_STEPS[at - 1];
  const nextHint = next === null ? 'Đây là bước cuối' : nextOpen ? `Sang bước ${next}: ${STAGE_STEPS[next - 1].title}` : `Bước ${next} chưa mở: em làm xong bước ${at} trước nhé`;
  return (
    <View style={[PLATE, { gap: 8, paddingVertical: compact ? 8 : 12 }]} testID="stage-steps" accessibilityLabel={`Em đang ở bước ${at} trên 5: ${cur.title}`}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: compact ? 8 : 14 }}>
        <Arrow dir="prev" label="Bước trước" compact={compact} disabled={prev === null} hint={prev ? `Về bước ${prev}: ${STAGE_STEPS[prev - 1].title}` : 'Đây là bước đầu'} onPress={() => { if (prev) open(prev); }} />
        {compact ? (
          <View style={{ flex: 1, alignItems: 'center', gap: 5 }}>
            <Txt f="heavy" size={14} color={S.ink} center numberOfLines={2}>Bước {at}/5 · {cur.title}</Txt>
            {/* vùng chạm mỗi chấm 34 × 44 px (react-native-web bỏ qua hitSlop), chấm nhìn thấy vẫn nhỏ ở giữa; lề âm giữ thanh không cao thêm */}
            <View style={{ flexDirection: 'row', marginVertical: -12 }}>
              {STAGE_STEPS.map((x, i) => (
                <Pressable key={x.n} onPress={() => open(x.n)} disabled={looks[i] === 'locked'} accessibilityRole="button" accessibilityLabel={`Bước ${x.n}, ${x.title}: ${x.n === at ? 'em đang ở đây' : WORD[looks[i]]}`} testID={`steps-dot-${x.n}`}
                  style={{ width: x.n === at ? dotW + 6 : dotW, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                  <View style={{ width: x.n === at ? 22 : 12, height: 12, borderRadius: 6, backgroundColor: x.n === at ? S.red : looks[i] === 'done' ? S.green : looks[i] === 'locked' ? '#cddbe2' : '#f3b6ae' }} />
                </Pressable>
              ))}
            </View>
          </View>
        ) : (
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'flex-start' }}>
            {STAGE_STEPS.map((x, i) => {
              const look = looks[i];
              const now = x.n === at;
              return (
                <React.Fragment key={x.n}>
                  {i > 0 ? <View style={{ flex: 1, height: 4, borderRadius: 2, marginTop: 16, backgroundColor: looks[i - 1] === 'done' ? S.green : '#d6e4ea' }} /> : null}
                  <Pressable onPress={() => open(x.n)} disabled={look === 'locked'} accessibilityRole="button" testID={`steps-${x.n}`}
                    accessibilityLabel={`Bước ${x.n}, ${x.title}: ${now ? 'em đang ở đây' : WORD[look]}`} accessibilityState={{ disabled: look === 'locked', selected: now }}
                    style={({ pressed }) => ({ width: 96, alignItems: 'center', gap: 4, opacity: pressed ? 0.8 : 1 })}>
                    <Dot n={x.n} look={look} now={now} size={36} icon={x.icon} />
                    <Txt f={now ? 'heavy' : 'bold'} size={12.5} color={now ? S.redDeep : look === 'locked' ? '#5c7064' : S.ink} center numberOfLines={2}>{x.title}</Txt>
                    {look === 'optional' ? <Txt size={11} color={S.muted} center>tự chọn</Txt> : null}
                  </Pressable>
                </React.Fragment>
              );
            })}
          </View>
        )}
        <Arrow dir="next" label="Bước sau" compact={compact} disabled={!nextOpen} hint={nextHint} onPress={() => { if (next && nextOpen) open(next); }} />
      </View>
      {next !== null && !nextOpen && looks[at - 1] !== 'done' ? <Txt size={12.5} color={S.muted} center testID="steps-locked-hint">Làm xong bước này thì Bước sau mới mở.</Txt> : null}
    </View>
  );
};
