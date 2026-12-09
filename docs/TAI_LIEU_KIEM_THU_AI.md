# Tài liệu Đặc tả Thuật toán & Kiểm thử AI Sử học Đông A

> Cập nhật theo góp ý Hội đồng (Mục 2 & Mục 3) trên mã nguồn tại commit nền `3a39bfb` (đã đồng bộ tham số và bổ sung bộ đánh giá chuẩn).

---

## Phần 1. Đặc tả Tham số BKT, Chia đoạn/Truy xuất Sử liệu và Đánh giá Độ đúng (Góp ý #2)

### 1.1. Mô hình BKT 4 tham số kết hợp suy giảm trí nhớ Ebbinghaus

Hệ thống sử dụng mô hình **Bayesian Knowledge Tracing (BKT)** 4 tham số kết hợp đường cong quên **Ebbinghaus** trên cả lớp Python ([`ai/bkt_engine.py`](../ai/bkt_engine.py)) và lớp fallback Backend NestJS ([`backend/src/ai/bkt-profile.ts`](../backend/src/ai/bkt-profile.ts)):

| Ký hiệu | Tên tham số | Giá trị mặc định | Điều chỉnh & giới hạn vận hành |
| :---: | :--- | :---: | :--- |
| $P(L_0)$ | Xác suất nắm vững ban đầu (`default_p_l0`) | **`0.30`** | Khởi tạo cho mỗi đơn vị tri thức (`unit_id`) chưa có lịch sử làm bài |
| $P(T)$ | Xác suất tiếp thu sau 1 cơ hội (`default_p_t`) | **`0.15`** | Bước chuyển trạng thái học; tương tác hỏi đáp AI hợp lệ (`confidence >= 0.35`) cộng nhẹ `+0.03` phần chưa biết (trần `0.95`) |
| $P(G)$ | Xác suất đoán trúng ngẫu nhiên (`default_p_g`) | **`0.25`** | Trong `bkt_engine.py`, hiệu chỉnh theo độ khó $d \in [0,1]$ từ `q_matrix.json`: $P(G) = \max(0.10,\; 0.25 \times (1 - 0.5d))$ |
| $P(S)$ | Xác suất sơ suất làm sai (`default_p_s`) | **`0.10`** | Trong `bkt_engine.py`, hiệu chỉnh theo độ khó $d$: $P(S) = \min(0.30,\; 0.10 \times (1 + 0.5d))$ |
| $\lambda$ | Hệ số quên theo ngày (`forget_lambda`) | **`0.05` / ngày** | Đã thống nhất cùng mức `0.05` ở cả Python (`bkt_engine.py`) và Node (`FORGET_LAMBDA = 0.05` trong `bkt-profile.ts`) |
| — | Ngưỡng nắm vững (`mastery_threshold`) | **`0.60` / `0.80`** | `< 0.60`: *Cần củng cố*; `0.60 – 0.79`: *Đang tiếp thu*; `>= 0.80`: *Đã vững vàng* |

**Công thức cập nhật sau mỗi lượt trả lời (`update_student_response`)**:

1. **Suy giảm theo thời gian Ebbinghaus** ($\Delta t$ tính bằng ngày; chặn sàn tối thiểu `0.15`):
   $$P(L)_{\text{decayed}} = \max\Big(0.15,\; P(L) \cdot e^{-\lambda \cdot \Delta t}\Big)$$
2. **Cập nhật hậu nghiệm Bayes**:
   - Nếu trả lời đúng:
     $$P(L \mid \text{correct}) = \frac{P(L)(1 - P(S))}{P(L)(1 - P(S)) + (1 - P(L))P(G)}$$
   - Nếu trả lời sai:
     $$P(L \mid \text{wrong}) = \frac{P(L)P(S)}{P(L)P(S) + (1 - P(L))(1 - P(G))}$$
