/**
 * Đầu trang và đường đi giữa các bước của một chặng.
 *
 * 09/12/2026 (người dùng gửi ảnh: "mục để biết mình đang ở đâu, có nút trước sau"): thanh năm bước có Bước trước / Bước sau.
 * 12/12/2026 (người dùng: "chưa có được gọn cho lắm, lên mạng học hỏi đi, gợi ý theo trang elearning.vlu.edu.vn" – Moodle; "xóa mục số 3, giờ còn
 * 1, 2, 3, 4"): chặng còn bốn bước – Nghe kể chuyện (cuối video có Xếp diễn biến), Học thẻ kiến thức (rồi quiz tổng), Vào trận đánh, Xem kết quả.
 * Đầu trang gộp thành một tấm gọn theo trang hoạt động của Moodle (`StageBar`): dòng đường dẫn "Bản đồ Phần n › tên chặng" (bấm được), tên bước
 * kèm biểu tượng và nhãn "Đã xong" / "Đang làm", hàng bốn bước như mục lục khóa học (bấm thẳng một bước đã mở), các phần nhỏ của bước nếu có.
 * Bước trước / Bước sau nằm ở cuối trang (`StepNav`, như "Previous activity / Next activity" của Moodle). Bước sau chỉ mở khi máy chủ báo bước đó đã mở.
 */
import React from 'react';
import { Pressable, View, useWindowDimensions } from 'react-native';
import { BookOpen, Check, ChevronLeft, ChevronRight, GalleryHorizontalEnd, Lock, Swords, Trophy } from 'lucide-react-native';
import * as saga from '@/lib/saga-api';
import type { Session } from '@/components/auth';
import { PLATE, useLoad, type SagaNav, type SagaStep } from '@/components/portal/SagaKit';
import { STUDENT as S } from '@/components/portal/StudentDesign';
import { Txt } from '@/components/ui';
import type { IconType } from '@/types/game';
import type { StageDetail, StepState } from '@/types/saga';

export type StageStepNo = 1 | 2 | 3 | 4;
export const STEP_COUNT = 4;
/** Bốn bước của chặng (12/12/2026): bước 1 = nghe kể chuyện, trả lời câu hỏi trong video, xếp diễn biến cuối video; bước 2 = học thẻ rồi quiz tổng */
export const STAGE_STEPS: ReadonlyArray<{ n: StageStepNo; title: string; short: string; icon: IconType }> = [
  { n: 1, title: 'Nghe kể chuyện', short: 'Kể chuyện', icon: BookOpen },
  { n: 2, title: 'Học thẻ kiến thức', short: 'Học thẻ', icon: GalleryHorizontalEnd },
  { n: 3, title: 'Vào trận đánh', short: 'Trận đánh', icon: Swords },
  { n: 4, title: 'Xem kết quả', short: 'Kết quả', icon: Trophy },
];
/** Màn của đường dẫn → số bước (`dien-bien` cũ nay nằm trong bước 1) */
export const STEP_OF_VIEW: Record<SagaStep, StageStepNo> = { lenh: 1, hoc: 2, luyen: 2, 'dien-bien': 1, tran: 3, 'tong-ket': 4 };
export type StepLook = StepState | 'optional';

/** Trạng thái một bước theo máy chủ: bước 2 xong khi đã học hết thẻ và qua quiz tổng; chặng không có trận thì bước 3 là tự chọn
 *  (từ migration 118, 01/01/2027, cả 13 chặng đều có trận – năm chặng trước là tự chọn nay có trận trên tranh, kiểu `topdown`) */
export function stageStepState(d: StageDetail, n: StageStepNo): StepLook {
  const s = d.steps;
  if (d.state === 'locked') return 'locked';
  if (n === 1) return s.order;
  if (n === 2) return s.lesson === 'done' && s.practice === 'done' ? 'done' : s.lesson === 'locked' ? 'locked' : 'ready';
  if (n === 3) return s.battle === 'none' ? (s.practice === 'done' ? 'optional' : 'locked') : s.battle;
  return s.summary;
}

