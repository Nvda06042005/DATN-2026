-- 01/12/2026 (người dùng: "thống nhất theo sách Toàn thư theo cơ chế hỏi Tiểu Tướng"): ngày trận Đông Bộ Đầu ghi theo Đại Việt sử ký toàn thư –
-- "ngày 24 tháng Chạp năm Đinh Tỵ, vua ngự lâu thuyền, Thái tử theo hầu, tiến đến bến Đông Bộ Đầu" – tức 29/1/1258 (cùng phép đổi với 12 tháng Chạp
-- = 17/1/1258 của trận Bình Lệ Nguyên), giống dữ liệu của Tiểu Tướng (ai/data) và SGK. Trước đây nội dung ghi "(nửa) đêm 28/1/1258" theo
-- Wikipedia. Chỉ đổi chữ ngày tháng; giữ chi tiết tập kích ban đêm (không mâu thuẫn: quân Trần xuất phát trong đêm, đánh vào ngày 24 tháng Chạp).
-- Khoảng "vườn không nhà trống" kết thúc trước trận một ngày: 18 – 28/1/1258. Không đổi bản lưu phiên bản (hist_versions, hk_question_versions)
-- và tin nhắn AI đã lưu. Chạy lại không đổi gì thêm.

-- 1) nhãn thời gian của chặng
UPDATE public.hk_saga_stages SET date_label = '29/1/1258' WHERE code = 'dong-bo-dau' AND date_label = 'Đêm 28/1/1258';
UPDATE public.hk_saga_stages SET date_label = '18 – 28/1/1258' WHERE code = 'vuon-khong-nha-trong' AND date_label = '18 – 27/1/1258';

-- 2) câu chữ trong nội dung chặng, câu hỏi, kịch bản, mini-game, kho dữ liệu trận đánh (thay theo thứ tự: cụm dài trước, cụm ngắn sau)
DO $$
DECLARE
  pairs text[] := ARRAY[
    'Đánh bất ngờ vào nửa đêm 28/1/1258, khi giặc đang chủ quan.', 'Đánh bất ngờ lúc nửa đêm, khi giặc đang chủ quan.',
    'Nửa đêm ngày 28/1/1258 quân Trần bất ngờ tấn công', 'Ngày 24 tháng Chạp năm Đinh Tỵ (29/1/1258), quân Trần bất ngờ tấn công',
    'Đêm 28 tháng 1 năm 1258, vua Trần Thái Tông', 'Ngày 24 tháng Chạp năm Đinh Tỵ (29 tháng 1 năm 1258), vua Trần Thái Tông',
    'Nửa đêm 28/1/1258, từ', 'Ngày 24 tháng Chạp năm Đinh Tỵ (29/1/1258), từ',
    'Đêm 28/1/1258, vua Trần Thái Tông', 'Ngày 24 tháng Chạp năm Đinh Tỵ (29/1/1258), vua Trần Thái Tông',
    '"value": "Nửa đêm 28/1/1258"', '"value": "24 tháng Chạp năm Đinh Tỵ (29/1/1258)"',
    '(đêm 28/1/1258)', '(29/1/1258)',
    'Nửa đêm 28/1/1258', 'Ngày 29/1/1258',
    'nửa đêm 28/1/1258', 'ngày 29/1/1258',
    'Đêm 28/1/1258', 'Ngày 29/1/1258',
    'đêm 28/1/1258', 'ngày 29/1/1258',
    '28/1/1258', '29/1/1258',
    '"key": 12580128', '"key": 12580129'
  ];
  targets text[] := ARRAY[
    'hk_saga_stages', 'summary', 'text',
    'hk_saga_stages', 'content', 'jsonb',
    'hk_saga_items', 'data', 'jsonb',
    'hk_saga_items', 'explanation', 'text',
    'hk_scenarios', 'content', 'jsonb',
    'hk_minigames', 'params', 'jsonb',
    'hist_battles', 'course', 'text'
  ];
  expr text;
  i int;
  j int;
BEGIN
  FOR j IN 0 .. array_length(targets, 1) / 3 - 1 LOOP
    expr := format('%I::text', targets[j * 3 + 2]);
    FOR i IN 0 .. array_length(pairs, 1) / 2 - 1 LOOP
      expr := format('replace(%s, %L, %L)', expr, pairs[i * 2 + 1], pairs[i * 2 + 2]);
    END LOOP;
    IF targets[j * 3 + 3] = 'jsonb' THEN
      expr := '(' || expr || ')::jsonb';
    END IF;
    EXECUTE format('UPDATE public.%I SET %I = %s WHERE %I::text ~ %L',
      targets[j * 3 + 1], targets[j * 3 + 2], expr, targets[j * 3 + 2], '28/1/1258|28 tháng 1 năm 1258|"key": 12580128');
  END LOOP;
END $$;
