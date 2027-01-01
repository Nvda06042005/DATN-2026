/**
 * Danh sách lớp và "Tin nhắn" của học sinh (16/11/2026):
 * - Danh sách lớp là bước đầu của mục Chiến dịch (đợt 5: không còn menu Lớp học riêng): các lớp của trường như danh mục khóa học (nhóm theo năm học – học kỳ,
 *   thẻ lớp có khối, giáo viên, sĩ số). Lớp của em: bấm để vào học (tới ba phần của Hành trình). Lớp khác: mở trang đăng ký với ô "Mã tham gia lớp"
 *   (mã thầy cô gửi trong Tin nhắn); đăng ký xong vào học ngay. Chưa vào lớp nào thì học sinh chưa có các menu học tập khác.
 * - Tin nhắn: hộp thư đến (thầy cô, quản trị trường gửi); tin nhắn kèm mã lớp có nút mở trang đăng ký lớp với mã điền sẵn.
 *   13/12/2026: Tin nhắn nằm trên thanh đầu trang; danh sách lớp không còn nút Tin nhắn riêng.
 *   01/01/2027: hộp thư như của giáo viên – Hộp thư đến / Đã gửi, soạn tin nhắn gửi thầy cô, trả lời.
 */
import React, { useContext, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, TextInput, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';
import { ArrowLeft, Check, ChevronDown, ChevronRight, Inbox, KeyRound, LogIn, Mail, PenSquare, Play, Search, Send } from 'lucide-react-native';
import * as authApi from '@/api/authApi';
import { errorMessage } from '@/api/client';
import { ErrorNote, useLoad } from '@/components/admin/kit';
import { ComposeSheet, InboxView, MailRow, MessageView, replyDraft, useMailbox, type Folder } from '@/components/admin/ShareInbox';
import type { Session } from '@/components/auth';
import { cloudEdgeHeight, useSkyPage } from '@/components/portal/CloudSky';
import { HALL_ART } from '@/components/portal/HallMedia';
import { ClassWelcomeSub, ClassWelcomeTitle } from '@/components/hero-title';
import { SKY_COURT as K } from '@/constants/theme';
import { BusyContext, Btn, Card, EmptyState, Field, InfoNote, Spinner, Txt } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import type { CatalogClass } from '@/types/learning';
import type { SagaHome } from '@/types/saga';
import { BlockCard, GameButton, IconBadge, STUDENT as S } from '@/components/portal/StudentDesign';
import { PLATE, PageFooterContext, SagaHeader, SagaPage, useHoldFooter } from '@/components/portal/SagaKit';

const searchable = (value: string) => value.toLocaleLowerCase('vi').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');

/** Thẻ lớp học dùng khung Khuê Văn Các & Bia Tiến Sĩ (786×1010, nền trong suốt) */
const ClassCard: React.FC<{ k: CatalogClass; onPress: () => void; preview?: boolean; cardWidth?: number }> = ({ k, onPress, preview = false, cardWidth }) => {
  const teacherText = k.teachers.length ? `GV: ${k.teachers.map((t) => t.full_name).join(', ')}` : 'Chưa phân công giáo viên';
  const metaText = `Khối ${k.grade ?? '?'} · HK${k.semester} · ${k.members} học sinh`;
  const compact = (cardWidth ?? 330) < 280;
  return (
    <Pressable onPress={onPress} disabled={preview} accessibilityRole={preview ? 'summary' : 'button'}
      accessibilityLabel={`Lớp ${k.name}${preview ? '' : k.mine ? ', em đã ở trong lớp. Bấm để vào học' : '. Bấm để đăng ký tham gia'}`}
      testID={`catalog-class-${k.id}`}
      style={({ pressed }) => ([
        {
          width: cardWidth ?? '100%', maxWidth: 344, aspectRatio: 786 / 1010,
          position: 'relative', alignSelf: 'center',
          transform: [{ translateY: pressed ? 2 : 0 }, { scale: pressed ? 0.985 : 1 }],
        },
        Platform.OS === 'web' ? ({ filter: 'drop-shadow(0 12px 16px rgba(34, 18, 6, 0.36))' } as object) : null,
      ])}>
      <Image source={HALL_ART.classCardFrame} style={{ width: '100%', height: '100%' }} resizeMode="stretch" accessibilityLabel={`Khung thẻ Lớp ${k.name}`} />

      {/* Biển đỏ trên mái: Tên lớp */}
      <View pointerEvents="none" style={{ position: 'absolute', left: '24%', right: '24%', top: '18.2%', height: '8.4%', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}>
        <Txt f="heavy" size={compact ? 17 : 20} color="#fff4d2" numberOfLines={1}
          style={{ letterSpacing: 0.6, textShadowColor: 'rgba(52,12,6,0.65)', textShadowOffset: { width: 0, height: 1.5 }, textShadowRadius: 2 }}>
          Lớp {k.name}
        </Txt>
      </View>

      {/* Khung giấy dó dưới: Giáo viên, trạng thái & sĩ số */}
      <View pointerEvents="none" style={{ position: 'absolute', left: '11%', right: '11%', top: '78.2%', height: '12.6%', alignItems: 'center', justifyContent: 'center', gap: 3, paddingHorizontal: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, maxWidth: '100%' }}>
          <Txt f="heavy" size={compact ? 12 : 13.5} color="#3a1e10" numberOfLines={1} style={{ flexShrink: 1 }}>
            {teacherText}
          </Txt>
          {k.mine ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: '#dcfce7', borderRadius: 999, paddingHorizontal: 6, paddingVertical: 1.5, borderWidth: 1, borderColor: '#86efac', flexShrink: 0 }}>
              <Check size={10} color="#166534" strokeWidth={3} />
              <Txt f="heavy" size={10} color="#166534">Của em</Txt>
            </View>
          ) : null}
        </View>
        <Txt f="semibold" size={compact ? 10.5 : 11.5} color="#6e4b30" numberOfLines={1}>
          {metaText}
        </Txt>
      </View>

      {/* Biển đỏ đáy: Nút hành động */}
      <View pointerEvents="none" style={{ position: 'absolute', left: '31%', right: '31%', top: '92.0%', height: '6.2%', alignItems: 'center', justifyContent: 'center' }}>
        <Txt f="heavy" size={compact ? 11.5 : 13} color="#fff4d2" numberOfLines={1} style={{ letterSpacing: 0.9 }}>
          {preview ? `KHỐI ${k.grade ?? '?'}` : k.mine ? 'VÀO LỚP' : 'XEM LỚP'}
        </Txt>
      </View>
    </Pressable>
  );
};

