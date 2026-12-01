"""Orchestrator.

    PDF -> [classify pages] -> OpenCV -> PaddleOCR -> PP-Structure (adaptive)
         -> NETTOYAGE (normalise + chunk) -> Mistral/Ollama -> Pydantic JSON

Per-page routing (pdf_analyzer.classify_pages) is what keeps this cheap: a
digital page never touches OpenCV, PaddleOCR or PP-Structure at all — it goes
through pdfplumber only. A scanned page always gets OpenCV preprocessing and
PaddleOCR; PP-Structure is escalated to only when a cheap OpenCV heuristic
(preprocessing.detect_layout_hint) flags the page as carrying a table grid or
a multi-column layout. Both routes converge on the same DocumentContent shape
before NETTOYAGE, so cleaning/chunking is written once and behaves
identically regardless of which route produced the text.

Model singletons (OCREngine, StructureEngine) are loaded once per process and
reused across every page of every PDF in a batch — see ocr_engine.py.
"""

from __future__ import annotations

from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import cv2
from pydantic import ValidationError

from pipeline.cleaning import clean_and_chunk
from pipeline.config import Settings, get_settings
from pipeline.digital_structure import DigitalStructureExtractor
from pipeline.doc_model import DocumentContent, PageContent, TextBlock
from pipeline.llm_extractor import OllamaExtractor
from pipeline.models import TenderExtraction
from pipeline.ocr_engine import OCREngine
from pipeline.pdf_analyzer import PageAnalysis, classify_pages, render_page_bgr
from pipeline.preprocessing import detect_layout_hint, preprocess_for_ocr
from pipeline.structure_engine import StructureEngine


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


class TenderPipeline:
    """Reusable across many PDFs — construct once per batch run so the OCR
    and structure models are loaded a single time."""

    def __init__(self, settings: Settings | None = None) -> None:
        self.settings = settings or get_settings()
        self._llm = OllamaExtractor(self.settings)

    # ------------------------------------------------------------------
    def process_file(self, path: str | Path) -> TenderExtraction:
        path = Path(path)
        return self.process_bytes(path.read_bytes(), source_name=path.name)

    def process_bytes(self, pdf_bytes: bytes, *, source_name: str) -> TenderExtraction:
        settings = self.settings

        try:
            page_analyses = classify_pages(
                pdf_bytes,
                min_chars=settings.min_chars_digital_page,
                max_pages=settings.max_pages,
            )
        except ValueError as exc:
            return TenderExtraction(
                source_file=source_name,
                methode_extraction="none",
                avertissements=[str(exc)],
                extrait_le=_now_iso(),
            )

        if not page_analyses:
            return TenderExtraction(
                source_file=source_name,
                methode_extraction="none",
                avertissements=["Le PDF ne contient aucune page exploitable."],
                extrait_le=_now_iso(),
            )

        doc = self._extract_document(pdf_bytes, page_analyses)
        chunks, clean_warnings = clean_and_chunk(
            doc,
            max_chars=settings.chunk_max_chars,
            overlap_chars=settings.chunk_overlap_chars,
            header_footer_min_fraction=settings.header_footer_min_page_fraction,
            header_footer_min_pages=settings.header_footer_min_pages,
        )

        result = self._llm.extract(chunks)

        return self._build_output(
            source_name=source_name,
            page_count=len(page_analyses),
            doc=doc,
            chunks_total=result.chunks_total,
            chunks_used=result.chunks_used,
            truncated=result.truncated,
            domain_fields=result.domain_fields,
            warnings=[*clean_warnings, *result.warnings],
        )

    # ------------------------------------------------------------------
    def _extract_document(
        self, pdf_bytes: bytes, page_analyses: list[PageAnalysis]
    ) -> DocumentContent:
        settings = self.settings
        doc = DocumentContent()

        with DigitalStructureExtractor(pdf_bytes) as digital:
            for analysis in page_analyses:
                if not analysis.is_scanned:
                    blocks = digital.extract_page_blocks(analysis.index)
                    doc.pages.append(
                        PageContent(index=analysis.index, is_scanned=False, blocks=blocks)
                    )
                    continue

                blocks = self._process_scanned_page(pdf_bytes, analysis.index)
                doc.pages.append(
                    PageContent(index=analysis.index, is_scanned=True, blocks=blocks)
                )
                doc.pages_ocr.append(analysis.index)

        return doc

    def _process_scanned_page(self, pdf_bytes: bytes, page_index: int) -> list[TextBlock]:
        settings = self.settings
        image_bgr = render_page_bgr(pdf_bytes, page_index, dpi=settings.render_dpi)
        processed = preprocess_for_ocr(image_bgr)

        ocr_engine = OCREngine.get(settings.ocr_lang, settings.use_gpu_ocr)
        blocks = ocr_engine.extract_blocks(processed, page_index)

        gray = cv2.cvtColor(processed, cv2.COLOR_BGR2GRAY)
        layout_hint = detect_layout_hint(gray)
        if layout_hint.needs_structure_analysis:
            structure_engine = StructureEngine.get(settings.ocr_lang, settings.use_gpu_ocr)
            structured_blocks = structure_engine.extract_blocks(processed, page_index)
            # PP-Structure recovers tables/columns properly; prefer its
            # output over the flat OCR line list whenever it found anything.
            if structured_blocks:
                blocks = structured_blocks

        return blocks

    # ------------------------------------------------------------------
    def _build_output(
        self,
        *,
        source_name: str,
        page_count: int,
        doc: DocumentContent,
        chunks_total: int,
        chunks_used: int,
        truncated: bool,
        domain_fields: dict[str, Any],
        warnings: list[str],
    ) -> TenderExtraction:
        payload = {
            **domain_fields,
            "source_file": source_name,
            "nb_pages": page_count,
            "pages_ocr": sorted(doc.pages_ocr),
            "methode_extraction": doc.method,
            "chunks_utilises": chunks_used,
            "chunks_disponibles": chunks_total,
            "contexte_tronque": truncated,
            "avertissements": warnings,
            "extrait_le": _now_iso(),
        }
        try:
            return TenderExtraction(**payload)
        except ValidationError as exc:
            # The LLM produced a field of the wrong shape despite schema-
            # constrained decoding (e.g. a string where a list was expected).
            # Drop to metadata-only rather than losing the whole document.
            return TenderExtraction(
                source_file=source_name,
                nb_pages=page_count,
                pages_ocr=sorted(doc.pages_ocr),
                methode_extraction=doc.method,
                chunks_utilises=chunks_used,
                chunks_disponibles=chunks_total,
                contexte_tronque=truncated,
                avertissements=[*warnings, f"Sortie LLM invalide, champs ignorés : {exc}"],
                extrait_le=_now_iso(),
            )
