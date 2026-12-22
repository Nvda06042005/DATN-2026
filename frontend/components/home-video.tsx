/** Video giới thiệu: khung viền vàng nằm trên nền mây của trang chủ, phóng lớn theo cuộn/kéo; bấm mở một trình phát riêng trên nền tối. Hết phim thì mây dâng lên che mép dưới. */
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated, Image, Modal, Platform, Pressable, StyleSheet, View, useWindowDimensions,
  type ViewInstance, type ViewStyle,
} from 'react-native';
import { useEvent } from 'expo';
import { useVideoPlayer, VideoView, type VideoPlayer } from 'expo-video';
import { Play, Volume2, VolumeX, X } from 'lucide-react-native';
import { useScrollY } from '@/components/motion';
import { CloudEdge } from '@/components/portal/CloudSky';
import { SkyMist } from '@/components/section-heading';
import { Btn, Txt } from '@/components/ui';
import { useReduceMotion } from '@/hooks/use-motion';
import { useTheme } from '@/hooks/use-theme';
import { useDragScroll } from '@/hooks/use-drag-scroll';

const SOURCE = require('../assets/gioi-thieu-dong-a.mp4');
const POSTER = require('../assets/gioi-thieu-dong-a-poster.jpg');
const WEB = Platform.OS === 'web';
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const clipped = { extrapolate: 'clamp' } as const;

/** Web trả Promise từ play(): đóng/đổi trạng thái ngay khi tải có thể hủy yêu cầu này. */
function playVideo(player: VideoPlayer, container: ViewInstance | null) {
  if (WEB) {
    const video = (container as unknown as HTMLElement | null)?.querySelector('video');
    // Trình duyệt có thể từ chối autoplay; nút phát gốc và trạng thái lỗi của player vẫn hoạt động.
    if (video) void video.play().catch(() => undefined);
  } else player.play();
}

/** Chỉ gắn khung phát khi hộp thoại mở; player được dừng trước khi đóng để âm thanh ngắt ngay. */
function DetailVideo({ player }: { player: VideoPlayer }) {
  const { c } = useTheme();
  const container = useRef<ViewInstance>(null);
  const { status } = useEvent(player, 'statusChange', { status: player.status });
  useEffect(() => {
    player.currentTime = 0;
    player.muted = false;
    player.volume = 1;
    playVideo(player, container.current);
    return () => player.pause();
  }, [player]);
  return (
    <View ref={container} style={{ width: '100%', height: '100%', backgroundColor: c.den }}>
      <VideoView player={player} style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]} contentFit="contain" nativeControls playsInline fullscreenOptions={{ enable: true }} accessibilityLabel="Video giới thiệu Hào Khí Đông A" />
      {status === 'error' && (
        <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', gap: 16, padding: 20, backgroundColor: c.den }]}>
          <Txt color={c.trang} center accessibilityRole="alert">Không tải được video. Bạn thử lại giúp mình nhé.</Txt>
          <Btn title="Thử lại" onPress={() => {
            if (WEB) {
              (container.current as unknown as HTMLElement | null)?.querySelector('video')?.load();
              playVideo(player, container.current);
            } else void player.replaceAsync(SOURCE).then(() => player.play()).catch(() => undefined);
          }} />
        </View>
      )}
    </View>
  );
}

