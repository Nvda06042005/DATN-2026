/**
 * Nạp phông của ứng dụng trên web bằng FontFace, không dùng useFonts của expo-font (11/12/2026).
 *
 * expo-font 58 nối từng @font-face vào cùng một thẻ <style> rồi chờ document.fonts.load() của từng phông. WebKit (Safari trên máy Mac,
 * mọi trình duyệt trên iPhone / iPad) tạo lại các phông mỗi lần bảng kiểu đổi, nên lời hứa của các phông nạp trước không bao giờ xong
 * dù tệp đã tải về: ứng dụng chờ hết 12 giây (FONT_LOAD_TIMEOUT_MS của expo-font) mới vẽ trang. Đo trên trang thật bằng WebKit của
 * Playwright: trang hiện sau 14–22 giây, Firefox 2–5 giây. Mỗi FontFace là một đối tượng riêng nên xong sau vài trăm ms trên Chrome,
 * Firefox và WebKit (kịch bản thử wt9_tmp/pw/kt_font_load.cjs). Không quay lại useFonts trên web.
 */
import { useEffect, useState } from 'react';
import { loadAsync, type FontSource } from 'expo-font';

/** Như expo-font: phông không về được (mạng chặn, máy chủ lỗi) thì sau thời gian này vẫn vẽ trang bằng phông dự phòng */
export const WEB_FONT_TIMEOUT_MS = 12000;

type FaceLike = { load(): Promise<unknown> };
type FontDeps = {
  doc?: { fonts?: { add(face: FaceLike): unknown } };
  Face?: new (family: string, source: string) => FaceLike;
  timeoutMs?: number;
};

/**
 * Địa chỉ tệp phông. Bản web dựng bằng `expo export` xuất mỗi tệp .ttf thành chuỗi địa chỉ (`/assets/…/Manrope_400Regular.<mã>.ttf`);
 * đối tượng { uri } cũng nhận như expo-font. Mã số tài nguyên của Metro thì trả null để expo-font tự đọc.
 */
export function fontUri(source: FontSource | undefined): string | null {
  if (typeof source === 'string') return source || null;
  if (source && typeof source === 'object') {
    const s = source as { uri?: unknown; localUri?: unknown; default?: unknown };
    for (const v of [s.uri, s.localUri, s.default]) if (typeof v === 'string' && v) return v;
  }
  return null;
}

/** Nạp các phông (tên → địa chỉ tệp) bằng FontFace: xong khi tất cả tải xong; lỗi khi một phông lỗi hoặc quá thời gian chờ */
export function loadWebFonts(urls: Record<string, string>, deps: FontDeps = {}): Promise<void> {
  const doc = 'doc' in deps ? deps.doc : typeof document === 'undefined' ? undefined : (document as unknown as FontDeps['doc']);
  const Face = 'Face' in deps ? deps.Face : typeof FontFace === 'undefined' ? undefined : (FontFace as unknown as FontDeps['Face']);
  const fonts = doc?.fonts;
  // trình duyệt quá cũ, không có FontFace: vẽ bằng phông dự phòng, không chặn trang
  if (!fonts || !Face) return Promise.resolve();
  const jobs = Object.entries(urls).map(([family, url]) => {
    const face = new Face(family, `url(${JSON.stringify(url)})`);
    fonts.add(face);
    return face.load();
  });
  const ms = deps.timeoutMs ?? WEB_FONT_TIMEOUT_MS;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Phông chữ chưa tải xong sau ${ms / 1000} giây`)), ms);
  });
  return Promise.race([Promise.all(jobs), late]).then(
    () => { clearTimeout(timer); },
    (e: unknown) => { clearTimeout(timer); throw e instanceof Error ? e : new Error(String(e)); },
  );
}

// một lần cho cả trang: bố cục gốc dựng lại (Fast Refresh) không tải lại phông
let shared: Promise<void> | null = null;

/** Cùng kết quả như useFonts: [đã nạp xong, lỗi]. Bố cục gốc vẽ trang khi một trong hai có giá trị. */
export function useAppFonts(map: Record<string, FontSource>): [boolean, Error | null] {
  const [state, setState] = useState<[boolean, Error | null]>([false, null]);
  useEffect(() => {
    let live = true;
    if (!shared) {
      const urls: Record<string, string> = {};
      let all = true;
      for (const [family, source] of Object.entries(map)) {
        const uri = fontUri(source);
        if (uri) urls[family] = uri;
        else all = false;
      }
      // có phông không đọc được địa chỉ (chỉ gặp khi chạy thử lúc phát triển): để expo-font nạp như trước
      shared = all ? loadWebFonts(urls) : loadAsync(map);
    }
    shared.then(
      () => { if (live) setState([true, null]); },
      (e: unknown) => { if (live) setState([false, e instanceof Error ? e : new Error(String(e))]); },
    );
    return () => { live = false; };
    // danh sách phông cố định trong bố cục gốc
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return state;
}
