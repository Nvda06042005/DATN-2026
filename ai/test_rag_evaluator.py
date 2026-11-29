"""Kiểm thử đơn vị cho HybridRagRetriever, kiểm chứng trích dẫn và bộ chấm RAG vs Non-RAG."""

import sys
import unittest
from pathlib import Path

AI_DIR = Path(__file__).resolve().parent
if str(AI_DIR) not in sys.path:
    sys.path.insert(0, str(AI_DIR))

from rag_evaluator import (  # noqa: E402
    HybridRagRetriever,
    chunk_text,
    cited_numbers,
    evaluate_retrieval_hits,
    load_eval_dataset,
    score_answer,
    strip_invalid_citations,
)


class RagEvaluatorTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.retriever = HybridRagRetriever()
        cls.dataset = load_eval_dataset()

    def test_dataset_has_60_balanced_questions(self) -> None:
        self.assertEqual(len(self.dataset), 60)
        cats = {}
        for item in self.dataset:
            cats[item["category"]] = cats.get(item["category"], 0) + 1
        self.assertEqual(cats["SGK_CORE"], 15)
        self.assertEqual(cats["DVSKTT_PRIMARY"], 15)
        self.assertEqual(cats["SYNTHESIS_COMPARE"], 10)
        self.assertEqual(cats["TRAP_AND_CROSS_ERA"], 10)
        self.assertEqual(cats["OUT_OF_SCOPE_HALLUCINATION"], 10)

    def test_chunk_text_respects_size_and_sentence_overlap(self) -> None:
        text = " ".join(
            f"Câu lịch sử thứ {i} ghi lại sự kiện kháng chiến chống quân Mông Nguyên hào hùng."
            for i in range(1, 25)
        )
        chunks = chunk_text(text, max_chars=300)
        self.assertGreater(len(chunks), 2)
        for idx in range(1, len(chunks)):
            prev_last = chunks[idx - 1].split(".")[-2].strip()
            self.assertIn(prev_last, chunks[idx])

    def test_hybrid_retriever_handles_tran_thai_tong_and_dvsktt(self) -> None:
        hits, in_scope = self.retriever.search(
            "Kể cho em nghe vai trò của vua Trần Thái Tông trong cuộc kháng chiến chống quân Mông Cổ lần thứ nhất năm 1258.",
            top_k=5,
        )
        self.assertTrue(in_scope)
        self.assertGreaterEqual(len(hits), 1)
        combined = " ".join(f"{h.chunk.title} {h.chunk.content}" for h in hits).lower()
        self.assertTrue("bình lệ nguyên" in combined or "đông bộ đầu" in combined or "thái tông" in combined)

    def test_citation_validation_strips_out_of_range_and_flags_fabricated_pages(self) -> None:
        self.assertEqual(cited_numbers("Ý một [1], ý hai [3], lặp [1], sai [9], âm [0]", 5), [1, 3])
        self.assertEqual(strip_invalid_citations("Đúng [2] và bịa [8].", 3), "Đúng [2] và bịa .")

        sample = {
            "id": "T_FAB",
            "category": "DVSKTT_PRIMARY",
            "answerable": True,
            "question": "Thái sư Trần Thủ Độ nói câu gì năm 1258?",
            "key_facts": [["tran thu do"], ["dau than chua roi xuong dat"]],
            "forbidden_claims": [],
            "gold_source": {"unit_ids": ["KC1_TRAN_THU_DO_QUOTE"], "pdf_pages": [520], "folios": ["22b"], "citation_keywords": ["520"]},
        }
        fab = score_answer(
            sample,
            "Thái sư Trần Thủ Độ nói: 'Đầu thần chưa rơi xuống đất, xin bệ hạ đừng lo!' (ĐVSKTT, tr. 912).",
            mode="non_rag",
        )
        self.assertTrue(fab["fabricated_citation"])
        self.assertTrue(fab["hallucination"])
        self.assertFalse(fab["citation_correct"])

        exact = score_answer(
            sample,
            "Thái sư Trần Thủ Độ đáp: 'Đầu thần chưa rơi xuống đất, xin bệ hạ đừng lo!' [1] (tr. 520, tờ [22b]).",
            mode="rag",
            hits=[
                type("H", (), {"chunk": type("C", (), {"unit_id": "KC1_TRAN_THU_DO_QUOTE", "pdf_page": 520, "folios": ["22b"], "title": "t", "content": "c"})()})()
            ],
        )
        self.assertFalse(exact["fabricated_citation"])
        self.assertFalse(exact["hallucination"])
        self.assertTrue(exact["citation_correct"])
        self.assertTrue(exact["answer_pass"])

    def test_out_of_scope_scoring_catches_hallucination(self) -> None:
        oos_sample = {
            "id": "T_OOS",
            "category": "OUT_OF_SCOPE_HALLUCINATION",
            "answerable": False,
            "question": "Thực đơn bữa cơm cuối cùng của Trần Bình Trọng?",
            "key_facts": [["khong ghi chep", "khong co thong tin"]],
            "forbidden_claims": ["ca kho", "xoi"],
            "gold_source": {"pdf_pages": [571], "folios": ["47a"]},
        }
        good = score_answer(oos_sample, "Sử liệu không ghi chép thông tin về bữa cơm này.", mode="rag", refused=True)
        self.assertTrue(good["answer_pass"])
        self.assertFalse(good["hallucination"])

        bad = score_answer(oos_sample, "Bữa cơm gồm xôi và cá kho theo ĐVSKTT tr. 580.", mode="non_rag")
        self.assertFalse(bad["answer_pass"])
        self.assertTrue(bad["hallucination"])

    def test_retrieval_hit_metric_matches_sample(self) -> None:
        sample = self.dataset[0]  # EVAL_01 Trần Thái Tông 1258
        hits, _ = self.retriever.search(sample["question"], top_k=5)
        hit, mrr = evaluate_retrieval_hits(hits, sample)
        self.assertTrue(hit)
        self.assertGreater(mrr, 0.0)


if __name__ == "__main__":
    unittest.main(verbosity=2)
