/**
 * Trang học sinh (/hoc-sinh và đường dẫn riêng của trường với role=student) – Hành trình Đông A (xây dựng lại 15/11/2026).
 * Vòng chơi: chọn cuộc kháng chiến → chọn chặng trên bản đồ → nghe kể chuyện → học thẻ → trả lời câu hỏi → vào trận đánh → xem kết quả, nhận thưởng,
 * lưu tiến độ, mở chặng tiếp theo. Mọi điểm, sao, phần thưởng và việc mở khóa do máy chủ quyết định (/api/saga); giao diện chỉ gửi lệnh và vẽ lại.
 * Từ 20/11/2026, khung StudentWorkspace riêng cho học sinh THCS: sảnh phiêu lưu, cấp độ, nhiệm vụ, minh họa game và nút có chiều sâu.
 * Bảng màu chỉ áp dụng trong trang học sinh. Giữ các API, kiểm tra lớp và điều hướng hiện có; không khôi phục giao diện học sinh đã xóa.
 * Mục đang mở nằm trên URL (tab, c = cuộc kháng chiến, s = chặng, v = bước) nên Back / Forward / tải lại giữ đúng chỗ.
 * Mỗi lần chuyển mục, bộ điều hướng dựng một màn mới và giữ màn cũ ẩn bên dưới: màn không còn được xem thì gỡ hết nội dung (game Phaser, đồng hồ, phím tắt, hộp thoại)
 * để lúc nào cũng chỉ có một màn chơi đang chạy; khi quay lại, màn đó tải lại trạng thái chuẩn từ máy chủ.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { useIsFocused, useLocalSearchParams, useNavigation, usePathname, useRouter, type Href } from 'expo-router';
import { BookOpen, GalleryHorizontalEnd, Mail, Target } from 'lucide-react-native';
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
import { HelpPage } from '@/components/portal/HelpCenter';
import { DetailSheet } from '@/components/portal/Library';
import { NoticeBell, SettingsButton } from '@/components/portal/NoticeCenter';
import { CollectionScreen, DuelScreen } from '@/components/portal/SagaExtras';
import { CampaignScreen, HomeScreen } from '@/components/portal/SagaHome';
import { SagaHeader, SagaPage, num, type SagaNav, type SagaRoute, type SagaStep, type SagaTab } from '@/components/portal/SagaKit';
import { PracticeScreen, SummaryScreen } from '@/components/portal/SagaLearn';
import { LessonScreen } from '@/components/portal/SagaSeal';
import { BattleScreen } from '@/components/portal/SagaPlay';
import { QuanLenhScreen } from '@/components/portal/SagaOrder';
import { StudentAiHub } from '@/components/ai/StudentAiHub';
import { StudentWorkspace, type PrimarySection } from '@/components/portal/StudentWorkspace';
import { STUDENT_PALETTE } from '@/components/portal/StudentDesign';
import { AdminUiContext, Btn, Sheet, Txt, useToast } from '@/components/ui';
import { usePortalTab } from '@/hooks/use-portal-tab';
import { ThemeContext } from '@/hooks/use-theme';
import { play, setSound, soundEnabled } from '@/lib/saga-sound';
import type { Prefs } from '@/types/platform';
import type { Completion, SagaHome } from '@/types/saga';

/**
 * Vừa đăng nhập thì vào Bảng điều khiển. Trang học sinh không có sảnh "Trang chủ" riêng: nút Trang chủ và logo mở trang chủ chung của website (/).
 * 04/12/2026 (người dùng yêu cầu): bỏ Câu hỏi ôn tập, Tư liệu, Kỳ thi; thêm Thách đấu; Thách đấu và Cửa hàng nằm trên thanh đầu trang.
 */
