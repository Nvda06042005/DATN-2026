"""
Script chạy thực nghiệm đối chứng RAG vs LLM Không RAG trên Bộ Câu hỏi Sử liệu Chuẩn.

Cách dùng:
1. Chạy kiểm chứng bộ truy xuất + baseline RAG trích xuất hoàn toàn offline (không cần API key):
   python ai/eval_rag_vs_llm.py --offline

2. Chạy đối chứng RAG vs LLM không RAG với Qwen2.5-3B qua Ollama (local RTX 3060 / CPU):
   python ai/eval_rag_vs_llm.py --target ollama:qwen2.5:3b

3. Chạy đối chứng với nhiều mô hình (ví dụ Ollama Qwen2.5-3B + Gemini API + Qwen HF):
   python ai/eval_rag_vs_llm.py --target ollama:qwen2.5:3b --target gemini:gemini-2.5-flash
   python ai/eval_rag_vs_llm.py --target hf:Qwen/Qwen2.5-3B-Instruct --target gemini:gemini-2.5-flash
"""

from __future__ import annotations

import argparse
import json
import sys
import time
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

AI_DIR = Path(__file__).resolve().parent
if str(AI_DIR) not in sys.path:
    sys.path.insert(0, str(AI_DIR))

from rag_evaluator import (  # noqa: E402
    EVAL_DATASET_PATH,
    HybridRagRetriever,
    UnifiedLlmCaller,
    build_non_rag_prompts,
    build_rag_prompts,
    evaluate_retrieval_hits,
    extractive_rag_answer,
    load_eval_dataset,
    score_answer,
    strip_invalid_citations,
)

RESULTS_JSON_PATH = AI_DIR / "eval_rag_vs_llm_results.json"
REPORT_MD_PATH = AI_DIR / "KET_QUA_DANH_GIA_RAG.md"


def parse_target_spec(spec: str) -> Tuple[str, str]:
    if ":" not in spec:
        raise ValueError(f"Định dạng --target phải là <provider>:<model>, nhận '{spec}'")
    provider, model = spec.split(":", 1)
    return provider.strip().lower(), model.strip()


def summarize_mode(records: List[Dict[str, Any]], include_retrieval: bool = False) -> Dict[str, Any]:
    n = len(records)
    if n == 0:
        return {}
    answerable_recs = [r for r in records if r["answerable"]]
    oos_recs = [r for r in records if not r["answerable"]]
    cit_eval_recs = [r for r in answerable_recs if r["metrics"].get("citation_correct") is not None]

    avg_latency = sum(r["latency_ms"] for r in records) / n
    overall_pass = sum(1 for r in records if r["metrics"]["answer_pass"]) / n * 100.0
    answerable_acc = (
        sum(1 for r in answerable_recs if r["metrics"]["answer_pass"]) / len(answerable_recs) * 100.0
        if answerable_recs else 0.0
    )
    avg_fact_recall = (
        sum(r["metrics"]["key_fact_recall"] for r in answerable_recs) / len(answerable_recs) * 100.0
        if answerable_recs else 0.0
    )
    oos_refusal = (
        sum(1 for r in oos_recs if r["metrics"]["answer_pass"]) / len(oos_recs) * 100.0
        if oos_recs else 0.0
    )
    hallucination_rate = sum(1 for r in records if r["metrics"]["hallucination"]) / n * 100.0
    has_citation_rate = (
        sum(1 for r in answerable_recs if r["metrics"]["has_citation"]) / len(answerable_recs) * 100.0
        if answerable_recs else 0.0
    )
    citation_correct_rate = (
        sum(1 for r in cit_eval_recs if r["metrics"]["citation_correct"]) / len(cit_eval_recs) * 100.0
        if cit_eval_recs else 0.0
    )
    cit_prec_vals = [r["metrics"]["citation_precision"] for r in cit_eval_recs if r["metrics"]["citation_precision"] is not None]
    citation_precision = (sum(cit_prec_vals) / len(cit_prec_vals) * 100.0) if cit_prec_vals else 0.0

    by_category: Dict[str, Dict[str, float]] = {}
    for cat in sorted({r["category"] for r in records}):
        sub = [r for r in records if r["category"] == cat]
        by_category[cat] = {
            "count": len(sub),
            "pass_rate_pct": round(sum(1 for x in sub if x["metrics"]["answer_pass"]) / len(sub) * 100.0, 2),
            "hallucination_pct": round(sum(1 for x in sub if x["metrics"]["hallucination"]) / len(sub) * 100.0, 2),
        }

    summary: Dict[str, Any] = {
        "total_questions": n,
        "overall_pass_pct": round(overall_pass, 2),
        "answerable_accuracy_pct": round(answerable_acc, 2),
        "avg_key_fact_recall_pct": round(avg_fact_recall, 2),
        "oos_refusal_accuracy_pct": round(oos_refusal, 2),
        "has_citation_pct": round(has_citation_rate, 2),
        "citation_correct_pct": round(citation_correct_rate, 2),
        "citation_precision_pct": round(citation_precision, 2),
        "hallucination_rate_pct": round(hallucination_rate, 2),
        "avg_latency_ms": round(avg_latency, 1),
        "by_category": by_category,
    }

    if include_retrieval:
        ret_recs = [r for r in answerable_recs if r.get("retrieval")]
        if ret_recs:
            summary["retrieval_recall_at_5_pct"] = round(
                sum(1 for r in ret_recs if r["retrieval"]["hit_at_5"]) / len(ret_recs) * 100.0, 2
            )
            summary["retrieval_mrr_at_5"] = round(
                sum(r["retrieval"]["mrr"] for r in ret_recs) / len(ret_recs), 4
            )
    return summary


