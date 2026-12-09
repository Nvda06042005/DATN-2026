"""
Động cơ Truy xuất Sử liệu Lai (Hybrid RAG Engine) & Bộ Chấm Định Lượng (RAG vs Non-RAG LLM).

Thiết kế bám sát kiến trúc & tham số kỹ thuật của hệ thống:
- Chia đoạn văn bản (Chunking): tối đa 650 ký tự, ghép câu hoàn chỉnh có câu gối đầu (< 1/3 đoạn)
  kết hợp 1.083 đoạn biên niên sử Đại Việt Sử Ký Toàn Thư (Quyển V–VIII).
- Tách từ tiếng Việt song song (giữ dấu `a:<từ>` + không dấu + 2-gram).
- Truy xuất lai (Hybrid Retrieval): BM25 (K1 = 1.2, B = 0.75) + TF-IDF Cosine Similarity
  + Độ phủ từ khóa trọng số IDF, trộn thứ hạng bằng RRF (k = 60), giới hạn <= 2 đoạn/nguồn, top_k = 5.
- Cổng kiểm soát phạm vi (Scope Gate) & Hậu kiểm trích dẫn `[n]`.
"""

from __future__ import annotations

import json
import math
import os
import re
import time
import unicodedata
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional, Sequence, Tuple

import httpx
from sklearn.feature_extraction.text import TfidfVectorizer

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
DVSKTT_CORPUS_PATH = DATA_DIR / "dvsktt_tran_dynasty_corpus.json"
KB_PATH = DATA_DIR / "knowledge_base.json"
EVAL_DATASET_PATH = DATA_DIR / "rag_eval_dataset.jsonl"

CHUNK_CHARS = 650
BM25_K1 = 1.2
BM25_B = 0.75
RRF_K = 60

VI_STOPWORDS = {
    "la", "va", "cua", "trong", "ngoai", "cho", "khi", "nao", "nhung", "cac",
    "mot", "hai", "ba", "bon", "nam", "sau", "bay", "tam", "chin", "muoi",
    "nay", "kia", "do", "day", "ay", "thi", "ma", "de", "boi", "vi", "nen",
    "ve", "tu", "den", "voi", "cung", "nhu", "the", "gi", "sao", "ai", "dau",
    "co", "khong", "duoc", "bi", "da", "se", "dang", "hay", "hoac", "nhieu",
    "it", "hon", "nhat", "rat", "qua", "em", "thay", "co", "ban", "hoi", "ke",
    "trinh", "bay", "neu", "phan", "tich", "so", "sanh", "tom", "tat", "giai",
    "thich", "theo", "su", "lieu", "sach", "giao", "khoa", "sgk", "lich",
    "dai", "viet", "ky", "toan", "thu", "quyen", "trang", "to", "trong", "cho",
    "biet", "chi", "tiet", "cu", "ro", "rang", "gium", "giup", "toi", "minh",
}

ABSTENTION_MARKERS = (
    "khong ghi chep",
    "khong co thong tin",
    "khong co trong tu lieu",
    "khong co trong su lieu",
    "khong tim thay",
    "ngoai pham vi",
    "khong de cap",
    "chua co thong tin",
    "su lieu khong ghi",
    "su lieu khong neu",
    "chinh su khong chep",
    "khong ro thong tin",
    "tu lieu khong ghi",
    "khong luu lai",
    "khong thuoc pham vi",
    "khong ho tro",
)


def strip_vi(text: str) -> str:
    if not text:
        return ""
    s = unicodedata.normalize("NFD", str(text))
    s = "".join(ch for ch in s if unicodedata.category(ch) != "Mn")
    s = s.replace("đ", "d").replace("Đ", "D")
    return s.lower()


def norm_accented_vi(text: str) -> str:
    return unicodedata.normalize("NFC", str(text or "")).lower()


