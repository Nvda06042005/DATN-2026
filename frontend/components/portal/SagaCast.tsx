/**
 * Nhân vật đi theo phụ đề – dùng chung cho video "Rồng Con kể chuyện" và bản đọc từng trang của bước 1 (12/12/2026, người dùng gửi ảnh trang bản đồ:
 * "cho nhân vật đi theo caption đi cho nó hay nha áp dụng cho video luôn").
 *   – Tranh chân dung: nhân vật toàn thân đổi theo người câu đang nói tới (trượt vào), có nhãn tên; người khác câu nhắc tới hiện chân dung tròn có tên.
 *   – Tranh cảnh: chân dung tròn có tên của người câu nhắc tới trượt vào góc tranh.
 *   – Bản đồ: chân dung nhỏ của người câu nhắc tới đi tới đúng địa danh câu đó nhắc (qua từng nơi theo thứ tự trong câu); địa danh được nhắc thì sáng lên.
 * Nhận ra tên / địa danh ở `lib/story-cast.ts`. Bật giảm chuyển động: nhân vật hiện thẳng ở chỗ mới, không trượt, không đi.
 * 13/12/2026 (người dùng: "nó bị khuất … sử dụng ảnh của tôi á là chibi 2D"): hình là ảnh chibi của người dùng (`CHIBI_HEAD`, `CHIBI_FULL`); chân dung tròn chỉ hiện
 * cho người có ảnh (người chưa có ảnh: trên bản đồ là lá cờ có tên, ở tranh khác thì không hiện); trang chân dung xếp chân dung tròn thành cột ở khoảng trống
 * giữa nhân vật và Rồng Con, nhãn tên dài xuống dòng – không bị Rồng Con che.
 */
import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, Image, View } from 'react-native';
import { Flag } from 'lucide-react-native';
import { Portrait } from '@/components/portal/SagaKit';
import { CHIBI_FULL, CHIBI_HEAD } from '@/components/portal/HallMedia';
import { STUDENT as S } from '@/components/portal/StudentDesign';
import { Txt } from '@/components/ui';
import { homeOf, peopleIn, personOfArt, placesIn, type CastPerson, type CastPlace } from '@/lib/story-cast';

const RING = { ta: S.red, giac: '#334155' } as const;

/** Tranh toàn thân chibi của một nhân vật (nếu có) */
export const castArt = (p: CastPerson | null | undefined) => (p ? CHIBI_FULL[p.code] ?? null : null);
/** Có ảnh chibi để làm chân dung tròn */
const hasHead = (p: CastPerson): boolean => Boolean(CHIBI_HEAD[p.code]);

/** Hiện ra khi gắn vào (trượt nhẹ + rõ dần); đổi `id` là một lần hiện mới */
const SlideIn: React.FC<{ id: string; from: number; still: boolean; children: React.ReactNode; delay?: number; style?: object }> = ({ id, from, still, children, delay = 0, style }) => {
  const v = useRef(new Animated.Value(still ? 1 : 0)).current;
  useEffect(() => {
    if (still) { v.setValue(1); return undefined; }
    v.setValue(0);
    const a = Animated.timing(v, { toValue: 1, duration: 380, delay, easing: Easing.out(Easing.cubic), useNativeDriver: false });
    a.start();
    return () => a.stop();
  }, [id, still, v, delay]);
  return (
    <Animated.View style={[style, { opacity: v, transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [from, 0] }) }] }]}>
      {children}
    </Animated.View>
  );
};

/** Nhãn tên (dưới chân dung tròn, trên nhân vật đứng): tên dài xuống tối đa hai dòng trong bề rộng cho phép, không bị cắt */
export const NameTag: React.FC<{ name: string; side: CastPerson['side']; size: number; maxW?: number; testID?: string }> = ({ name, side, size, maxW, testID }) => (
  <View testID={testID} style={{ backgroundColor: '#ffffff', borderRadius: 12, borderWidth: 2, borderColor: RING[side], paddingHorizontal: 8, paddingVertical: 1, maxWidth: maxW ?? size * 2.4, alignSelf: 'center' }}>
    <Txt f="heavy" size={Math.max(10.5, Math.min(13, size * 0.2))} color={side === 'giac' ? '#334155' : S.redDeep} numberOfLines={2} center>{name}</Txt>
  </View>
);

