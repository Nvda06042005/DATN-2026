/**
 * Nhân vật đi theo phụ đề (12/12/2026, người dùng gửi ảnh trang bản đồ của bước 1: "cho nhân vật đi theo caption đi cho nó hay nha áp dụng cho video luôn").
 * Câu đang đọc (phụ đề của video, hay câu đang sáng ở bản đọc) nhắc tới ai thì người đó hiện ra; trang bản đồ thì nhân vật đi tới đúng địa danh câu đó nhắc.
 * Chỉ nhận ra tên có trong danh sách dưới đây (tên theo sử sách, như câu chuyện của chặng). Hình là ảnh chibi 2D của người dùng (`CHIBI_HEAD`, `CHIBI_FULL` trong
 * `components/portal/HallMedia.ts`, 13/12/2026) – không phải chân dung thật; người chưa có ảnh thì video không hiện ô cho người đó.
 */

export type CastSide = 'ta' | 'giac';
/** `code`: mã nhân vật – cũng là mã ảnh chibi (`CHIBI_HEAD` / `CHIBI_FULL`) và mã hình vẽ cũ (`Portrait`) */
export type CastPerson = { code: string; name: string; side: CastSide };

type Entry = { re: RegExp; person: CastPerson };
const P = (code: string, name: string, side: CastSide, names: string[]): Entry => ({
  // chữ cái đầu / sau khoảng trắng: tên ghép như "Quang Khải" không khớp nhầm giữa một từ khác
  re: new RegExp(`(?:^|[^\\p{L}])(?:${names.map((n) => n.replace(/\s+/g, '\\s+')).join('|')})(?![\\p{L}])`, 'u'),
  person: { code, name, side },
});