/** Trang đăng ký một lớp: thông tin lớp, giáo viên, ô mã tham gia */
const EnrolPage: React.FC<{ session: Session; k: CatalogClass; code?: string; onBack: () => void; onJoined: () => void; onEnter: () => void }> = ({ session, k, code: initialCode, onBack, onJoined, onEnter }) => {
  const { c } = useTheme();
  const [code, setCode] = useState(initialCode ?? '');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const join = async () => {
    if (busy || k.mine || !k.join_open || code.trim().length < 6) return;
    setProblem(null); setBusy(true);
    try { await authApi.joinClass(session.token, code.trim(), k.id); onJoined(); } catch (e) { setProblem(errorMessage(e)); } finally { setBusy(false); }
  };
  return (
    <SagaPage testID="saga-enrol">
      <Btn icon={ArrowLeft} title="Danh sách lớp" tone="giay" size="sm" onPress={onBack} testID="enrol-back" />
      <SagaHeader title={`Lớp ${k.name}`} subtitle={`${k.year_label ?? ''} · Học kỳ ${k.semester} · Khối ${k.grade ?? '?'}`} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16, alignItems: 'flex-start' }} testID="enrol-page">
        <View style={{ flexGrow: 1, flexBasis: 300, maxWidth: 460 }}><ClassCard k={k} preview onPress={() => undefined} /></View>
        <BlockCard pad={18} style={{ flexGrow: 2, flexBasis: 320, gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><IconBadge icon={KeyRound} color={S.red} size={34} /><Txt f="heavy" size={18}>Tự đăng ký bằng mã lớp</Txt></View>
          {k.mine ? <View style={{ gap: 10 }}><InfoNote>Em đã ở trong lớp này.</InfoNote><Btn icon={Play} title="Vào học" tone="son" size="sm" style={{ alignSelf: 'flex-start' }} onPress={onEnter} testID="enrol-enter" /></View> : !k.join_open ? <InfoNote>Thầy cô đang tạm đóng việc tham gia bằng mã. Em hỏi thầy cô nhé.</InfoNote> : null}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, alignItems: 'flex-end' }}>
            <Field label="Mã tham gia lớp" value={code} onChangeText={(v) => setCode(v.replace(/\s/g, ''))} autoCapitalize="characters" autoCorrect={false} maxLength={80}
              placeholder="Mã thầy cô gửi trong Tin nhắn" style={{ flexGrow: 1, flexBasis: 240 }} onSubmitEditing={() => { void join(); }} testID="enrol-code" />
            <Btn icon={LogIn} title="Tham gia lớp" tone="son" loading={busy} disabled={k.mine || !k.join_open || code.trim().length < 6} onPress={() => { void join(); }} testID="enrol-submit" />
          </View>
          <ErrorNote message={problem} />
          <Txt size={12} color={c.muc3}>Chưa có mã? Mở Tin nhắn trên thanh đầu trang: thầy cô gửi mã tham gia lớp ở đó.</Txt>
        </BlockCard>
      </View>
    </SagaPage>
  );
};