/** Chân dung tròn có tên: ảnh chibi của nhân vật; người chưa có ảnh là lá cờ màu phe (chỉ dùng trên bản đồ) */
export const CastBadge: React.FC<{ person: CastPerson; size: number; maxW?: number }> = ({ person, size, maxW }) => (
  <View style={{ alignItems: 'center', gap: 3 }} accessible accessibilityLabel={`${person.name}${person.side === 'giac' ? ' (phía giặc)' : ''}`} testID={`cast-badge-${person.code}`}>
    <View style={{ width: size, height: size, borderRadius: size / 2, borderWidth: 3, borderColor: RING[person.side], backgroundColor: hasHead(person) ? '#ffffff' : RING[person.side], overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
      {hasHead(person) ? <Portrait code={person.code} size={size - 6} round /> : <Flag size={Math.round(size * 0.48)} color="#ffffff" strokeWidth={2.4} />}
    </View>
    <NameTag name={person.name} side={person.side} size={size} maxW={maxW} />
  </View>
);

/**
 * Người được nhắc trong câu đang đọc: chân dung tròn trượt vào (tối đa 2 người có ảnh chibi, bỏ người đang đứng toàn thân `skip`).
 * `at`: chỗ đặt (góc trên phải / trên trái); `stack` + `width`: xếp thành cột giữa khung rộng `width` (trang chân dung: khoảng trống giữa nhân vật và Rồng Con).
 * `campaignNo`: cuộc kháng chiến của chặng – nhận cả tước hiệu đứng một mình ("Thượng hoàng" năm 1285 / 1288 là Trần Thánh Tông, xem `peopleIn`).
 */
export const CastCameos: React.FC<{ text: string; size: number; still: boolean; skip?: string | null; at: { left?: number; right?: number; top: number }; stack?: boolean; width?: number; campaignNo?: number }> = ({ text, size, still, skip = null, at, stack = false, width, campaignNo }) => {
  const people = useMemo(() => peopleIn(text, campaignNo).filter((p) => p.code !== skip && hasHead(p)).slice(0, 2), [text, skip, campaignNo]);
  if (!people.length) return null;
  const right = at.right !== undefined;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', ...at, ...(width ? { width } : {}), flexDirection: stack ? 'column' : right ? 'row-reverse' : 'row', alignItems: stack ? 'center' : 'flex-start', gap: stack ? 10 : 8 }} testID="cast-cameos">
      {people.map((p, i) => (
        <SlideIn key={p.code} id={`${p.code}`} from={right ? 26 : -26} still={still} delay={i * 120}>
          <CastBadge person={p} size={size} maxW={width} />
        </SlideIn>
      ))}
    </View>
  );
};

/**
 * Người được nhắc trong một đoạn chữ, dạng chip nhỏ nằm cùng dòng chữ (13/12/2026, người dùng: ảnh nhân vật "đồng bộ … bộ thẻ, video, bài học, chặng xuất trận"):
 * lời kể trong trận đánh, khung đọc thẻ kiến thức, câu hỏi của bài quiz và Thách đấu. Chỉ người có ảnh chibi; bỏ người đang nói `skip`; không hoạt ảnh.
 * `exact` (câu hỏi): chỉ người có đúng tên hiển thị trong câu – câu hỏi gọi bằng tước hiệu ("Hoài Văn hầu là ai?") thì không hiện, vì nhãn tên sẽ lộ đáp án.
 * `campaignNo` (lời thoại trận đánh, thẻ kiến thức): như `CastCameos`, nhận cả tước hiệu đứng một mình theo cuộc kháng chiến của chặng.
 */
export const CastChips: React.FC<{ text: string; size: number; skip?: string | null; max?: number; exact?: boolean; campaignNo?: number; testID?: string }> = ({ text, size, skip = null, max = 3, exact = false, campaignNo, testID = 'cast-chips' }) => {
  const people = useMemo(() => peopleIn(text, campaignNo).filter((p) => p.code !== skip && hasHead(p) && (!exact || text.includes(p.name))).slice(0, max), [text, skip, max, exact, campaignNo]);
  if (!people.length) return null;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }} testID={testID}>
      {people.map((p) => (
        <View key={p.code} accessible accessibilityLabel={`${p.name}${p.side === 'giac' ? ' (phía giặc)' : ''}`} testID={`${testID}-${p.code}`}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#ffffff', borderRadius: 999, borderWidth: 2, borderColor: RING[p.side], paddingRight: 9 }}>
          <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
            <Portrait code={p.code} size={size} round />
          </View>
          <Txt f="heavy" size={Math.max(11.5, Math.min(13.5, size * 0.36))} color={p.side === 'giac' ? '#334155' : S.redDeep} numberOfLines={1}>{p.name}</Txt>
        </View>
      ))}
    </View>
  );
};