export function HomeVideo({ wide, onImmersiveChange, onSoundChange }: { wide: boolean; onImmersiveChange: (on: boolean) => void; onSoundChange?: (on: boolean) => void }) {
  const { c } = useTheme();
  const { width, height } = useWindowDimensions();
  const reduce = useReduceMotion();
  const scrollY = useScrollY();
  const section = useRef<ViewInstance>(null);
  const trigger = useRef<ViewInstance>(null);
  const preview = useRef<ViewInstance>(null);
  const closeButton = useRef<ViewInstance>(null);
  const progress = useRef(new Animated.Value(0)).current;
  const [open, setOpen] = useState(false);
  const [visible, setVisible] = useState(false);
  const [ready, setReady] = useState(false);
  const [previewMuted, setPreviewMuted] = useState(true);
  const soundWanted = useRef(true);
  /** người xem chưa tắt tiếng video (bản sao của `soundWanted` để báo cho trang chủ) */
  const [soundWant, setSoundWant] = useState(true);
  const startPreview = useRef<() => void>(() => undefined);
  const pin = WEB && wide && !reduce;
  const dragging = useDragScroll(trigger, pin);
  const travel = height * 1.1;
  const initialWidth = Math.min(960, width * (width >= 1000 ? 0.62 : 0.9));
  const player = useVideoPlayer(SOURCE, (p) => { p.loop = true; p.muted = true; });
  const detailPlayer = useVideoPlayer(SOURCE, (p) => { p.muted = false; p.volume = 1; });
  const { status: previewStatus } = useEvent(player, 'statusChange', { status: player.status });

  useEffect(() => {
    if (previewStatus === 'readyToPlay') setReady(true);
    if (!WEB) return undefined;
    let disposed = false;
    let attempt = 0;
    const active = visible && !open && !reduce && previewStatus === 'readyToPlay';
    const start = () => {
      const request = ++attempt;
      if (disposed || !active || document.hidden) { player.pause(); return; }
      const video = (preview.current as unknown as HTMLElement | null)?.querySelector('video');
      if (!video) return;
      player.volume = 1;
      player.muted = !soundWanted.current;
      setPreviewMuted(player.muted);
      void video.play().catch((error: unknown) => {
        // Lần ghé đầu có thể chưa được phép tự phát có tiếng. Giữ hình chạy và cho bật tiếng ngay tại video.
        if (disposed || request !== attempt || !(error instanceof DOMException) || error.name !== 'NotAllowedError') return;
        player.muted = true;
        setPreviewMuted(true);
        void video.play().catch(() => undefined);
      });
    };
    const interact = (event: Event) => {
      // Nút âm thanh tự xử lý lần bấm; không đổi trạng thái trước khi onPress chạy.
      if (event.target instanceof Element && event.target.closest('[data-testid="home-video-sound"]')) return;
      start();
    };
    startPreview.current = start;
    start();
    // Thử lại trong thao tác thật của người xem, kể cả khi họ giữ chuột kéo khung video.
    window.addEventListener('pointerdown', interact, { passive: true });
    window.addEventListener('pointerup', interact, { passive: true });
    window.addEventListener('keydown', interact, { passive: true });
    document.addEventListener('visibilitychange', start);
    return () => {
      disposed = true;
      startPreview.current = () => undefined;
      window.removeEventListener('pointerdown', interact);
      window.removeEventListener('pointerup', interact);
      window.removeEventListener('keydown', interact);
      document.removeEventListener('visibilitychange', start);
      player.pause();
    };
  }, [player, visible, open, reduce, previewStatus]);

  // 22/12/2026 (nhạc nền trang chủ tự bật): báo cho trang chủ khi video có tiếng – khung xem trước đang hiện, đang chạy mà người xem chưa tắt tiếng, hoặc bảng
  // phát video đang mở – để nhạc nền tạm dừng, không phát chồng hai tiếng. Tính theo ý người xem chứ không theo lúc trình duyệt còn chặn tiếng, để nút nhạc không
  // chớp ẩn / hiện ở lần thử phát đầu tiên.
  useEffect(() => {
    if (!onSoundChange) return;
    const previewSound = WEB && visible && !open && !reduce && previewStatus === 'readyToPlay' && soundWant;
    onSoundChange(open || previewSound);
  }, [onSoundChange, visible, open, reduce, previewStatus, soundWant]);
  useEffect(() => () => onSoundChange?.(false), [onSoundChange]);

  useEffect(() => {
    if (!WEB) { setVisible(true); return undefined; }
    const el = section.current as unknown as HTMLElement | null;
    if (!el) return undefined;
    let raf = 0;
    let wasImmersive = false;
    const measure = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      progress.setValue(pin ? clamp(-r.top / travel) : 0);
      const videoRect = (preview.current as unknown as HTMLElement | null)?.getBoundingClientRect();
      const shown = videoRect ? Math.min(videoRect.bottom, height) - Math.max(videoRect.top, 0) : 0;
      setVisible(!!videoRect && shown > Math.min(videoRect.height, height) * 0.5);
      const immersive = pin && r.top <= 80 && r.bottom >= height;
      if (immersive !== wasImmersive) { wasImmersive = immersive; onImmersiveChange(immersive); }
    };
    const schedule = () => { if (!raf) raf = requestAnimationFrame(measure); };
    const id = scrollY?.addListener(schedule);
    const observer = new ResizeObserver(schedule);
    observer.observe(el);
    measure();
    return () => {
      if (id) scrollY?.removeListener(id);
      observer.disconnect();
      cancelAnimationFrame(raf);
      onImmersiveChange(false);
    };
  }, [scrollY, pin, height, travel, progress, onImmersiveChange]);

  const close = useCallback(() => {
    detailPlayer.pause();
    setOpen(false);
    if (WEB) requestAnimationFrame(() => (trigger.current as unknown as HTMLElement | null)?.focus());
  }, [detailPlayer]);
  const frameStyle = pin ? {
    width: progress.interpolate({ inputRange: [0, 1], outputRange: [initialWidth, width], ...clipped }),
    height: progress.interpolate({ inputRange: [0, 1], outputRange: [initialWidth * 9 / 16, height], ...clipped }),
    borderWidth: progress.interpolate({ inputRange: [0, 0.9, 1], outputRange: [14, 2, 0], ...clipped }),
    borderRadius: progress.interpolate({ inputRange: [0, 1], outputRange: [28, 0], ...clipped }),
  } : { width: initialWidth, height: initialWidth * 9 / 16, borderWidth: wide ? 14 : 8, borderRadius: wide ? 28 : 20 };
  const playerWidth = Math.min(1200, width - (wide ? 80 : 24), (height - 120) * 16 / 9);

  return (
    <View ref={section} id="video-gioi-thieu" testID="home-video-section" style={{ height: pin ? height + travel + height * 0.35 : undefined }}>
      <View testID="home-video-stage" style={[
        { width: '100%', height: pin ? height : undefined, paddingVertical: pin ? 0 : wide ? 64 : 40, alignItems: 'center', justifyContent: 'center', overflow: pin ? 'hidden' : 'visible' },
        pin ? { position: 'sticky', top: 0 } as unknown as ViewStyle : null,
      ]}>
        <Animated.View testID="home-video-frame" style={[{ borderColor: c.logoGold, overflow: 'hidden', backgroundColor: c.logoInk, boxShadow: `0 24px 70px ${c.bong}` }, frameStyle]}>
          <View ref={preview} pointerEvents="none" style={StyleSheet.absoluteFill}>
            <VideoView player={player} style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]} contentFit="cover" nativeControls={false} playsInline fullscreenOptions={{ enable: false }} surfaceType="textureView" onFirstFrameRender={() => setReady(true)} />
            {!ready && <Image testID="home-video-poster" source={POSTER} resizeMode="cover" style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]} />}
          </View>
          <Pressable
            ref={trigger}
            accessibilityRole="button"
            accessibilityLabel="Xem video giới thiệu Hào Khí Đông A"
            testID="home-video-open"
            onPress={() => {
              if (dragging.current) { dragging.current = false; return; }
              player.pause();
              setOpen(true);
            }}
            style={[StyleSheet.absoluteFill, { justifyContent: 'center', alignItems: 'center' }]}
          >
            <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: c.logoInk, opacity: 0.26 }]} />
            <View style={{ width: wide ? 104 : 76, height: wide ? 104 : 76, borderWidth: 3, borderColor: c.trang, borderRadius: 60, justifyContent: 'center', alignItems: 'center' }}>
              <Play size={wide ? 42 : 30} color={c.trang} fill={c.trang} style={{ marginLeft: 5 }} />
            </View>
          </Pressable>
          {WEB && !reduce && (
            <Pressable
              testID="home-video-sound"
              accessibilityRole="button"
              accessibilityLabel={previewMuted ? 'Bật tiếng video' : 'Tắt tiếng video'}
              onPress={() => {
                soundWanted.current = previewMuted;
                setSoundWant(previewMuted);
                startPreview.current();
              }}
              style={{ position: 'absolute', right: 12, bottom: 12, zIndex: 2, minHeight: 44, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 24, borderWidth: 1, borderColor: c.logoGold, backgroundColor: c.logoInk }}
            >
              {previewMuted ? <VolumeX size={19} color={c.trang} /> : <Volume2 size={19} color={c.trang} />}
              <Txt f="semibold" size={12} color={c.trang}>{previewMuted ? 'Bật tiếng video' : 'Tắt tiếng video'}</Txt>
            </Pressable>
          )}
        </Animated.View>
      </View>
      {pin ? (
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}>
          <CloudEdge home="phim" boat={false} />
          <SkyMist wide={wide} color={c.logoPaper} over={30} />
        </View>
      ) : null}
      <Modal visible={open} transparent animationType={reduce ? 'none' : 'fade'} onRequestClose={close} onShow={() => { if (WEB) (closeButton.current as unknown as HTMLElement | null)?.focus(); }} statusBarTranslucent>
        <View accessibilityViewIsModal role="dialog" aria-modal aria-label="Video giới thiệu Hào Khí Đông A" style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Pressable testID="home-video-backdrop" accessibilityRole="button" accessibilityLabel="Đóng video" onPress={close} style={[StyleSheet.absoluteFill, { backgroundColor: c.den, opacity: 0.96 }]} />
          <View style={{ width: playerWidth, height: playerWidth * 9 / 16 }}>
            {open && <DetailVideo player={detailPlayer} />}
          </View>
          <Pressable ref={closeButton} accessibilityRole="button" accessibilityLabel="Đóng trình phát video" testID="home-video-close" onPress={close} style={{ position: 'absolute', right: 16, top: 16, width: 52, height: 52, justifyContent: 'center', alignItems: 'center', borderRadius: 26, borderWidth: 1, borderColor: c.logoGold }}>
            <X size={28} color={c.trang} />
          </Pressable>
        </View>
      </Modal>
    </View>
  );
}
