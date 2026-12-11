/**
 * Nạp phông của ứng dụng (Manrope, Newsreader). Bản điện thoại (ứng dụng cài đặt) dùng useFonts của expo-font;
 * bản web ở use-app-fonts.web.ts, vì trên WebKit useFonts bắt trang chờ hết 12 giây mới vẽ.
 */
export { useFonts as useAppFonts } from 'expo-font';
