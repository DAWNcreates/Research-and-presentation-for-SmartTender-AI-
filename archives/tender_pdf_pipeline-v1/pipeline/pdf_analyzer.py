"""Step 0 — per-page routing.

Tender PDFs are routinely hybrid: a digitally-produced cover page and
cahier des charges, followed by a scanned, stamped annex (RIB, attestation,
signed engagement letter). Classifying per *page* rather than per *document*
means the digital pages skip OpenCV/OCR/PP-Structure entirely — the majority
of the cost in this pipeline — while the scanned ones still get full
treatment. A whole-document decision would either waste seconds OCR-ing pages
that already have a clean text layer, or silently drop the scanned ones.

Complexity: O(P) — one lightweight text-layer read per page. Nothing here
rasterises a page unless it turns out to need OCR.
"""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

import numpy as np


@dataclass(slots=True)
class PageAnalysis:
    index: int
    is_scanned: bool
    digital_text: str
    char_count: int


def classify_pages(pdf_bytes: bytes, *, min_chars: int, max_pages: int) -> list[PageAnalysis]:
    """Decide, per page, whether the native text layer is usable."""
    from pypdf import PdfReader
    from pypdf.errors import PdfReadError

    try:
        reader = PdfReader(__import__("io").BytesIO(pdf_bytes))
        if reader.is_encrypted:
            try:
                reader.decrypt("")
            except Exception as exc:  # noqa: BLE001
                raise ValueError("PDF is encrypted and could not be opened.") from exc
    except PdfReadError as exc:
        raise ValueError(f"Unreadable PDF: {exc}") from exc

    pages = reader.pages[:max_pages]
    analyses: list[PageAnalysis] = []
    for i, page in enumerate(pages):
        try:
            text = page.extract_text() or ""
        except Exception:  # noqa: BLE001 — a single bad page must not sink the batch
            text = ""
        stripped = text.strip()
        analyses.append(
            PageAnalysis(
                index=i,
                is_scanned=len(stripped) < min_chars,
                digital_text=text,
                char_count=len(stripped),
            )
        )
    return analyses


def render_page_bgr(pdf_bytes: bytes, page_index: int, *, dpi: int) -> np.ndarray:
    """Rasterise one page to a BGR numpy array, ready for OpenCV.

    pypdfium2 renders without a Poppler system dependency, which is what
    keeps this working identically on Windows and in a Linux container.
    """
    import cv2
    import pypdfium2 as pdfium

    document = pdfium.PdfDocument(pdf_bytes)
    try:
        page = document[page_index]
        bitmap = page.render(scale=dpi / 72.0)
        pil_image = bitmap.to_pil().convert("RGB")
        rgb = np.array(pil_image)
        return cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR)
    finally:
        document.close()


def read_pdf_bytes(path: str | Path) -> bytes:
    return Path(path).read_bytes()