/** Tên dài đứng trước tên ngắn (Trần Thái Tông trước Thái Tông) để một câu không nhận một người hai lần */
const PEOPLE: Entry[] = [
  P('tran-thu-do', 'Trần Thủ Độ', 'ta', ['Trần Thủ Độ', 'Thái sư Thủ Độ', 'Thủ Độ']),
  P('ly-chieu-hoang', 'Lý Chiêu Hoàng', 'ta', ['Lý Chiêu Hoàng', 'Chiêu Hoàng', 'Lý Phật Kim']),
  P('ly-hue-tong', 'Lý Huệ Tông', 'ta', ['Lý Huệ Tông', 'Huệ Tông']),
  P('tran-thai-tong', 'Trần Thái Tông', 'ta', ['Trần Thái Tông', 'Thái Tông', 'Trần Cảnh']),
  P('tran-thanh-tong', 'Trần Thánh Tông', 'ta', ['Trần Thánh Tông', 'Thượng hoàng Thánh Tông', 'Thánh Tông', 'Trần Hoảng', 'Thái tử Hoảng']),
  P('tran-nhan-tong', 'Trần Nhân Tông', 'ta', ['Trần Nhân Tông', 'vua Nhân Tông', 'Nhân Tông', 'Trần Khâm']),
  P('tran-hung-dao', 'Trần Hưng Đạo', 'ta', ['Trần Hưng Đạo', 'Hưng Đạo vương', 'Hưng Đạo Vương', 'Trần Quốc Tuấn', 'Quốc Tuấn', 'Quốc công Tiết chế']),
  P('tran-quang-khai', 'Trần Quang Khải', 'ta', ['Trần Quang Khải', 'Chiêu Minh vương', 'Quang Khải']),
  P('tran-nhat-duat', 'Trần Nhật Duật', 'ta', ['Trần Nhật Duật', 'Chiêu Văn vương', 'Chiêu Văn Vương', 'Nhật Duật']),
  P('tran-khanh-du', 'Trần Khánh Dư', 'ta', ['Trần Khánh Dư', 'Nhân Huệ vương', 'Nhân Huệ Vương', 'Khánh Dư']),
  P('tran-binh-trong', 'Trần Bình Trọng', 'ta', ['Trần Bình Trọng', 'Bảo Nghĩa vương', 'Bình Trọng']),
  P('tran-quoc-toan', 'Trần Quốc Toản', 'ta', ['Trần Quốc Toản', 'Hoài Văn hầu', 'Quốc Toản']),
  P('pham-ngu-lao', 'Phạm Ngũ Lão', 'ta', ['Phạm Ngũ Lão', 'Ngũ Lão']),
  P('yet-kieu', 'Yết Kiêu', 'ta', ['Yết Kiêu']),
  P('le-phu-tran', 'Lê Tần', 'ta', ['Lê Phụ Trần', 'Lê Tần']),
  P('tran-nhat-hieu', 'Trần Nhật Hiệu', 'ta', ['Trần Nhật Hiệu', 'Nhật Hiệu']),
  P('linh-tu', 'Linh Từ', 'ta', ['Linh Từ']),
  P('ha-bong', 'Hà Bổng', 'ta', ['Hà Bổng']),
  P('do-khac-chung', 'Đỗ Khắc Chung', 'ta', ['Đỗ Khắc Chung', 'Khắc Chung']),
  P('do-hanh', 'Đỗ Hành', 'ta', ['Đỗ Hành']),
  P('nguyen-khoai', 'Nguyễn Khoái', 'ta', ['Nguyễn Khoái']),
  P('ngo-quyen', 'Ngô Quyền', 'ta', ['Ngô Quyền']),
  P('tran-ich-tac', 'Trần Ích Tắc', 'ta', ['Trần Ích Tắc', 'Ích Tắc']),
  // không phải một người: các bô lão ở hội nghị Diên Hồng (có ảnh chibi riêng)
  P('bo-lao', 'Các bô lão', 'ta', ['bô lão', 'Bô lão']),
  P('thanh-cat-tu-han', 'Thành Cát Tư Hãn', 'giac', ['Thành Cát Tư Hãn', 'Thiết Mộc Chân']),
  P('mong-kha', 'Mông Kha', 'giac', ['Mông Kha']),
  // "vua Nguyên": nhà Nguyên do Hốt Tất Liệt lập (1271), ông làm vua tới năm 1294 – suốt hai lần kháng chiến 1285 và 1288
  P('hot-tat-liet', 'Hốt Tất Liệt', 'giac', ['Hốt Tất Liệt', 'vua Nguyên']),
  P('ngot-luong-hop-thai', 'Ngột Lương Hợp Thai', 'giac', ['Ngột Lương Hợp Thai']),
  P('a-truat', 'A Truật', 'giac', ['A Truật']),
  P('triet-triet-do', 'Triệt Triệt Đô', 'giac', ['Triệt Triệt Đô']),
  P('thoat-hoan', 'Thoát Hoan', 'giac', ['Thoát Hoan', 'Trấn Nam vương']),
  P('toa-do', 'Toa Đô', 'giac', ['Toa Đô']),
  P('o-ma-nhi', 'Ô Mã Nhi', 'giac', ['Ô Mã Nhi']),
  P('truong-van-ho', 'Trương Văn Hổ', 'giac', ['Trương Văn Hổ']),
  P('pham-tiep', 'Phàn Tiếp', 'giac', ['Phàn Tiếp']),
  P('trinh-bang-phi', 'Trình Bằng Phi', 'giac', ['Trình Bằng Phi']),
];

/**
 * Tước hiệu đứng một mình (không có tên viết hoa ngay sau) chỉ một người tùy cuộc kháng chiến của chặng (`campaignNo`: 1 – năm 1258, 2 – năm 1285, 3 – năm 1288), theo Toàn thư (14/12/2026):
 * "Thái tử" năm 1258 là Thái tử Trần Hoảng, sau là vua Trần Thánh Tông ("Vua cùng Thái tử ngự lâu thuyền" ở Đông Bộ Đầu);
 * "Thượng hoàng" năm 1285 và 1288 là Trần Thánh Tông – nhường ngôi năm 1278, mất năm 1290 (hội nghị Diên Hồng, hỏi tội Trần Khánh Dư ở Vân Đồn).
 * Chặng năm 1258 không tính "Thượng hoàng": khi ấy chưa có ai làm Thượng hoàng (câu "Trần Thừa … được tôn làm Thượng hoàng" nói về năm 1226). Không biết chặng thì không đoán.
 */
