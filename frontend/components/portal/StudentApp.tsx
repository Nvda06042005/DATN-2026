/**
 * Trang học sinh (/hoc-sinh và đường dẫn riêng của trường với role=student) – Hành trình Đông A (xây dựng lại 15/11/2026).
 * Vòng chơi: chọn cuộc kháng chiến → chọn chặng trên bản đồ → nghe kể chuyện → học thẻ → trả lời câu hỏi → vào trận đánh → xem kết quả, nhận thưởng,
 * lưu tiến độ, mở chặng tiếp theo. Mọi điểm, sao, phần thưởng và việc mở khóa do máy chủ quyết định (/api/saga); giao diện chỉ gửi lệnh và vẽ lại.
 * Từ 20/11/2026, khung StudentWorkspace riêng cho học sinh THCS: sảnh phiêu lưu, cấp độ, nhiệm vụ, minh họa game và nút có chiều sâu.
 * Bảng màu chỉ áp dụng trong trang học sinh. Giữ các API, kiểm tra lớp và điều hướng hiện có; không khôi phục giao diện học sinh đã xóa.
 * Mục đang mở nằm trên URL (tab, c = cuộc kháng chiến, s = chặng, v = bước) nên Back / Forward / tải lại giữ đúng chỗ.
 * Mỗi lần chuyển mục, bộ điều hướng dựng một màn mới và giữ màn cũ ẩn bên dưới: màn không còn được xem thì gỡ hết nội dung (game Phaser, đồng hồ, phím tắt, hộp thoại)
 * để lúc nào cũng chỉ có một màn chơi đang chạy; khi quay lại, màn đó tải lại trạng thái chuẩn từ máy chủ.
 * 07/12/2026 (người dùng yêu cầu): thông báo ngắn và tin lên cấp không nổi giữa màn hình nữa mà lưu vào chuông; mọi trang có chân trang;
 * để trang mở qua đêm thì sang ngày mới vẫn được tính chuỗi ngày đăng nhập.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { useIsFocused, useLocalSearchParams, useNavigation, usePathname, useRouter, type Href } from 'expo-router';
import { BookOpen, GalleryHorizontalEnd, Target } from 'lucide-react-native';
import * as learningApi from '@/api/learningApi';
import { StudentCatalog, StudentInbox } from '@/components/portal/StudentClasses';
import { StudentDashboard } from '@/components/portal/StudentDashboard';
import { StudentProfileScreen } from '@/components/portal/StudentProfile';
import { QuestsScreen, ShopScreen } from '@/components/portal/StudentQuestsShop';
import { FramedAvatar, ProfileLook, TitleBadge } from '@/components/portal/SagaLook';
import * as authApi from '@/api/authApi';
import * as game from '@/api/gameApi';
import * as platform from '@/api/platformApi';
import * as saga from '@/lib/saga-api';
import { errorMessage, prefetch } from '@/api/client';
import type { NavLeaf } from '@/components/admin/AdminWorkspace';
import { useLoad } from '@/components/admin/kit';
import type { Session } from '@/components/auth';
import { SkyContext, useSkyLink } from '@/components/portal/CloudSky';
import { HelpCenter } from '@/components/portal/HelpCenter';
import { DetailSheet } from '@/components/portal/Library';
import { NoticeBell, SettingsButton } from '@/components/portal/NoticeCenter';
import { CollectionScreen, DuelScreen } from '@/components/portal/SagaExtras';
import { HomeScreen } from '@/components/portal/SagaHome';
import { Board, PageFooterContext, SagaHeader, SagaPage, type SagaNav, type SagaRoute, type SagaStep, type SagaTab } from '@/components/portal/SagaKit';
import { QuizScreen, SummaryScreen } from '@/components/portal/SagaLearn';
import { BattleScreen } from '@/components/portal/SagaPlay';
import { QuanLenhScreen } from '@/components/portal/SagaOrder';
import { StudentAiHub } from '@/components/ai/StudentAiHub';
import { StudentFooter, StudentWorkspace, type PrimarySection } from '@/components/portal/StudentWorkspace';
import { STUDENT_PALETTE } from '@/components/portal/StudentDesign';
import { AdminUiContext, useToast, useToastSink } from '@/components/ui';
import { usePortalTab } from '@/hooks/use-portal-tab';
import { ThemeContext } from '@/hooks/use-theme';
import { play, setSound, soundEnabled } from '@/lib/saga-sound';
import { RANKS, scholarRank } from '@/lib/scholar-rank';
import { addNote } from '@/lib/student-notes';
import type { Celebration } from '@/types/gamification';
import type { Prefs } from '@/types/platform';
import type { Completion, SagaHome } from '@/types/saga';

/**
 * Vừa đăng nhập thì vào Bảng điều khiển. Trang học sinh không có sảnh "Trang chủ" riêng: nút Trang chủ và logo mở trang chủ chung của website (/).
 * 04/12/2026 (người dùng yêu cầu): bỏ Câu hỏi ôn tập, Tư liệu, Kỳ thi; thêm Thách đấu; Thách đấu và Cửa hàng nằm trên thanh đầu trang.
 * 13/12/2026 (người dùng: "tin nhắn đang nằm ở trong khóa học, chuyển ra header"): Tin nhắn nằm trên thanh đầu trang, cột mục học tập còn Học, Nhiệm vụ, Bộ thẻ.
 */