/** Màn mở khi bấm một bước: từ 12/12/2026 bước 2 chỉ còn bài quiz tổng kiểu Moodle (`luyen`; đường dẫn cũ `hoc` cũng mở bài này) */
export function stageStepView(_d: StageDetail, n: StageStepNo): SagaStep {
  if (n === 1) return 'lenh';
  if (n === 2) return 'luyen';
  return n === 3 ? 'tran' : 'tong-ket';
}

const WORD: Record<StepLook, string> = { done: 'đã xong', ready: 'đang mở', locked: 'chưa mở', none: 'không có', optional: 'tự chọn' };
const open = (look: StepLook): boolean => look !== 'locked' && look !== 'none';

/** Chi tiết chặng cho đầu trang: màn đã có sẵn thì dùng luôn (đỡ một lần gọi máy chủ), không thì tự tải; đổi `reload` để tải lại */
// màn tự tải chặng thì truyền `detail` (kể cả `null` khi đang tải: không gọi máy chủ thêm lần nữa); không truyền (`undefined`) thì tự tải
function useStageDetail(session: Session, stageId: number, detail: StageDetail | null | undefined, reload: number): StageDetail | null {
  const given = detail !== undefined;
  const own = useLoad<StageDetail | null>(session, (t) => (given ? Promise.resolve(null) : saga.stage(t, stageId)), [stageId, reload, given]);
  return given ? detail : own.data;
}

/** Chấm tròn của một bước trong hàng bước */
const Dot: React.FC<{ n: number; look: StepLook; now: boolean }> = ({ n, look, now }) => {
  const done = look === 'done';
  const bg = now ? S.red : done ? S.green : look === 'locked' ? '#e3edf2' : S.white;
  return (
    <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: bg, borderWidth: 2, borderColor: now ? S.redDeep : done ? S.greenDeep : look === 'locked' ? '#b8c9d2' : S.red,
      borderStyle: look === 'optional' ? 'dashed' : 'solid', alignItems: 'center', justifyContent: 'center' }}>
      {done && !now ? <Check size={13} color="#ffffff" strokeWidth={3.4} />
        : look === 'locked' ? <Lock size={11} color="#5c7064" strokeWidth={2.8} />
          : <Txt f="heavy" size={11.5} color={now ? '#ffffff' : S.red}>{n}</Txt>}
    </View>
  );
};

/** Liên kết nhỏ của dòng đường dẫn: chữ 13,5 px nhưng vùng chạm cao 44 px (lề âm giữ dòng không cao thêm) */
const Crumb: React.FC<{ text: string; hint: string; onPress: () => void; testID: string; back?: boolean }> = ({ text, hint, onPress, testID, back = false }) => (
  <Pressable onPress={onPress} accessibilityRole="link" accessibilityLabel={hint} testID={testID}
    style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({ flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 44, marginVertical: -12, flexShrink: 1, opacity: pressed ? 0.7 : 1,
      borderBottomWidth: 0, ...(hovered ? { textDecorationLine: 'underline' } : {}) })}>
    {back ? <ChevronLeft size={16} color={S.deep} strokeWidth={2.6} /> : null}
    <Txt f="bold" size={13.5} color={S.deep} numberOfLines={1} style={{ flexShrink: 1 }}>{text}</Txt>
  </Pressable>
);

/**
 * Đầu trang của một bước (12/12/2026, theo trang hoạt động của Moodle): đường dẫn, tên bước + nhãn hoàn thành, hàng bốn bước, phần nhỏ của bước.
 * `note`: một dòng ngắn riêng của màn (ví dụ "10 câu · 15 phút · đúng từ 6 câu là qua"); `parts`: các phần nhỏ của bước (bước 1: xem chuyện, nhận nhiệm vụ, câu gợi ý).
 */