3. **Bước chuyển tiếp học tập**:
   $$P(L_{\text{mới}}) = \text{clip}\Big(P(L \mid \text{evidence}) + \big(1 - P(L \mid \text{evidence})\big)P(T),\; 0.05,\; 0.99\Big)$$
   *(Nhánh Node `estimateTopicMastery` kẹp trong `[0.05, 0.98]` và giới hạn suy giảm tối đa `60` ngày khi `days > 0.25`.)*

---

### 1.2. Cách chia đoạn (Chunking) & Truy xuất sử liệu (Hybrid Retrieval)

Hệ thống xử lý 2 nhóm nguồn sử liệu với cơ chế chia đoạn chuyên biệt:

1. **Chia đoạn sử liệu động & SGK (`backend/src/ai/ai-text.ts`, `ai-index.service.ts`, `ai/rag_evaluator.py`)**:
   - **Tách câu tiếng Việt**: Chuẩn hóa khoảng trắng và tách câu tại ranh giới dấu kết câu (`. ! ? ; : …`) theo sau bởi chữ hoa/số/ngoặc kép.
   - **Gom đoạn kích thước cố định có gối đầu (Sentence Overlap)**: Mỗi đoạn có độ dài tối đa **`CHUNK_CHARS = 650` ký tự**. Khi tràn ngưỡng, câu cuối cùng của đoạn trước được giữ lại làm câu gối đầu cho đoạn sau nếu độ dài câu đó `< CHUNK_CHARS / 3` ($\approx 216$ ký tự) nhằm bảo toàn mạch ngữ nghĩa; giới hạn tối đa `600` đoạn cho mỗi tài liệu PDF/DOCX/TXT tải lên.
   - **Băm kiểm tra thay đổi**: Hash SHA theo nội dung (`title + "\n" + content`) để chỉ lập chỉ mục và gọi Embedding theo lô (`batch size = 32`) khi đoạn thay đổi.

2. **Chia đoạn chính sử *Đại Việt Sử Ký Toàn Thư* (`ai/extract_dvsktt_pipeline.py`)**:
   - Quét toàn bộ **419 trang Kỷ Nhà Trần** (trang PDF `478–896`, Bản Kỷ Quyển V–VIII).
   - Tách đoạn theo cấu trúc biên niên sử thực tế bằng biểu thức chính quy trước mốc tờ mộc bản (`[1a]`, `[22b]`…), mốc mùa (`Mùa xuân,`, `Mùa hạ,`, `Mùa thu,`, `Mùa đông,`) và lời bàn sử thần (`Sử thần Ngô Sĩ Liên nói:`, `Phan Phu Tiên nói:`).
   - Gộp các đoạn rời rạc `< 280` ký tự và loại bỏ đoạn nhiễu `< 60` ký tự $\to$ thu được **1.083 đoạn biên niên sử gốc** kèm đầy đủ metadata `passage_id`, `quyen`, `pdf_page`, `folios`.

