/** Bố cục chung của các trang công khai và trang đăng nhập quản trị tổng. */
// phải nạp trước mọi mã khác: bổ sung hàm JavaScript mới cho trình duyệt cũ (Windows 7/8.1 – Chrome 109, iPhone chưa lên iOS 16)
import '@/lib/polyfills';
import { useEffect } from 'react';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Manrope_400Regular } from '@expo-google-fonts/manrope/400Regular';
import { Manrope_500Medium } from '@expo-google-fonts/manrope/500Medium';
import { Manrope_600SemiBold } from '@expo-google-fonts/manrope/600SemiBold';
import { Manrope_700Bold } from '@expo-google-fonts/manrope/700Bold';
import { Manrope_800ExtraBold } from '@expo-google-fonts/manrope/800ExtraBold';
import { Newsreader_400Regular } from '@expo-google-fonts/newsreader/400Regular';
import { Newsreader_700Bold } from '@expo-google-fonts/newsreader/700Bold';
import { Newsreader_700Bold_Italic } from '@expo-google-fonts/newsreader/700Bold_Italic';
import { PALETTES } from '@/constants/theme';
import { ReduceMotionContext, useSystemReduceMotion } from '@/hooks/use-motion';
import { ErrorPage } from '@/components/error-page';
import { ToastProvider } from '@/components/ui';
import { SiteMusic } from '@/components/site-music';
import { wakeServer } from '@/api/client';
import { ThemeContext } from '@/hooks/use-theme';
import { useAppFonts } from '@/hooks/use-app-fonts';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

const LIGHT = { c: PALETTES.light, dark: false };

export default function RootLayout() {
  // máy chủ miễn phí ngủ khi không có người dùng: đánh thức ngay khi mở trang để lúc đăng nhập / dùng AI máy chủ đã sẵn sàng
  useEffect(() => { wakeServer(); }, []);
  // web: nạp bằng FontFace (hooks/use-app-fonts.web.ts) – useFonts của expo-font bắt Safari / iPhone chờ 12 giây mới vẽ trang
  const [loaded, error] = useAppFonts({
    Manrope_400Regular, Manrope_500Medium, Manrope_600SemiBold, Manrope_700Bold, Manrope_800ExtraBold,
    Newsreader_400Regular, Newsreader_700Bold, Newsreader_700Bold_Italic,
  });
  const reduceMotion = useSystemReduceMotion();
  const ready = loaded || !!error;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => undefined);
  }, [ready]);

  if (!ready) return null;
  return (
    <SafeAreaProvider>
      <ReduceMotionContext.Provider value={reduceMotion}>
        <ThemeContext.Provider value={LIGHT}>
          <StatusBar style="dark" />
          {/* Thông báo ngắn ("Đã sao chép", "Đã lưu"…) của mọi màn hình; thiếu lớp này thì các lệnh toast() im lặng không hiện gì */}
          <ToastProvider>
            {/* nhạc nền của các trang công khai (23/12/2026): một thẻ Audio chung để nhạc chạy liền khi chuyển giữa trang chủ, trang đăng nhập và trang thông tin */}
            <SiteMusic>
              <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: PALETTES.light.giay }, animation: 'fade' }} />
            </SiteMusic>
          </ToastProvider>
        </ThemeContext.Provider>
      </ReduceMotionContext.Provider>
    </SafeAreaProvider>
  );
}

/** Trang lỗi thân thiện khi một màn hình gặp sự cố (HK.HS.112, HK.GV.082, HK.QT.055); chi tiết kỹ thuật chỉ ghi ra bảng điều khiển */
export function ErrorBoundary({ error, retry }: { error: Error; retry: () => Promise<unknown> }) {
  return (
    <SafeAreaProvider>
      <ThemeContext.Provider value={LIGHT}>
        <ErrorPage kind="crash" detail={error?.message} onRetry={() => { void retry(); }} reloadOnRecover />
      </ThemeContext.Provider>
    </SafeAreaProvider>
  );
}
