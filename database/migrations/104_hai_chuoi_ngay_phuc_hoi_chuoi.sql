-- 104 (07/12/2026, người dùng yêu cầu): hai chuỗi ngày, vật phẩm "Phục hồi chuỗi" và tim ở phần trả lời câu hỏi.
--  - Chuỗi đang có (hk_players.streak_*) là chuỗi ngày đăng nhập: ngày nào em vào trang thì ngày đó được tính.
--  - Thêm chuỗi ngày học (study_*): ngày nào em học thẻ, trả lời câu hỏi hoặc đánh trận thì ngày đó được tính; hk_daily.studied đánh dấu từng ngày.
--  - Chuỗi đăng nhập bị đứt được nhớ lại (streak_lost, streak_lost_day) để "Phục hồi chuỗi" thêm lại ngày em quên, mỗi tuần tối đa 2 lần (hk_streak_repairs).
-- Chỉ thêm cột, bảng và vật phẩm; không xóa dữ liệu.
ALTER TABLE public.hk_players
    ADD COLUMN study_streak INTEGER NOT NULL DEFAULT 0 CHECK (study_streak >= 0),
    ADD COLUMN study_longest INTEGER NOT NULL DEFAULT 0 CHECK (study_longest >= 0),
    ADD COLUMN study_last_day DATE,
    ADD COLUMN streak_lost INTEGER NOT NULL DEFAULT 0 CHECK (streak_lost >= 0),
    ADD COLUMN streak_lost_day DATE;
COMMENT ON COLUMN public.hk_players.study_streak IS 'Chuỗi ngày học tính tới study_last_day; quá một ngày không học thì màn hình hiện 0, lần học sau đếm lại từ 1';
COMMENT ON COLUMN public.hk_players.streak_lost IS 'Độ dài chuỗi đăng nhập vừa bị đứt, còn phục hồi được; streak_lost_day là ngày cuối của chuỗi đó';
ALTER TABLE public.hk_daily ADD COLUMN studied BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE public.hk_streak_repairs (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES public.app_users(id) ON DELETE CASCADE,
    week_start DATE NOT NULL,
    filled_day DATE NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (user_id, filled_day)
);
CREATE INDEX hk_streak_repairs_week_idx ON public.hk_streak_repairs (user_id, week_start);
COMMENT ON TABLE public.hk_streak_repairs IS 'Mỗi dòng là một lần dùng Phục hồi chuỗi: filled_day là ngày em quên vào học được thêm lại, week_start là thứ Hai của tuần dùng';