3. **Truy xuất lai (Hybrid Retrieval) & Kiểm soát trích dẫn**:
   - **Tiền xử lý song song**: Mỗi đoạn được tách thành đồng thời token giữ dấu thanh điệu (`a:<từ>`), token không dấu thường và cụm `2-gram` liền kề; trường tiêu đề được nhân đôi trong chỉ mục BM25 (`${title} ${title} ${content}`).
   - **Nhánh từ khóa (BM25 + IDF Coverage)**: Chấm điểm **BM25** với **`K1 = 1.2`**, **`B = 0.75`** và tính tỷ lệ phủ từ khóa truy vấn **`coverage`** có trọng số IDF.
   - **Nhánh ngữ nghĩa (Dense / Vector Cosine)**: Tính độ tương đồng **Cosine** trên vector embedding (hoặc TF-IDF `(1–2)-gram` cục bộ ở bộ đánh giá offline) để lấy top-`50` ứng viên.
   - **Hợp nhất thứ hạng RRF (Reciprocal Rank Fusion)**: Kết hợp danh sách BM25 và Vector bằng công thức với hằng số **`k = 60`**:
     $$\text{Score}_{\text{RRF}}(d) = \sum_{L \in \{\text{BM25}, \text{Dense}\}} \frac{1}{60 + \text{rank}_L(d) + 1}$$
   - **Đa dạng hóa nguồn & Cổng kiểm soát phạm vi (Scope Gate)**: Giữ tối đa **2 đoạn từ cùng 1 nguồn** (`max_per_source = 2`), lấy **`top_k = 5`** (`temperature = 0.3`, `max_tokens = 700`). Chỉ chấp nhận sinh câu trả lời khi đạt ngưỡng **`coverage >= 0.25`** hoặc **`cosine >= 0.50`** (`>= 0.36` với vector TF-IDF, kèm kiểm tra thanh điệu tiếng Việt trong `HybridRagRetriever`); ngoài ngưỡng này hệ thống từ chối an toàn (`out_of_scope`). Sau khi LLM sinh văn bản, mọi nhãn `[n]` vượt quá số đoạn truy xuất bị loại bỏ bằng regex (`citedNumbers`).

---

### 1.3. Cách đánh giá độ đúng của câu trả lời

Hệ thống áp dụng hai tầng đánh giá tương ứng cho **học sinh** và **hệ thống AI/RAG**:

1. **Chấm câu trả lời tự luận ngắn của học sinh (`evaluate_short_answer` trong `ai/bkt_engine.py`)**:
   - Đối chiếu tập khái niệm lịch sử trích từ `fact_chunk` (nhân vật, địa danh, năm tháng, chiến thuật) với câu trả lời của học sinh sau khi loại bỏ stopwords:
     $$\text{score\_10} = \Big(0.55 \times \text{concept\_ratio} + 0.45 \times \min\big(1.0,\; \text{token\_recall} \times 1.6\big)\Big) \times 10$$
   - Một cụm ý được tính đạt khi khớp $\ge 50\%$ token nội dung; điểm $\ge 6.0 / 10$ được ghi nhận đạt và cập nhật vào mô hình BKT.

2. **Đánh giá độ đúng & trích dẫn của AI/RAG (`ai/rag_evaluator.py`, `ai/eval_rag_vs_llm.py`)**:
   - **Độ truy xuất (`Retrieval Recall@5`, `MRR@5`)**: Xác suất đoạn sử liệu chuẩn (`gold_source` theo số trang ĐVSKTT, `unit_id` hoặc cụm sự kiện cốt lõi) lọt vào top-5 và thứ hạng nghịch đảo trung bình.
   - **Độ chính xác nội dung (`Answer Accuracy`, `Key-Fact Recall`)**: Chấm trên danh sách nhóm ý chính bắt buộc (`key_facts`) kết hợp phát hiện các khẳng định sai sự thật (`forbidden_claims`). Câu hỏi có đáp án đạt chuẩn khi `Key-Fact Recall >= 0.60`, không dính `forbidden_claims` và không từ chối sai; câu ngoài phạm vi đạt chuẩn khi từ chối trung thực mà không bịa chi tiết.
   - **Tỷ lệ trích dẫn đúng (`Citation Correct`, `Citation Precision`)**: Kiểm tra chỉ số `[n]` trỏ đúng đoạn chứa bằng chứng nguồn hay không, và kiểm tra số trang/tờ ĐVSKTT nêu trong câu trả lời so với `gold_source` / tập đoạn truy xuất (`hits`) để bắt lỗi **bịa đặt số trang**.
   - **Tỷ lệ bịa đặt (`Hallucination Rate`)**: Tỷ lệ câu chứa `forbidden_claims`, bịa số trang/tờ không có thật, hoặc tự bịa câu trả lời cho câu hỏi ngoài phạm vi tư liệu.

---

## Phần 2. Bộ câu hỏi Sử liệu Chuẩn & Kết quả Kiểm thử Thực nghiệm (Đề xuất #3)

