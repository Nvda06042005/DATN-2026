/**
 * TỰ SINH bởi scripts/build-story-voice.py – không sửa tay. Giọng đọc của Rồng Con cho video "Rồng Con kể chuyện" (bước 1 · Nghe kể chuyện):
 * vi-VN-HoaiMyNeural (tốc độ -4%, cao độ +12Hz). `key` = khóa chữ hiển thị, `at` = mốc bắt đầu từng câu (ms),
 * `end` = vị trí cuối từng câu trong chữ hiển thị (để cắt phụ đề đúng chữ gốc).
 */
import type { VoiceClip } from '@/lib/story-voice';

export const OUTRO_TEXT = "Chuyện đến đây là hết rồi. Giờ mình cùng nhận nhiệm vụ nhé!";
export const OUTRO_VOICE: VoiceClip = { src: require('@/assets/story-voice/ket-thuc.mp3'), key: '5d506858', ms: 5232, at: [100, 2513], end: [26, 59] };

export const STORY_VOICE: Record<string, { greeting: VoiceClip; pages: VoiceClip[] }> = {
  'binh-le-nguyen': {
    greeting: { src: require('@/assets/story-voice/binh-le-nguyen/00.mp3'), key: 'e00a33a3', ms: 15480, at: [100, 1549, 12552], end: [9, 181, 220] },
    pages: [
      { src: require('@/assets/story-voice/binh-le-nguyen/01.mp3'), key: '8a34d569', ms: 32472, at: [100, 3151, 7344, 14544, 19479, 26419], end: [31, 87, 205, 282, 386, 482] },
      { src: require('@/assets/story-voice/binh-le-nguyen/02.mp3'), key: 'e305cea7', ms: 43248, at: [100, 5768, 11094, 21133, 28802, 33255], end: [35, 117, 257, 387, 437, 538] },
      { src: require('@/assets/story-voice/binh-le-nguyen/03.mp3'), key: '2c59f14c', ms: 44640, at: [100, 3490, 10221, 17396, 27188, 29466, 35951], end: [42, 100, 221, 399, 420, 512, 637] },
      { src: require('@/assets/story-voice/binh-le-nguyen/04.mp3'), key: 'c1098bd3', ms: 35208, at: [100, 2122, 9805, 14049, 22721, 27070], end: [16, 153, 213, 373, 433, 540] },
      { src: require('@/assets/story-voice/binh-le-nguyen/05.mp3'), key: '21dbfabf', ms: 37848, at: [100, 2708, 5156, 13177, 18984, 23516, 30339], end: [24, 55, 198, 282, 344, 435, 545] },
      { src: require('@/assets/story-voice/binh-le-nguyen/06.mp3'), key: 'b37acfd0', ms: 38880, at: [100, 2044, 11979, 19896, 26263, 33984], end: [20, 190, 333, 420, 548, 622] },
      { src: require('@/assets/story-voice/binh-le-nguyen/07.mp3'), key: '5352347e', ms: 45816, at: [100, 5117, 10456, 20273, 24844, 29453, 36784], end: [32, 84, 266, 334, 404, 517, 682] },
      { src: require('@/assets/story-voice/binh-le-nguyen/08.mp3'), key: 'ba49b617', ms: 42432, at: [100, 3229, 8125, 15352, 20299, 25417, 32188, 37956], end: [39, 114, 233, 307, 381, 494, 583, 645] },
    ],
  },
  'vuon-khong-nha-trong': {
    greeting: { src: require('@/assets/story-voice/vuon-khong-nha-trong/00.mp3'), key: 'b17789d9', ms: 13512, at: [100, 3112, 6419], end: [29, 75, 191] },
    pages: [
      { src: require('@/assets/story-voice/vuon-khong-nha-trong/01.mp3'), key: '1334046c', ms: 41400, at: [100, 2096, 7083, 13529, 16654, 25977, 29674], end: [15, 84, 187, 224, 373, 421, 623] },
      { src: require('@/assets/story-voice/vuon-khong-nha-trong/02.mp3'), key: '89e5bc7a', ms: 29976, at: [100, 2122, 10417, 18763, 24349], end: [20, 170, 308, 377, 463] },
      { src: require('@/assets/story-voice/vuon-khong-nha-trong/03.mp3'), key: '6635ca14', ms: 25944, at: [100, 2070, 9948, 16771, 21302], end: [21, 156, 267, 328, 391] },
      { src: require('@/assets/story-voice/vuon-khong-nha-trong/04.mp3'), key: '9617eb60', ms: 29952, at: [100, 2396, 6979, 12227, 16901, 24427], end: [20, 90, 165, 237, 371, 457] },
      { src: require('@/assets/story-voice/vuon-khong-nha-trong/05.mp3'), key: 'c9766f35', ms: 28680, at: [100, 2604, 9974, 14036, 21042], end: [30, 133, 185, 296, 412] },
      { src: require('@/assets/story-voice/vuon-khong-nha-trong/06.mp3'), key: '42e0686a', ms: 28944, at: [100, 1927, 5924, 17174, 22188], end: [16, 77, 256, 332, 438] },
      { src: require('@/assets/story-voice/vuon-khong-nha-trong/07.mp3'), key: 'adab29eb', ms: 33336, at: [100, 2318, 6602, 12448, 20560, 26523], end: [25, 81, 172, 320, 404, 529] },
    ],
  },
  'dong-bo-dau': {
    greeting: { src: require('@/assets/story-voice/dong-bo-dau/00.mp3'), key: '83f1ae6d', ms: 13776, at: [100, 2604, 6992], end: [22, 74, 195] },
    pages: [
      { src: require('@/assets/story-voice/dong-bo-dau/01.mp3'), key: 'b537d0af', ms: 26616, at: [100, 2070, 10716, 16992, 21510], end: [15, 158, 255, 323, 403] },
      { src: require('@/assets/story-voice/dong-bo-dau/02.mp3'), key: '915f1bef', ms: 27408, at: [100, 2070, 16667, 22174], end: [22, 250, 328, 408] },
      { src: require('@/assets/story-voice/dong-bo-dau/03.mp3'), key: '5430a335', ms: 21600, at: [100, 2005, 6563, 9245, 17201], end: [17, 87, 123, 249, 314] },
      { src: require('@/assets/story-voice/dong-bo-dau/04.mp3'), key: '422902fb', ms: 26688, at: [100, 2240, 5990, 13906, 19375, 22839], end: [20, 73, 205, 282, 324, 385] },
      { src: require('@/assets/story-voice/dong-bo-dau/05.mp3'), key: '3e9a2f85', ms: 31656, at: [100, 2617, 6432, 14076, 18424], end: [27, 87, 221, 290, 525] },
      { src: require('@/assets/story-voice/dong-bo-dau/06.mp3'), key: '34908ba7', ms: 36384, at: [100, 2018, 15625, 24336, 31211], end: [16, 238, 376, 485, 567] },
    ],
  },
  'binh-than': {
    greeting: { src: require('@/assets/story-voice/binh-than/00.mp3'), key: 'dccc1976', ms: 16032, at: [100, 2604, 9232], end: [22, 126, 229] },
    pages: [
      { src: require('@/assets/story-voice/binh-than/01.mp3'), key: '6769b1bc', ms: 40008, at: [100, 2318, 8307, 24896, 28555, 32357], end: [24, 90, 344, 397, 452, 559] },
      { src: require('@/assets/story-voice/binh-than/02.mp3'), key: '45a6213e', ms: 39768, at: [100, 2422, 8945, 14792, 23164, 34414], end: [29, 124, 198, 341, 529, 612] },
      { src: require('@/assets/story-voice/binh-than/03.mp3'), key: 'af727c7e', ms: 45072, at: [100, 2695, 10482, 16458, 23789, 29883, 36198, 39401], end: [28, 138, 215, 340, 438, 530, 567, 649] },
      { src: require('@/assets/story-voice/binh-than/04.mp3'), key: '199e3a71', ms: 40272, at: [100, 2721, 6810, 12747, 23841, 26289, 36172], end: [27, 86, 151, 351, 383, 544, 603] },
      { src: require('@/assets/story-voice/binh-than/05.mp3'), key: 'f23c44f1', ms: 35232, at: [100, 2122, 13242, 18125, 25065, 32422], end: [20, 209, 278, 390, 506, 539] },
      { src: require('@/assets/story-voice/binh-than/06.mp3'), key: '1fa15894', ms: 41496, at: [100, 2630, 13698, 17148, 22695, 29375, 37878], end: [27, 208, 249, 340, 467, 597, 644] },
      { src: require('@/assets/story-voice/binh-than/07.mp3'), key: '4faaf5da', ms: 44520, at: [100, 2135, 9661, 19766, 29154, 32891, 38971], end: [22, 139, 309, 457, 513, 614, 692] },
      { src: require('@/assets/story-voice/binh-than/08.mp3'), key: '1fde4ffc', ms: 38352, at: [100, 2891, 9284, 13503, 21628, 33737], end: [25, 120, 174, 319, 505, 573] },
    ],
  },
  'dien-hong': {
    greeting: { src: require('@/assets/story-voice/dien-hong/00.mp3'), key: '9e4154ef', ms: 14496, at: [100, 2604, 5703], end: [22, 64, 201] },
    pages: [
      { src: require('@/assets/story-voice/dien-hong/01.mp3'), key: '5d6f2610', ms: 36192, at: [100, 1875, 9818, 15547, 22852, 29427], end: [15, 161, 263, 385, 488, 596] },
      { src: require('@/assets/story-voice/dien-hong/02.mp3'), key: 'c5d30772', ms: 39720, at: [100, 2370, 9414, 13867, 20339, 28945, 33060], end: [26, 144, 207, 308, 443, 498, 610] },
      { src: require('@/assets/story-voice/dien-hong/03.mp3'), key: 'fa3fb863', ms: 39384, at: [100, 1836, 6159, 17148, 29102, 32747], end: [14, 74, 263, 450, 495, 605] },
      { src: require('@/assets/story-voice/dien-hong/04.mp3'), key: '0122ce53', ms: 39576, at: [100, 2357, 14753, 21667, 25742, 31927, 34883], end: [23, 211, 325, 377, 473, 508, 576] },
      { src: require('@/assets/story-voice/dien-hong/05.mp3'), key: 'acbfee2d', ms: 30744, at: [100, 2565, 6589, 17240, 25365], end: [25, 84, 266, 400, 472] },
      { src: require('@/assets/story-voice/dien-hong/06.mp3'), key: 'c62fe3ea', ms: 35472, at: [100, 2552, 5794, 8242, 13307, 19792, 23346, 29323], end: [27, 61, 91, 170, 282, 330, 415, 519] },
      { src: require('@/assets/story-voice/dien-hong/07.mp3'), key: 'c098750e', ms: 35616, at: [100, 2044, 12396, 14844, 21810, 25938, 29766], end: [22, 204, 232, 328, 385, 445, 516] },
    ],
  },
  'rut-lui-1285': {
    greeting: { src: require('@/assets/story-voice/rut-lui-1285/00.mp3'), key: '2ce05711', ms: 15336, at: [100, 3112, 6016, 9180], end: [29, 68, 106, 208] },
    pages: [
      { src: require('@/assets/story-voice/rut-lui-1285/01.mp3'), key: 'fe068a51', ms: 37272, at: [100, 2357, 10521, 18945, 24167, 27266], end: [24, 145, 279, 362, 403, 591] },
      { src: require('@/assets/story-voice/rut-lui-1285/02.mp3'), key: 'bca0049c', ms: 44616, at: [100, 2344, 8568, 15625, 22500, 27174, 31641], end: [24, 122, 229, 333, 396, 450, 670] },
      { src: require('@/assets/story-voice/rut-lui-1285/03.mp3'), key: 'e3accb21', ms: 44112, at: [100, 2292, 7552, 14141, 20247, 26055, 35690], end: [21, 82, 190, 297, 385, 546, 684] },
      { src: require('@/assets/story-voice/rut-lui-1285/04.mp3'), key: 'a95ded05', ms: 44160, at: [100, 2292, 11536, 19909, 29375, 32487], end: [21, 179, 315, 471, 508, 690] },
      { src: require('@/assets/story-voice/rut-lui-1285/05.mp3'), key: 'efd4c3e2', ms: 36600, at: [100, 2122, 11667, 17044, 24115, 31380], end: [18, 151, 247, 364, 492, 570] },
      { src: require('@/assets/story-voice/rut-lui-1285/06.mp3'), key: 'dc4ab3d6', ms: 35304, at: [100, 2669, 11654, 16927, 23138, 30182], end: [29, 182, 265, 363, 476, 557] },
      { src: require('@/assets/story-voice/rut-lui-1285/07.mp3'), key: '593e072f', ms: 43680, at: [100, 2292, 6914, 10104, 13659, 17826, 23763, 28659, 33997, 38294], end: [20, 88, 127, 174, 236, 331, 396, 444, 508, 594] },
      { src: require('@/assets/story-voice/rut-lui-1285/08.mp3'), key: 'ce91bff0', ms: 40800, at: [100, 2422, 12969, 19792, 26380, 36979], end: [23, 209, 329, 427, 599, 655] },
    ],
  },
  'ham-tu': {
    greeting: { src: require('@/assets/story-voice/ham-tu/00.mp3'), key: '4c1d0bec', ms: 16488, at: [100, 2604, 6159, 10977], end: [22, 70, 114, 195] },
    pages: [
      { src: require('@/assets/story-voice/ham-tu/01.mp3'), key: 'd79eb6f0', ms: 41472, at: [100, 2812, 6953, 16276, 19857, 30781, 38320], end: [30, 87, 230, 282, 479, 590, 629] },
      { src: require('@/assets/story-voice/ham-tu/02.mp3'), key: 'ec80b169', ms: 36528, at: [100, 2292, 7409, 14440, 20404, 27956, 32839], end: [23, 114, 229, 324, 446, 519, 555] },
      { src: require('@/assets/story-voice/ham-tu/03.mp3'), key: 'd9573fd9', ms: 36240, at: [100, 2161, 7760, 17083, 22786, 32995], end: [18, 102, 252, 335, 513, 556] },
      { src: require('@/assets/story-voice/ham-tu/04.mp3'), key: '4448a3ad', ms: 40488, at: [100, 2370, 8542, 15924, 21719, 30169, 36250], end: [31, 138, 259, 354, 500, 584, 638] },
      { src: require('@/assets/story-voice/ham-tu/05.mp3'), key: '3e0549c3', ms: 30144, at: [100, 2552, 8763, 16393, 22018], end: [31, 145, 255, 341, 484] },
      { src: require('@/assets/story-voice/ham-tu/06.mp3'), key: '511212ce', ms: 39432, at: [100, 1862, 8255, 14974, 22096, 30781, 33294], end: [12, 123, 206, 333, 500, 530, 630] },
      { src: require('@/assets/story-voice/ham-tu/07.mp3'), key: '2d90cc14', ms: 38136, at: [100, 2552, 8581, 13633, 20807, 24102, 32044], end: [27, 128, 188, 297, 338, 454, 549] },
    ],
  },
  'chuong-duong': {
    greeting: { src: require('@/assets/story-voice/chuong-duong/00.mp3'), key: '0d33b1bf', ms: 13320, at: [100, 2604, 6159], end: [22, 62, 187] },
    pages: [
      { src: require('@/assets/story-voice/chuong-duong/01.mp3'), key: 'ca51e938', ms: 28848, at: [100, 1940, 8034, 14974, 22617], end: [17, 109, 230, 370, 470] },
      { src: require('@/assets/story-voice/chuong-duong/02.mp3'), key: 'a8de8e94', ms: 45072, at: [100, 2070, 6966, 14961, 18724, 23555, 27474, 32839, 41016], end: [19, 85, 233, 280, 354, 406, 478, 616, 662] },
      { src: require('@/assets/story-voice/chuong-duong/03.mp3'), key: '30be44ed', ms: 27408, at: [100, 2383, 6471, 12188, 16654, 23411], end: [26, 94, 188, 266, 378, 430] },
      { src: require('@/assets/story-voice/chuong-duong/04.mp3'), key: '39d1d866', ms: 38448, at: [100, 2044, 7279, 10065, 20638, 25742, 34323], end: [20, 102, 142, 337, 415, 549, 605] },
      { src: require('@/assets/story-voice/chuong-duong/05.mp3'), key: '3ef7685e', ms: 30120, at: [100, 2253, 5000, 8919, 14102, 18763, 24115], end: [27, 62, 119, 197, 269, 358, 439] },
      { src: require('@/assets/story-voice/chuong-duong/06.mp3'), key: '9c400d59', ms: 31392, at: [100, 2044, 13594, 22865], end: [16, 204, 347, 495] },
      { src: require('@/assets/story-voice/chuong-duong/07.mp3'), key: '6616a350', ms: 36528, at: [100, 2930, 12487, 18255, 30013], end: [33, 204, 294, 493, 603] },
    ],
  },
  'tay-ket': {
    greeting: { src: require('@/assets/story-voice/tay-ket/00.mp3'), key: '0a5378da', ms: 14232, at: [100, 2604, 8763], end: [22, 118, 197] },
    pages: [
      { src: require('@/assets/story-voice/tay-ket/01.mp3'), key: 'b14c7bc2', ms: 36000, at: [100, 2161, 7956, 15208, 24909, 29167], end: [18, 98, 217, 351, 410, 522] },
      { src: require('@/assets/story-voice/tay-ket/02.mp3'), key: '1812e57d', ms: 26904, at: [100, 2018, 6576, 13164, 19076], end: [18, 85, 197, 287, 419] },
      { src: require('@/assets/story-voice/tay-ket/03.mp3'), key: '2379f441', ms: 37752, at: [100, 1771, 8281, 10638, 16224, 19935, 27266, 31406], end: [13, 85, 115, 218, 265, 392, 455, 559] },
      { src: require('@/assets/story-voice/tay-ket/04.mp3'), key: '5fd3a165', ms: 37176, at: [100, 2617, 8438, 13789, 23008, 29232], end: [31, 130, 210, 365, 458, 612] },
      { src: require('@/assets/story-voice/tay-ket/05.mp3'), key: 'd716773d', ms: 38952, at: [100, 2422, 6198, 13659, 27070, 30716, 34180], end: [24, 75, 209, 440, 491, 541, 622] },
      { src: require('@/assets/story-voice/tay-ket/06.mp3'), key: '1321991b', ms: 35016, at: [100, 2396, 12474, 15013, 20221, 28581], end: [23, 182, 209, 290, 437, 531] },
      { src: require('@/assets/story-voice/tay-ket/07.mp3'), key: 'ca127ae0', ms: 38664, at: [100, 2708, 8229, 13633, 18242, 23411, 27057, 33177], end: [28, 117, 173, 236, 309, 363, 463, 553] },
    ],
  },
  'chuan-bi-1287': {
    greeting: { src: require('@/assets/story-voice/chuan-bi-1287/00.mp3'), key: '509d4d44', ms: 16776, at: [100, 2617, 6966, 11068], end: [22, 82, 142, 220] },
    pages: [
      { src: require('@/assets/story-voice/chuan-bi-1287/01.mp3'), key: '0bde1110', ms: 32088, at: [100, 2122, 13047, 19232, 26146], end: [21, 181, 280, 393, 485] },
      { src: require('@/assets/story-voice/chuan-bi-1287/02.mp3'), key: 'ffb90b12', ms: 34992, at: [100, 2500, 16445, 21615, 28984], end: [24, 213, 300, 417, 519] },
      { src: require('@/assets/story-voice/chuan-bi-1287/03.mp3'), key: '0cc41259', ms: 35184, at: [100, 2591, 11953, 22174, 29427], end: [26, 152, 349, 479, 577] },
      { src: require('@/assets/story-voice/chuan-bi-1287/04.mp3'), key: '0f646c91', ms: 37296, at: [100, 2109, 7148, 11563, 20286, 32031], end: [19, 78, 141, 288, 495, 571] },
      { src: require('@/assets/story-voice/chuan-bi-1287/05.mp3'), key: '315347dd', ms: 35520, at: [100, 2513, 6042, 12839, 20404, 23893, 31211], end: [24, 72, 184, 298, 340, 466, 520] },
      { src: require('@/assets/story-voice/chuan-bi-1287/06.mp3'), key: 'b3e185b8', ms: 34416, at: [100, 2904, 18451], end: [29, 275, 547] },
      { src: require('@/assets/story-voice/chuan-bi-1287/07.mp3'), key: '99e5ba66', ms: 34368, at: [100, 2578, 8711, 16549, 22031, 30273], end: [27, 130, 270, 360, 501, 548] },
    ],
  },
  'van-don': {
    greeting: { src: require('@/assets/story-voice/van-don/00.mp3'), key: 'ae561305', ms: 16464, at: [100, 2604, 7969, 10820], end: [22, 95, 129, 220] },
    pages: [
      { src: require('@/assets/story-voice/van-don/01.mp3'), key: 'b1ea2d67', ms: 33912, at: [100, 2422, 10026, 16615, 25078], end: [21, 119, 228, 364, 518] },
      { src: require('@/assets/story-voice/van-don/02.mp3'), key: '07ffee86', ms: 32568, at: [100, 2044, 10182, 15872, 24714, 26745], end: [18, 156, 253, 397, 417, 507] },
      { src: require('@/assets/story-voice/van-don/03.mp3'), key: '807d70c1', ms: 28896, at: [100, 2396, 7565, 13919, 17513, 24036], end: [26, 98, 200, 247, 356, 437] },
      { src: require('@/assets/story-voice/van-don/04.mp3'), key: 'faac06e0', ms: 40176, at: [100, 1836, 10260, 12865, 17292, 23542, 32943, 36706], end: [13, 119, 151, 219, 322, 476, 538, 589] },
      { src: require('@/assets/story-voice/van-don/05.mp3'), key: '85f14313', ms: 28392, at: [100, 2500, 4987, 8828, 16823, 21667], end: [23, 52, 109, 245, 312, 430] },
      { src: require('@/assets/story-voice/van-don/06.mp3'), key: '2525fbfc', ms: 36000, at: [100, 2201, 5964, 14427, 19870, 24115, 29128], end: [26, 82, 224, 310, 364, 432, 548] },
      { src: require('@/assets/story-voice/van-don/07.mp3'), key: '5e84d01c', ms: 30840, at: [100, 2331, 6953, 13737, 18789, 22005], end: [19, 89, 194, 273, 312, 467] },
    ],
  },
  'van-kiep-1288': {
    greeting: { src: require('@/assets/story-voice/van-kiep-1288/00.mp3'), key: '125b3ce4', ms: 14064, at: [100, 2604, 8047], end: [22, 114, 208] },
    pages: [
      { src: require('@/assets/story-voice/van-kiep-1288/01.mp3'), key: '82e08de8', ms: 37488, at: [100, 2044, 7083, 15026, 22070, 25404, 33411], end: [16, 85, 230, 314, 362, 485, 539] },
      { src: require('@/assets/story-voice/van-kiep-1288/02.mp3'), key: '3bdb5e6f', ms: 34272, at: [100, 2331, 6211, 13789, 18607, 27435], end: [25, 81, 212, 260, 417, 527] },
      { src: require('@/assets/story-voice/van-kiep-1288/03.mp3'), key: '97a15347', ms: 36264, at: [100, 2826, 6875, 19036, 23906, 32383], end: [24, 84, 301, 373, 507, 561] },
      { src: require('@/assets/story-voice/van-kiep-1288/04.mp3'), key: '8b931d7e', ms: 30936, at: [100, 2096, 9206, 15339, 17852, 26276], end: [20, 145, 244, 274, 417, 477] },
      { src: require('@/assets/story-voice/van-kiep-1288/05.mp3'), key: '933b2e81', ms: 36624, at: [100, 1836, 5664, 13633, 18932, 24596, 27643], end: [12, 63, 196, 272, 359, 401, 543] },
      { src: require('@/assets/story-voice/van-kiep-1288/06.mp3'), key: '37c0736f', ms: 35712, at: [100, 2734, 7500, 17708, 22396, 28672], end: [29, 102, 252, 329, 428, 534] },
      { src: require('@/assets/story-voice/van-kiep-1288/07.mp3'), key: 'cb426c09', ms: 39432, at: [100, 3125, 7161, 16198, 20273, 25078, 36328], end: [30, 101, 249, 302, 362, 545, 581] },
      { src: require('@/assets/story-voice/van-kiep-1288/08.mp3'), key: '60815154', ms: 37536, at: [100, 2031, 7565, 14935, 19102, 31055], end: [19, 89, 211, 268, 465, 561] },
    ],
  },
  'bach-dang': {
    greeting: { src: require('@/assets/story-voice/bach-dang/00.mp3'), key: 'd11e5bb9', ms: 15816, at: [100, 2604, 5951, 11250], end: [22, 71, 157, 202] },
    pages: [
      { src: require('@/assets/story-voice/bach-dang/01.mp3'), key: 'fc260191', ms: 37080, at: [100, 2396, 12773, 16198, 23073, 28555], end: [24, 198, 241, 333, 415, 551] },
      { src: require('@/assets/story-voice/bach-dang/02.mp3'), key: '489635a0', ms: 33504, at: [100, 2044, 8138, 14570, 27214], end: [20, 119, 228, 447, 544] },
      { src: require('@/assets/story-voice/bach-dang/03.mp3'), key: '912bae2c', ms: 40032, at: [100, 1836, 9193, 16797, 20742, 32747], end: [13, 125, 240, 295, 496, 606] },
      { src: require('@/assets/story-voice/bach-dang/04.mp3'), key: 'ba8a70ab', ms: 37944, at: [100, 2057, 9727, 17539, 23958, 27721, 33242], end: [18, 146, 250, 348, 393, 486, 554] },
      { src: require('@/assets/story-voice/bach-dang/05.mp3'), key: '6b5f54b0', ms: 36048, at: [100, 2266, 8333, 19232, 21836, 24805, 31771], end: [18, 118, 298, 324, 363, 472, 539] },
      { src: require('@/assets/story-voice/bach-dang/06.mp3'), key: 'a7b9eded', ms: 38736, at: [100, 2409, 4427, 15742, 22435, 28008, 33242], end: [21, 41, 235, 336, 415, 492, 578] },
      { src: require('@/assets/story-voice/bach-dang/07.mp3'), key: '8487c450', ms: 39552, at: [100, 1979, 5898, 13398, 19466, 30052, 35677], end: [22, 77, 191, 291, 484, 539, 598] },
      { src: require('@/assets/story-voice/bach-dang/08.mp3'), key: '7d24ce80', ms: 43704, at: [100, 2904, 8737, 22734, 29427, 38477], end: [33, 123, 365, 476, 606, 679] },
    ],
  },
};