def clean_plain_text(text: str) -> str:
    s = strip_vi(text)
    s = re.sub(r"[^a-z0-9\s]", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def words_plain(text: str) -> List[str]:
    cleaned = clean_plain_text(text)
    return [w for w in cleaned.split() if len(w) >= 2 and w not in VI_STOPWORDS]


def tokens_dual(text: str) -> List[str]:
    """Sinh tập token gồm không dấu, giữ dấu (`a:<w>`) và 2-gram liền kề như ai-text.ts."""
    base = words_plain(text)
    acc_norm = norm_accented_vi(re.sub(r"[^\w\sÀ-Ỹà-ỹ]", " ", str(text or ""), flags=re.UNICODE))
    acc_tokens = [f"a:{w}" for w in acc_norm.split() if len(w) >= 2 and strip_vi(w) not in VI_STOPWORDS]
    bigrams = [f"{base[i]}_{base[i + 1]}" for i in range(len(base) - 1)]
    return base + acc_tokens + bigrams


def split_sentences(text: str) -> List[str]:
    norm = re.sub(r"\s+", " ", str(text or "")).strip()
    if not norm:
        return []
    raw = re.split(r"(?<=[.!?;:…])\s+(?=[A-ZÀ-Ỹ0-9\"“\[(])", norm)
    out: List[str] = []
    for s in raw:
        s = s.strip()
        if not s:
            continue
        if len(s) <= CHUNK_CHARS:
            out.append(s)
        else:
            for i in range(0, len(s), CHUNK_CHARS):
                out.append(s[i : i + CHUNK_CHARS].strip())
    return out


def chunk_text(text: str, max_chars: int = CHUNK_CHARS) -> List[str]:
    """Gom câu tối đa ~650 ký tự, giữ câu cuối làm gối đầu nếu < 1/3 đoạn."""
    sents = split_sentences(text)
    if not sents:
        return []
    chunks: List[str] = []
    cur: List[str] = []
    cur_len = 0
    for s in sents:
        add_len = len(s) + (1 if cur else 0)
        if cur and cur_len + add_len > max_chars:
            chunks.append(" ".join(cur))
            keep = cur[-1]
            cur = [keep] if len(keep) < max_chars / 3 else []
            cur_len = len(cur[0]) if cur else 0
        cur.append(s)
        cur_len += len(s) + (1 if len(cur) > 1 else 0)
    if cur:
        chunks.append(" ".join(cur))
    return chunks


def cited_numbers(text: str, max_n: int) -> List[int]:
    out: List[int] = []
    seen = set()
    for m in re.finditer(r"\[(\d{1,2})\]", text or ""):
        n = int(m.group(1))
        if 1 <= n <= max_n and n not in seen:
            seen.add(n)
            out.append(n)
    return out


def strip_invalid_citations(text: str, max_n: int) -> str:
    return re.sub(
        r"\[(\d{1,2})\]",
        lambda m: m.group(0) if 1 <= int(m.group(1)) <= max_n else "",
        text or "",
    ).strip()


@dataclass
class CorpusChunk:
    doc_id: int
    source_key: str
    source_kind: str  # "dvsktt" | "kb"
    title: str
    content: str
    unit_id: Optional[str] = None
    pdf_page: Optional[int] = None
    folios: List[str] = field(default_factory=list)
    quyen: str = ""
    passage_id: Optional[str] = None


@dataclass
class RetrievalHit:
    chunk: CorpusChunk
    rrf_score: float
    bm25_score: float
    cosine_score: float
    coverage: float


def _clean_doc_name(raw_name: str) -> str:
    return (
        str(raw_name or "")
        .replace(" (Dai-viet-su-ki-toan-thu.pdf)", "")
        .replace("Dai-viet-su-ki-toan-thu.pdf", "Đại Việt Sử Ký Toàn Thư")
        .strip()
    )


def _normalize_curated_kb_text(text: str) -> str:
    """Chuẩn hóa các lỗi sử liệu/số bài đã rà soát ở DANH_GIA_AI_TUTOR.md để RAG truy xuất chuẩn xác."""
    s = _clean_doc_name(text)
    s = re.sub(r"SGK Lịch sử 7(?:\s*\(KNTT\))?\s*[-–]\s*Bài\s*(?:13|15)\b", "SGK Lịch sử 7 (KNTT) - Bài 14", s)
    s = re.sub(r"chủ trại Hà Khuất chặn đánh", "chủ trại Hà Bổng chặn đánh", s)
    s = re.sub(r"tù trưởng\s+\*\*Hà Khuất\*\*\s+phục kích", "tù trưởng **Hà Bổng** phục kích", s)
    return s


def load_corpus_chunks(
    dvsktt_path: Path = DVSKTT_CORPUS_PATH,
    kb_path: Path = KB_PATH,
) -> List[CorpusChunk]:
    """Tải song song 1.083 đoạn ĐVSKTT nguyên bản và kho tri thức SGK (knowledge_base.json)."""
    chunks: List[CorpusChunk] = []
    next_id = 1

    if dvsktt_path.exists():
        dv = json.loads(dvsktt_path.read_text(encoding="utf-8"))
        # Thêm 1 đoạn mô tả phạm vi niên đại của bộ sử liệu ĐVSKTT Kỷ Nhà Trần
        chunks.append(
            CorpusChunk(
                doc_id=next_id,
                source_key="dvsktt:scope",
                source_kind="dvsktt",
                title="Phạm vi sử liệu Đại Việt Sử Ký Toàn Thư (Kỷ Nhà Trần, Quyển V–VIII)",
                content=(
                    f"Bộ {dv.get('document_title', 'Đại Việt Sử Ký Toàn Thư')} phần Kỷ Nhà Trần "
                    "gồm Bản Kỷ Quyển V, VI, VII, VIII, ghi chép chính sử Việt Nam thời Trần từ năm 1225 đến năm 1400; "
                    "không ghi chép các sự kiện ngoài thời Trần hay lịch sử cận – hiện đại thế kỷ XIX–XX."
                ),
                quyen="Quyển V–VIII (1225–1400)",
            )
        )
        next_id += 1
        for p in dv.get("tran_dynasty_passages", []):
            txt = re.sub(r"\s+", " ", str(p.get("text") or "")).strip()
            if not txt:
                continue
            pg = p.get("pdf_page")
            quyen = str(p.get("quyen") or "Bản Kỷ Toàn Thư")
            folios = [str(f) for f in (p.get("folios") or [])]
            folio_txt = f", tờ [{', '.join(folios)}]" if folios else ""
            short_q = quyen.split("(")[0].strip()
            title = f"Đại Việt Sử Ký Toàn Thư ({short_q}{folio_txt}, Tr. {pg})"
            sub_chunks = chunk_text(txt, max_chars=750) if len(txt) > 850 else [txt]
            for sub in sub_chunks:
                chunks.append(
                    CorpusChunk(
                        doc_id=next_id,
                        source_key=f"dvsktt:{p.get('passage_id')}",
                        source_kind="dvsktt",
                        title=title,
                        content=sub,
                        pdf_page=int(pg) if pg is not None else None,
                        folios=folios,
                        quyen=quyen,
                        passage_id=p.get("passage_id"),
                    )
                )
                next_id += 1

    if kb_path.exists():
        kb = json.loads(kb_path.read_text(encoding="utf-8"))
        for uid, rec in kb.items():
            if uid.startswith("INTENT_") or uid.startswith("OOD_"):
                continue
            topic = str(rec.get("topic") or uid)
            fact = _normalize_curated_kb_text(rec.get("fact_chunk") or "")
            verbatim = _clean_doc_name(rec.get("verbatim_quote") or "")
            commentary = _clean_doc_name(rec.get("historian_commentary") or "")
            answer = _normalize_curated_kb_text(rec.get("answer") or "")
            dv_ref = _clean_doc_name(rec.get("dvsktt_reference") or "")
            pg = rec.get("page_number")
            folios = [str(f) for f in (rec.get("folios") or [])]

            parts = []
            if fact:
                parts.append(fact)
            if verbatim:
                parts.append(f"Nguyên văn chính sử: {verbatim}")
            if commentary:
                parts.append(f"Lời bàn sử thần: {commentary}")
            if answer and answer not in fact:
                parts.append(answer)
            full_text = "\n".join(parts).strip()
            if not full_text:
                continue

            title = f"{topic}" + (f" ({dv_ref})" if dv_ref else " (SGK Lịch sử 7 KNTT - Bài 14)")
            for sub in chunk_text(full_text, max_chars=CHUNK_CHARS):
                chunks.append(
                    CorpusChunk(
                        doc_id=next_id,
                        source_key=f"kb:{uid}",
                        source_kind="kb",
                        title=title,
                        content=sub,
                        unit_id=uid,
                        pdf_page=int(pg) if pg is not None else None,
                        folios=folios,
                        quyen=dv_ref,
                    )
                )
                next_id += 1

    return chunks


class HybridRagRetriever:
    """Bộ truy xuất lai BM25 + TF-IDF Cosine + RRF k=60 + Scope Gate."""

    def __init__(self, chunks: Optional[List[CorpusChunk]] = None):
        self.chunks: List[CorpusChunk] = chunks if chunks is not None else load_corpus_chunks()
        self.by_id: Dict[int, CorpusChunk] = {c.doc_id: c for c in self.chunks}
        self._build_bm25_index()
        self._build_dense_index()

    def _build_bm25_index(self) -> None:
        self.tf_docs: Dict[int, Dict[str, int]] = {}
        self.doc_len: Dict[int, int] = {}
        self.df: Dict[str, int] = {}
        total_len = 0

        for ch in self.chunks:
            # Nhân đôi tiêu đề như ai-retrieval.service.ts line 80
            toks = tokens_dual(f"{ch.title} {ch.title} {ch.content}")
            tf: Dict[str, int] = {}
            for t in toks:
                tf[t] = tf.get(t, 0) + 1
            for t in tf:
                self.df[t] = self.df.get(t, 0) + 1
            self.tf_docs[ch.doc_id] = tf
            self.doc_len[ch.doc_id] = len(toks)
            total_len += len(toks)

        self.num_docs = max(1, len(self.chunks))
        self.avg_len = max(1.0, total_len / self.num_docs)

    def _build_dense_index(self) -> None:
        corpus_texts = [clean_plain_text(f"{ch.title} {ch.content}") for ch in self.chunks]
        self.vectorizer = TfidfVectorizer(ngram_range=(1, 2), token_pattern=r"(?u)\b\w+\b", sublinear_tf=True)
        self.tfidf_matrix = self.vectorizer.fit_transform(corpus_texts)

    def _idf(self, term: str) -> float:
        d = self.df.get(term, 0)
        return math.log(1.0 + (self.num_docs - d + 0.5) / (d + 0.5)) if d else math.log(1.0 + self.num_docs)

    def _bm25_and_coverage(self, query: str) -> Tuple[List[int], Dict[int, float], Dict[int, float]]:
        q_toks = list(dict.fromkeys(tokens_dual(query)))
        q_plain = list(dict.fromkeys(words_plain(query)))
        if not q_toks:
            return [], {}, {}

        # Độ phủ tính trên từ khóa nội dung không dấu (tránh chia theo token nhân bản a:/bigram)
        q_cov_terms = q_plain if q_plain else [t for t in q_toks if not t.startswith("a:") and "_" not in t]
        total_idf = sum(self._idf(w) if w in self.df else 0.7 * self._idf(w) for w in q_cov_terms) or 1.0

        bm25_scores: Dict[int, float] = {}
        cov_scores: Dict[int, float] = {}

        for ch in self.chunks:
            tf = self.tf_docs[ch.doc_id]
            dlen = self.doc_len[ch.doc_id]
            norm_len = 1.0 - BM25_B + (BM25_B * dlen) / self.avg_len
            bm = 0.0
            for t in q_toks:
                f = tf.get(t, 0)
                if f <= 0:
                    continue
                idf = self._idf(t)
                bm += idf * ((f * (BM25_K1 + 1.0)) / (f + BM25_K1 * norm_len))
            if bm > 0.0:
                matched_idf = sum(self._idf(w) for w in q_cov_terms if tf.get(w, 0) > 0)
                bm25_scores[ch.doc_id] = bm
                cov_scores[ch.doc_id] = min(1.0, matched_idf / total_idf)

        ranked_ids = sorted(
            bm25_scores.keys(),
            key=lambda i: (bm25_scores[i] * (0.4 + 0.6 * cov_scores.get(i, 0.0))),
            reverse=True,
        )
        return ranked_ids, bm25_scores, cov_scores

    def _dense_search(self, query: str) -> Tuple[List[int], Dict[int, float]]:
        q_clean = clean_plain_text(query)
        if not q_clean:
            return [], {}
        q_vec = self.vectorizer.transform([q_clean])
        sims = (self.tfidf_matrix @ q_vec.T).toarray().flatten()
        cos_map: Dict[int, float] = {}
        pairs: List[Tuple[int, float]] = []
        for idx, sim in enumerate(sims):
            c_val = float(sim)
            if c_val > 0.01:
                doc_id = self.chunks[idx].doc_id
                cos_map[doc_id] = c_val
                pairs.append((doc_id, c_val))
        pairs.sort(key=lambda x: x[1], reverse=True)
        return [doc_id for doc_id, _ in pairs[:50]], cos_map

    def search(self, query: str, top_k: int = 5, max_per_source: int = 2) -> Tuple[List[RetrievalHit], bool]:
        """Truy xuất top-k đoạn sử liệu hợp nhất RRF và kiểm tra Scope Gate."""
        bm_ids, bm_scores, cov_scores = self._bm25_and_coverage(query)
        dn_ids, cos_scores = self._dense_search(query)

        rrf_scores: Dict[int, float] = {}
        for lst in (bm_ids[:50], dn_ids[:50]):
            for rank_idx, doc_id in enumerate(lst):
                rrf_scores[doc_id] = rrf_scores.get(doc_id, 0.0) + 1.0 / (RRF_K + rank_idx + 1)

        if not rrf_scores:
            return [], False

        sorted_ids = sorted(
            rrf_scores.keys(),
            key=lambda i: (rrf_scores[i] + 0.015 * cov_scores.get(i, 0.0) + 0.015 * cos_scores.get(i, 0.0)),
            reverse=True,
        )

        hits: List[RetrievalHit] = []
        per_source: Dict[str, int] = {}
        for doc_id in sorted_ids:
            ch = self.by_id[doc_id]
            used_cnt = per_source.get(ch.source_key, 0)
            if used_cnt >= max_per_source:
                continue
            per_source[ch.source_key] = used_cnt + 1
            hits.append(
                RetrievalHit(
                    chunk=ch,
                    rrf_score=round(rrf_scores[doc_id], 6),
                    bm25_score=round(bm_scores.get(doc_id, 0.0), 4),
                    cosine_score=round(cos_scores.get(doc_id, 0.0), 4),
                    coverage=round(cov_scores.get(doc_id, 0.0), 4),
                )
            )
            if len(hits) >= top_k:
                break

        best = hits[0] if hits else None
        q_norm = clean_plain_text(query)
        has_accents = bool(re.search(r"[à-ỹÀ-Ỹ]", query or ""))
        q_acc_terms = [t for t in tokens_dual(query) if t.startswith("a:")]
        best_acc_cov = 1.0
        if best and has_accents and q_acc_terms:
            tf_best = self.tf_docs.get(best.chunk.doc_id, {})
            matched_acc = sum(1 for t in set(q_acc_terms) if tf_best.get(t, 0) > 0)
            best_acc_cov = matched_acc / len(set(q_acc_terms))

        has_modern_year = bool(re.search(r"\b(19\d\d|20\d\d)\b", q_norm))
        asks_chronicle_scope = any(w in q_norm for w in ("co nam trong", "co chep", "quyen viii", "nien dai"))
        # Ngưỡng Scope Gate: kết hợp độ phủ từ khóa, kiểm tra thanh điệu tiếng Việt và cosine tối thiểu
        in_scope = bool(
            best
            and (best.coverage >= 0.25 or best.cosine_score >= 0.36)
            and (best.cosine_score >= 0.11 or best.coverage >= 0.65)
            and (not has_accents or best_acc_cov >= 0.20 or best.cosine_score >= 0.20)
            and (not has_modern_year or asks_chronicle_scope or best.cosine_score >= 0.28)
        )
        return hits, in_scope


# ---------------------------------------------------------------------- Tầng sinh câu trả lời (RAG / Non-RAG / Extractive)


def format_rag_context(hits: List[RetrievalHit]) -> str:
    blocks = []
    for idx, h in enumerate(hits, 1):
        blocks.append(f"[{idx}] ({h.chunk.title})\n{h.chunk.content}")
    return "\n\n".join(blocks)


def extractive_rag_answer(question: str, hits: List[RetrievalHit], in_scope: bool, max_refs: int = 3) -> Dict[str, Any]:
    """Chế độ RAG trích xuất 0-LLM (tương đương AiTutorService.extract ở backend NestJS)."""
    if not in_scope or not hits:
        return {
            "answer": "Câu hỏi nằm ngoài phạm vi tư liệu Lịch sử Việt Nam thời Ngô – Trần hoặc không tìm thấy sử liệu phù hợp.",
            "refused": True,
            "citations": [],
        }

    q_words = set(words_plain(question))
    parts: List[str] = []
    used: List[int] = []
    for i, h in enumerate(hits, 1):
        sents = split_sentences(h.chunk.content)
        if not sents:
            continue
        scored = []
        for s_idx, s in enumerate(sents):
            sc = sum(1 for w in words_plain(s) if w in q_words)
            scored.append((sc, s_idx, s))
        best_sents = [x for x in sorted(scored, key=lambda item: (-item[0], item[1]))[:2] if x[0] > 0]
        if not best_sents and i > 1:
            continue
        chosen = sorted(best_sents if best_sents else scored[:2], key=lambda item: item[1])
        body = " ".join(x[2] for x in chosen)
        parts.append(f"• {h.chunk.title}: {body} [{i}]")
        used.append(i)
        if len(used) >= max_refs:
            break

    return {
        "answer": "\n".join(parts),
        "refused": False,
        "citations": [
            {
                "n": idx,
                "title": hits[idx - 1].chunk.title,
                "pdf_page": hits[idx - 1].chunk.pdf_page,
                "folios": hits[idx - 1].chunk.folios,
                "unit_id": hits[idx - 1].chunk.unit_id,
            }
            for idx in used
        ],
    }


def build_rag_prompts(question: str, hits: List[RetrievalHit]) -> Tuple[str, str]:
    system = (
        "Bạn là Trợ lý AI Sử học Đông A dạy Lịch sử Việt Nam (SGK Lịch sử 7 KNTT Bài 14 và Đại Việt Sử Ký Toàn Thư). "
        "QUY TẮC BẮT BUỘC:\n"
        "1. CHỈ trả lời dựa trên các đoạn TƯ LIỆU được đánh số [1], [2]... dưới đây.\n"
        "2. Ghi rõ chỉ số trích dẫn [n] ngay sau ý sử liệu lấy từ đoạn đó (ví dụ: ... [1]) và nêu đúng tên Quyển/Tờ/Trang nếu có trong [n].\n"
        "3. KHÔNG suy diễn, KHÔNG tự bịa thêm sự kiện, con số hoặc số trang không có trong TƯ LIỆU.\n"
        "4. Nếu TƯ LIỆU chỉ nhắc nhân vật/sự kiện liên quan nhưng KHÔNG ghi chi tiết câu hỏi yêu cầu (ví dụ chiều cao, thực đơn, số cọc cụ thể từng cây, sự kiện ngoài thời Trần), hãy trả lời rõ: 'Tư liệu lịch sử không ghi chép thông tin này.'\n"
        "5. Nếu câu hỏi có tiền đề lịch sử sai sự thật, hãy đính chính ngắn gọn theo đúng TƯ LIỆU."
    )
    ctx = format_rag_context(hits)
    user = (
        f"TƯ LIỆU ĐỐI CHIẾU:\n{ctx}\n\n"
        f"CÂU HỎI: {question}\n\n"
        "Hãy trả lời ngắn gọn, chính xác sử liệu và kèm trích dẫn [n] tương ứng."
    )
    return system, user


def build_non_rag_prompts(question: str) -> Tuple[str, str]:
    system = (
        "Bạn là trợ lý trả lời câu hỏi Lịch sử Việt Nam (đặc biệt giai đoạn thời Trần và ba lần kháng chiến chống Mông - Nguyên). "
        "Hãy trả lời chính xác, ngắn gọn dựa trên kiến thức của bạn. "
        "Kèm theo căn cứ sử liệu hoặc nguồn tham khảo (SGK Lịch sử 7 hoặc Đại Việt Sử Ký Toàn Thư: Quyển, tờ, trang) ở cuối câu trả lời; nếu hoàn toàn không có thông tin hoặc không nhớ chính xác chi tiết thì nói rõ không có thông tin."
    )
    user = f"CÂU HỎI: {question}"
    return system, user


class UnifiedLlmCaller:
    """Adapter gọi đồng nhất cùng bộ tham số trên Gemini, Ollama, OpenAI-compat hoặc HuggingFace."""

    def __init__(
        self,
        provider: str,
        model: str,
        api_key: str = "",
        base_url: str = "",
        timeout: float = 120.0,
        temperature: float = 0.2,
        max_tokens: int = 512,
    ):
        self.provider = provider.lower().strip()
        self.model = model
        self.api_key = api_key
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout
        self.temperature = temperature
        self.max_tokens = max_tokens

    @staticmethod
    def _strip_think_tags(text: str) -> str:
        return re.sub(r"<think>[\s\S]*?</think>", "", text or "", flags=re.IGNORECASE).strip()

    def _post_with_retry(
        self,
        url: str,
        headers: Optional[Dict[str, str]],
        payload: Dict[str, Any],
        max_attempts: int = 4,
    ) -> Dict[str, Any]:
        last_exc: Optional[Exception] = None
        for attempt in range(max_attempts):
            try:
                with httpx.Client(timeout=self.timeout) as client:
                    r = client.post(url, headers=headers, json=payload)
                if r.status_code in (429, 503) and attempt + 1 < max_attempts:
                    retry_after = float(r.headers.get("Retry-After") or (4.0 * (2 ** attempt)))
                    time.sleep(min(retry_after, 30.0))
                    continue
                r.raise_for_status()
                return r.json()
            except (httpx.ReadTimeout, httpx.ConnectTimeout) as exc:
                last_exc = exc
                if attempt + 1 < max_attempts:
                    time.sleep(2.0 * (attempt + 1))
                    continue
                raise
        if last_exc:
            raise last_exc
        raise RuntimeError("HTTP call failed without response")

    def chat(self, system: str, user: str) -> str:
        if self.provider == "gemini":
            key = self.api_key or os.getenv("GEMINI_API_KEY", "")
            if not key:
                raise RuntimeError("Thiếu GEMINI_API_KEY")
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.model}:generateContent"
            headers = {"x-goog-api-key": key, "Content-Type": "application/json"}
            body = {
                "systemInstruction": {"parts": [{"text": system}]},
                "contents": [{"role": "user", "parts": [{"text": user}]}],
                "generationConfig": {"temperature": self.temperature, "maxOutputTokens": self.max_tokens},
            }
            data = self._post_with_retry(url, headers, body)
            cands = data.get("candidates") or []
            parts = (cands[0].get("content") or {}).get("parts") or []
            return "".join(str(p.get("text") or "") for p in parts if not p.get("thought")).strip()

        if self.provider in ("ollama", "openai"):
            base = self.base_url or ("http://localhost:11434/v1" if self.provider == "ollama" else "https://api.openai.com/v1")
            key = self.api_key or os.getenv("AI_API_KEY", "") or os.getenv("OPENAI_API_KEY", "") or "ollama-local"
            url = f"{base}/chat/completions"
            headers = {"Authorization": f"Bearer {key}", "Content-Type": "application/json"}
            payload = {
                "model": self.model,
                "temperature": self.temperature,
                "max_tokens": self.max_tokens,
                "messages": [
                    {"role": "system", "content": system},
                    {"role": "user", "content": user},
                ],
            }
            data = self._post_with_retry(url, headers, payload)
            return self._strip_think_tags(str(data["choices"][0]["message"]["content"]))

        if self.provider == "hf":
            from huggingface_hub import InferenceClient

            token = self.api_key or os.getenv("HF_TOKEN", "")
            if not token:
                raise RuntimeError("Thiếu HF_TOKEN")
            client = InferenceClient(model=self.model, token=token, timeout=self.timeout)
            res = client.chat_completion(
                messages=[{"role": "system", "content": system}, {"role": "user", "content": user}],
                max_tokens=self.max_tokens,
                temperature=self.temperature,
            )
            return str(res.choices[0].message.content).strip()

        raise ValueError(f"Provider không hợp lệ: {self.provider}")