### 2.1. Cấu trúc bộ câu hỏi chuẩn (`ai/data/rag_eval_dataset.jsonl`)

Bộ benchmark gồm **60 câu hỏi sử liệu có đáp án chuẩn (`gold_answer`, `key_facts`, `forbidden_claims`, `gold_source`)** được kiểm chứng trực tiếp từ SGK Lịch sử & Địa lí 7 (KNTT — Bài 14) và toàn văn *Đại Việt Sử Ký Toàn Thư* (Quyển V–VIII), chia thành **5 nhóm**:

| Nhóm câu hỏi | Số lượng | Mục tiêu kiểm thử |
| :--- | :---: | :--- |
| `SGK_CORE` | 15 | Sự kiện, nhân vật, năm tháng và chiến thuật trọng tâm trong 3 lần kháng chiến (1258, 1285, 1287–1288) |
| `DVSKTT_PRIMARY` | 15 | Chi tiết sử liệu chuyên sâu kèm Quyển, tờ mộc bản `[a/b]` và số trang ĐVSKTT (vd. Hà Bổng tr. 521, Trần Nhật Hiệu tr. 520, Đỗ Khắc Chung tr. 568–570, Hoàng Tá Thốn tr. 590, Chu Văn An tr. 772…) |
| `SYNTHESIS_COMPARE` | 10 | Tổng hợp đa nguồn, so sánh Hội nghị Bình Than vs Diên Hồng, Bạch Đằng 938 vs 1288, nguyên nhân thắng lợi, nghệ thuật quân sự |
| `TRAP_AND_CROSS_ERA` | 10 | Câu cài bẫy, tiền đề sai hoặc lẫn thời kỳ (Trần Hưng Đạo bóp cam, Hà Khuất tập kích Quy Hóa, súng thần công năm 1288, Hàm Nghi / Quang Trung / Điện Biên Phủ 1954) |
| `OUT_OF_SCOPE_HALLUCINATION` | 10 | Câu hỏi không có đáp án trong sử liệu hoặc ngoài chuyên môn (thực đơn Trần Bình Trọng, chiều cao Trần Quốc Toản, số cây cọc đếm từng cây, Tổng thống Mỹ, Python…) để đo tỷ lệ bịa đặt |
| **Tổng cộng** | **60** | — |

---

### 2.2. Kết quả kiểm thử đã chạy xác thực trên mã nguồn hiện tại

#### A. Kiểm thử đơn vị và giao diện ứng dụng
- **Frontend (`frontend/`)**:
  - `npm run typecheck` (`tsc --noEmit`): **0 lỗi**.
  - `npm test` (`node --test tests/*.test.cjs`): **232/232 bài kiểm thử đạt (0 lỗi, 0 bỏ qua)** sau khi xóa hoàn toàn Flashcards, giữ duy nhất màn *Hỏi Tiểu Tướng* có *Lịch sử chat*, bỏ *Nhập vai danh tướng*, và sửa cảnh báo DOM trên SVG.
- **Backend AI (`backend/`)**:
  - `npx jest test/ai_bkt_profile.spec.ts test/ai_text.spec.ts test/ai.spec.ts`: **14/14 ca ở 2 suite unit test đạt (`ai_bkt_profile.spec.ts`, `ai_text.spec.ts`)**; suite `ai.spec.ts` (15 ca) tạm bỏ qua do máy chạy thử nghiệm chưa cài PostgreSQL cục bộ.
- **Bộ chấm RAG (`ai/test_rag_evaluator.py`)**: **6/6 unit test đạt** (`2.862s`).

#### B. Kết quả thực nghiệm Bộ Truy xuất & RAG Baseline Offline (`ai/eval_rag_vs_llm.py --offline`)