/** Danh sách lớp của trường trên nền vách gỗ dọc với thẻ Khuê Văn Các – Bia Tiến Sĩ (lớp của em thì vào học, lớp khác đăng ký bằng mã) */
export const StudentCatalog: React.FC<{ session: Session; home?: SagaHome | null; prefill?: { classId: number; code: string } | null; onPrefillUsed?: () => void; onJoined: (k: CatalogClass) => void; onEnter: (k: CatalogClass) => void }> = ({ session, home: _home, prefill, onPrefillUsed, onJoined, onEnter }) => {
  const { width, height: winH } = useWindowDimensions();
  const compact = width < 640;
  const cols = width >= 1020 ? 3 : width >= 660 ? 2 : 1;
  const gap = compact ? 18 : 26;
  const padX = compact ? 16 : 32;
  const innerW = Math.min(width - padX * 2, 1120);
  const cardWidth = Math.min(340, Math.floor((innerW - gap * (cols - 1)) / cols));

  const list = useLoad(() => authApi.classCatalog(session.token), [session.token], session.expired);
  const scroll = useRef<ScrollViewInstance | null>(null);
  const footer = useContext(PageFooterContext);
  const sky = useSkyPage(1120);
  const { wait, hold } = useHoldFooter();
  /** Bề ngang tranh lớp học: cỡ chữ lời chào theo tranh */
  const [heroW, setHeroW] = useState(width);
  /**
   * 11/12/2026: tranh 2 : 1 cao gần bằng cả màn hình nên trên cửa sổ máy tính thường gặp (1366 × 657, 1536 × 730, 1920 × 940 – màn hình trừ thanh trình duyệt)
   * lời chào ở đáy tranh nằm dưới mép màn, phải cuộn mới thấy. Tranh co lại cho vừa phần trang nhìn thấy (`viewH`, trừ dải thảm đỏ 12 px), cắt tối đa 20 %:
   * bớt xà nhà ở trên (tối đa 5 % – biển "LỚP HỌC" không che thanh cuộn tranh ba trận đánh), phần còn lại bớt sàn ở dưới. Màn đủ cao thì để nguyên tranh.
   */
  const [viewH, setViewH] = useState(0);
  const heroFull = heroW / 2;
  const heroH = Math.round(viewH > 0 ? Math.max(heroFull * 0.8, Math.min(heroFull, viewH - 12)) : heroFull);
  const heroRef = useRef<React.ComponentRef<typeof View> | null>(null);
  // Web: đo khung cuộn và bề ngang tranh ngay trước lần vẽ đầu. onLayout của react-native-web chỉ báo sau khi trang đã vẽ, nên trước đây
  // tranh vẽ nguyên khổ (lời chào ở dưới mép màn) rồi mới co lại, lời chào nhảy lên (11/12/2026, chỉ số xê dịch bố cục 0,08). onLayout vẫn giữ để theo kịp khi đổi cỡ.
  useLayoutEffect(() => {
    if (Platform.OS !== 'web') return;
    const box = (scroll.current as unknown as { getScrollableNode?: () => HTMLElement | null } | null)?.getScrollableNode?.();
    const pic = heroRef.current as unknown as HTMLElement | null;
    const h = Math.round(box?.offsetHeight ?? 0), w = Math.round(pic?.offsetWidth ?? 0);
    if (h) setViewH((old) => (Math.abs(h - old) > 1 ? h : old));
    if (w) setHeroW((old) => (Math.abs(w - old) > 1 ? w : old));
  }, [width, winH]);
  const heroCropTop = Math.min(Math.round(heroFull * 0.05), Math.max(0, Math.round(heroFull - heroH)));
  const titleSize = Math.round(Math.max(17, Math.min(44, heroW * 0.031)));
  const subSize = Math.round(Math.max(12.5, Math.min(21, heroW * 0.0148)) * 2) / 2;
  const [q, setQ] = useState('');
  const [onlyMine, setOnlyMine] = useState(false);
  const [openId, setOpenId] = useState<number | null>(null);
  const [closed, setClosed] = useState<string[]>([]);
  const target = prefill ? (list.data ?? []).find((k) => k.id === prefill.classId) ?? null : null;
  const current = target ?? (list.data ?? []).find((k) => k.id === openId) ?? null;
  const term = searchable(q.trim());
  const mine = (list.data ?? []).filter((k) => k.mine);
  const groups = useMemo(() => {
    const out: Array<[string, CatalogClass[]]> = [];
    const filtered = (list.data ?? []).filter((x) => (!onlyMine || x.mine) && (!term || searchable(`${x.name} ${x.teachers.map((t) => t.full_name).join(' ')}`).includes(term)));
    for (const k of filtered) {
      const key = `Học kỳ ${k.semester} · ${k.year_label ?? ''}`;
      const g = out.find((x) => x[0] === key);
      if (g) g[1].push(k); else out.push([key, [k]]);
    }
    out.forEach(([, items]) => items.sort((a, b) => Number(b.mine) - Number(a.mine) || a.name.localeCompare(b.name, 'vi', { numeric: true })));
    return out;
  }, [list.data, term, onlyMine]);

  if (current) {
    return <EnrolPage session={session} k={current} code={target ? prefill?.code : undefined} onBack={() => { setOpenId(null); onPrefillUsed?.(); }} onJoined={() => { onPrefillUsed?.(); setOpenId(null); list.reload(); onJoined(current); }} onEnter={() => { onPrefillUsed?.(); setOpenId(null); onEnter(current); }} />;
  }

  return (
    <BusyContext.Provider value={wait}>
    <View testID="catalog-sky" style={{ flex: 1 }}>
    {/* 06/12/2026: bỏ vách gỗ – nền mây của khung học sinh (StudentWorkspace) hiện qua */}
    <ScrollView ref={scroll} {...sky} testID="student-lobby" onLayout={(e) => { const h = Math.round(e.nativeEvent.layout.height); if (h && Math.abs(h - viewH) > 1) setViewH(h); }} style={{ flex: 1, backgroundColor: 'transparent' }} contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
      {/* 07/12/2026 (người dùng: "hình ảnh này đang rất tối tăm, tôi muốn nó sáng và đẹp lên"): tranh lớp học để nguyên màu, không phủ tối, không làm mờ;
          bảng tên đặt ở mép trên, trên xà nhà, để thấy trọn bức tranh ba trận đánh */}
      <View ref={heroRef} testID="catalog-hero" onLayout={(e) => { const w = Math.round(e.nativeEvent.layout.width); if (w && Math.abs(w - heroW) > 1) setHeroW(w); }} style={{ width: '100%', height: heroH, backgroundColor: K.cream, position: 'relative', overflow: 'hidden' }}>
        <Image source={HALL_ART.classroomBanner} style={{ position: 'absolute', left: 0, top: -heroCropTop, width: '100%', height: Math.round(heroFull) }} resizeMode="cover"
          accessibilityLabel="Lớp học lịch sử Đông A với ba chiến dịch 1258, 1285 và 1288" />
        <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, alignItems: 'center' }}>
          <View style={{ backgroundColor: K.red, borderWidth: 2, borderTopWidth: 0, borderColor: K.gold, paddingHorizontal: compact ? 22 : 38, paddingTop: compact ? 5 : 10, paddingBottom: compact ? 6 : 12, borderBottomLeftRadius: 16, borderBottomRightRadius: 16, boxShadow: '0 6px 16px rgba(80, 40, 10, 0.28)' } as object}>
            <Txt f="heavy" size={compact ? 20 : 38} color="#ffffff" center accessibilityRole="header" style={{ letterSpacing: 2 }}>
              LỚP HỌC
            </Txt>
          </View>
        </View>
        {/* 10/12/2026 (người dùng: "cho này vô lên trên … kiểu chữ và hiệu ứng giống trang bìa của trang chủ"): lời chào nằm trên tranh, ở sàn lớp phía dưới –
            chữ mực nâu viền sáng, nửa sau đỏ son, ánh kim trên màn rộng như tiêu đề bìa trang chủ; dòng dưới như dòng giới thiệu của bìa. Không phủ màu lên tranh */}
        <View testID="catalog-welcome" pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: compact ? 6 : Math.round(heroW * 0.018), alignItems: 'center', paddingHorizontal: compact ? 10 : 24, gap: compact ? 1 : 4 }}>
          <ClassWelcomeTitle size={titleSize} shine={!compact} />
          <ClassWelcomeSub size={subSize}>Em xem thông tin và chọn lớp của mình ở dưới nhé.</ClassWelcomeSub>
        </View>
      </View>

      {/* Dải thảm đỏ viền vàng ngăn banner lớp học với danh sách lớp (như dưới thanh đầu trang) */}
      <View pointerEvents="none" style={{ height: 12, backgroundColor: K.red, borderTopWidth: 3, borderTopColor: K.gold, borderBottomWidth: 1.5, borderBottomColor: K.redDeep }} />

      <View style={[{ maxWidth: 1120, width: '100%', alignSelf: 'center', paddingHorizontal: padX, paddingTop: compact ? 20 : 28, paddingBottom: 48 + cloudEdgeHeight(width), gap: 22, flexGrow: 1 }, hold]}>
        {/* Thanh tìm kiếm trắng căn giữa giống trang mẫu + bộ lọc gọn ngay dưới */}
        <View style={{ alignItems: 'center', gap: 12 }}>
          <View style={{
            width: '100%', maxWidth: 460, height: 46, backgroundColor: '#ffffff', borderRadius: 6,
            flexDirection: 'row', alignItems: 'center', paddingLeft: 14, paddingRight: 12,
            borderWidth: 1.5, borderColor: K.line2,
            boxShadow: '0 4px 12px rgba(28,93,122,0.16)',
          } as object}>
            <TextInput
              testID="catalog-search"
              value={q}
              onChangeText={setQ}
              placeholder="Tìm tên lớp hoặc giáo viên..."
              placeholderTextColor={K.inkSoft}
              accessibilityLabel="Tìm lớp hoặc giáo viên"
              style={{ flex: 1, alignSelf: 'stretch', fontSize: 15, color: K.ink, paddingVertical: 8, outlineStyle: 'none' } as object}
            />
            <Search size={19} color={K.inkSoft} />
          </View>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 }} accessibilityRole="tablist" accessibilityLabel="Lọc danh sách lớp">
            {[{ title: 'Tất cả lớp', value: false }, { title: `Lớp đã tham gia${list.data ? ` (${mine.length})` : ''}`, value: true }].map((filter) => {
              const on = onlyMine === filter.value;
              return (
                <Pressable key={filter.title} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => setOnlyMine(filter.value)} testID={filter.value ? 'catalog-filter-mine' : 'catalog-filter-all'}
                  style={({ pressed }) => ({
                    minHeight: 44, borderRadius: 999, paddingHorizontal: 18, justifyContent: 'center',
                    backgroundColor: on ? K.forest : pressed ? K.skySoft : '#ffffff',
                    borderWidth: 2, borderColor: on ? K.forestDeep : K.line2,
                  })}>
                  <Txt f="heavy" size={13} color={on ? '#ffffff' : K.ink}>{filter.title}</Txt>
                </Pressable>
              );
            })}
          </View>
        </View>

        {list.error ? (
          <View style={{ maxWidth: 540, width: '100%', alignSelf: 'center', backgroundColor: '#ffffff', borderRadius: 16, padding: 16, gap: 10, borderWidth: 1, borderColor: K.line }}>
            <ErrorNote message={list.error} />
            <Btn title="Tải lại danh sách lớp" tone="giay" onPress={list.reload} />
          </View>
        ) : null}

        {list.loading && !list.data ? <View style={[PLATE, { alignSelf: 'center' }]}><Spinner /></View> : null}

        {list.data && !list.data.length ? (
          <View style={{ maxWidth: 520, width: '100%', alignSelf: 'center', backgroundColor: 'rgba(255,255,255,0.95)', borderRadius: 20, padding: 16 }}>
            <EmptyState mood="thinking" title="Lớp học đang chờ em" text="Khi nhà trường mở lớp, em sẽ thấy lớp của mình tại đây." />
          </View>
        ) : null}

        {Boolean(list.data?.length) && groups.length === 0 ? (
          <View style={{ maxWidth: 520, width: '100%', alignSelf: 'center', backgroundColor: 'rgba(255,255,255,0.95)', borderRadius: 20, padding: 16 }}>
            <EmptyState title={onlyMine && !term ? 'Em chưa tham gia lớp nào' : 'Chưa tìm thấy lớp phù hợp'} text={onlyMine && !term ? 'Chọn Tất cả lớp và nhập mã thầy cô gửi để tham gia.' : 'Thử tên lớp hoặc tên giáo viên khác nhé.'} action={<GameButton title="Xem tất cả lớp" onPress={() => { setQ(''); setOnlyMine(false); }} />} />
          </View>
        ) : null}

        <View style={{ gap: 26 }} testID="catalog">
          {groups.map(([key, items]) => {
            const shut = closed.includes(key);
            return (
              <View key={key} style={{ gap: 16 }}>
                <Pressable onPress={() => setClosed((x) => (shut ? x.filter((y) => y !== key) : [...x, key]))} accessibilityRole="button" accessibilityState={{ expanded: !shut }}
                  style={{ alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 16, borderRadius: 999, backgroundColor: K.riverDeep, borderWidth: 2, borderColor: K.gold }}>
                  {shut ? <ChevronRight size={16} color={K.gold} strokeWidth={2.8} /> : <ChevronDown size={16} color={K.gold} strokeWidth={2.8} />}
                  <Txt f="heavy" size={13.5} color="#ffffff">{key}</Txt>
                  <Txt size={12.5} color={K.skySoft}> · {items.length} lớp</Txt>
                </Pressable>
                {shut ? null : (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap, justifyContent: items.length < cols ? 'center' : 'flex-start', alignItems: 'flex-start' }}>
                    {items.map((k) => <ClassCard key={k.id} k={k} cardWidth={cardWidth} onPress={() => (k.mine ? onEnter(k) : setOpenId(k.id))} />)}
                  </View>
                )}
              </View>
            );
          })}
        </View>
      </View>
      {footer?.(() => scroll.current?.scrollTo({ y: 0, animated: true }))}
    </ScrollView>
    </View>
    </BusyContext.Provider>
  );
};