export const StageBar: React.FC<{
  session: Session; nav: SagaNav; stageId: number; campaignNo: number; at: StageStepNo;
  detail?: StageDetail | null; reload?: number; note?: string;
  /** 12/12/2026 (người dùng: "những chỗ này cho back qua back lại"): phần nhỏ có `onPress` thì bấm được để mở phần đó; `locked` = chưa tới */
  parts?: Array<{ key: string; label: string; done: boolean; now: boolean; onPress?: () => void; locked?: boolean }>;
  /** nút riêng của màn đặt cạnh tên bước (ví dụ dấu ấn các thẻ ở bước 2) */
  actions?: React.ReactNode;
}> = ({ session, nav, stageId, campaignNo, at, detail, reload = 0, note, parts, actions }) => {
  const { width } = useWindowDimensions();
  const d = useStageDetail(session, stageId, detail, reload);
  const narrow = width < 520;
  const cur = STAGE_STEPS[at - 1];
  const Icon = cur.icon;
  const looks = d ? STAGE_STEPS.map((x) => stageStepState(d, x.n)) : STAGE_STEPS.map(() => 'locked' as StepLook);
  const here = looks[at - 1];
  // 13/12/2026: mỗi bước là một mục lịch sử riêng – quay lại của trình duyệt về đúng bước / trang vừa xem (về bản đồ thì `nav.back` lùi qua hết các bước)
  const go = (n: StageStepNo): void => { if (d && (n !== at || stageStepView(d, n) !== nav.route.v)) nav.go('chien-dich', { c: campaignNo, s: stageId, v: stageStepView(d, n) }, 'push'); };
  const meta = d ? [d.place.trim() === d.title.trim() ? null : d.place, d.date_label, note].filter(Boolean).join(' · ') : note ?? '';
  const badge = here === 'done' ? { text: 'Đã xong', bg: S.greenSoft, fg: S.greenInk, line: S.greenDeep, icon: Check }
    : here === 'optional' ? { text: 'Tự chọn', bg: '#f4f8fa', fg: S.muted, line: S.line2, icon: null }
      : { text: 'Đang làm', bg: S.goldSoft, fg: S.goldInk, line: S.goldDeep, icon: null };
  const BadgeIcon = badge.icon;
  return (
    <View style={[PLATE, { gap: 10, paddingVertical: 12, paddingHorizontal: narrow ? 12 : 16 }]} testID="stage-bar"
      accessibilityLabel={`Em đang ở bước ${at} trên ${STEP_COUNT}: ${cur.title}${d ? `, chặng ${d.title}` : ''}`}>
      {/* dòng đường dẫn: Bản đồ Phần n › tên chặng (mở bảng thông tin chặng) › Bước n/4 */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 20, flexWrap: 'nowrap' }} testID="stage-bar-crumbs">
        <Crumb back text={narrow ? `Phần ${campaignNo}` : `Bản đồ Phần ${campaignNo}`} hint={`Về bản đồ Phần ${campaignNo}`} testID="stage-bar-map"
          onPress={() => nav.back('chien-dich', { c: campaignNo, s: null, v: null })} />
        <ChevronRight size={14} color={S.muted} />
        <Crumb text={d?.title ?? 'Chặng'} hint="Về bảng thông tin chặng" testID="saga-back" onPress={() => nav.back('chien-dich', { c: campaignNo, s: stageId, v: null })} />
        <ChevronRight size={14} color={S.muted} />
        <Txt f="semibold" size={13.5} color={S.muted} numberOfLines={1} style={{ flexShrink: 0 }}>Bước {at}/{STEP_COUNT}</Txt>
      </View>

      {/* tên bước + nhãn hoàn thành (như "Done" của Moodle) */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: S.red, alignItems: 'center', justifyContent: 'center' }}>
          <Icon size={22} color="#ffffff" strokeWidth={2.4} />
        </View>
        <View style={{ flex: 1, minWidth: 160, gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <Txt f="heavy" size={narrow ? 20 : 22} color={S.ink} accessibilityRole="header">{cur.title}</Txt>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: badge.bg, borderRadius: 99, borderWidth: 1.5, borderColor: badge.line, paddingHorizontal: 9, paddingVertical: 2 }} testID="stage-bar-badge">
              {BadgeIcon ? <BadgeIcon size={12} color={badge.fg} strokeWidth={3} /> : null}
              <Txt f="heavy" size={12} color={badge.fg}>{badge.text}</Txt>
            </View>
          </View>
          {meta ? <Txt size={13.5} color={S.muted} numberOfLines={2}>{meta}</Txt> : null}
        </View>
        {actions ? <View style={{ maxWidth: '100%' }}>{actions}</View> : null}
      </View>

      {/* hàng bốn bước – như mục lục khóa học: bấm thẳng một bước đã mở */}
      <View style={{ flexDirection: 'row', gap: 4, borderTopWidth: 1.5, borderTopColor: S.line, paddingTop: 6 }} testID="stage-steps" accessibilityRole="tablist">
        {STAGE_STEPS.map((x, i) => {
          const look = looks[i];
          const now = x.n === at;
          return (
            <Pressable key={x.n} onPress={() => go(x.n)} disabled={!open(look) || !d} accessibilityRole="tab" testID={`steps-${x.n}`}
              accessibilityLabel={`Bước ${x.n}, ${x.title}: ${now ? 'em đang ở đây' : WORD[look]}`} accessibilityState={{ disabled: !open(look), selected: now }}
              style={({ pressed }) => ({
                flex: 1, minHeight: 44, flexDirection: narrow ? 'column' : 'row', alignItems: 'center', justifyContent: 'center', gap: narrow ? 3 : 7, paddingVertical: 4, paddingHorizontal: 2,
                borderRadius: 10, backgroundColor: now ? '#fff3f1' : pressed ? '#f4f8fa' : 'transparent', borderBottomWidth: 3, borderBottomColor: now ? S.red : 'transparent',
              })}>
              <Dot n={x.n} look={look} now={now} />
              <Txt f={now ? 'heavy' : 'bold'} size={narrow ? 11.5 : 13} color={now ? S.redDeep : look === 'locked' ? '#5c7064' : S.ink} center numberOfLines={1}>{narrow ? x.short : x.title}</Txt>
            </Pressable>
          );
        })}
      </View>

      {parts?.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 2, rowGap: 0, marginVertical: -6 }} testID="order-parts" accessibilityRole="tablist"
          accessibilityLabel={`Bước ${at} gồm: ${parts.map((x) => `${x.label}${x.done ? ' (xong)' : x.now ? ' (đang làm)' : ''}`).join(', ')}`}>
          {parts.map((x, i) => {
            const can = Boolean(x.onPress) && !x.locked && !x.now;
            return (
              <View key={x.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                {i ? <ChevronRight size={13} color={S.muted} /> : null}
                {/* vùng bấm cao 44 px (lề âm giữ hàng không cao thêm); phần đang mở / chưa tới thì không bấm */}
                <Pressable onPress={can ? x.onPress : undefined} disabled={!can} accessibilityRole="tab" testID={`order-part-${x.key}`}
                  accessibilityState={{ selected: x.now, disabled: !can }} accessibilityLabel={`${x.label}${x.done ? ', đã xong' : x.now ? ', đang mở' : x.locked ? ', chưa tới' : ''}${can ? '. Bấm để mở' : ''}`}
                  style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({
                    flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 44, paddingHorizontal: 6, borderRadius: 10,
                    backgroundColor: x.now ? '#fff3f1' : pressed ? '#eef6fa' : hovered && can ? '#f4f8fa' : 'transparent', opacity: x.locked ? 0.55 : 1,
                  })}>
                  <View style={{ width: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: x.done ? S.green : x.now ? S.red : S.line }}>
                    {x.done ? <Check size={11} color="#ffffff" strokeWidth={3.4} /> : x.locked ? <Lock size={9} color={S.muted} strokeWidth={3} /> : <Txt f="heavy" size={10.5} color={x.now ? '#ffffff' : S.muted}>{i + 1}</Txt>}
                  </View>
                  <Txt f={x.now ? 'heavy' : 'semibold'} size={12.5} color={x.now ? S.redDeep : S.ink} style={can ? { textDecorationLine: 'underline', textDecorationColor: '#b8c9d2' } : undefined}>{x.label}</Txt>
                </Pressable>
              </View>
            );
          })}
        </View>
      ) : null}
    </View>
  );
};