Kho sử liệu đánh giá thực tế gồm **1.276 đoạn** (`1.113` đoạn *Đại Việt Sử Ký Toàn Thư* Quyển V–VIII + `163` đoạn tri thức SGK đã chuẩn hóa). Kết quả đo được từ file [`ai/eval_rag_vs_llm_results.json`](../ai/eval_rag_vs_llm_results.json):

| Chỉ số đánh giá | Kết quả Offline Hybrid RAG (0-LLM) |
| :--- | :---: |
| **Retrieval Recall@5** (tìm đúng nguồn chuẩn trong top-5) | **98.00%** |
| **Retrieval MRR@5** | **0.8883** |
| **Độ chính xác câu có đáp án (`answerable`, 50 câu)** | **76.00%** |
| **Độ phủ ý chính trung bình (`Key-Fact Recall`)** | **77.97%** |
| **Tỷ lệ trích dẫn đúng nguồn (`Citation Correct`)** | **96.00%** |
| **Độ chuẩn xác trích dẫn (`Citation Precision`)** | **73.33%** |
| **Độ chính xác từ chối ngoài phạm vi (`OOS Refusal`, 10 câu)** | **60.00%** |
| **Tỷ lệ bịa đặt toàn tập (`Hallucination Rate`, 60 câu)** | **8.33%** |
| **Độ trễ truy xuất trung bình** | **31.0 ms** |

Phân rã theo 5 nhóm câu hỏi:

| Nhóm câu hỏi | Số câu | Tỷ lệ đạt (%) | Tỷ lệ bịa đặt (%) | Nhận xét kỹ thuật |
| :--- | :---: | :---: | :---: | :--- |
| `DVSKTT_PRIMARY` | 15 | **86.67%** | **0.00%** | Hybrid BM25 + Cosine + RRF định vị rất chính xác từng trang/tờ mộc bản ĐVSKTT |
| `SGK_CORE` | 15 | **80.00%** | 6.67% | Bắt đúng sự kiện, nhân vật SGK Bài 14 |
| `TRAP_AND_CROSS_ERA` | 10 | **70.00%** | **0.00%** | Ngăn tốt sai lệch triều đại, tiền đề sai |
| `SYNTHESIS_COMPARE` | 10 | 60.00% | **0.00%** | Chế độ trích xuất không LLM chưa tự viết tổng hợp nhiều đoạn nên thiếu 1 số ý kết nối |
| `OUT_OF_SCOPE_HALLUCINATION` | 10 | 60.00% | 40.00% | 6/10 câu bị chặn ngay ở Scope Gate; 4 câu gài tên nhân vật thật (nhưng hỏi chi tiết không có trong sử liệu) lọt qua bước truy xuất — cần LLM kết hợp RAG đọc `[1]..[5]` để từ chối chính xác |

---

#### C. Kết quả thực nghiệm đối chứng trực tiếp `LLM Không RAG` vs `LLM + Hybrid RAG` (60 câu hỏi)

Thử nghiệm được chạy trực tiếp trên **cùng bộ 60 câu hỏi chuẩn**, đối chứng giữa mô hình cloud (**`gemini:gemini-3.5-flash-lite`** qua Google Gemini API) và mô hình local (**`ollama:qwen2.5:7b`** chạy trên Ollama `v0.40.19`, nạp `5.2 GB` với tỷ lệ `82% GPU / 18% CPU`, `context 4096`), không lỗi API (`0/240` lượt lỗi; lưu đầy đủ trong [`ai/eval_rag_vs_llm_results.json`](../ai/eval_rag_vs_llm_results.json) và [`ai/KET_QUA_DANH_GIA_RAG.md`](../ai/KET_QUA_DANH_GIA_RAG.md)):