const bare = (names: string[]): RegExp => new RegExp(`(?:^|[^\\p{L}])(?:${names.map((n) => n.replace(/\s+/g, '\\s+')).join('|')})(?![\\p{L}])(?!\\s+\\p{Lu})`, 'u');
const BARE: Array<{ campaigns: number[]; re: RegExp; code: string }> = [
  { campaigns: [1], re: bare(['Thái tử']), code: 'tran-thanh-tong' },
  { campaigns: [2, 3], re: bare(['Thái thượng hoàng', 'Thượng hoàng']), code: 'tran-thanh-tong' },
];

/** Người được nhắc trong một câu, theo thứ tự xuất hiện (mỗi người một lần); `campaignNo` của chặng thì nhận cả tước hiệu đứng một mình (`BARE`) */
export function peopleIn(text: string, campaignNo?: number | null): CastPerson[] {
  const hits: Array<{ at: number; p: CastPerson }> = [];
  const add = (at: number, p: CastPerson): void => {
    const had = hits.find((h) => h.p.code === p.code);
    if (!had) hits.push({ at, p });
    else if (at < had.at) had.at = at;
  };
  for (const e of PEOPLE) {
    const m = e.re.exec(text);
    if (m) add(m.index, e.person);
  }
  for (const b of campaignNo ? BARE : []) {
    if (!b.campaigns.includes(campaignNo as number)) continue;
    const m = b.re.exec(text);
    const p = m ? PEOPLE.find((e) => e.person.code === b.code)?.person : undefined;
    if (m && p) add(m.index, p);
  }
  return hits.sort((a, b) => a.at - b.at).map((h) => h.p);
}

/** Nhân vật chính của tranh chân dung (mã tranh của trang) – "vua-tran" là vua của cuộc kháng chiến đó */
export function personOfArt(art: string | null | undefined, campaignNo: number): CastPerson | null {
  const code = art === 'vua-tran' ? (campaignNo === 1 ? 'tran-thai-tong' : 'tran-nhan-tong') : art === 'tuong-nguyen-mong' ? (campaignNo === 1 ? 'ngot-luong-hop-thai' : 'thoat-hoan') : art;
  return PEOPLE.find((e) => e.person.code === code)?.person ?? null;
}

// ---------------------------------------------------------------------- địa danh trên ba bản đồ (tỉ lệ theo bề ngang / bề cao của tranh)
export type CastPlace = { key: string; name: string; x: number; y: number };
type PlaceEntry = CastPlace & { re: RegExp };
const L = (key: string, name: string, x: number, y: number, names: string[] = [name]): PlaceEntry => ({
  key, name, x, y, re: new RegExp(`(?:^|[^\\p{L}])(?:${names.map((n) => n.replace(/\s+/g, '\\s+')).join('|')})(?![\\p{L}])`, 'u'),
});

/**
 * Vị trí đo trên ba tranh bản đồ của lộ trình (gallery-map-1/2/3): tên vẽ sẵn trên tranh lấy đúng chỗ nhãn / công trình;
 * địa danh không vẽ trên tranh (Bình Lệ Nguyên, Thiên Mạc, Vân Đồn…) đặt gần đúng hướng theo sử sách.
 */