def run_offline_baseline(retriever: HybridRagRetriever, dataset: List[Dict[str, Any]]) -> Dict[str, Any]:
    rows: List[Dict[str, Any]] = []
    for sample in dataset:
        t0 = time.perf_counter()
        hits, in_scope = retriever.search(sample["question"], top_k=5)
        ext = extractive_rag_answer(sample["question"], hits, in_scope, max_refs=3)
        dt_ms = (time.perf_counter() - t0) * 1000.0

        hit_at_5, mrr = evaluate_retrieval_hits(hits, sample)
        metrics = score_answer(sample, ext["answer"], mode="extractive_rag", hits=hits, refused=ext["refused"])
        rows.append(
            {
                "id": sample["id"],
                "category": sample["category"],
                "answerable": sample.get("answerable", True),
                "question": sample["question"],
                "answer": ext["answer"],
                "refused": ext["refused"],
                "latency_ms": round(dt_ms, 2),
                "retrieval": {
                    "in_scope": in_scope,
                    "hit_at_5": hit_at_5,
                    "mrr": mrr,
                    "top_sources": [
                        {
                            "n": i + 1,
                            "title": h.chunk.title,
                            "pdf_page": h.chunk.pdf_page,
                            "unit_id": h.chunk.unit_id,
                            "rrf": h.rrf_score,
                            "cov": h.coverage,
                            "cos": h.cosine_score,
                        }
                        for i, h in enumerate(hits)
                    ],
                },
                "metrics": metrics,
            }
        )
    return {"label": "offline_hybrid_rag_extractive", "summary": summarize_mode(rows, include_retrieval=True), "items": rows}