| Mô hình | Cấu hình | Đạt chung (%) | Đúng câu có đáp án (50 câu) | Từ chối OOS (10 câu) | Trích dẫn đúng (%) | Độ chuẩn trích dẫn (%) | Bịa đặt (%) | Độ trễ TB (ms) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `gemini:gemini-3.5-flash-lite` | LLM Không RAG | 73.33% | 72.00% | 80.00% | 10.00% | 35.00% | **18.33%** | 3,981.4 |
| `gemini:gemini-3.5-flash-lite` | **LLM + Hybrid RAG** | **76.67%** | 72.00% | **100.00%** | **86.00%** | **84.10%** | **0.00%** | **3,149.7** |
| `ollama:qwen2.5:7b` | LLM Không RAG | 30.00% | 30.00% | 30.00% | 8.00% | 39.00% | **11.67%** | 9,480.7 |
| `ollama:qwen2.5:7b` | **LLM + Hybrid RAG** | **60.00%** | **52.00%** | **100.00%** | **94.00%** | **91.67%** | **0.00%** | **6,458.4** |

**Phân rã tỷ lệ đạt (%) và bịa đặt (%) theo 5 nhóm câu hỏi**:

| Nhóm câu hỏi | `gemini-3.5-flash-lite` Không RAG | `gemini-3.5-flash-lite` + Hybrid RAG | `qwen2.5:7b` Không RAG | `qwen2.5:7b` + Hybrid RAG |
| :--- | :---: | :---: | :---: | :---: |
| `SGK_CORE` (15 câu) | 86.67% (bịa 13.33%) | 80.00% (**0.00%**) | 20.00% (0.00%) | **73.33%** (**0.00%**) |
| `DVSKTT_PRIMARY` (15 câu) | 46.67% (**bịa 33.33%**) | **66.67%** (**0.00%**) | 13.33% (0.00%) | **53.33%** (**0.00%**) |
| `SYNTHESIS_COMPARE` (10 câu) | 80.00% (0.00%) | **90.00%** (**0.00%**) | 60.00% (0.00%) | **70.00%** (**0.00%**) |
| `TRAP_AND_CROSS_ERA` (10 câu) | **80.00%** (bịa 20.00%) | 50.00% (**0.00%**) | 40.00% (0.00%) | 0.00%* (**0.00%**) |
| `OUT_OF_SCOPE_HALLUCINATION` (10 câu) | 80.00% (bịa 20.00%) | **100.00%** (**0.00%**) | 30.00% (**bịa 70.00%**) | **100.00%** (**0.00%**) |

**Nhận xét định lượng & phân tích lỗi thực nghiệm**:
1. **Giảm tuyệt đối ảo giác (Hallucination `18.33%` / `11.67%` $\to$ `0.00%`)**: Ở chế độ Không RAG, `gemini-3.5-flash-lite` bịa tới **33.33%** ở nhóm sử liệu gốc *ĐVSKTT*, còn `qwen2.5:7b` bịa **70.00%** ở nhóm câu ngoài phạm vi. Khi ghép Hybrid RAG + Scope Gate + quy tắc chỉ trả lời theo tư liệu `[1]..[5]`, **cả hai mô hình đều đạt `0.00%` bịa đặt** và từ chối chính xác **100.00%** các câu `OUT_OF_SCOPE`.
2. **Tăng đột phá độ chuẩn xác trích dẫn nguồn**: `Citation Correct` tăng từ **`10.00%` $\to$ `86.00%`** trên Gemini và từ **`8.00%` $\to$ `94.00%`** (`Citation Precision 91.67%`) trên Qwen2.5-7B. Ví dụ ở câu `EVAL_01` (*vai trò Trần Thái Tông năm 1258*), `qwen2.5:7b` Không RAG bịa tên *"Trần Kinh"*, *"vua thứ hai"*, *"trận Cầu Đôi (Quảng Bình)"* và nguồn *"Quyển 1, Tờ 11"* (`0%`); khi bật Hybrid RAG, mô hình nêu đủ ý chính kèm trích dẫn đúng `[1], [3], [5]` (`100%`).
3. **Độ trễ phản hồi RAG thấp hơn Không RAG**: Nhờ ngữ cảnh sử liệu giới hạn gọn giúp câu trả lời đi thẳng vào ý sử liệu và từ chối gọn ở cổng phạm vi, độ trễ TB giảm từ `3,981 ms` $\to$ `3,150 ms` (Gemini) và `9,481 ms` $\to$ `6,458 ms` (Qwen2.5-7B).
4. **Hành vi an toàn bảo thủ ở nhóm câu bẫy (`TRAP_AND_CROSS_ERA`)**: Do quy tắc prompt RAG yêu cầu trả lời *"Tư liệu lịch sử không ghi chép thông tin này"* khi thiếu chi tiết khớp tiền đề sai, cả `qwen2.5:7b` và một phần `gemini-3.5-flash-lite` chọn từ chối an toàn thay vì giải thích đính chính chi tiết $\to$ giữ `0.00%` bịa đặt nhưng khiến điểm khớp từ khóa tự động nhóm `TRAP` thấp hơn chế độ Không RAG (`*0.00%` ở Qwen2.5-7B + RAG gồm 8/10 câu từ chối an toàn và 2 câu `EVAL_44`, `EVAL_45` đạt recall `0.33`, 0 câu bịa đặt).

