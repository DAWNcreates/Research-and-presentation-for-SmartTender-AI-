"""Step 3 — PP-Structure layout/table recovery, invoked adaptively.

Only called for pages that `preprocessing.detect_layout_hint` flagged as
carrying a table grid or a multi-column layout (see pipeline.py). Plain
running-text pages stop at PaddleOCR — PP-Structure's layout model is
several times more expensive and buys nothing on a page that is one column
of paragraphs.

Tender documents put their highest-value, hardest-to-mis-OCR content in
tables (lots, prices, deadlines by lot), which is exactly what this recovers
as clean cell-delimited text instead of a scrambled line soup.
"""

from __future__ import annotations

import re

import numpy as np

from pipeline.doc_model import TextBlock

_TAG_RE = re.compile(r"<[^>]+>")
_ROW_RE = re.compile(r"<tr[^>]*>(.*?)</tr>", re.IGNORECASE | re.DOTALL)
_CELL_RE = re.compile(r"<t[dh][^>]*>(.*?)</t[dh]>", re.IGNORECASE | re.DOTALL)

_SKIP_REGION_TYPES = {"figure", "figure_caption"}
_HEADING_REGION_TYPES = {"title"}
_TABLE_REGION_TYPES = {"table"}


class StructureEngine:
    _instances: dict[str, "StructureEngine"] = {}

    def __init__(self, lang: str, use_gpu: bool) -> None:
        from paddleocr import PPStructure

        self._engine = PPStructure(
            show_log=False, lang=lang, use_gpu=use_gpu, layout=True, table=True, ocr=True
        )

    @classmethod
    def get(cls, lang: str, use_gpu: bool = False) -> "StructureEngine":
        key = f"{lang}:{use_gpu}"
        if key not in cls._instances:
            cls._instances[key] = cls(lang, use_gpu)
        return cls._instances[key]

    def extract_blocks(self, image_bgr: np.ndarray, page_index: int) -> list[TextBlock]:
        height = image_bgr.shape[0]
        regions = self._engine(image_bgr)
        regions = sorted(regions, key=lambda r: (r["bbox"][1], r["bbox"][0]))

        blocks: list[TextBlock] = []
        for order, region in enumerate(regions):
            region_type = region.get("type", "text").lower()
            if region_type in _SKIP_REGION_TYPES:
                continue

            bbox = region["bbox"]
            y_center = ((bbox[1] + bbox[3]) / 2) / height

            if region_type in _TABLE_REGION_TYPES:
                html = ""
                res = region.get("res")
                if isinstance(res, dict):
                    html = res.get("html", "")
                text = _html_table_to_text(html)
                kind = "table"
            else:
                text = _join_ocr_res(region.get("res"))
                kind = "heading" if region_type in _HEADING_REGION_TYPES else "paragraph"

            text = text.strip()
            if not text:
                continue
            blocks.append(
                TextBlock(text=text, kind=kind, page=page_index, y=y_center, order=order)
            )
        return blocks


def _join_ocr_res(res: object) -> str:
    """PP-Structure returns embedded OCR results per text region as a list
    of {"text": ..., ...} dicts, in reading order."""
    if isinstance(res, list):
        return "\n".join(
            item.get("text", "").strip()
            for item in res
            if isinstance(item, dict) and item.get("text")
        )
    if isinstance(res, str):
        return res
    return ""


def _html_table_to_text(html: str) -> str:
    """Deliberately not a full HTML parser — PP-Structure's table output is a
    small, regular subset of HTML (tr/td/th only), so a couple of regexes are
    enough and avoid pulling in a full parser dependency for this one job."""
    if not html:
        return ""
    rows = []
    for row_html in _ROW_RE.findall(html):
        cells = [
            _TAG_RE.sub(" ", cell).replace("&nbsp;", " ").strip()
            for cell in _CELL_RE.findall(row_html)
        ]
        cells = [" ".join(cell.split()) for cell in cells]
        if any(cells):
            rows.append(" | ".join(cells))
    return "\n".join(rows)