const TABS: readonly SagaTab[] = ['bang-dieu-khien', 'chien-dich', 'thach-dau', 'cua-hang', 'nhiem-vu', 'bo-the', 'ho-so', 'hoi', 'lop-hoc', 'tin-nhan', 'tro-giup'];
/** Các mục nằm trên thanh đầu trang (không thuộc cột mục học tập bên trong Khóa học) */
const HEADER_TABS = ['bang-dieu-khien', 'thach-dau', 'cua-hang', 'hoi', 'tin-nhan', 'ho-so', 'tro-giup'] as const;
const isHeaderTab = (t: SagaTab): t is (typeof HEADER_TABS)[number] => (HEADER_TABS as readonly SagaTab[]).includes(t);
/** Chưa vào lớp nào: mở được các mục này, mục khác hiện danh sách lớp để em đăng ký bằng mã (16/11/2026) */
const BEFORE_CLASS: readonly SagaTab[] = ['bang-dieu-khien', 'ho-so', 'hoi', 'chien-dich', 'tin-nhan', 'tro-giup'];
/** Đường dẫn cũ → mục hiện nay */
const OLD_TABS: Record<string, SagaTab> = { ai: 'hoi', 'trang-chu': 'bang-dieu-khien', 'cau-hoi': 'thach-dau', 'ky-thi': 'thach-dau', 'tu-lieu': 'thach-dau' };
const STEPS: readonly SagaStep[] = ['lenh', 'hoc', 'luyen', 'dien-bien', 'tran', 'tong-ket'];
/** Cột mục học tập bên trong Khóa học */
const NAV: ReadonlyArray<NavLeaf<SagaTab>> = [
  { id: 'chien-dich', label: 'Học', icon: BookOpen },
  { id: 'nhiem-vu', label: 'Nhiệm vụ', icon: Target },
  { id: 'bo-the', label: 'Bộ thẻ', icon: GalleryHorizontalEnd },
];
const one = (v: string | string[] | undefined): string | undefined => (Array.isArray(v) ? v[0] : v);
const idOf = (v: string | undefined): number | null => (v && /^\d{1,9}$/.test(v) ? Number(v) : null);

/**
 * Dữ liệu dùng chung giữa các màn của cùng một phiên đăng nhập. Mỗi lần điều hướng là một màn mới (trạng thái React bắt đầu lại), nên:
 *  - trang chủ (cấp độ, vàng, chuỗi ngày) được nhớ theo token để số liệu không nháy về 0 rồi mới tải lại;
 *  - phần thưởng của chặng vừa hoàn thành được giữ tới khi màn tổng kết hiển thị xong.
 */
const HOME_CACHE = new Map<string, SagaHome>();
let pendingReward: { token: string; stageId: number; completion: Completion } | null = null;
/** Mã lớp mở từ tin nhắn: chuyển mục tạo màn mới nên giữ ngoài thành phần, như `pendingReward` (16/11/2026) */
let pendingJoin: { token: string; classId: number; code: string } | null = null;
/** Mã PIN phòng thi mở từ đường dẫn (?pin=): chuyển sang Thách đấu tạo màn mới nên giữ ngoài thành phần như `pendingJoin` (05/12/2026) */
let pendingPin: { token: string; pin: string } | null = null;
/**
 * Lớp em đã chọn ở danh sách lớp (bước đầu của Chiến dịch, đợt 5): nhớ trong bộ nhớ và sessionStorage của thẻ trình duyệt (chỉ mã người dùng và mã lớp,
 * không có token) để chuyển mục hay tải lại trang vẫn ở ba phần; đăng nhập lại thì bắt đầu từ danh sách lớp.
 */