/**
 * Tin nhắn của học sinh. 01/01/2027 (người dùng: "tin nhắn bên trang học sinh làm giống giáo viên"): hộp thư như của giáo viên – "Hộp thư đến" và "Đã gửi",
 * tìm tin nhắn, "Soạn tin nhắn" gửi thầy cô (chọn trong "Thầy cô của em" hoặc "Tất cả thầy cô"), "Trả lời" ngay trong tin nhắn, thư đã gửi thấy thầy cô đã đọc chưa.
 * Dùng chung phần hộp thư với giáo viên (useMailbox, MailRow, InboxView, MessageView, ComposeSheet – ShareInbox.tsx), khung theo trang học sinh.
 * Màn rộng: danh sách bên trái, khung đọc bên phải (em tự bấm mở, tin nhắn mới không tự đánh dấu đã đọc); màn hẹp: bấm tin nhắn để đọc ngay trong trang.
 * Tin nhắn kèm mã lớp có nút mở trang đăng ký lớp với mã điền sẵn.
 */
export const StudentInbox: React.FC<{ session: Session; onJoinCode: (classId: number, code: string) => void; onRead?: () => void }> = ({ session, onJoinCode, onRead }) => {
  const { c } = useTheme();
  const { width } = useWindowDimensions();
  const wide = width >= 960;
  const box = useMailbox(session, { start: 'inbox', wide, autoOpen: false, onRead });
  const m = box.inboxMsg;
  const codeCard = m?.class_id && m.join_code ? (
    <Card flat pad={14} style={{ gap: 8, borderRadius: 12, borderWidth: 2, borderColor: c.logoRed }} testID="inbox-class-code">
      <Txt size={13} color={c.muc2}>Mã tham gia lớp {m.class_name}</Txt>
      <Txt f="heavy" size={22} selectable style={{ letterSpacing: 1 }}>{m.join_code}</Txt>
      <Btn icon={LogIn} title={`Vào lớp ${m.class_name ?? ''}`} tone="son" size="sm" style={{ alignSelf: 'flex-start' }} onPress={() => onJoinCode(m.class_id!, m.join_code!)} testID="inbox-join" />
    </Card>
  ) : null;
  const view = m ? <InboxView key={box.current!.key} m={m} codeCard={codeCard} onReply={() => box.compose(replyDraft(m))} />
    : box.current ? <MessageView key={box.current.key} session={session} id={box.current.id} /> : null;
  const compose = box.draft ? <ComposeSheet student session={session} initial={box.draft} onClose={box.closeCompose} onSent={box.afterSent} /> : null;
  if (!wide && view) {
    return (
      <SagaPage testID="saga-inbox">
        <Btn icon={ArrowLeft} title="Hộp thư" tone="giay" size="sm" onPress={() => box.setOpen(null)} style={{ alignSelf: 'flex-start' }} testID="inbox-back" />
        <BlockCard pad={20} testID="inbox-view">{view}</BlockCard>
        {compose}
      </SagaPage>
    );
  }
  const unread = box.count('inbox');
  const folders: Array<{ id: Folder; title: string; icon: typeof Inbox }> = [
    { id: 'inbox', title: `Hộp thư đến${unread ? ` · ${unread} chưa đọc` : ''}`, icon: Inbox },
    { id: 'all', title: `Đã gửi${box.sent.length ? ` · ${box.sent.length}` : ''}`, icon: Send },
  ];
  return (
    <SagaPage testID="saga-inbox">
      <SagaHeader title="Tin nhắn" subtitle="Đọc tin nhắn của thầy cô, hỏi bài và trả lời ngay tại đây."
        actions={<GameButton icon={PenSquare} title="Soạn tin nhắn" onPress={() => box.compose()} testID="inbox-compose" />} />
      {/* thư mục và ô tìm như danh sách lớp: nút tròn nền trắng, đang chọn nền xanh lá; ô tìm trắng có kính lúp */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }} accessibilityRole="tablist" accessibilityLabel="Thư mục tin nhắn">
          {folders.map((f) => {
            const on = box.folder === f.id;
            return (
              <Pressable key={f.id} onPress={() => box.pick(f.id)} accessibilityRole="tab" accessibilityState={{ selected: on }} testID={`inbox-folder-${f.id}`}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, borderRadius: 999, paddingHorizontal: 16,
                  backgroundColor: on ? K.forest : pressed ? K.skySoft : '#ffffff', borderWidth: 2, borderColor: on ? K.forestDeep : K.line2 })}>
                <f.icon size={16} color={on ? '#ffffff' : K.inkSoft} />
                <Txt f="heavy" size={13} color={on ? '#ffffff' : K.ink}>{f.title}</Txt>
              </Pressable>
            );
          })}
        </View>
        <View style={{ flexGrow: 1, flexBasis: 240, maxWidth: 420, height: 46, backgroundColor: '#ffffff', borderRadius: 6, flexDirection: 'row', alignItems: 'center',
          paddingLeft: 14, paddingRight: 12, borderWidth: 1.5, borderColor: K.line2 }}>
          <TextInput testID="inbox-search" value={box.q} onChangeText={box.setQ} placeholder="Tìm tiêu đề, thầy cô..." placeholderTextColor={K.inkSoft} accessibilityLabel="Tìm tin nhắn"
            style={{ flex: 1, alignSelf: 'stretch', fontSize: 15, color: K.ink, paddingVertical: 8, outlineStyle: 'none' } as object} />
          <Search size={19} color={K.inkSoft} />
        </View>
      </View>
      <ErrorNote message={box.error} />
      <View style={{ flexDirection: wide ? 'row' : 'column', gap: 16, alignItems: 'flex-start' }}>
        <View style={{ width: wide ? 380 : '100%', gap: 10 }}>
          {/* lúc chờ: vòng quay nằm trong khung danh sách, cao bằng ô "Chưa có tin nhắn nào." – không đặt riêng phía trên rồi biến mất làm danh sách nhảy lên.
              Vòng quay này không giữ chân trang dưới mép màn (BusyContext rỗng): hộp thư của em thường ngắn, giữ rồi thả thì chân trang nhảy lên (11/12/2026) */}
          <BlockCard pad={0} style={{ overflow: 'hidden' }} testID="inbox-list">
            {box.loading ? (
              <View style={{ padding: 24, minHeight: 104, alignItems: 'center', justifyContent: 'center' }} testID="inbox-loading"><BusyContext.Provider value={null}><Spinner /></BusyContext.Provider></View>
            ) : box.shown.length ? box.shown.map((r) => (
              <MailRow key={r.key} r={r} active={wide && r.key === box.selected} onPress={() => box.setOpen(r.key)} testID={`${r.kind === 'inbox' ? 'inbox' : 'sent'}-row-${r.id}`} />
            )) : (
              <View style={{ padding: 24, minHeight: 104, alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                <Inbox size={28} color={c.muc3} />
                <Txt size={14} color={c.muc2} center>{box.term ? 'Không có tin nhắn nào khớp từ tìm.' : box.folder === 'inbox' ? 'Chưa có tin nhắn nào.' : 'Em chưa gửi tin nhắn nào. Bấm "Soạn tin nhắn" để hỏi thầy cô nhé.'}</Txt>
              </View>
            )}
          </BlockCard>
          {box.pages > 1 ? <View style={[PLATE, { paddingVertical: 8 }]}>{box.pager}</View> : null}
        </View>
        {wide ? (
          <BlockCard pad={20} style={{ flex: 1, minWidth: 0 }} testID={view ? 'inbox-view' : 'inbox-pane'}>
            {view ?? (
              <View style={{ minHeight: 160, alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                <Mail size={28} color={c.muc3} />
                <Txt size={14} color={c.muc2} center>Chọn một tin nhắn bên trái để đọc.</Txt>
              </View>
            )}
          </BlockCard>
        ) : null}
      </View>
      {compose}
    </SagaPage>
  );
};