/** Nút Bước trước / Bước sau ở cuối trang */
const NavBtn: React.FC<{ dir: 'prev' | 'next'; title: string; sub: string; hint: string; disabled: boolean; onPress: () => void }> = ({ dir, title, sub, hint, disabled, onPress }) => {
  const next = dir === 'next';
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={hint} accessibilityState={{ disabled }} testID={`steps-${dir}`}
      style={({ pressed }) => ({
        flex: 1, minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: next ? 'flex-end' : 'flex-start', gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14,
        borderWidth: 2, borderBottomWidth: pressed || disabled ? 2 : 4, marginTop: pressed && !disabled ? 2 : 0,
        borderColor: disabled ? '#cfdde4' : next ? S.redDeep : S.line2, backgroundColor: disabled ? '#eef4f7' : next ? S.red : S.white,
      })}>
      {!next ? <ChevronLeft size={20} color={disabled ? '#8fa3ad' : S.ink} strokeWidth={2.8} /> : null}
      <View style={{ flexShrink: 1, alignItems: next ? 'flex-end' : 'flex-start' }}>
        <Txt f="semibold" size={11.5} color={disabled ? '#6f8590' : next ? '#ffe3de' : S.muted} numberOfLines={1}>{sub}</Txt>
        <Txt f="heavy" size={14} color={disabled ? '#6f8590' : next ? '#ffffff' : S.ink} numberOfLines={1}>{title}</Txt>
      </View>
      {next ? (disabled ? <Lock size={17} color="#8fa3ad" strokeWidth={2.6} /> : <ChevronRight size={20} color="#ffffff" strokeWidth={2.8} />) : null}
    </Pressable>
  );
};

