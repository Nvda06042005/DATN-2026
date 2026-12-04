-- 101 (04/12/2026, người dùng yêu cầu): trang học sinh có Thách đấu thay Câu hỏi ôn tập / Tư liệu / Kỳ thi, và chuỗi ngày học tính cả ngày chỉ đăng nhập.
--  - hk_duels: ván thách đấu giữa hai bạn cùng lớp (opponent_id trống = đấu với Rồng Con); hai em trả lời cùng bộ câu `questions`, mỗi em làm lúc nào cũng được.
--  - Phiên chơi và câu trả lời nhận thêm loại 'duel'; sổ điểm nhận thêm lý do 'login' (5 điểm cho lần vào học đầu tiên mỗi ngày).
--  - Phần khám phá 3D, Câu hỏi ôn tập và Tư liệu đã gỡ khỏi trang học sinh: bảng và dữ liệu cũ giữ nguyên, chỉ đóng các phiên đang mở.
CREATE TABLE public.hk_duels (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES public.app_users(id) ON DELETE CASCADE,
    opponent_id INTEGER REFERENCES public.app_users(id) ON DELETE CASCADE,
    questions JSONB NOT NULL CHECK (jsonb_typeof(questions) = 'array'),
    user_points INTEGER CHECK (user_points >= 0),
    opponent_points INTEGER CHECK (opponent_points >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    finished_at TIMESTAMPTZ,
    CHECK (opponent_id IS DISTINCT FROM user_id)
);
CREATE INDEX hk_duels_user_idx ON public.hk_duels (user_id, id DESC);
CREATE INDEX hk_duels_opponent_idx ON public.hk_duels (opponent_id, id DESC) WHERE opponent_id IS NOT NULL;
COMMENT ON TABLE public.hk_duels IS 'Ván thách đấu của học sinh: user_id là em thách đấu; điểm trống = em đó chưa đấu xong';

-- Quyền theo trường của em thách đấu, giống các bảng phiên chơi của migration 065
DO $$
DECLARE own TEXT; rule TEXT; r TEXT;
BEGIN
    ALTER TABLE public.hk_duels ENABLE ROW LEVEL SECURITY;
    REVOKE ALL ON public.hk_duels FROM PUBLIC;
    REVOKE ALL ON SEQUENCE public.hk_duels_id_seq FROM PUBLIC;
    FOREACH r IN ARRAY ARRAY['anon', 'authenticated', 'service_role'] LOOP
        IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
            EXECUTE format('REVOKE ALL ON public.hk_duels FROM %I', r);
            EXECUTE format('REVOKE ALL ON SEQUENCE public.hk_duels_id_seq FROM %I', r);
        END IF;
    END LOOP;
    own := 'public.app_workspace_owner(''public.hk_duels''::regclass, to_jsonb(hk_duels))';
    rule := format('((public.app_workspace_school() IS NOT NULL AND %s = public.app_workspace_school()) OR %s = -NULLIF(current_setting(''app.user_id'', true), '''')::integer)', own, own);
    GRANT SELECT, INSERT, UPDATE, DELETE ON public.hk_duels TO dong_a_workspace_scope;
    GRANT USAGE, SELECT ON SEQUENCE public.hk_duels_id_seq TO dong_a_workspace_scope;
    EXECUTE format('CREATE POLICY workspace_read ON public.hk_duels FOR SELECT TO dong_a_workspace_scope USING (%s)', rule);
    EXECUTE format('CREATE POLICY workspace_insert ON public.hk_duels FOR INSERT TO dong_a_workspace_scope WITH CHECK (%s)', rule);
    EXECUTE format('CREATE POLICY workspace_update ON public.hk_duels FOR UPDATE TO dong_a_workspace_scope USING (%s) WITH CHECK (%s)', rule, rule);
    EXECUTE format('CREATE POLICY workspace_delete ON public.hk_duels FOR DELETE TO dong_a_workspace_scope USING (%s)', rule);
END $$;
CREATE TRIGGER workspace_refs BEFORE INSERT OR UPDATE ON public.hk_duels FOR EACH ROW EXECUTE FUNCTION public.app_workspace_check_refs();
SELECT public.app_install_delete_archives();

ALTER TABLE public.hk_saga_sessions DROP CONSTRAINT hk_saga_sessions_kind_check;
ALTER TABLE public.hk_saga_sessions ADD CONSTRAINT hk_saga_sessions_kind_check CHECK (kind IN ('practice', 'explore', 'battle', 'review', 'duel'));
ALTER TABLE public.hk_saga_answers DROP CONSTRAINT hk_saga_answers_mode_check;
ALTER TABLE public.hk_saga_answers ADD CONSTRAINT hk_saga_answers_mode_check CHECK (mode IN ('practice', 'review', 'duel'));
ALTER TABLE public.hk_points DROP CONSTRAINT hk_points_reason_check;
ALTER TABLE public.hk_points ADD CONSTRAINT hk_points_reason_check CHECK (reason IN ('node', 'lesson', 'practice', 'quest', 'goal', 'gift', 'contest', 'battle', 'minigame', 'assignment', 'teacher', 'live', 'chest', 'login'));
UPDATE public.hk_saga_sessions SET status = 'abandoned', finished_at = now() WHERE status = 'active' AND kind IN ('explore', 'review');

-- Chuỗi ngày học trước đây chỉ tính ngày đủ mục tiêu điểm nên nhiều em đứng mãi ở 0: tính lại từ các ngày em có điểm, chỉ nâng lên, không hạ xuống
WITH days AS (
    SELECT user_id, day, day - row_number() OVER (PARTITION BY user_id ORDER BY day)::int AS run FROM public.hk_daily WHERE xp > 0
), runs AS (
    SELECT user_id, count(*)::int AS n, max(day) AS last_day FROM days GROUP BY user_id, run
), best AS (
    SELECT user_id, max(n) AS longest, (array_agg(n ORDER BY last_day DESC))[1] AS latest, max(last_day) AS last_day FROM runs GROUP BY user_id
)
UPDATE public.hk_players p SET streak_longest = GREATEST(p.streak_longest, b.longest),
    streak_current = CASE WHEN b.last_day >= (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date - 1 THEN GREATEST(p.streak_current, b.latest) ELSE p.streak_current END,
    streak_last_day = CASE WHEN b.last_day >= (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date - 1 THEN GREATEST(p.streak_last_day, b.last_day) ELSE p.streak_last_day END
FROM best b WHERE b.user_id = p.user_id;

-- Danh hiệu em đã nhận ở phần khám phá 3D vẫn giữ trong Kho đồ
UPDATE public.hk_players p SET appearance = p.appearance || jsonb_build_object('saga_owned_cosmetics', COALESCE(p.appearance->'saga_owned_cosmetics', '[]'::jsonb) || w.codes)
FROM (SELECT user_id, jsonb_agg(code) AS codes FROM public.hk_world_awards WHERE code LIKE 'title:%' GROUP BY user_id) w
WHERE w.user_id = p.user_id;

-- Bùa Giữ Chuỗi Đúng chỉ dùng được ở Câu hỏi ôn tập: trả lại 45 vàng cho mỗi lá còn trong Kho đồ
WITH left_over AS (
    SELECT user_id, (appearance#>>'{saga_boosters,qty,bao-ve-chuoi-cau}')::int * 45 AS gold FROM public.hk_players
    WHERE COALESCE((appearance#>>'{saga_boosters,qty,bao-ve-chuoi-cau}')::int, 0) > 0
), paid AS (
    INSERT INTO public.hk_gold_ledger (user_id, delta, reason, ref_key) SELECT user_id, gold, 'shop', 'refund:bao-ve-chuoi-cau' FROM left_over ON CONFLICT DO NOTHING RETURNING user_id, delta
)
UPDATE public.hk_players p SET gold = p.gold + paid.delta, appearance = p.appearance #- '{saga_boosters,qty,bao-ve-chuoi-cau}' FROM paid WHERE paid.user_id = p.user_id;

-- Tên nhiệm vụ ngắn, dễ hiểu với học sinh THCS
UPDATE public.hk_quest_templates t SET title = v.title FROM (VALUES
    ('Hoàn thành 1 nút trên bản đồ', 'Xong 1 chặng trên bản đồ'),
    ('Kiếm 100 điểm học tập', 'Kiếm 100 điểm kinh nghiệm'),
    ('Đạt 100% một bài làm', 'Xong 1 lượt câu hỏi không sai câu nào'),
    ('Khởi động: Trả lời đúng 5 câu hỏi', 'Trả lời đúng 5 câu'),
    ('Tinh thông: Trả lời đúng 20 câu hỏi', 'Trả lời đúng 20 câu'),
    ('Thám sử: Hoàn thành 1 bài học lịch sử', 'Học xong thẻ của 1 chặng'),
    ('Xuất trận: Thắng 1 trận đánh lịch sử', 'Thắng 1 trận đánh'),
    ('Tích lũy 200 điểm kinh nghiệm trong ngày', 'Kiếm 200 điểm kinh nghiệm'),
    ('Chinh phục 2 chặng trên bản đồ chiến dịch', 'Xong 2 chặng trên bản đồ'),
    ('Hoàn thành 1 trận đánh', 'Thắng 1 trận đánh'),
    ('Hoàn thành 3 bài học', 'Học xong thẻ của 3 chặng'),
    ('Hoàn thành 5 nút trên bản đồ', 'Xong 5 chặng trên bản đồ'),
    ('Ôn luyện vững vàng: Trả lời đúng 30 câu trong tuần', 'Trả lời đúng 30 câu'),
    ('Bậc thầy sử học: Trả lời đúng 100 câu trong tuần', 'Trả lời đúng 100 câu'),
    ('Danh tướng ra quân: Thắng 3 trận đánh trong tuần', 'Thắng 3 trận đánh'),
    ('Gặt hái 500 điểm kinh nghiệm trong tuần', 'Kiếm 500 điểm kinh nghiệm'),
    ('Bứt phá 1.000 điểm kinh nghiệm trong tuần', 'Kiếm 1.000 điểm kinh nghiệm'),
    ('Đạt 100% ở 3 lượt luyện tập trong tuần', 'Xong 3 lượt câu hỏi không sai câu nào')
) AS v(old, title) WHERE t.title = v.old;
UPDATE public.hk_user_quests q SET title = t.title FROM public.hk_quest_templates t WHERE t.id = q.template_id AND q.completed_at IS NULL AND q.title <> t.title;

-- Bước 1 đổi tên thành "Nghe kể chuyện": lời chào của chặng đầu nói "nhận nhiệm vụ" (giọng đọc đã tạo lại)
UPDATE public.hk_saga_stages SET content = jsonb_set(content, '{story,greeting}', to_jsonb(replace(content#>>'{story,greeting}', 'cùng nhận quân lệnh nhé', 'cùng nhận nhiệm vụ nhé')))
WHERE content#>>'{story,greeting}' LIKE '%cùng nhận quân lệnh nhé%';

-- Mục Hướng dẫn của học sinh theo trang học sinh hiện nay; câu quản trị đã tự sửa thì giữ nguyên
UPDATE public.hk_faq f SET category = v.category, question = v.question, answer = v.answer, updated_at = now() FROM (VALUES
    ('Bắt đầu học từ đâu?', 'Bắt đầu', 'Bắt đầu học từ đâu?',
     'Mở "Khóa học của tôi", vào lớp của em rồi chọn chặng đang mở trên bản đồ. Mỗi chặng có 5 bước: Nghe kể chuyện, Học thẻ kiến thức, Trả lời câu hỏi, Vào trận đánh, Xem kết quả. Xong chặng này thì chặng sau mở ra.'),
    ('Làm bài quiz như thế nào và điểm được tính ra sao?', 'Bắt đầu', 'Đồng hồ 10 giây chạy từ lúc nào?',
     'Em đọc câu hỏi trước, đọc xong bấm Bắt đầu thì 10 giây mới chạy. Trả lời đúng đủ 6 câu là xong bước này.'),
    ('Làm sai nhiều thì sao? Tim là gì?', 'Bắt đầu', 'Trả lời sai thì sao?',
     'Không sao cả. Em đọc lời giải thích rồi làm câu khác. Chặng nào cũng học lại được để lấy thêm sao.'),
    ('Điểm, vàng, Binh thư và thẻ tướng dùng để làm gì?', 'Điểm và thưởng', 'Điểm và vàng dùng để làm gì?',
     'Điểm kinh nghiệm giúp em lên cấp và lên hạng trong tuần. Vàng dùng để mua đồ trong "Cửa hàng".'),
    ('Chuỗi ngày học hoạt động ra sao?', 'Điểm và thưởng', 'Chuỗi ngày học tính thế nào?',
     'Mỗi ngày em vào học, chuỗi tăng thêm 1 và em được 5 điểm. Nghỉ một ngày thì chuỗi đếm lại từ đầu, trừ khi em có vật phẩm "Đóng băng chuỗi ngày".'),
    ('Làm sao để vào lớp của giáo viên?', 'Lớp học', 'Vào lớp của thầy cô thế nào?',
     'Mở "Khóa học của tôi", chọn lớp rồi nhập mã lớp thầy cô gửi cho em.'),
    ('Tôi thấy bài tập của lớp ở đâu?', 'Lớp học', 'Bài kiểm tra của lớp ở đâu?',
     'Khi thầy cô mở bài, bài hiện trong mục "Thách đấu".'),
    ('Tham gia phòng thi đấu bằng cách nào?', 'Thách đấu', 'Thách đấu với bạn thế nào?',
     'Mở "Thách đấu", chọn một bạn cùng lớp rồi trả lời 5 câu hỏi. Bạn ấy trả lời đúng 5 câu đó, ai nhiều điểm hơn thì thắng.'),
    ('Đổi giao diện sáng / tối và bật nhắc học ở đâu?', 'Cài đặt', 'Bật nhắc học ở đâu?',
     'Bấm biểu tượng bánh răng cạnh chuông thông báo, chọn giờ nhắc và cách nhận.'),
    ('Gặp lỗi hoặc có góp ý thì gửi cho ai?', 'Hỗ trợ', 'Gặp lỗi thì báo ở đâu?',
     'Bấm "Gửi phản hồi" ở đầu trang này, viết điều em gặp và gửi kèm ảnh nếu có.')
) AS v(old, category, question, answer)
WHERE f.audience = 'student' AND f.question = v.old AND f.updated_by IS NULL;
