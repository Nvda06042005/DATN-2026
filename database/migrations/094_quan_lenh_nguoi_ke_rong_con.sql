-- 01/12/2026 (người dùng gửi ảnh lời chào ở bước Quân lệnh: "đổi thành con rồng"): người kể chuyện của bước 1 · Quân lệnh đổi từ cậu bé
-- Sửu Nhi sang Rồng Con – linh vật Đông A, cùng nhân vật em điều khiển trên bản đồ chiến dịch. Chỉ đổi chữ trong khóa `story` (lời chào
-- `greeting` và dòng ghi chú phần sáng tạo `fiction`) mà 091–093 đã ghi; trang câu chuyện, nguồn, phần còn lại của content và dữ liệu học
-- sinh giữ nguyên. Chỉ chạm các chặng còn chữ "Sửu Nhi" nên chạy lại không đổi gì thêm.

UPDATE public.hk_saga_stages
SET content = jsonb_set(
  content, '{story,greeting}',
  to_jsonb(replace(replace(content #>> '{story,greeting}',
    'Tớ là Sửu Nhi, cậu bé theo hầu sử quan triều Trần', 'Tớ là Rồng Con, linh vật của Đông A'),
    'Sửu Nhi', 'Rồng Con'))
)
WHERE content ? 'story'
  AND content #>> '{story,greeting}' LIKE '%Sửu Nhi%';

UPDATE public.hk_saga_stages
SET content = jsonb_set(content, '{story,fiction}', to_jsonb(replace(content #>> '{story,fiction}', 'Sửu Nhi', 'Rồng Con')))
WHERE content ? 'story'
  AND content #>> '{story,fiction}' LIKE '%Sửu Nhi%';