let enteredClass: { user: number; classId: number } | null = null;
const ENTER_KEY = 'donga.student.entered-class';
function readEntered(user: number): number | null {
  if (enteredClass) return enteredClass.user === user ? enteredClass.classId : null;
  try {
    const v = JSON.parse(globalThis.sessionStorage?.getItem(ENTER_KEY) ?? 'null') as { user?: unknown; classId?: unknown } | null;
    if (v && v.user === user && Number.isInteger(v.classId)) { enteredClass = { user, classId: Number(v.classId) }; return enteredClass.classId; }
  } catch { /* trình duyệt chặn lưu trữ: chỉ nhớ trong bộ nhớ */ }
  return null;
}
function writeEntered(user: number, classId: number | null): void {
  enteredClass = classId ? { user, classId } : null;
  try { if (classId) globalThis.sessionStorage?.setItem(ENTER_KEY, JSON.stringify({ user, classId })); else globalThis.sessionStorage?.removeItem(ENTER_KEY); } catch { /* như trên */ }
}

/** Ngày theo giờ Việt Nam của máy đang dùng */
const vnDay = (): string => new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);

/** Website lên bản mới trước máy chủ vài phút: máy chủ chưa gửi chuỗi ngày học và tim thì dùng giá trị trống để trang vẫn mở được */
const withNew = (d: SagaHome): SagaHome => ({ ...d, hud: { ...d.hud, study: d.hud.study ?? { current: 0, longest: 0, today: true }, hearts: d.hud.hearts ?? { current: 0, max: 0, enabled: false, next_in_ms: null, regen_hours: 0 } } });

/** Câu báo tin vui lưu vào chuông; lên cấp và huy hiệu dùng đúng câu của thông báo máy chủ gửi sau đó để chuông không bị trùng (lib/student-notes) */
function cheer(x: Celebration): string | null {
  const p = x.payload, bonus = [p.reward_xp ? `+${p.reward_xp} điểm` : '', p.reward_gold || p.gold ? `+${p.reward_gold || p.gold} vàng` : ''].filter(Boolean).join(', ');
  if (x.kind === 'level_up') return `Em vừa lên cấp ${p.level}${p.title ? ` – ${p.title}` : ''}!`;
  if (x.kind === 'badge') return `Em vừa nhận huy hiệu “${p.name ?? 'mới'}”!`;
  if (x.kind === 'quest') return `Xong nhiệm vụ “${p.title ?? ''}”${bonus ? `: ${bonus}` : ''}`;
  return x.kind === 'goal' ? `Đạt mục tiêu điểm hôm nay${bonus ? `: ${bonus}` : ''}` : null;
}
/** Việc đáng mừng hơn đứng sau: được lưu sau cùng nên nằm đầu chuông và hiện ở dòng nhỏ dưới chuông */
const CHEER_ORDER = ['goal', 'quest', 'badge', 'level_up'];