const PLACES: Record<number, PlaceEntry[]> = {
  1: [
    L('van-nam', 'Đại Lý', 0.06, 0.07, ['Vân Nam', 'Đại Lý', 'biên giới']),
    L('song-thao', 'sông Thao', 0.24, 0.23, ['sông Thao']),
    L('quy-hoa', 'Quy Hóa', 0.12, 0.3),
    L('bach-hac', 'Bạch Hạc', 0.47, 0.42),
    L('binh-le-nguyen', 'Bình Lệ Nguyên', 0.58, 0.47),
    L('phu-lo', 'Phù Lỗ', 0.68, 0.53, ['Phù Lỗ']),
    L('thang-long', 'Thăng Long', 0.55, 0.76, ['Thăng Long', 'kinh thành']),
    L('dong-bo-dau', 'Đông Bộ Đầu', 0.75, 0.73),
    L('thien-mac', 'Thiên Mạc', 0.7, 0.93, ['Thiên Mạc']),
  ],
  2: [
    L('van-nam', 'Vân Nam', 0.06, 0.04, ['Vân Nam', 'Thu Vật']),
    L('bach-hac', 'Bạch Hạc', 0.21, 0.13),
    L('chi-lang', 'Chi Lăng', 0.47, 0.12),
    L('van-kiep', 'Vạn Kiếp', 0.48, 0.22),
    L('noi-bang', 'Nội Bàng', 0.78, 0.19, ['Nội Bàng', 'biên giới']),
    L('thang-long', 'Thăng Long', 0.3, 0.29, ['Thăng Long', 'kinh thành']),
    L('chuong-duong', 'Chương Dương', 0.53, 0.31),
    L('da-mac', 'Đà Mạc', 0.4, 0.35, ['Đà Mạc', 'Mạn Trù']),
    L('ham-tu', 'Hàm Tử', 0.46, 0.37),
    L('tay-ket', 'Tây Kết', 0.6, 0.41),
    L('thien-truong', 'Thiên Trường', 0.35, 0.44),
    L('truong-yen', 'Trường Yên', 0.3, 0.53),
    L('thanh-hoa', 'Thanh Hóa', 0.32, 0.65),
    L('nghe-an', 'Nghệ An', 0.4, 0.8, ['Nghệ An', 'Hoan']),
    L('chiem-thanh', 'Chiêm Thành', 0.62, 0.93, ['Chiêm Thành', 'Ô Lý']),
    L('bien-dong', 'Biển Đông', 0.76, 0.58, ['Biển Đông', 'đường biển', 'ngoài biển']),
  ],
  3: [
    L('van-nam', 'Vân Nam', 0.03, 0.5, ['Vân Nam', 'sông Thao']),
    L('thang-long', 'Thăng Long', 0.1, 0.73, ['Thăng Long', 'kinh thành']),
    L('chi-lang', 'Chi Lăng', 0.42, 0.13, ['Chi Lăng', 'Lạng Sơn']),
    L('noi-bang', 'Nội Bàng', 0.53, 0.29, ['Nội Bàng', 'biên giới']),
    L('van-kiep', 'Vạn Kiếp', 0.43, 0.6, ['Vạn Kiếp', 'Phả Lại']),
    L('truc-dong', 'Trúc Động', 0.6, 0.77),
    L('bach-dang', 'Bạch Đằng', 0.72, 0.86, ['Bạch Đằng']),
    L('cua-luc', 'Cửa Lục', 0.92, 0.72),
    L('van-don', 'Vân Đồn', 0.93, 0.18, ['Vân Đồn', 'Vạn Ninh', 'An Bang']),
    L('bien', 'biển', 0.88, 0.5, ['đường biển', 'vùng biển', 'ngoài biển']),
  ],
};

/** Địa danh trên bản đồ của cuộc kháng chiến mà một câu nhắc tới, theo thứ tự trong câu */
export function placesIn(text: string, campaignNo: number): CastPlace[] {
  const hits: Array<{ at: number; p: CastPlace }> = [];
  for (const e of PLACES[campaignNo] ?? []) {
    const m = e.re.exec(text);
    if (m && !hits.some((h) => h.p.key === e.key)) hits.push({ at: m.index, p: { key: e.key, name: e.name, x: e.x, y: e.y } });
  }
  return hits.sort((a, b) => a.at - b.at).map((h) => h.p);
}

/** Chỗ đứng đầu tiên của một phe khi câu chưa nhắc địa danh: giặc từ phía bắc tràn xuống, quân ta ở kinh thành */
export function homeOf(side: CastSide, campaignNo: number): CastPlace {
  const list = PLACES[campaignNo] ?? PLACES[1];
  const key = side === 'giac' ? (campaignNo === 3 ? 'noi-bang' : campaignNo === 2 ? 'noi-bang' : 'van-nam') : 'thang-long';
  const e = list.find((x) => x.key === key) ?? list[0];
  return { key: e.key, name: e.name, x: e.x, y: e.y };
}

/** Tách câu theo dấu kết câu (giữ dấu ngoặc / nháy đóng đi liền) – như phụ đề của video */
export function sentencesOf(text: string): string[] {
  const out = text.match(/[^.!?…]+(?:[.!?…]+["”’)\]]*|$)\s*/g) ?? [text];
  return out.map((x) => x.trim()).filter(Boolean);
}
