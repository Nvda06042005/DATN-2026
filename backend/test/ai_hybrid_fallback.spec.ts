/**
 * Kiểm thử đơn vị cho kiến trúc True Grounded RAG (không phụ thuộc danh sách regex cứng):
 * - Mọi câu hỏi hợp lệ trong phạm vi đều đi qua LLM bám sử liệu khi đã cấu hình khóa API
 * - Câu hỏi bao quát ("So sánh các trận chiến chống Nguyên Mông", "Lần nào giặc đông nhất?")
 *   tự động nạp đa ngữ cảnh cả 3 cuộc kháng chiến để không bị thiên lệch về 1 trận duy nhất
 * - Giữ nguyên 100% chốt chặn câu bẫy lịch sử & từ chối câu ngoài phạm vi
 * - Tự rơi mượt về Python local khi chưa cấu hình LLM
 */
import {
  buildHybridPassages,
  containsHistoryAnchor,
  decideHybridTier,
  isProtectedPythonUnit,
  needsMultiCampaignContext,
} from '../src/ai/hybrid-fallback';
import type { Passage } from '../src/ai/ai-retrieval.service';

describe('True Grounded RAG Routing (LLM-First + Multi-Campaign Retrieval + Safe Fallback)', () => {
  test('mọi câu hỏi hợp lệ với BẤT KỲ cấu trúc tự do nào đều dùng llm_grounded khi đã cấu hình LLM', () => {
    const variedPrompts = [
      'So sánh các trận chiến chống nguyên mông',
      'Kể tên 3 vị tướng nổi bật nhất lần kháng chiến thứ 2',
      'Nếu không có trận Vân Đồn thì quân Nguyên có thua nhanh vậy không?',
      'Lần nào giặc sang đông nhất vậy Tiểu Tướng?',
      'Đố mình 3 câu để kiểm tra bài Bạch Đằng đi',
      'Viết đoạn văn 5 câu về tinh thần đoàn kết thời Trần',
      'Trần Hưng Đạo là ai?',
    ];

    for (const q of variedPrompts) {
      expect(
        decideHybridTier(
          q,
          { unit_id: 'KC3_OVERVIEW', answer: 'Mẫu cố định...', confidence: 0.92, is_not_found: false },
          true,
        ),
      ).toBe('llm_grounded');
    }

    // Khi chưa cấu hình LLM key → tự rơi mượt về python_direct
    expect(
      decideHybridTier(
        'So sánh các trận chiến chống nguyên mông',
        { unit_id: 'KC3_OVERVIEW', answer: 'Mẫu cố định...', confidence: 0.92, is_not_found: false },
        false,
      ),
    ).toBe('python_direct');
  });

  test('nhận diện câu hỏi bao quát để nạp đủ bối cảnh cả 3 cuộc kháng chiến 1258 – 1285 – 1288', () => {
    expect(needsMultiCampaignContext('So sánh các trận chiến chống nguyên mông')).toBe(true);
    expect(needsMultiCampaignContext('Lần nào giặc sang đông nhất?')).toBe(true);
    expect(needsMultiCampaignContext('Viết đoạn văn về tinh thần đoàn kết thời Trần')).toBe(true);
    expect(needsMultiCampaignContext('Điểm chung giữa 3 lần kháng chiến là gì?')).toBe(true);

    // Câu hỏi khu trú đúng 1 trận / 1 nhân vật cụ thể không cần kéo tràn bối cảnh 3 cuộc
    expect(needsMultiCampaignContext('Trận Bạch Đằng năm 1288 diễn ra thế nào?')).toBe(false);
    expect(needsMultiCampaignContext('Vì sao Trần Quốc Toản bóp nát quả cam?')).toBe(false);
    expect(needsMultiCampaignContext('Trận Đông Bộ Đầu năm 1258 có kết quả gì?')).toBe(false);
  });

  test('giữ python_direct cho các chủ điểm chào hỏi & kiểm chuẩn câu bẫy đặc biệt', () => {
    expect(isProtectedPythonUnit('INTENT_GREETING')).toBe(true);
    expect(isProtectedPythonUnit('CORRECTION_FALSE_PREMISE_ORANGE')).toBe(true);
    expect(isProtectedPythonUnit('CROSS_ERA_QUANG_TRUNG_LE_LOI_LY_THUONG_KIET')).toBe(true);
    expect(isProtectedPythonUnit('VERIFY_CANNON_BACH_DANG')).toBe(true);

    expect(
      decideHybridTier(
        'Trần Quốc Toản bóp nát quả bưởi phải không?',
        { unit_id: 'CORRECTION_FALSE_PREMISE_ORANGE', answer: 'Quả cam...', confidence: 0.95, is_not_found: false },
        true,
      ),
    ).toBe('python_direct');
  });

  test('giữ nguyên từ chối ngoài phạm vi (OOS) nhưng cứu được câu lịch sử thời Trần bị lệch mẫu', () => {
    expect(containsHistoryAnchor('Hôm nay thời tiết Hà Nội thế nào?')).toBe(false);
    expect(
      decideHybridTier(
        'Hôm nay thời tiết Hà Nội thế nào?',
        { unit_id: 'OOD_RANDOM_AND_OFFTOPIC', answer: 'Ngoài phạm vi', confidence: 0.05, is_not_found: true },
        true,
      ),
    ).toBe('python_direct');

    expect(containsHistoryAnchor('Gom gọn các trận chiến thời Trần cho em dễ nhớ')).toBe(true);
    expect(
      decideHybridTier(
        'Gom gọn các trận chiến thời Trần cho em dễ nhớ',
        { unit_id: 'OOD_RANDOM_AND_OFFTOPIC', answer: 'Chưa rõ', confidence: 0.1, is_not_found: true },
        true,
      ),
    ).toBe('retrieval_rescue');
  });

  test('buildHybridPassages gộp đa nguồn (BM25 + bối cảnh 3 cuộc kháng chiến + Python) và loại trùng', () => {
    const retrieved: Passage[] = [
      { id: 1, kind: 'battle', sourceId: 10, title: 'Chiến thắng Bạch Đằng', content: 'Trần Quốc Tuấn cắm bãi cọc năm 1288.', coverage: 0.7, cos: 0, score: 3.1 },
      { id: 2, kind: 'battle', sourceId: 11, title: 'Chiến thắng Vân Đồn', content: 'Trần Khánh Dư đánh thuyền lương Trương Văn Hổ.', coverage: 0.6, cos: 0, score: 2.8 },
    ];
    const multiContext: Passage[] = [
      { id: 3, kind: 'campaign', sourceId: 1, title: 'Kháng chiến lần 1 (1258)', content: 'Bình Lệ Nguyên, Vườn không nhà trống, Đông Bộ Đầu.', coverage: 0.5, cos: 0, score: 2.5 },
      { id: 4, kind: 'campaign', sourceId: 2, title: 'Kháng chiến lần 2 (1285)', content: 'Diên Hồng, Hàm Tử, Chương Dương, Tây Kết.', coverage: 0.5, cos: 0, score: 2.4 },
      { id: 5, kind: 'campaign', sourceId: 3, title: 'Kháng chiến lần 3 (1287–1288)', content: 'Vân Đồn và Bạch Đằng.', coverage: 0.5, cos: 0, score: 2.3 },
    ];
    const merged = buildHybridPassages(
      {
        unit_id: 'KC3_OVERVIEW',
        topic: 'Kháng chiến lần 3 (1287–1288)',
        answer: 'Toàn cảnh kháng chiến lần 3...',
      },
      retrieved,
      6,
      multiContext,
    );

    expect(merged.length).toBe(5);
    const titles = merged.map((p) => p.title);
    expect(titles).toContain('Kháng chiến lần 1 (1258)');
    expect(titles).toContain('Kháng chiến lần 2 (1285)');
    expect(titles).toContain('Kháng chiến lần 3 (1287–1288)');
    expect(titles).toContain('Chiến thắng Bạch Đằng');
    expect(titles).toContain('Chiến thắng Vân Đồn');
  });
});