function useHome(session: Session, active: boolean): { data: SagaHome | null; error: string | null; loading: boolean; reload: () => void; patchHud: SagaNav['patchHud'] } {
  const [data, setData] = useState<SagaHome | null>(() => HOME_CACHE.get(session.token) ?? null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(data === null);
  const [tick, setTick] = useState(0);
  const expired = useRef(session.expired);
  expired.current = session.expired;
  const asked = useRef(0);
  useEffect(() => {
    if (!active) return undefined; // màn đang ẩn không gọi máy chủ; khi được xem lại thì tải mới
    let live = true;
    asked.current = Date.now();
    setLoading(true);
    saga.home(session.token).then(withNew).then((d) => { HOME_CACHE.set(session.token, d); if (live) { setData(d); setError(null); setLoading(false); } }).catch((e) => {
      if (!live) return;
      if ((e as { status?: number }).status === 401) expired.current();
      setError(errorMessage(e, 'Chưa tải được dữ liệu. Thử lại sau ít phút.'));
      setLoading(false);
    });
    return () => { live = false; };
  }, [session.token, tick, active]);
  // em để trang mở qua đêm (treo máy): sang ngày mới thì tải lại, máy chủ báo chưa điểm danh và ngày mới được tính vào chuỗi đăng nhập.
  // so với ngày máy chủ gửi lần trước, hỏi lại cách nhau ít nhất 5 phút để máy chạy sai giờ không gọi liên tục
  const day = data?.hud.daily.day;
  useEffect(() => {
    if (!active || !day) return undefined;
    const check = (): void => { if (vnDay() !== day && Date.now() - asked.current > 5 * 60_000) setTick((n) => n + 1); };
    const timer = setInterval(check, 60_000);
    const doc = typeof document === 'undefined' ? null : document;
    doc?.addEventListener('visibilitychange', check);
    check();
    return () => { clearInterval(timer); doc?.removeEventListener('visibilitychange', check); };
  }, [active, day]);
  const patchHud = useCallback<SagaNav['patchHud']>((hud) => setData((d) => {
    if (!d) return d;
    const next = { ...d, hud: { ...d.hud, ...hud } };
    HOME_CACHE.set(session.token, next);
    return next;
  }), [session.token]);
  return { data, error, loading, reload: useCallback(() => setTick((n) => n + 1), []), patchHud };
}

export const StudentApp: React.FC<{ session: Session }> = ({ session }) => {
  const toast = useToast();
  const router = useRouter();
  const pathname = usePathname();
  const params = useLocalSearchParams<{ tab?: string | string[]; c?: string | string[]; s?: string | string[]; v?: string | string[]; n?: string | string[]; pin?: string | string[] }>();
  const [tab, setTab] = usePortalTab<SagaTab>('bang-dieu-khien', TABS);
  // mã PIN phòng thi trên đường dẫn (?pin=, đường dẫn thầy cô gửi): mở Thách đấu, điền sẵn mã rồi bỏ mã khỏi đường dẫn (05/12/2026)
  const [livePin, setLivePinState] = useState<string | null>(() => (pendingPin && pendingPin.token === session.token ? pendingPin.pin : null));
  const setLivePin = useCallback((pin: string | null) => { pendingPin = pin ? { token: session.token, pin } : null; setLivePinState(pin); }, [session.token]);
  useEffect(() => {
    const pin = one(params.pin);
    const to = pin ? (/^[0-9]{6}$/.test(pin) ? 'thach-dau' : (one(params.tab) as SagaTab | undefined)) : OLD_TABS[one(params.tab) ?? ''];
    if (pin || to) {
      if (pin && /^[0-9]{6}$/.test(pin)) setLivePin(pin);
      const keep = Object.fromEntries(Object.entries(params as Record<string, unknown>).filter(([k, val]) => k !== 'school' && k !== 'tab' && k !== 'pin' && val !== undefined));
      router.replace({ pathname, params: { ...keep, ...(to ? { tab: to } : {}) } } as Href);
    }
  }, [params, pathname, router, setLivePin]);
  // nút Trang chủ / logo ở thanh đầu: trang chủ chung của website
  const goSiteHome = useCallback(() => { router.push('/' as Href); }, [router]);
  const focused = useIsFocused();
  const navigation = useNavigation();
  // Bảng điều khiển cần thêm nhiệm vụ và giải đấu sau khi có dữ liệu trang đầu: gọi sẵn cùng lúc để không phải chờ nối đuôi
  useEffect(() => { if (tab === 'bang-dieu-khien') prefetch('/api/game/quests', session.token); }, [session.token]); // eslint-disable-line react-hooks/exhaustive-deps
  const home = useHome(session, focused);
  // mọi thông báo ngắn của trang học sinh được lưu vào chuông, không nổi giữa màn hình
  const userId = session.user.id;
  useToastSink(useCallback((msg: string) => addNote(userId, msg), [userId]), focused);
  // vào học lần đầu trong ngày: +5 điểm và ngày hôm nay được tính vào chuỗi ngày đăng nhập (04/12/2026)
  const newDay = home.data?.hud.checked_in === false;
  useEffect(() => {
    if (!newDay) return;
    game.checkIn(session.token).then((r) => { if (r.xp) toast(`+${r.xp} điểm vào học · chuỗi đăng nhập ${r.streak} ngày`); home.reload(); }).catch(() => undefined);
  }, [newDay, session.token, toast, home.reload]);
  // lớp của em, tin nhắn và mã lớp điền sẵn (mở từ tin nhắn) – 16/11/2026
  const [classTick, setClassTick] = useState(0);
  const [inboxTick, setInboxTick] = useState(0);
  const [prefill, setPrefillState] = useState<{ classId: number; code: string } | null>(() => (pendingJoin && pendingJoin.token === session.token ? { classId: pendingJoin.classId, code: pendingJoin.code } : null));
  const setPrefill = useCallback((p: { classId: number; code: string } | null) => { pendingJoin = p ? { token: session.token, ...p } : null; setPrefillState(p); }, [session.token]);
  const myClasses = useLoad(() => authApi.myClasses(session.token), [session.token, classTick], session.expired);
  const inbox = useLoad(() => learningApi.messageInbox(session.token), [session.token, inboxTick, focused], session.expired);
  const gated = Boolean(myClasses.data) && !(myClasses.data ?? []).some((k) => k.is_active);
  const [entered, setEnteredState] = useState<number | null>(() => readEntered(session.user.id));
  const [, setLeftClass] = useState(false);
  const enter = useCallback((id: number | null) => { writeEntered(session.user.id, id); setEnteredState(id); if (id !== null) setLeftClass(false); }, [session.user.id]);
  const cls = (myClasses.data ?? []).find((k) => k.is_active && k.id === entered) ?? null;
  const inClass = entered !== null && (!myClasses.data || cls !== null); // đang tải danh sách lớp thì vẫn ở ba phần, tránh nháy
  // chỉ nhận phần thưởng đang chờ của chính phiên này (đăng xuất rồi tài khoản khác đăng nhập trên cùng máy thì không thấy)
  const [reward, setRewardState] = useState<{ stageId: number; completion: Completion } | null>(() => (pendingReward && pendingReward.token === session.token ? { stageId: pendingReward.stageId, completion: pendingReward.completion } : null));
  const setReward = useCallback((r: { stageId: number; completion: Completion } | null) => { pendingReward = r ? { token: session.token, ...r } : null; setRewardState(r); }, [session.token]);
  const [prefs, setPrefs] = useState<Prefs | null>(null);
  useEffect(() => { if (focused) platform.prefs(session.token).then(setPrefs).catch(() => undefined); }, [focused, session.token]);
  const profile = useLoad(() => authApi.getProfile(session.token), [session.token, session.user.profile_confirmed_at, session.user.avatar_url, session.user.nickname, session.user.bio], session.expired);
  // đồng bộ tức thì tên hiển thị / ảnh đại diện khi chỉnh sửa ở Hồ sơ cá nhân hoặc mục Hồ sơ
  const userSyncKey = `${session.user.avatar_url ?? ''}|${session.user.nickname ?? ''}|${session.user.bio ?? ''}`;
  const prevSyncKey = useRef(userSyncKey);
  useEffect(() => {
    if (prevSyncKey.current !== userSyncKey) {
      prevSyncKey.current = userSyncKey;
      home.reload();
    }
  }, [userSyncKey, home.reload]);
  // 16/11/2026: bỏ nút loa ở thanh đầu theo yêu cầu – âm thanh trò chơi luôn tắt (tắt luôn cả lựa chọn đã bật trước đây)
  useEffect(() => { if (soundEnabled()) setSound(false); }, []);
  const [cite, setCite] = useState<{ type: string; id: number } | null>(null);

  const cNo = idOf(one(params.c)), stageId = idOf(one(params.s)), v = one(params.v), attemptNo = v === 'luyen' ? idOf(one(params.n)) : null;
  const route: SagaRoute = useMemo(() => ({ tab, c: cNo && cNo >= 1 && cNo <= 3 ? cNo : null, s: stageId, v: STEPS.includes(v as SagaStep) ? (v as SagaStep) : null, n: attemptNo }), [tab, cNo, stageId, v, attemptNo]);

  // bước 4 · Vào trận đánh phủ kín màn hình: không dựng nền mây, cột mục / thanh mục dưới đáy, kẻo trên điện thoại thanh mục đè lên nút của trận (06/12/2026)
  const inBattle = route.tab === 'chien-dich' && route.s !== null && route.v === 'tran';
  // nền tầng mây theo bậc danh hiệu; lên bậc ngay trong trận thì ra khỏi trận mới đổi trời
  const rank = home.data && !inBattle ? scholarRank(home.data.campaigns).level : null;
  const sky = useSkyLink(userId, rank);
  useEffect(() => { if (sky.rise && rank !== null) toast(`Em lên ${RANKS[rank].name}! Bầu trời của em đổi màu rồi.`); }, [sky.rise]); // eslint-disable-line react-hooks/exhaustive-deps

  const go = useCallback<SagaNav['go']>((next, to = {}, mode = 'push') => {
    const target = { c: to.c ?? null, s: to.s ?? null, v: to.v ?? null, n: to.n ?? null };
    if (next === route.tab && target.c === route.c && target.s === route.s && target.v === route.v && target.n === (route.n ?? null)) return; // đang ở đúng màn này
    const extra = { c: target.c ? String(target.c) : undefined, s: target.s ? String(target.s) : undefined, v: target.v ?? undefined, n: target.n ? String(target.n) : undefined };
    if (mode === 'params') { router.setParams({ ...extra, tab: next }); return; }
    if (mode === 'push') { setTab(next, extra); return; }
    const keep = Object.fromEntries(Object.entries(params as Record<string, unknown>).filter(([k, val]) => !['school', 'tab', 'c', 's', 'v', 'n'].includes(k) && val !== undefined));
    router.replace({ pathname, params: { ...keep, ...extra, tab: next } } as Href);
  }, [params, pathname, route, router, setTab]);

  const back = useCallback<SagaNav['back']>((tabTo, to = {}) => {
    const st = navigation.getState() as { index: number; routes: Array<{ key: string; name: string; params?: Record<string, string | string[] | undefined> }> } | undefined;
    const cur = st?.routes[st.index], prev = st && st.index > 0 ? st.routes[st.index - 1] : undefined;
    const p = prev?.params ?? {}, q = cur?.params ?? {};
    const prevTab = TABS.includes(one(p.tab) as SagaTab) ? one(p.tab) : 'chien-dich';
    const near = Boolean(prev && cur) && prev!.name === cur!.name && one(p.school) === one(q.school) && one(p.role) === one(q.role) && prevTab === tabTo;
    const same = near && idOf(one(p.c)) === (to.c ?? null) && idOf(one(p.s)) === (to.s ?? null) && (one(p.v) || null) === (to.v ?? null) && idOf(one(p.n)) === (to.n ?? null);
    if (same && router.canGoBack()) { router.back(); return; }
    // 12/12/2026: về bản đồ Hành trình (có hay không bảng chặng, cùng hay khác phần) khi trước đó là mục bản đồ: ghi phần / chặng vào chính
    // mục bản đồ đó rồi lùi về nó. Không thay bước bằng một mục bản đồ thứ hai – đóng bảng chặng rồi bấm quay lại sẽ gặp lại bản đồ.
    // Từ 13/12/2026 mỗi bước là một mục lịch sử riêng (người dùng: từ trang kết quả mở Bước 1 rồi bấm quay lại của trình duyệt thì phải về trang
    // kết quả, không ra lộ trình), nên mục bản đồ có thể nằm sau vài mục bước của cùng chặng: lùi một lần qua hết các mục bước đó (POP nhiều mục).
    // Các lệnh cùng vào hàng đợi điều hướng của expo-router nên chạy đúng thứ tự: đổi tham số mục bản đồ (theo khóa) rồi mới lùi.
    if (st && cur && tabTo === 'chien-dich' && to.c != null && (to.v ?? null) === null) {
      const shell = (r: { name: string; params?: Record<string, string | string[] | undefined> }): boolean =>
        r.name === cur.name && one(r.params?.school) === one(q.school) && one(r.params?.role) === one(q.role) && (TABS.includes(one(r.params?.tab) as SagaTab) ? one(r.params?.tab) : 'chien-dich') === 'chien-dich';
      const stageNow = idOf(one(q.s));
      let k = st.index - 1;
      while (k >= 0 && shell(st.routes[k]) && one(st.routes[k].params?.v) && idOf(one(st.routes[k].params?.s)) === stageNow) k -= 1;
      const target = k >= 0 ? st.routes[k] : undefined;
      if (target && shell(target) && !one(target.params?.v) && idOf(one(target.params?.c)) !== null) {
        navigation.dispatch({ type: 'SET_PARAMS', payload: { params: { c: String(to.c), s: to.s != null ? String(to.s) : undefined } }, source: target.key });
        const count = st.index - k;
        if (count === 1) router.back(); else navigation.dispatch({ type: 'POP', payload: { count } });
        return;
      }
    }
    go(tabTo, to, 'replace');
  }, [go, navigation, router]);

  const nav: SagaNav = useMemo(() => ({ route, go, back, home: home.data, refresh: home.reload, patchHud: home.patchHud, reward, setReward }), [route, go, back, home.data, home.reload, home.patchHud, reward, setReward]);

  // chúc mừng do máy chủ ghi lại (lên cấp, nhiệm vụ, huy hiệu, mục tiêu ngày): lưu hết vào chuông rồi báo đã xem
  const seen = useRef(false);
  const unseen = home.data?.hud.unseen_celebrations ?? 0;
  // đang ở giữa một bước của chặng thì chưa báo (không chen ngang màn chơi); tới màn tổng kết hoặc màn khác mới hiện
  const midStep = route.v !== null && route.v !== 'tong-ket';
  useEffect(() => {
    if (!unseen || seen.current || !focused || midStep) return;
    seen.current = true;
    game.celebrations(session.token).then((list) => {
      const lines = [...list].sort((a, b) => CHEER_ORDER.indexOf(a.kind) - CHEER_ORDER.indexOf(b.kind) || a.id - b.id).map(cheer).filter((t): t is string => Boolean(t));
      lines.forEach((t) => addNote(userId, t, 'achievement'));
      if (lines.length) { toast(lines[lines.length - 1]); play('reward'); }
      if (list.length) return game.ackCelebrations(session.token, list.map((x) => x.id));
      return undefined;
    }).catch(() => undefined).finally(() => { seen.current = false; });
  }, [unseen, focused, midStep, session.token, toast, userId]);

  // chọn lại mục đang mở (bấm "Học" khi đang xem bản đồ, có / không bảng chặng): đổi ngay trên mục lịch sử hiện tại, không thêm mục bản đồ thứ hai (12/12/2026)
  const pick = (id: SagaTab): void => go(id, { c: null, s: null, v: null }, id === route.tab && route.v === null ? 'params' : 'push');
  const openCourses = (): void => { setLeftClass(true); enter(null); pick('lop-hoc'); };
  const unread = (inbox.data ?? []).filter((m) => !m.read_at).length;
  const stage = route.s !== null && route.c !== null && route.v !== null ? { session, nav, stageId: route.s, campaignNo: route.c } : null;
  // Khóa học: danh sách lớp của trường (vách gỗ thẻ Khuê Văn Các); bấm VÀO LỚP mới vào bên trong lớp với thanh con các mục học tập
  const catalog = (
    <StudentCatalog session={session} home={home.data} prefill={prefill} onPrefillUsed={() => setPrefill(null)}
      onJoined={(k) => { setClassTick((n) => n + 1); nav.refresh(); enter(k.id); pick('chien-dich'); }} onEnter={(k) => { enter(k.id); pick('chien-dich'); }} />
  );
  // màn đang nằm ẩn dưới một màn khác: không dựng gì để game, đồng hồ, phím tắt và hộp thoại của nó được gỡ sạch
  if (!focused) return <View style={{ flex: 1 }} testID="student-app-hidden" />;

  const joinFirst = gated && !BEFORE_CLASS.includes(route.tab);
  const body = route.tab === 'bang-dieu-khien' ? (
      <StudentDashboard
        session={session}
        nav={nav}
        loading={home.loading}
        error={home.error}
        onOpenCourses={openCourses}
      />
    )
    : route.tab === 'ho-so' ? <StudentProfileScreen session={session} nav={nav} schoolName={profile.data?.school?.name ?? null} className={cls?.name ?? (myClasses.data ?? []).find((k) => k.is_active)?.name ?? null} />
    : route.tab === 'hoi' ? (
      <SagaPage testID="saga-ask">
        <SagaHeader title="Trợ lý học tập" subtitle="Đánh giá năng lực, lộ trình bứt phá và hỏi đáp Tiểu Tướng." />
        <Board>
          <StudentAiHub
            session={session}
            campaigns={home.data?.campaigns ?? []}
            onOpen={(type, id) => setCite({ type, id })}
            onPractice={() => pick('thach-dau')}
            onLearn={() => pick('chien-dich')}
            onOpenCampaign={(campaignNo) => {
              const activeClass = cls ?? (myClasses.data ?? []).find((k) => k.is_active) ?? null;
              if (activeClass && entered === null) enter(activeClass.id);
              go('chien-dich', { c: campaignNo, s: null, v: null });
            }}
          />
        </Board>
      </SagaPage>
    )
    : route.tab === 'tro-giup' ? (
      <SagaPage testID="saga-help">
        <SagaHeader title="Trợ giúp" subtitle="Hướng dẫn, câu hỏi thường gặp và gửi yêu cầu hỗ trợ." />
        <Board><HelpCenter session={session} /></Board>
      </SagaPage>
    )
    : joinFirst || route.tab === 'lop-hoc' ? catalog
    : route.tab === 'thach-dau' ? <DuelScreen session={session} nav={nav} pin={livePin} onPinUsed={() => setLivePin(null)} />
    : route.tab === 'cua-hang' ? <ShopScreen session={session} nav={nav} />
    : route.tab === 'tin-nhan' ? <StudentInbox session={session} onRead={() => setInboxTick((n) => n + 1)} onJoinCode={(classId, code) => { setPrefill({ classId, code }); enter(null); pick('lop-hoc'); }} />
    : route.tab === 'chien-dich'
    ? gated ? catalog
      // 12/12/2026: Xếp diễn biến nằm cuối video của bước 1 – đường dẫn cũ v=dien-bien mở bước 1
      : stage && (route.v === 'lenh' || route.v === 'dien-bien') ? <QuanLenhScreen key={`lenh${stage.stageId}`} {...stage} />
      // 12/12/2026 (người dùng: bỏ 4 ô thẻ ở bước 2, thay bằng bài kiểm tra kiểu Moodle): bước 2 chỉ còn bài quiz tổng – đường dẫn cũ v=hoc cũng mở bài này
      : stage && (route.v === 'hoc' || route.v === 'luyen') ? <QuizScreen key={`luyen${stage.stageId}`} {...stage} />
      : stage && route.v === 'tran' ? <BattleScreen key={`tran${stage.stageId}`} {...stage} />
      : stage && route.v === 'tong-ket' ? <SummaryScreen key={`tk${stage.stageId}`} {...stage} />
      // 12/12/2026: chỉ còn một trang bản đồ – ?c=phần (và ?s=chặng để mở bảng thông tin chặng) cũng mở trang chủ Hành trình, cuộn tới phần đó
      : route.c !== null || inClass ? <HomeScreen session={session} nav={nav} loading={home.loading} error={home.error} cls={cls} onLeave={() => { setLeftClass(true); enter(null); }} /> : catalog
    : route.tab === 'nhiem-vu' ? <QuestsScreen session={session} nav={nav} />
    : <CollectionScreen session={session} nav={nav} />;

  const questsLeft = home.data?.daily ? Math.max(0, home.data.daily.total - home.data.daily.done_count) : 0;
  const navItems = NAV.filter((it) => !gated || BEFORE_CLASS.includes(it.id)).map((it) => (
    it.id === 'nhiem-vu' && questsLeft ? { ...it, count: questsLeft } : it
  ));
  const showSubNav = inClass && route.tab !== 'lop-hoc' && !isHeaderTab(route.tab) && !inBattle;
  const primaryActive: PrimarySection = isHeaderTab(route.tab) && !joinFirst ? route.tab : 'khoa-hoc';
  const openPrimary = (id: PrimarySection): void => { if (id === 'trang-chu') goSiteHome(); else if (id === 'khoa-hoc') openCourses(); else pick(id); };
  const extra = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <SettingsButton session={session} prefs={prefs} onSaved={setPrefs} />
      <NoticeBell session={session} notesOf={userId} onGo={(n) => pick(n.kind === 'support' ? 'tro-giup' : n.kind === 'exam' || n.kind === 'duel' ? 'thach-dau' : n.kind === 'message' ? 'tin-nhan' : 'chien-dich')} />
    </View>
  );

  const equippedOutfit = home.data?.equipment?.outfit ?? null;
  const topAvatar = home.data?.look?.frame || home.data?.look?.avatar ? <FramedAvatar name={session.user.full_name} uri={session.user.avatar_url} size={34} frame={home.data.look.frame} preset={home.data.look.avatar} flag={home.data.look.flag} outfit={equippedOutfit} testID="top-framed-avatar" />
    : <FramedAvatar name={session.user.full_name} uri={session.user.avatar_url} size={34} flag={home.data?.look?.flag} outfit={equippedOutfit} testID="top-framed-avatar" />;
  const profAvatar = <FramedAvatar name={session.user.full_name} uri={session.user.avatar_url} size={56} frame={home.data?.look?.frame} preset={home.data?.look?.avatar} flag={home.data?.look?.flag} outfit={equippedOutfit} testID="profile-framed-avatar" />;
  const profExtra = <ProfileLook session={session} onChanged={home.reload} />;

  const footer = (onTop: () => void) => <StudentFooter onPrimary={openPrimary} onInfo={(path) => router.push(path as Href)} onTop={onTop} />;
  return (
    <ThemeContext.Provider value={{ c: STUDENT_PALETTE, dark: false }}>
    <AdminUiContext.Provider value={false}>
    <SkyContext.Provider value={inBattle ? null : sky}>
    <PageFooterContext.Provider value={inBattle ? null : footer}>
      <View style={{ flex: 1 }} testID="student-app">
            <StudentWorkspace session={session} nav={navItems} active={route.tab === 'lop-hoc' ? 'chien-dich' : route.tab} onSelect={pick}
              onPrimary={openPrimary} primaryActive={primaryActive} primaryCounts={{ 'thach-dau': home.data?.duel_invites, 'tin-nhan': unread }} showSubNav={showSubNav}
              home={home.data}
              avatar={topAvatar}
              profileAvatar={profAvatar}
              profileExtra={profExtra}
              roleLine={home.data?.look?.title ? <TitleBadge title={home.data.look.title} testID="top-title" /> : undefined} schoolName={profile.data?.school?.name} extra={extra}>
              {body}
            </StudentWorkspace>
        {cite ? <DetailSheet session={session} type={cite.type} id={cite.id} onClose={() => setCite(null)} onOpen={(type, id) => setCite({ type, id })} /> : null}
      </View>
    </PageFooterContext.Provider>
    </SkyContext.Provider>
    </AdminUiContext.Provider>
    </ThemeContext.Provider>
  );
};