const TABS: readonly SagaTab[] = ['bang-dieu-khien', 'chien-dich', 'thach-dau', 'cua-hang', 'nhiem-vu', 'bo-the', 'ho-so', 'hoi', 'lop-hoc', 'tin-nhan', 'tro-giup'];
/** Các mục nằm trên thanh đầu trang (không thuộc cột mục học tập bên trong Khóa học của tôi) */
const HEADER_TABS = ['bang-dieu-khien', 'thach-dau', 'cua-hang', 'hoi', 'ho-so', 'tro-giup'] as const;
const isHeaderTab = (t: SagaTab): t is (typeof HEADER_TABS)[number] => (HEADER_TABS as readonly SagaTab[]).includes(t);
/** Chưa vào lớp nào: mở được các mục này, mục khác hiện danh sách lớp để em đăng ký bằng mã (16/11/2026) */
const BEFORE_CLASS: readonly SagaTab[] = ['bang-dieu-khien', 'ho-so', 'hoi', 'chien-dich', 'tin-nhan', 'tro-giup'];
/** Đường dẫn cũ → mục hiện nay */
const OLD_TABS: Record<string, SagaTab> = { ai: 'hoi', 'trang-chu': 'bang-dieu-khien', 'cau-hoi': 'thach-dau', 'ky-thi': 'thach-dau', 'tu-lieu': 'thach-dau' };
const STEPS: readonly SagaStep[] = ['lenh', 'hoc', 'luyen', 'tran', 'tong-ket'];
/** Cột mục học tập bên trong Khóa học của tôi */
const NAV: ReadonlyArray<NavLeaf<SagaTab>> = [
  { id: 'chien-dich', label: 'Học', icon: BookOpen },
  { id: 'nhiem-vu', label: 'Nhiệm vụ', icon: Target },
  { id: 'bo-the', label: 'Bộ thẻ', icon: GalleryHorizontalEnd },
  { id: 'tin-nhan', label: 'Tin nhắn', icon: Mail },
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

function useHome(session: Session, active: boolean): { data: SagaHome | null; error: string | null; loading: boolean; reload: () => void } {
  const [data, setData] = useState<SagaHome | null>(() => HOME_CACHE.get(session.token) ?? null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(data === null);
  const [tick, setTick] = useState(0);
  const expired = useRef(session.expired);
  expired.current = session.expired;
  useEffect(() => {
    if (!active) return undefined; // màn đang ẩn không gọi máy chủ; khi được xem lại thì tải mới
    let live = true;
    setLoading(true);
    saga.home(session.token).then((d) => { HOME_CACHE.set(session.token, d); if (live) { setData(d); setError(null); setLoading(false); } }).catch((e) => {
      if (!live) return;
      if ((e as { status?: number }).status === 401) expired.current();
      setError(errorMessage(e, 'Chưa tải được dữ liệu. Thử lại sau ít phút.'));
      setLoading(false);
    });
    return () => { live = false; };
  }, [session.token, tick, active]);
  return { data, error, loading, reload: useCallback(() => setTick((n) => n + 1), []) };
}

export const StudentApp: React.FC<{ session: Session }> = ({ session }) => {
  const c = STUDENT_PALETTE;
  const toast = useToast();
  const router = useRouter();
  const pathname = usePathname();
  const params = useLocalSearchParams<{ tab?: string | string[]; c?: string | string[]; s?: string | string[]; v?: string | string[]; pin?: string | string[] }>();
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
  useEffect(() => { if (tab === 'bang-dieu-khien') for (const path of ['/api/game/quests', '/api/game/league']) prefetch(path, session.token); }, [session.token]); // eslint-disable-line react-hooks/exhaustive-deps
  const home = useHome(session, focused);
  // vào học lần đầu trong ngày: +5 điểm và ngày hôm nay được tính vào chuỗi ngày học (04/12/2026)
  const newDay = home.data?.hud.checked_in === false;
  useEffect(() => {
    if (!newDay) return;
    game.checkIn(session.token).then((r) => { if (r.xp) toast(`+${r.xp} điểm vào học · chuỗi ${r.streak} ngày`); home.reload(); }).catch(() => undefined);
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
  // đồng bộ tức thì tên hiển thị / ảnh đại diện khi chỉnh sửa ở Hồ sơ cá nhân hoặc Hồ sơ của em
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
  const [levelUp, setLevelUp] = useState<{ level: number; title: string } | null>(null);
  const [cite, setCite] = useState<{ type: string; id: number } | null>(null);

  const cNo = idOf(one(params.c)), stageId = idOf(one(params.s)), v = one(params.v);
  const route: SagaRoute = useMemo(() => ({ tab, c: cNo && cNo >= 1 && cNo <= 3 ? cNo : null, s: stageId, v: STEPS.includes(v as SagaStep) ? (v as SagaStep) : null }), [tab, cNo, stageId, v]);

  const go = useCallback<SagaNav['go']>((next, to = {}, mode = 'push') => {
    const target = { c: to.c ?? null, s: to.s ?? null, v: to.v ?? null };
    if (next === route.tab && target.c === route.c && target.s === route.s && target.v === route.v) return; // đang ở đúng màn này
    const extra = { c: target.c ? String(target.c) : undefined, s: target.s ? String(target.s) : undefined, v: target.v ?? undefined };
    if (mode === 'params') { router.setParams({ ...extra, tab: next }); return; }
    if (mode === 'push') { setTab(next, extra); return; }
    const keep = Object.fromEntries(Object.entries(params as Record<string, unknown>).filter(([k, val]) => !['school', 'tab', 'c', 's', 'v'].includes(k) && val !== undefined));
    router.replace({ pathname, params: { ...keep, ...extra, tab: next } } as Href);
  }, [params, pathname, route, router, setTab]);

  const back = useCallback<SagaNav['back']>((tabTo, to = {}) => {
    const st = navigation.getState() as { index: number; routes: Array<{ name: string; params?: Record<string, string | string[] | undefined> }> } | undefined;
    const cur = st?.routes[st.index], prev = st && st.index > 0 ? st.routes[st.index - 1] : undefined;
    const p = prev?.params ?? {}, q = cur?.params ?? {};
    const prevTab = TABS.includes(one(p.tab) as SagaTab) ? one(p.tab) : 'chien-dich';
    const same = Boolean(prev && cur) && prev!.name === cur!.name && one(p.school) === one(q.school) && one(p.role) === one(q.role) && prevTab === tabTo
      && idOf(one(p.c)) === (to.c ?? null) && idOf(one(p.s)) === (to.s ?? null) && (one(p.v) || null) === (to.v ?? null);
    if (same && router.canGoBack()) router.back(); else go(tabTo, to, 'replace');
  }, [go, navigation, router]);

  const nav: SagaNav = useMemo(() => ({ route, go, back, home: home.data, refresh: home.reload, reward, setReward }), [route, go, back, home.data, home.reload, reward, setReward]);

  // chúc mừng do máy chủ ghi lại (lên cấp, nhiệm vụ, huy hiệu): hiện một lần rồi báo đã xem
  const seen = useRef(false);
  const unseen = home.data?.hud.unseen_celebrations ?? 0;
  // đang ở giữa một bước của chặng thì chưa báo (không chen ngang màn chơi); tới màn tổng kết hoặc màn khác mới hiện
  const midStep = route.v !== null && route.v !== 'tong-ket';
  useEffect(() => {
    if (!unseen || seen.current || !focused || midStep) return;
    seen.current = true;
    game.celebrations(session.token).then((list) => {
      const up = list.filter((x) => x.kind === 'level_up').sort((a, b) => Number(b.payload.level ?? 0) - Number(a.payload.level ?? 0))[0];
      if (up) { setLevelUp({ level: Number(up.payload.level ?? 1), title: String(up.payload.title ?? '') }); play('reward'); }
      const note = list.find((x) => x.kind === 'quest') ?? list.find((x) => x.kind === 'badge') ?? list.find((x) => x.kind === 'goal');
      if (note) toast(note.kind === 'quest' ? `Xong nhiệm vụ “${String(note.payload.title ?? '')}”` : note.kind === 'badge' ? `Huy hiệu mới: ${String(note.payload.name ?? '')}` : 'Đạt mục tiêu điểm hôm nay!');
      if (list.length) return game.ackCelebrations(session.token, list.map((x) => x.id));
      return undefined;
    }).catch(() => undefined).finally(() => { seen.current = false; });
  }, [unseen, focused, midStep, session.token, toast]);

  const pick = (id: SagaTab): void => go(id, { c: null, s: null, v: null });
  const openCourses = (): void => { setLeftClass(true); enter(null); pick('lop-hoc'); };
  const unread = (inbox.data ?? []).filter((m) => !m.read_at).length;
  const stage = route.s !== null && route.c !== null && route.v !== null ? { session, nav, stageId: route.s, campaignNo: route.c } : null;
  // Khóa học của tôi: danh sách lớp của trường (vách gỗ thẻ Khuê Văn Các); bấm VÀO LỚP mới vào bên trong lớp với thanh con các mục học tập
  const catalog = (
    <StudentCatalog session={session} home={home.data} onInbox={() => pick('tin-nhan')} unreadInbox={unread} prefill={prefill} onPrefillUsed={() => setPrefill(null)}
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
        <SagaHeader title="Hỏi Tiểu Tướng" subtitle="Hỏi bất cứ điều gì về ba lần kháng chiến." />
        <StudentAiHub session={session} onOpen={(type, id) => setCite({ type, id })} onPractice={() => pick('thach-dau')} onLearn={() => pick('chien-dich')} />
      </SagaPage>
    )
    : route.tab === 'tro-giup' ? <HelpPage session={session} />
    : joinFirst || route.tab === 'lop-hoc' ? catalog
    : route.tab === 'thach-dau' ? <DuelScreen session={session} nav={nav} pin={livePin} onPinUsed={() => setLivePin(null)} />
    : route.tab === 'cua-hang' ? <ShopScreen session={session} nav={nav} />
    : route.tab === 'tin-nhan' ? <StudentInbox session={session} onRead={() => setInboxTick((n) => n + 1)} onJoinCode={(classId, code) => { setPrefill({ classId, code }); enter(null); pick('lop-hoc'); }} />
    : route.tab === 'chien-dich'
    ? gated ? catalog
      : stage && route.v === 'lenh' ? <QuanLenhScreen key={`lenh${stage.stageId}`} {...stage} />
      : stage && route.v === 'hoc' ? <LessonScreen key={`hoc${stage.stageId}`} {...stage} />
      : stage && route.v === 'luyen' ? <PracticeScreen key={`luyen${stage.stageId}`} {...stage} />
      : stage && route.v === 'tran' ? <BattleScreen key={`tran${stage.stageId}`} {...stage} />
      : stage && route.v === 'tong-ket' ? <SummaryScreen key={`tk${stage.stageId}`} {...stage} />
      : route.c !== null ? <CampaignScreen key="campaign" session={session} nav={nav} no={route.c} />
      : inClass ? <HomeScreen session={session} nav={nav} loading={home.loading} error={home.error} cls={cls} onLeave={() => { setLeftClass(true); enter(null); }} /> : catalog
    : route.tab === 'nhiem-vu' ? <QuestsScreen session={session} nav={nav} />
    : <CollectionScreen session={session} nav={nav} />;

  const questsLeft = home.data?.daily ? Math.max(0, home.data.daily.total - home.data.daily.done_count) : 0;
  const navItems = NAV.filter((it) => !gated || BEFORE_CLASS.includes(it.id)).map((it) => (
    it.id === 'nhiem-vu' && questsLeft ? { ...it, count: questsLeft }
      : it.id === 'tin-nhan' && unread ? { ...it, count: unread }
      : it
  ));
  // bước 4 · Vào trận đánh phủ kín màn hình: không dựng cột mục / thanh mục dưới đáy, kẻo trên điện thoại thanh mục đè lên nút của trận (06/12/2026)
  const inBattle = route.tab === 'chien-dich' && route.s !== null && route.v === 'tran';
  const showSubNav = inClass && route.tab !== 'lop-hoc' && !isHeaderTab(route.tab) && !inBattle;
  const primaryActive: PrimarySection = isHeaderTab(route.tab) && !joinFirst ? route.tab : 'khoa-hoc';
  const openPrimary = (id: PrimarySection): void => { if (id === 'trang-chu') goSiteHome(); else if (id === 'khoa-hoc') openCourses(); else pick(id); };
  const extra = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <SettingsButton session={session} prefs={prefs} onSaved={setPrefs} />
      <NoticeBell session={session} onGo={(n) => pick(n.kind === 'support' ? 'tro-giup' : n.kind === 'exam' || n.kind === 'duel' ? 'thach-dau' : n.kind === 'message' ? 'tin-nhan' : 'chien-dich')} />
    </View>
  );

  const equippedOutfit = home.data?.equipment?.outfit ?? null;
  const topAvatar = home.data?.look?.frame || home.data?.look?.avatar ? <FramedAvatar name={session.user.full_name} uri={session.user.avatar_url} size={34} frame={home.data.look.frame} preset={home.data.look.avatar} flag={home.data.look.flag} outfit={equippedOutfit} testID="top-framed-avatar" />
    : <FramedAvatar name={session.user.full_name} uri={session.user.avatar_url} size={34} flag={home.data?.look?.flag} outfit={equippedOutfit} testID="top-framed-avatar" />;
  const profAvatar = <FramedAvatar name={session.user.full_name} uri={session.user.avatar_url} size={56} frame={home.data?.look?.frame} preset={home.data?.look?.avatar} flag={home.data?.look?.flag} outfit={equippedOutfit} testID="profile-framed-avatar" />;
  const profExtra = <ProfileLook session={session} onChanged={home.reload} />;

  return (
    <ThemeContext.Provider value={{ c: STUDENT_PALETTE, dark: false }}>
    <AdminUiContext.Provider value={false}>
      <View style={{ flex: 1 }} testID="student-app">
            <StudentWorkspace session={session} nav={navItems} active={route.tab === 'lop-hoc' ? 'chien-dich' : route.tab} onSelect={pick}
              onPrimary={openPrimary} primaryActive={primaryActive} primaryCounts={{ 'thach-dau': home.data?.duel_invites }} showSubNav={showSubNav}
              home={home.data}
              avatar={topAvatar}
              profileAvatar={profAvatar}
              profileExtra={profExtra}
              roleLine={home.data?.look?.title ? <TitleBadge title={home.data.look.title} testID="top-title" /> : undefined} schoolName={profile.data?.school?.name} extra={extra}>
              {body}
            </StudentWorkspace>
        {levelUp && !reward ? (
          <Sheet open onClose={() => setLevelUp(null)} title={`Lên cấp ${levelUp.level}`} subtitle={levelUp.title || undefined} footer={<Btn title="Tiếp tục" tone="son" full onPress={() => setLevelUp(null)} testID="level-up-close" />}>
            <View style={{ alignItems: 'center', gap: 8 }} testID="level-up">
              <View style={{ width: 88, height: 88, borderRadius: 16, backgroundColor: c.sonNhat, alignItems: 'center', justifyContent: 'center' }}>
                <Txt f="displayHeavy" size={44} color={c.son}>{levelUp.level}</Txt>
              </View>
              <Txt size={15} center>Chúc mừng em đã lên cấp {levelUp.level}{levelUp.title ? ` – ${levelUp.title}` : ''}.</Txt>
              {home.data ? <Txt size={13} color={c.muc2} center>Tổng điểm kinh nghiệm: {num(home.data.hud.xp)}</Txt> : null}
            </View>
          </Sheet>
        ) : null}
        {cite ? <DetailSheet session={session} type={cite.type} id={cite.id} onClose={() => setCite(null)} onOpen={(type, id) => setCite({ type, id })} /> : null}
      </View>
    </AdminUiContext.Provider>
    </ThemeContext.Provider>
  );
};