/** Cuối trang: Bước trước / Bước sau (như "Previous activity / Next activity" của Moodle) */
export const StepNav: React.FC<{ session: Session; nav: SagaNav; stageId: number; campaignNo: number; at: StageStepNo; detail?: StageDetail | null; reload?: number }> = ({ session, nav, stageId, campaignNo, at, detail, reload = 0 }) => {
  const { width } = useWindowDimensions();
  const d = useStageDetail(session, stageId, detail, reload);
  if (!d) return null;
  const looks = STAGE_STEPS.map((x) => stageStepState(d, x.n));
  const prev = at > 1 ? STAGE_STEPS[at - 2] : null;
  const next = at < STEP_COUNT ? STAGE_STEPS[at] : null;
  const nextOpen = next !== null && open(looks[next.n - 1]);
  const short = width < 520;
  const to = (n: StageStepNo): void => nav.go('chien-dich', { c: campaignNo, s: stageId, v: stageStepView(d, n) }, 'push');
  return (
    <View style={[PLATE, { gap: 6, paddingVertical: 10 }]} testID="step-nav">
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {prev ? <NavBtn dir="prev" sub={`Bước ${prev.n}`} title={short ? prev.short : prev.title} hint={`Về bước ${prev.n}: ${prev.title}`} disabled={false} onPress={() => to(prev.n)} />
          : <NavBtn dir="prev" sub="Chặng" title={short ? 'Thông tin' : 'Thông tin chặng'} hint="Về bảng thông tin chặng" disabled={false} onPress={() => nav.back('chien-dich', { c: campaignNo, s: stageId, v: null })} />}
        {next ? <NavBtn dir="next" sub={`Bước ${next.n}`} title={short ? next.short : next.title} disabled={!nextOpen}
          hint={nextOpen ? `Sang bước ${next.n}: ${next.title}` : `Bước ${next.n} chưa mở: em làm xong bước ${at} trước nhé`} onPress={() => { if (nextOpen) to(next.n); }} />
          : <NavBtn dir="next" sub="Bản đồ" title={short ? `Phần ${campaignNo}` : `Về bản đồ Phần ${campaignNo}`} hint={`Về bản đồ Phần ${campaignNo}`} disabled={false} onPress={() => nav.back('chien-dich', { c: campaignNo, s: null, v: null })} />}
      </View>
      {next && !nextOpen && looks[at - 1] !== 'done' ? <Txt size={12.5} color={S.muted} center testID="steps-locked-hint">Làm xong bước này thì bước sau mới mở.</Txt> : null}
    </View>
  );
};