-- Quyền theo trường của học sinh, giống hk_duels ở migration 101
DO $$
DECLARE own TEXT; rule TEXT; r TEXT;
BEGIN
    ALTER TABLE public.hk_streak_repairs ENABLE ROW LEVEL SECURITY;
    REVOKE ALL ON public.hk_streak_repairs FROM PUBLIC;
    REVOKE ALL ON SEQUENCE public.hk_streak_repairs_id_seq FROM PUBLIC;
    FOREACH r IN ARRAY ARRAY['anon', 'authenticated', 'service_role'] LOOP
        IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
            EXECUTE format('REVOKE ALL ON public.hk_streak_repairs FROM %I', r);
            EXECUTE format('REVOKE ALL ON SEQUENCE public.hk_streak_repairs_id_seq FROM %I', r);
        END IF;
    END LOOP;
    own := 'public.app_workspace_owner(''public.hk_streak_repairs''::regclass, to_jsonb(hk_streak_repairs))';
    rule := format('((public.app_workspace_school() IS NOT NULL AND %s = public.app_workspace_school()) OR %s = -NULLIF(current_setting(''app.user_id'', true), '''')::integer)', own, own);
    GRANT SELECT, INSERT, UPDATE, DELETE ON public.hk_streak_repairs TO dong_a_workspace_scope;
    GRANT USAGE, SELECT ON SEQUENCE public.hk_streak_repairs_id_seq TO dong_a_workspace_scope;
    EXECUTE format('CREATE POLICY workspace_read ON public.hk_streak_repairs FOR SELECT TO dong_a_workspace_scope USING (%s)', rule);
    EXECUTE format('CREATE POLICY workspace_insert ON public.hk_streak_repairs FOR INSERT TO dong_a_workspace_scope WITH CHECK (%s)', rule);
    EXECUTE format('CREATE POLICY workspace_update ON public.hk_streak_repairs FOR UPDATE TO dong_a_workspace_scope USING (%s) WITH CHECK (%s)', rule, rule);
    EXECUTE format('CREATE POLICY workspace_delete ON public.hk_streak_repairs FOR DELETE TO dong_a_workspace_scope USING (%s)', rule);
END $$;
CREATE TRIGGER workspace_refs BEFORE INSERT OR UPDATE ON public.hk_streak_repairs FOR EACH ROW EXECUTE FUNCTION public.app_workspace_check_refs();
SELECT public.app_install_delete_archives();

ALTER TABLE public.hk_shop_items DROP CONSTRAINT hk_shop_items_kind_check;
ALTER TABLE public.hk_shop_items ADD CONSTRAINT hk_shop_items_kind_check CHECK (kind IN ('outfit', 'weapon', 'banner', 'streak_freeze', 'streak_repair', 'heart', 'hint'));
INSERT INTO public.hk_shop_items (school_id, code, kind, name, description, icon, color, price, min_level, sort_order) VALUES
    (NULL, 'phuc-hoi-chuoi', 'streak_repair', 'Phục hồi chuỗi', 'Thêm lại 1 ngày em quên vào học để nối chuỗi ngày đăng nhập. Mỗi tuần dùng tối đa 2 lần.', 'flame', '#15803d', 120, 1, 13)
ON CONFLICT (code) WHERE school_id IS NULL DO NOTHING;
UPDATE public.hk_shop_items SET description = 'Giữ chuỗi ngày đăng nhập khi em nghỉ một ngày (tối đa 2 cái).'
WHERE code = 'dong-bang-chuoi' AND description = 'Giữ chuỗi ngày học khi em nghỉ một ngày (tối đa 2 cái).';

-- Chuỗi ngày học lấy lại từ lịch sử: ngày có điểm học thật hoặc có trả lời câu hỏi (không tính điểm đăng nhập, hòm báu, quà)
UPDATE public.hk_daily d SET studied = true FROM (
    SELECT user_id, (created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS day FROM public.hk_points
    WHERE reason IN ('node', 'lesson', 'practice', 'battle', 'minigame', 'assignment', 'live', 'contest')
    UNION
    SELECT user_id, (created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date FROM public.hk_saga_answers
) s WHERE s.user_id = d.user_id AND s.day = d.day;
WITH days AS (
    SELECT user_id, day, day - row_number() OVER (PARTITION BY user_id ORDER BY day)::int AS run FROM public.hk_daily WHERE studied
), runs AS (
    SELECT user_id, count(*)::int AS n, max(day) AS last_day FROM days GROUP BY user_id, run
), best AS (
    SELECT user_id, max(n) AS longest, (array_agg(n ORDER BY last_day DESC))[1] AS latest, max(last_day) AS last_day FROM runs GROUP BY user_id
)
UPDATE public.hk_players p SET study_streak = b.latest, study_longest = b.longest, study_last_day = b.last_day FROM best b WHERE b.user_id = p.user_id;

-- Mục Hướng dẫn của học sinh nói đúng luật mới; câu quản trị đã tự sửa thì giữ nguyên
UPDATE public.hk_faq f SET question = v.question, answer = v.answer, updated_at = now() FROM (VALUES
    ('Chuỗi ngày học tính thế nào?', 'Hai chuỗi ngày tính thế nào?',
     'Chuỗi ngày đăng nhập: ngày nào em vào trang thì được tính, em để trang mở qua đêm cũng được tính. Chuỗi ngày học: ngày nào em học thẻ, trả lời câu hỏi hoặc đánh trận thì được tính. Lỡ quên vào học 1 ngày, em mua "Phục hồi chuỗi" trong "Cửa hàng" để nối lại chuỗi đăng nhập, mỗi tuần tối đa 2 lần.'),
    ('Trả lời sai thì sao?', 'Trả lời sai thì sao? Tim là gì?',
     'Em có 5 tim. Ở bước Trả lời câu hỏi, mỗi câu sai mất 1 tim. Hết tim, em vẫn làm xong lượt đang chơi. Muốn chơi lượt mới, em học lại thẻ kiến thức (mỗi thẻ đúng được 1 tim), chờ 4 giờ được 1 tim, hoặc mua "Hồi đầy tim" trong "Cửa hàng".')
) AS v(old, question, answer)
WHERE f.audience = 'student' AND f.question = v.old AND f.updated_by IS NULL;