/**
 * Nhân vật đứng toàn thân của trang chân dung theo câu đang đọc: người đầu tiên câu nhắc tới có tranh toàn thân; câu không nhắc ai thì giữ người trước đó.
 * Đổi trang thì bắt đầu lại từ nhân vật của tranh trang đó.
 */
export function useCastLead(pageKey: string, art: string | null | undefined, campaignNo: number, text: string): CastPerson | null {
  const lead = useRef<{ page: string; person: CastPerson | null }>({ page: '', person: null });
  return useMemo(() => {
    if (lead.current.page !== pageKey) lead.current = { page: pageKey, person: personOfArt(art, campaignNo) };
    const next = peopleIn(text, campaignNo).find((p) => castArt(p));
    if (next) lead.current.person = next;
    return lead.current.person;
  }, [pageKey, art, campaignNo, text]);
}

/** Khung chứa tranh "contain" trong một khung W × H */
export function containBox(W: number, H: number, aspect: number): { left: number; top: number; w: number; h: number } {
  if (W / H > aspect) { const w = H * aspect; return { left: (W - w) / 2, top: 0, w, h: H }; }
  const h = W / aspect;
  return { left: 0, top: (H - h) / 2, w: W, h };
}

type Pos = { x: number; y: number };

/** Một chân dung đi trên bản đồ: tới các điểm `path` theo thứ tự (giảm chuyển động thì đứng thẳng ở điểm cuối) */
const MapToken: React.FC<{ person: CastPerson; path: Pos[]; box: { left: number; top: number; w: number; h: number }; size: number; still: boolean; stepKey: string }> = ({ person, path, box, size, still, stepKey }) => {
  const start = path[0];
  const xy = useRef(new Animated.ValueXY({ x: start.x, y: start.y })).current;
  useEffect(() => {
    const end = path[path.length - 1];
    if (still || path.length < 2) { xy.setValue(end); return undefined; }
    xy.setValue(path[0]);
    const legs = path.slice(1).map((p, i) => {
      const a = path[i];
      const dist = Math.hypot((p.x - a.x) * box.w, (p.y - a.y) * box.h);
      return Animated.timing(xy, { toValue: p, duration: Math.max(700, Math.min(2600, dist * 7)), easing: Easing.inOut(Easing.quad), useNativeDriver: false });
    });
    const run = Animated.sequence(legs);
    run.start();
    return () => run.stop();
  }, [stepKey, still]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Animated.View pointerEvents="none" testID={`cast-token-${person.code}`}
      style={{ position: 'absolute',
        left: xy.x.interpolate({ inputRange: [0, 1], outputRange: [box.left - size / 2, box.left + box.w - size / 2] }),
        top: xy.y.interpolate({ inputRange: [0, 1], outputRange: [box.top - size / 2, box.top + box.h - size / 2] }) }}>
      <CastBadge person={person} size={size} />
    </Animated.View>
  );
};