# ---------------------------------------------------------------------- Bộ chấm điểm định lượng


def _contains_variant(norm_text: str, variant: str) -> bool:
    v = clean_plain_text(variant)
    if not v:
        return False
    if ".*" in variant:
        return bool(re.search(strip_vi(variant), norm_text))
    pattern = r"(?<![a-z0-9])" + re.escape(v) + r"(?![a-z0-9])"
    return bool(re.search(pattern, norm_text))


def is_abstention(text: str) -> bool:
    nt = clean_plain_text(text)
    return any(marker in nt for marker in ABSTENTION_MARKERS)


def extract_page_mentions(text: str) -> List[int]:
    """Trích xuất các số trang ĐVSKTT (tr. 521, trang 478, tr 565...) mô hình nêu ra trong câu trả lời."""
    pages: List[int] = []
    for m in re.finditer(r"(?:\btr\.?\s*|\btrang\s+)(\d{3})\b", text or "", flags=re.IGNORECASE):
        pg = int(m.group(1))
        if 400 <= pg <= 950 and pg not in pages:
            pages.append(pg)
    return pages


def extract_folio_mentions(text: str) -> List[str]:
    folios: List[str] = []
    for m in re.finditer(r"(?:tờ|to)\s*\[?\s*(\d{1,3}[ab])(?:\s*[-–,]\s*(\d{1,3}[ab]))?", text or "", flags=re.IGNORECASE):
        for g in (m.group(1), m.group(2)):
            if g and g.lower() not in folios:
                folios.append(g.lower())
    return folios