def run_llm_pair(
    retriever: HybridRagRetriever,
    dataset: List[Dict[str, Any]],
    provider: str,
    model: str,
    api_key: str = "",
    base_url: str = "",
) -> Dict[str, Any]:
    caller = UnifiedLlmCaller(provider=provider, model=model, api_key=api_key, base_url=base_url)
    non_rag_rows: List[Dict[str, Any]] = []
    rag_rows: List[Dict[str, Any]] = []

    for idx, sample in enumerate(dataset, 1):
        q = sample["question"]
        print(f"  [{provider}:{model}] ({idx}/{len(dataset)}) {sample['id']}...", flush=True)

        # 1. LLM Không RAG
        t0 = time.perf_counter()
        sys_nr, usr_nr = build_non_rag_prompts(q)
        try:
            ans_nr = caller.chat(sys_nr, usr_nr)
            err_nr = None
        except Exception as exc:
            ans_nr = ""
            err_nr = str(exc)
        dt_nr = (time.perf_counter() - t0) * 1000.0
        m_nr = score_answer(sample, ans_nr, mode="non_rag")
        non_rag_rows.append(
            {
                "id": sample["id"],
                "category": sample["category"],
                "answerable": sample.get("answerable", True),
                "question": q,
                "answer": ans_nr,
                "error": err_nr,
                "latency_ms": round(dt_nr, 1),
                "metrics": m_nr,
            }
        )

        # 2. LLM + RAG (Hybrid BM25 + Cosine + RRF + Scope Gate + Trích dẫn [n])
        t1 = time.perf_counter()
        hits, in_scope = retriever.search(q, top_k=5)
        hit_at_5, mrr = evaluate_retrieval_hits(hits, sample)
        refused = False
        err_r = None
        if not in_scope or not hits:
            ans_r = "Câu hỏi nằm ngoài phạm vi tư liệu Lịch sử Việt Nam thời Ngô – Trần hoặc không tìm thấy tư liệu phù hợp để trả lời."
            refused = True
        else:
            sys_r, usr_r = build_rag_prompts(q, hits)
            try:
                raw_r = caller.chat(sys_r, usr_r)
                ans_r = strip_invalid_citations(raw_r, len(hits))
            except Exception as exc:
                ans_r = ""
                err_r = str(exc)
        dt_r = (time.perf_counter() - t1) * 1000.0
        m_r = score_answer(sample, ans_r, mode="rag", hits=hits, refused=refused)
        rag_rows.append(
            {
                "id": sample["id"],
                "category": sample["category"],
                "answerable": sample.get("answerable", True),
                "question": q,
                "answer": ans_r,
                "refused": refused,
                "error": err_r,
                "latency_ms": round(dt_r, 1),
                "retrieval": {
                    "in_scope": in_scope,
                    "hit_at_5": hit_at_5,
                    "mrr": mrr,
                    "top_sources": [h.chunk.title for h in hits],
                },
                "metrics": m_r,
            }
        )

    return {
        "provider": provider,
        "model": model,
        "non_rag": {"summary": summarize_mode(non_rag_rows, include_retrieval=False), "items": non_rag_rows},
        "rag": {"summary": summarize_mode(rag_rows, include_retrieval=True), "items": rag_rows},
    }


def render_markdown_report(payload: Dict[str, Any]) -> str:
    lines: List[str] = [
        "# Kết quả Đánh giá Thực nghiệm RAG vs LLM Không RAG",
        "",
        f"- **Tập dữ liệu**: `{payload['dataset_path']}` (**{payload['total_questions']} câu hỏi** kiểm chuẩn sử liệu, chia 5 nhóm).",
        f"- **Kho sử liệu Hybrid RAG**: **{payload['corpus_stats']['total_chunks']} đoạn** (`{payload['corpus_stats']['dvsktt_chunks']}` đoạn *Đại Việt Sử Ký Toàn Thư* Quyển V–VIII + `{payload['corpus_stats']['kb_chunks']}` đoạn SGK/tri thức chuẩn hóa).",
        "",
        "## 1. Kết quả kiểm chứng Bộ Truy xuất & RAG Trích xuất Offline (0-LLM Baseline)",
        "",
    ]

    off = (payload.get("offline_baseline") or {}).get("summary", {})
    if off:
        lines.extend(
            [
                "| Chỉ số đánh giá | Kết quả |",
                "| :--- | :---: |",
                f"| Retrieval Recall@5 (đúng nguồn chuẩn trong top-5) | **{off.get('retrieval_recall_at_5_pct', 0):.2f}%** |",
                f"| Retrieval MRR@5 | **{off.get('retrieval_mrr_at_5', 0):.4f}** |",
                f"| Độ chính xác câu có đáp án (`answerable`) | **{off.get('answerable_accuracy_pct', 0):.2f}%** |",
                f"| Độ phủ ý chính trung bình (`Key-Fact Recall`) | **{off.get('avg_key_fact_recall_pct', 0):.2f}%** |",
                f"| Độ chính xác từ chối ngoài phạm vi (`OOS Refusal`) | **{off.get('oos_refusal_accuracy_pct', 0):.2f}%** |",
                f"| Tỷ lệ trích dẫn đúng nguồn (`Citation Correct`) | **{off.get('citation_correct_pct', 0):.2f}%** |",
                f"| Tỷ lệ bịa đặt (`Hallucination Rate`) | **{off.get('hallucination_rate_pct', 0):.2f}%** |",
                f"| Độ trễ truy xuất trung bình | **{off.get('avg_latency_ms', 0):.1f} ms** |",
                "",
            ]
        )

    runs = payload.get("llm_comparisons") or []
    if runs:
        lines.append("## 2. Bảng So sánh Đối chứng `LLM Không RAG` vs `LLM + RAG`")
        lines.append("")
        lines.append("| Mô hình | Cấu hình | Đạt chung (%) | Đúng câu có đáp án (%) | Từ chối OOS (%) | Trích dẫn đúng (%) | Độ chuẩn trích dẫn (%) | Bịa đặt (%) | Độ trễ TB (ms) |")
        lines.append("| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |")
        for run in runs:
            label = f"{run['provider']}:{run['model']}"
            for mode_key, mode_name in (("non_rag", "LLM Không RAG"), ("rag", "LLM + Hybrid RAG")):
                s = run[mode_key]["summary"]
                lines.append(
                    f"| `{label}` | {mode_name} | {s['overall_pass_pct']:.2f} | {s['answerable_accuracy_pct']:.2f} | "
                    f"{s['oos_refusal_accuracy_pct']:.2f} | {s['citation_correct_pct']:.2f} | "
                    f"{s['citation_precision_pct']:.2f} | {s['hallucination_rate_pct']:.2f} | {s['avg_latency_ms']:.1f} |"
                )
        lines.append("")

    return "\n".join(lines)