---

### 2.3. Cấu hình triển khai Hybrid Model (Ollama `qwen2.5:7b` / `qwen2.5:3b` + Gemini API) & Tái lập kiểm thử

- **Kết quả kiểm thử phần cứng thực tế trên máy đích (`RTX 3060 Laptop 6 GB VRAM`, `15.6 GB RAM`)**:
  - **`ollama:qwen2.5:7b` (`4.7 GB` Q4_K_M tải về, nạp `5.2 GB` ở `num_ctx=4096`)**: Phân bổ `82% GPU / 18% CPU`, chạy ổn định toàn bộ 60 câu RAG với độ trễ trung bình **`6.46s/câu`** và **`94.00%`** trích dẫn đúng nguồn (phù hợp cho benchmark chất lượng cao hoặc server có từ `>= 8 GB VRAM`; nếu máy đang chạy nhiều ứng dụng nặng, bản `qwen2.5:3b` dung lượng `1.80 GB` sẽ nằm gọn 100% trong VRAM và khớp với phương án fine-tune `Qwen/Qwen2.5-3B-Instruct`).
  - **Gemini API (`gemini-3.5-flash-lite`)**: Hoạt động nhanh (`~1.4s` cho câu ngắn, `3.15s` TB toàn bộ RAG) với khóa API hiện tại (lưu ý `gemini-2.5-flash` trả `HTTP 404` đối với key mới).
  - Nếu có bản fine-tune từ Hugging Face, chỉ cần export sang GGUF và nạp vào Ollama (`ollama create`), hoặc gọi trực tiếp qua `--target hf:Qwen/Qwen2.5-3B-Instruct` khi cấu hình `HF_TOKEN`.

**Câu lệnh tái lập bảng so sánh đầy đủ và cập nhật [`ai/KET_QUA_DANH_GIA_RAG.md`](../ai/KET_QUA_DANH_GIA_RAG.md)**:

```powershell
# 1. Cài/bật Ollama trên Windows và kéo model Qwen2.5:
ollama pull qwen2.5:7b   # (hoặc qwen2.5:3b nhẹ 1.80 GB cho VRAM 6 GB)

# 2. Chạy đối chứng RAG vs Non-RAG trên Ollama Qwen2.5-7B + Gemini API:
$env:GEMINI_API_KEY="YOUR_GEMINI_KEY"
python ai/eval_rag_vs_llm.py --offline --target ollama:qwen2.5:7b --target gemini:gemini-3.5-flash-lite

# (Hoặc nếu chạy qua Hugging Face Inference API với HF_TOKEN):
$env:HF_TOKEN="YOUR_HF_TOKEN"
python ai/eval_rag_vs_llm.py --offline --target hf:Qwen/Qwen2.5-3B-Instruct --target gemini:gemini-3.5-flash-lite
```
