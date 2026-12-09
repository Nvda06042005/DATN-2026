/**
 * Kiến trúc True Grounded RAG (giải quyết triệt để mọi cấu trúc câu hỏi tự do):
 *   - KHÔNG dựa vào danh sách regex hay mẫu câu cứng để đoán cấu trúc câu hỏi.
 *   - Mọi câu hỏi hợp lệ trong phạm vi lịch sử thời Trần (khi đã cấu hình LLM: Gemini / Ollama / OpenAI)
 *     đều đi qua quy trình chuẩn:
 *       1) Guardrail + Truy xuất đa nguồn (Python NLP + BM25/Vector tối đa 6 đoạn sử liệu đa dạng)
 *       2) LLM sinh câu trả lời linh hoạt theo ĐÚNG ý và cấu trúc người dùng hỏi,
 *          bắt buộc bám 100% tư liệu đã truy xuất kèm trích dẫn [n] (chống bịa đặt).
 *   - Giữ 2 chốt bảo vệ cứng từ tầng Python:
 *       • Các câu bẫy kiểm chuẩn đặc biệt (CORRECTION_*, VERIFY_*, CROSS_ERA_*, EVIDENCE_*) và lời chào
 *       • Chế độ dự phòng tốc độ cao (Python local) khi chưa nhập khóa API / mất mạng / hết hạn mức.
 */
import type { Passage } from './ai-retrieval.service';

export interface PythonAskLike {
  unit_id?: string;
  topic?: string;
  answer: string;
  raw_answer?: string;
  confidence?: number;
  is_not_found?: boolean;
  citations?: Array<{ n?: number; kind?: string; kind_label?: string; id?: number; title?: string; snippet?: string; openable?: boolean }>;
  followups?: string[];
  character_name?: string;
}

export type HybridDecision = 'python_direct' | 'llm_grounded' | 'retrieval_rescue';

/** Các chủ điểm chào hỏi & kiểm chuẩn câu bẫy đặc biệt — luôn giữ phản hồi chuẩn từ tầng 1 */
const PROTECTED_EXACT_UNITS = new Set([
  'INTENT_GREETING',
  'INTENT_THANKS',
  'INTENT_ASSISTANT_IDENTITY',
  'INTENT_STUDENT_STRUGGLE',
  'ABSENT_HISTORICAL_FACT',
  'CLARIFY_AMBIGUOUS_TRAN_KING',
  'INTERACTIVE_CHAT_QUIZ',
  'INTERACTIVE_CHAT_QUIZ_GRADE',
  'ADAPTIVE_CUSTOM_EXAM',
]);

const PROTECTED_PREFIXES = [
  'CORRECTION_',
  'VERIFY_',
  'EVIDENCE_',
  'CROSS_ERA_',
] as const;