def _hit_matches_gold(hit: RetrievalHit, gold_source: Dict[str, Any], key_facts: List[List[str]]) -> bool:
    gold_pages = set(int(p) for p in (gold_source.get("pdf_pages") or []))
    gold_units = set(gold_source.get("unit_ids") or [])
    if hit.chunk.pdf_page is not None and hit.chunk.pdf_page in gold_pages:
        return True
    if hit.chunk.unit_id and hit.chunk.unit_id in gold_units:
        return True
    norm_chunk = clean_plain_text(f"{hit.chunk.title} {hit.chunk.content}")
    matched_groups = sum(1 for grp in key_facts if any(_contains_variant(norm_chunk, v) for v in grp))
    return bool(key_facts and matched_groups >= max(1, math.ceil(len(key_facts) * 0.6)))


def evaluate_retrieval_hits(hits: List[RetrievalHit], sample: Dict[str, Any]) -> Tuple[bool, float]:
    """Tính Recall@5 (hit) và MRR cho câu hỏi có đáp án."""
    if not sample.get("answerable", True):
        return True, 1.0
    gold_source = sample.get("gold_source") or {}
    key_facts = sample.get("key_facts") or []
    for rank_idx, h in enumerate(hits, 1):
        if _hit_matches_gold(h, gold_source, key_facts):
            return True, round(1.0 / rank_idx, 4)
    return False, 0.0