/** Địa danh vừa được nhắc: vòng sáng lan ra một lần, có tên */
const PlacePing: React.FC<{ place: CastPlace; box: { left: number; top: number; w: number; h: number }; size: number; still: boolean; stepKey: string }> = ({ place, box, size, still, stepKey }) => {
  const v = useRef(new Animated.Value(still ? 1 : 0)).current;
  useEffect(() => {
    if (still) { v.setValue(1); return undefined; }
    v.setValue(0);
    const a = Animated.timing(v, { toValue: 1, duration: 900, easing: Easing.out(Easing.quad), useNativeDriver: false });
    a.start();
    return () => a.stop();
  }, [stepKey, still, v]);
  const x = box.left + place.x * box.w, y = box.top + place.y * box.h;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: x - size, top: y - size, width: size * 2, height: size * 2, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={{ position: 'absolute', width: size * 2, height: size * 2, borderRadius: size, borderWidth: 3, borderColor: S.gold,
        opacity: v.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0.95, 0.7, 0.35] }), transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }] }} />
      <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: S.gold, borderWidth: 2, borderColor: '#ffffff' }} />
    </View>
  );
};

/**
 * Nhân vật trên bản đồ theo câu đang đọc: người câu nhắc tới đi tới (các) địa danh câu đó nhắc; người không kèm địa danh đứng ở chỗ cũ
 * (lần đầu: giặc ở phía bắc, quân ta ở kinh thành). `box` = chỗ tranh bản đồ trong khung.
 */
export const CastMap: React.FC<{ text: string; campaignNo: number; pageKey: string; box: { left: number; top: number; w: number; h: number }; still: boolean }> = ({ text, campaignNo, pageKey, box, still }) => {
  const where = useRef<{ page: string; at: Map<string, Pos>; shown: CastPerson[] }>({ page: '', at: new Map(), shown: [] });
  const size = Math.round(Math.max(34, Math.min(64, box.h * 0.13)));
  const step = `${pageKey}|${text}`;
  // mỗi câu tính một lần: đường đi của từng người (từ chỗ đang đứng qua các địa danh câu nhắc), nhớ chỗ đứng mới cho câu sau
  const { places, moves, keep } = useMemo(() => {
    if (where.current.page !== pageKey) where.current = { page: pageKey, at: new Map(), shown: [] };
    const people = peopleIn(text, campaignNo).slice(0, 2);
    const pls = placesIn(text, campaignNo);
    const mv = people.map((p) => {
      const from = where.current.at.get(p.code) ?? homeOf(p.side, campaignNo);
      return { p, path: [{ x: from.x, y: from.y }, ...pls.map((pl) => ({ x: pl.x, y: pl.y }))] as Pos[] };
    });
    for (const m of mv) where.current.at.set(m.p.code, m.path[m.path.length - 1]);
    // người đã hiện ở câu trước mà câu này không nhắc: vẫn đứng yên ở chỗ cũ (tối đa 3 người trên bản đồ)
    const kp = where.current.shown.filter((p) => !people.some((x) => x.code === p.code)).slice(0, Math.max(0, 3 - people.length))
      .map((p) => ({ p, at: where.current.at.get(p.code) ?? homeOf(p.side, campaignNo) }));
    where.current.shown = [...people, ...kp.map((k) => k.p)];
    return { places: pls, moves: mv, keep: kp };
  }, [pageKey, text, campaignNo]);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} testID="cast-map">
      {places.map((pl) => <PlacePing key={pl.key} place={pl} box={box} size={Math.round(size * 0.55)} still={still} stepKey={step} />)}
      {keep.map((k) => <MapToken key={k.p.code} person={k.p} path={[k.at]} box={box} size={Math.round(size * 0.85)} still stepKey={`${k.p.code}-stay`} />)}
      {moves.map((m) => <MapToken key={m.p.code} person={m.p} path={m.path} box={box} size={size} still={still} stepKey={step} />)}
    </View>
  );
};

/** Ảnh toàn thân của nhân vật đứng trong tranh chân dung, đổi người thì trượt vào */
export const CastFigure: React.FC<{ person: CastPerson | null; fallback: number | { uri?: string } | ReturnType<typeof castArt>; w: number; h: number; still: boolean; label: string }> = ({ person, fallback, w, h, still, label }) => {
  const src = castArt(person) ?? fallback;
  if (!src) return null;
  return (
    <SlideIn id={person?.code ?? 'trang'} from={-w * 0.25} still={still}>
      <Image source={src as never} resizeMode="contain" accessibilityLabel={person ? `Nhân vật: ${person.name}` : label} style={{ width: w, height: h }} />
    </SlideIn>
  );
};