export function stripViAccents(text: string): string {
  return (text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, (ch) => (ch === 'đ' ? 'd' : 'D'))
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function isProtectedPythonUnit(unitId: string | undefined): boolean {
  if (!unitId) return false;
  if (PROTECTED_EXACT_UNITS.has(unitId)) return true;
  return PROTECTED_PREFIXES.some((prefix) => unitId.startsWith(prefix));
}

const HISTORY_ANCHOR_PATTERNS: readonly RegExp[] = [
  /\b(nha tran|thoi tran|trieu tran|dai viet|dong a|hao khi dong a)\b/,
  /\b(mong co|quan nguyen|nguyen mong|mong nguyen|khang chien|tran chien|cac tran)\b/,
  /\b(bach dang|van don|dong bo dau|binh le nguyen|ham tu|chuong duong|tay ket|van kiep|dien hong|binh than|thang long|thien truong|thien mac)\b/,
  /\b(vuon khong nha trong|thanh da|hich tuong si|sat that|ngu binh u nong|binh thu yeu luoc|doan binh|truong tran)\b/,
  /\b(tran hung dao|tran quoc tuan|tran thu do|tran quoc toan|tran binh trong|tran quang khai|tran nhat duat|tran khanh du|tran nhan tong|tran thai tong|tran thanh tong|le phu tran|pham ngu lao|yet kieu|da tuong|nguyen khoai|hoang ta thon)\b/,
  /\b(thoat hoan|toa do|o ma nhi|ngot luong hop thai|truong van ho|hot tat liet)\b/,
  /\b(1258|1282|1284|1285|1287|1288)\b/,
  /\b(phan 1|phan 2|phan 3|lan 1|lan 2|lan 3|lan thu nhat|lan thu hai|lan thu ba)\b/,
];

/** Kiểm tra câu hỏi có dấu hiệu thuộc chuyên đề 3 lần kháng chiến thời Trần */
export function containsHistoryAnchor(question: string): boolean {
  const norm = stripViAccents(question);
  if (!norm) return false;
  return HISTORY_ANCHOR_PATTERNS.some((re) => re.test(norm));
}

/**
 * Kiểm tra xem câu hỏi có nhắc riêng tới một cuộc kháng chiến / trận đánh cụ thể hay đang hỏi bao quát nhiều trận/cả 3 lần.
 * Khi hỏi bao quát (vd: "So sánh các trận chiến chống Nguyên Mông", "Lần nào giặc đông nhất?"),
 * hệ thống tự bảo đảm ngữ cảnh RAG có đủ sử liệu của cả 3 cuộc kháng chiến 1258, 1285, 1287–1288.
 */
export function needsMultiCampaignContext(question: string): boolean {
  const norm = stripViAccents(question);
  if (!norm) return false;
  const mentionsSpecificWar =
    /\b(1258|binh le nguyen|dong bo dau|lan 1|lan thu nhat|phan 1)\b/.test(norm)
    || /\b(1285|dien hong|binh than|ham tu|chuong duong|tay ket|thoat hoan|toa do|tran binh trong|tran quoc toan|lan 2|lan thu hai|phan 2)\b/.test(norm)
    || /\b(1287|1288|van don|bach dang|o ma nhi|truong van ho|tran khanh du|lan 3|lan thu ba|phan 3)\b/.test(norm);

  const explicitlyMulti =
    /\b(3 lan|ba lan|ca 3|ca ba|cac tran|nhung tran|cac cuoc|nhung cuoc|so sanh|giong nhau|khac nhau|toan bo|tong hop|lan nao|tran nao)\b/.test(norm);

  return explicitlyMulti || !mentionsSpecificWar;
}

/**
 * Định tuyến triệt để (True Grounded RAG):
 * - Chủ điểm bảo vệ (chào hỏi, bẫy kiểm chuẩn) → 'python_direct'
 * - Python báo OOD / không tìm thấy:
 *     • Có dấu hiệu lịch sử thời Trần → 'retrieval_rescue' (kiểm tra kho BM25/Vector để cứu)
 *     • Không liên quan lịch sử → 'python_direct' (từ chối sạch 100%)
 * - MỌI câu hỏi hợp lệ khác:
 *     • Nếu đã cấu hình LLM → LUÔN dùng 'llm_grounded' để hiểu mọi cấu trúc câu hỏi tự do!
 *     • Nếu chưa cấu hình LLM → 'python_direct' (dự phòng an toàn)
 */
export function decideHybridTier(
  question: string,
  pyRes: PythonAskLike,
  hasLlm: boolean,
): HybridDecision {
  const unitId = pyRes.unit_id ?? '';
  if (isProtectedPythonUnit(unitId)) {
    return 'python_direct';
  }

  const isOod = Boolean(pyRes.is_not_found) || unitId === 'OOD_RANDOM_AND_OFFTOPIC';
  if (isOod) {
    return containsHistoryAnchor(question) ? 'retrieval_rescue' : 'python_direct';
  }

  return hasLlm ? 'llm_grounded' : 'python_direct';
}

/**
 * Gộp đa nguồn tư liệu cho LLM (tối đa maxTotal đoạn):
 * - Giữ các đoạn truy xuất BM25/Vector bám sát câu hỏi
 * - Kết hợp tri thức gốc từ kết quả tầng 1 (Python) và tư liệu bổ sung đa cuộc kháng chiến (nếu câu hỏi bao quát)
 * - Loại trùng tiêu đề để tránh lãng phí ngữ cảnh
 */
export function buildHybridPassages(
  pyRes: PythonAskLike,
  retrieved: Passage[],
  maxTotal = 6,
  extraContext: Passage[] = [],
): Passage[] {
  const out: Passage[] = [];
  const seenTitles = new Set<string>();

  const pushUnique = (p: Passage) => {
    if (out.length >= maxTotal) return;
    const normTitle = stripViAccents(p.title);
    if (!normTitle || seenTitles.has(normTitle)) return;
    seenTitles.add(normTitle);
    out.push(p);
  };

  // 1. Các đoạn từ câu hỏi truy xuất trực tiếp (ưu tiên trước để không bị thiên lệch về 1 unit duy nhất)
  for (const p of retrieved) {
    pushUnique(p);
    if (out.length >= Math.max(2, maxTotal - 2)) break;
  }

  // 2. Bổ sung ngữ cảnh đa cuộc kháng chiến (khi câu hỏi mang tính so sánh / bao quát)
  for (const p of extraContext) {
    pushUnique(p);
  }

  // 3. Kèm tri thức kiểm chuẩn từ tầng 1 Python (nếu chưa có trong danh sách)
  const pyTextParts: string[] = [];
  const baseAnswer = (pyRes.raw_answer || pyRes.answer || '').trim();
  if (baseAnswer && !pyRes.is_not_found) {
    pyTextParts.push(baseAnswer);
  }
  for (const ct of pyRes.citations ?? []) {
    if (ct?.snippet && !baseAnswer.includes(ct.snippet.slice(0, 40))) {
      pyTextParts.push(`Trích tư liệu (${ct.title || ct.kind_label || 'SGK Lịch sử 7'}): ${ct.snippet}`);
    }
  }
  if (pyTextParts.length > 0) {
    const primaryTitle = pyRes.topic || pyRes.citations?.[0]?.title || 'Tư liệu Lịch sử thời Trần';
    pushUnique({
      id: 0,
      kind: 'source',
      sourceId: 0,
      title: primaryTitle,
      content: pyTextParts.join('\n').slice(0, 2000),
      coverage: 1,
      cos: 0,
      score: 1,
    });
  }

  // 4. Nếu vẫn còn chỗ, thêm nốt các đoạn retrieved còn lại
  for (const p of retrieved) {
    pushUnique(p);
  }

  return out;
}

export const HYBRID_GROUNDED_INSTRUCTION =
  'Bạn là "Tiểu Tướng Đông A" — người bạn học lịch sử thời Trần thân thiện dành cho học sinh lớp 7. '
  + 'Hãy hiểu đúng ý định của học sinh và trả lời TRỰC TIẾP đúng trọng tâm, đúng định dạng câu hỏi yêu cầu '
  + '(ví dụ: so sánh các trận/các lần kháng chiến, kể tên, liệt kê, tóm tắt ngắn gọn, lập bảng ý, đặt câu hỏi ôn tập hay phân tích tình huống giả định). '
  + 'QUY TẮC BẮT BUỘC: Chỉ sử dụng sự kiện, tên nhân vật, địa danh và mốc thời gian có trong các đoạn TƯ LIỆU [1..N] bên dưới; '
  + 'tuyệt đối KHÔNG tự bịa thêm sự kiện, số liệu hay năm tháng ngoài tư liệu. Nếu tư liệu thiếu ý nào học sinh hỏi, nói thẳng là chưa có trong tư liệu lớp học. '
  + 'Trình bày tiếng Việt tự nhiên, rõ ràng, dễ hiểu với học sinh THCS; dùng gạch đầu dòng gọn gàng; không nhắc tới các thuật ngữ kỹ thuật như BKT, RAG, LLM hay AI.';