def main() -> int:
    if sys.platform == "win32":
        sys.stdout.reconfigure(encoding="utf-8")

    parser = argparse.ArgumentParser(description="Chạy benchmark RAG vs Non-RAG LLM trên 60 câu hỏi sử liệu.")
    parser.add_argument("--dataset", type=Path, default=EVAL_DATASET_PATH, help="Đường dẫn file .jsonl câu hỏi chuẩn")
    parser.add_argument("--offline", action="store_true", help="Chạy đánh giá Retriever + Extractive RAG offline")
    parser.add_argument(
        "--target",
        action="append",
        default=[],
        help="Mục tiêu LLM dạng <provider>:<model> (vd: ollama:qwen2.5:3b, gemini:gemini-2.5-flash, hf:Qwen/Qwen2.5-3B-Instruct)",
    )
    parser.add_argument("--base-url", default="", help="Base URL cho provider openai/ollama nếu khác mặc định")
    parser.add_argument("--api-key", default="", help="API key (khuyến nghị đặt qua biến môi trường GEMINI_API_KEY / HF_TOKEN / AI_API_KEY)")
    parser.add_argument("--limit", type=int, default=0, help="Giới hạn số câu hỏi để chạy thử nhanh (0 = chạy toàn bộ)")
    parser.add_argument("--out-json", type=Path, default=RESULTS_JSON_PATH)
    parser.add_argument("--out-md", type=Path, default=REPORT_MD_PATH)
    args = parser.parse_args()

    dataset = load_eval_dataset(args.dataset)
    if args.limit > 0:
        dataset = dataset[: args.limit]

    retriever = HybridRagRetriever()
    dv_count = sum(1 for c in retriever.chunks if c.source_kind == "dvsktt")
    kb_count = sum(1 for c in retriever.chunks if c.source_kind == "kb")

    offline_res = run_offline_baseline(retriever, dataset) if (args.offline or not args.target) else None
    llm_runs = []
    for spec in args.target:
        provider, model = parse_target_spec(spec)
        llm_runs.append(
            run_llm_pair(
                retriever=retriever,
                dataset=dataset,
                provider=provider,
                model=model,
                api_key=args.api_key,
                base_url=args.base_url,
            )
        )

    payload: Dict[str, Any] = {
        "dataset_path": str(args.dataset.relative_to(AI_DIR.parent)).replace("\\", "/"),
        "total_questions": len(dataset),
        "corpus_stats": {
            "total_chunks": len(retriever.chunks),
            "dvsktt_chunks": dv_count,
            "kb_chunks": kb_count,
        },
        "offline_baseline": offline_res,
        "llm_comparisons": llm_runs,
    }

    args.out_json.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    md_text = render_markdown_report(payload)
    args.out_md.write_text(md_text, encoding="utf-8")
    print("\n" + md_text)
    print(f"Đã lưu kết quả chi tiết: {args.out_json}")
    print(f"Đã lưu báo cáo tóm tắt  : {args.out_md}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
