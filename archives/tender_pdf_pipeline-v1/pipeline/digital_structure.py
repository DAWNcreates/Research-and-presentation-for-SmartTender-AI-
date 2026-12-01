"""Digital-path structure extraction — the counterpart to PP-Structure for
pages that already have a text layer.

A page with a text layer needs no OCR and no layout neural network: pdfplumber
gives word-level font size (-> heading detection) and ruled tables directly
from the PDF's own content stream, in milliseconds and pure Python. Routing
digital pages through OpenCV/PaddleOCR/PP-Structure anyway — which a naive
"always run the full pipeline" design would do — would spend the most
expensive stages of this pipeline on pages that never needed them.

The PDF is opened once per document and reused across all of its digital
pages (`DigitalStructureExtractor` is a context manager) rather than
re-parsed per page.
"""

from __future__ import annotations

import io
import statistics
from dataclasses import dataclass

from pipeline.doc_model import TextBlock

#: A line whose average font size exceeds the page's median by this ratio is
#: treated as a heading — the digital-page analogue of the OCR height
#: heuristic in ocr_engine.py.
_HEADING_SIZE_RATIO = 1.15
_HEADING_MAX_CHARS = 90
#: Vertical tolerance (points) for grouping words onto the same line.
_LINE_TOLERANCE = 3.0


@dataclass(slots=True)
class _Word:
    text: str
    x0: float
    top: float
    bottom: float
    size: float


class DigitalStructureExtractor:
    def __init__(self, pdf_bytes: bytes) -> None:
        import pdfplumber

        self._pdf = pdfplumber.open(io.BytesIO(pdf_bytes))

    def close(self) -> None:
        self._pdf.close()

    def __enter__(self) -> "DigitalStructureExtractor":
        return self

    def __exit__(self, *_exc: object) -> None:
        self.close()

    def extract_page_blocks(self, page_index: int) -> list[TextBlock]:
        page = self._pdf.pages[page_index]
        height = float(page.height) or 1.0

        blocks: list[TextBlock] = []
        table_bboxes: list[tuple[float, float, float, float]] = []
        for table in page.find_tables():
            rows = table.extract()
            text = _rows_to_text(rows)
            if text.strip():
                x0, top, x1, bottom = table.bbox
                blocks.append(
                    TextBlock(
                        text=text,
                        kind="table",
                        page=page_index,
                        y=((top + bottom) / 2) / height,
                        order=0,
                    )
                )
                table_bboxes.append(table.bbox)

        raw_words = page.extract_words(extra_attrs=["size"])
        words = [
            _Word(w["text"], w["x0"], w["top"], w["bottom"], w.get("size", 0.0) or 0.0)
            for w in raw_words
            if not _inside_any(w["x0"], w["top"], table_bboxes)
        ]
        sizes = [w.size for w in words if w.size]
        median_size = statistics.median(sizes) if sizes else 0.0

        for line in _group_into_lines(words):
            text = " ".join(w.text for w in line).strip()
            if not text:
                continue
            avg_size = statistics.mean(w.size for w in line if w.size) if line else 0.0
            is_heading = (
                median_size > 0
                and avg_size > median_size * _HEADING_SIZE_RATIO
                and len(text) <= _HEADING_MAX_CHARS
            )
            y_center = ((line[0].top + line[0].bottom) / 2) / height
            blocks.append(
                TextBlock(
                    text=text,
                    kind="heading" if is_heading else "paragraph",
                    page=page_index,
                    y=y_center,
                    order=0,
                )
            )

        blocks.sort(key=lambda b: b.y)
        for order, block in enumerate(blocks):
            block.order = order
        return blocks


def _inside_any(x0: float, top: float, bboxes: list[tuple[float, float, float, float]]) -> bool:
    return any(bx0 <= x0 <= bx1 and btop <= top <= bbottom for bx0, btop, bx1, bbottom in bboxes)


def _group_into_lines(words: list[_Word]) -> list[list[_Word]]:
    if not words:
        return []
    ordered = sorted(words, key=lambda w: (w.top, w.x0))
    lines: list[list[_Word]] = [[ordered[0]]]
    for word in ordered[1:]:
        if abs(word.top - lines[-1][-1].top) <= _LINE_TOLERANCE:
            lines[-1].append(word)
        else:
            lines.append([word])
    for line in lines:
        line.sort(key=lambda w: w.x0)
    return lines


def _rows_to_text(rows: list[list[str | None]]) -> str:
    lines = []
    for row in rows:
        cells = [" ".join((cell or "").split()) for cell in row]
        if any(cells):
            lines.append(" | ".join(cells))
    return "\n".join(lines)
