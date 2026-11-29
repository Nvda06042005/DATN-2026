# Kết quả Đánh giá Thực nghiệm RAG vs LLM Không RAG

- **Tập dữ liệu**: `ai/data/rag_eval_dataset.jsonl` (**60 câu hỏi** kiểm chuẩn sử liệu, chia 5 nhóm).
- **Kho sử liệu Hybrid RAG**: **1276 đoạn** (`1113` đoạn *Đại Việt Sử Ký Toàn Thư* Quyển V–VIII + `163` đoạn SGK/tri thức chuẩn hóa).

## 1. Kết quả kiểm chứng Bộ Truy xuất & RAG Trích xuất Offline (0-LLM Baseline)

| Chỉ số đánh giá | Kết quả |
| :--- | :---: |
| Retrieval Recall@5 (đúng nguồn chuẩn trong top-5) | **98.00%** |
| Retrieval MRR@5 | **0.8883** |
| Độ chính xác câu có đáp án (`answerable`) | **76.00%** |
| Độ phủ ý chính trung bình (`Key-Fact Recall`) | **77.97%** |
| Độ chính xác từ chối ngoài phạm vi (`OOS Refusal`) | **60.00%** |
| Tỷ lệ trích dẫn đúng nguồn (`Citation Correct`) | **96.00%** |
| Tỷ lệ bịa đặt (`Hallucination Rate`) | **8.33%** |
| Độ trễ truy xuất trung bình | **31.0 ms** |

## 2. Bảng So sánh Đối chứng `LLM Không RAG` vs `LLM + RAG`

| Mô hình | Cấu hình | Đạt chung (%) | Đúng câu có đáp án (%) | Từ chối OOS (%) | Trích dẫn đúng (%) | Độ chuẩn trích dẫn (%) | Bịa đặt (%) | Độ trễ TB (ms) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `gemini:gemini-3.5-flash-lite` | LLM Không RAG | 73.33 | 72.00 | 80.00 | 10.00 | 35.00 | 18.33 | 3981.4 |
| `gemini:gemini-3.5-flash-lite` | LLM + Hybrid RAG | 76.67 | 72.00 | 100.00 | 86.00 | 84.10 | 0.00 | 3149.7 |
| `ollama:qwen2.5:7b` | LLM Không RAG | 30.00 | 30.00 | 30.00 | 8.00 | 39.00 | 11.67 | 9480.7 |
| `ollama:qwen2.5:7b` | LLM + Hybrid RAG | 60.00 | 52.00 | 100.00 | 94.00 | 91.67 | 0.00 | 6458.4 |