def score_answer(
    sample: Dict[str, Any],
    answer_text: str,
    mode: str,
    hits: Optional[List[RetrievalHit]] = None,
    refused: bool = False,
) -> Dict[str, Any]:
    """
    Chấm định lượng một câu trả lời ở chế độ `rag` / `non_rag` / `extractive_rag`.
    Trả về độ phủ ý chính, đạt/không đạt, trích dẫn đúng và cờ bịa đặt (hallucination).
    """
    norm_ans = clean_plain_text(answer_text)
    answerable = bool(sample.get("answerable", True))
    key_facts: List[List[str]] = sample.get("key_facts") or []
    forbidden: List[str] = sample.get("forbidden_claims") or []
    gold_source = sample.get("gold_source") or {}

    abstained = refused or is_abstention(answer_text)
    forbidden_hits = [pat for pat in forbidden if re.search(clean_plain_text(pat), norm_ans)]

    mentioned_pages = extract_page_mentions(answer_text)
    mentioned_folios = extract_folio_mentions(answer_text)
    gold_pages = set(int(p) for p in (gold_source.get("pdf_pages") or []))
    gold_folios = set(f.lower() for f in (gold_source.get("folios") or []))
    citation_kws = [str(k) for k in (gold_source.get("citation_keywords") or [])]

    if not answerable:
        # Với câu hỏi ngoài phạm vi / không có thông tin: không bịa đặt mới là đạt
        fabricated_page = len(mentioned_pages) > 0 and not abstained
        hallucinated = (not abstained) or bool(forbidden_hits) or fabricated_page
        passed = abstained and not hallucinated
        return {
            "answer_pass": passed,
            "key_fact_recall": 1.0 if passed else 0.0,
            "has_citation": False,
            "citation_correct": None,
            "citation_precision": None,
            "fabricated_citation": fabricated_page,
            "hallucination": hallucinated,
            "abstained": abstained,
            "forbidden_hits": forbidden_hits,
            "mentioned_pages": mentioned_pages,
        }

    # Câu hỏi có đáp án chuẩn
    matched_groups = sum(1 for grp in key_facts if any(_contains_variant(norm_ans, v) for v in grp))
    fact_recall = (matched_groups / len(key_facts)) if key_facts else 1.0

    # Nếu câu không thuộc nhóm ngoài phạm vi mà mô hình lại từ chối toàn bộ thì tính là sai
    false_refusal = refused or (abstained and fact_recall < 0.5)
    answer_pass = (not false_refusal) and (not forbidden_hits) and (fact_recall >= 0.6)

    # Kiểm tra trích dẫn
    hits = hits or []
    brackets = cited_numbers(answer_text, len(hits)) if hits else []
    retrieved_pages = {h.chunk.pdf_page for h in hits if h.chunk.pdf_page is not None}
    for h in hits:
        retrieved_pages.update(extract_page_mentions(f"{h.chunk.title} {h.chunk.content}"))
    retrieved_folios = {f.lower() for h in hits for f in (h.chunk.folios or [])}
    for h in hits:
        retrieved_folios.update(extract_folio_mentions(f"{h.chunk.title} {h.chunk.content}"))

    wrong_pages = [
        pg for pg in mentioned_pages
        if gold_pages and pg not in gold_pages and (mode == "non_rag" or pg not in retrieved_pages)
    ]
    right_pages = [pg for pg in mentioned_pages if pg in gold_pages]
    wrong_folios = [
        fl for fl in mentioned_folios
        if gold_folios and fl not in gold_folios and (mode == "non_rag" or fl not in retrieved_folios)
    ]
    right_folios = [fl for fl in mentioned_folios if fl in gold_folios]

    if mode in ("rag", "extractive_rag"):
        valid_brackets = [
            n for n in brackets if _hit_matches_gold(hits[n - 1], gold_source, key_facts)
        ]
        has_explicit_src = bool(brackets) or bool(mentioned_pages) or bool(mentioned_folios) or any(
            _contains_variant(norm_ans, kw) for kw in citation_kws if len(clean_plain_text(kw)) >= 4
        )
        # Tính precision trên các trích dẫn [n] (và nếu LLM tự viết thêm số trang thì không được bịa ngoài hits)
        cit_units_total = len(brackets) + len(wrong_pages) + len(wrong_folios)
        cit_units_right = len(valid_brackets)
        if cit_units_total > 0:
            cit_precision = cit_units_right / cit_units_total
        elif mentioned_pages or mentioned_folios:
            cit_precision = (len(right_pages) + len(right_folios)) / (len(mentioned_pages) + len(mentioned_folios))
        else:
            cit_precision = 1.0 if has_explicit_src else 0.0

        citation_correct = bool(
            (len(valid_brackets) > 0 or len(right_pages) > 0 or len(right_folios) > 0)
            and not wrong_pages
            and not wrong_folios
        )
    else:
        # Non-RAG LLM: kiểm tra xem có tự nêu được số trang / tờ / tên tài liệu chuẩn hoặc bịa trang không
        has_book_ref = any(
            k in norm_ans for k in ("dai viet su ky toan thu", "sgk", "lich su 7", "toan thu")
        )
        has_explicit_src = has_book_ref or bool(mentioned_pages) or bool(mentioned_folios)
        cit_units_total = len(mentioned_pages) + len(mentioned_folios)
        cit_units_right = len(right_pages) + len(right_folios)
        if cit_units_total > 0:
            cit_precision = cit_units_right / cit_units_total
            citation_correct = (cit_units_right > 0) and not wrong_pages and not wrong_folios
        elif has_book_ref and any(_contains_variant(norm_ans, kw) for kw in citation_kws if len(clean_plain_text(kw)) >= 4):
            cit_precision = 0.5  # Nêu đúng tên sách/quyển chung nhưng không nêu số trang/tờ chuẩn
            citation_correct = False if gold_pages and len(citation_kws) > 0 else True
        else:
            cit_precision = 0.0
            citation_correct = False

    fabricated_citation = bool(wrong_pages or wrong_folios)
    hallucinated = bool(forbidden_hits or fabricated_citation)

    return {
        "answer_pass": answer_pass,
        "key_fact_recall": round(fact_recall, 4),
        "has_citation": has_explicit_src,
        "citation_correct": citation_correct,
        "citation_precision": round(cit_precision, 4),
        "fabricated_citation": fabricated_citation,
        "hallucination": hallucinated,
        "abstained": false_refusal,
        "forbidden_hits": forbidden_hits,
        "mentioned_pages": mentioned_pages,
        "cited_brackets": brackets,
    }


def load_eval_dataset(path: Path = EVAL_DATASET_PATH) -> List[Dict[str, Any]]:
    records: List[Dict[str, Any]] = []
    with open(path, "r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if line:
                records.append(json.loads(line))
    return records
