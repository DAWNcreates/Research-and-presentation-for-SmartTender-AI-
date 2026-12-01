"""Step 2 — PaddleOCR text extraction for scanned pages.

The model is loaded once per (language, device) combination and reused for
every page and every PDF in the batch — PaddleOCR's model init is the single
most expensive fixed cost in this pipeline (multi-second), so paying it once
per process rather than once per page is the difference between a batch of
50 tenders taking minutes versus taking an hour.
"""

from __future__ import annotations

import statistics

import numpy as np

from pipeline.doc_model import TextBlock

#: A line whose height is this many times the page's median line height is
#: treated as a heading. Short administrative headings ("ARTICLE 3 — OBJET")
#: are reliably taller than surrounding body text in scanned cahiers des
#: charges; this is a cheap proxy for "this line was probably bold/larger".
_HEADING_HEIGHT_RATIO = 1.4
_HEADING_MAX_CHARS = 90


class OCREngine:
    _instances: dict[str, "OCREngine"] = {}

    def __init__(self, lang: str, use_gpu: bool) -> None:
        from paddleocr import PaddleOCR

        self._ocr = PaddleOCR(use_angle_cls=True, lang=lang, use_gpu=use_gpu, show_log=False)

    @classmethod
    def get(cls, lang: str, use_gpu: bool = False) -> "OCREngine":
        key = f"{lang}:{use_gpu}"
        if key not in cls._instances:
            cls._instances[key] = cls(lang, use_gpu)
        return cls._instances[key]

    def extract_blocks(self, image_bgr: np.ndarray, page_index: int) -> list[TextBlock]:
        height = image_bgr.shape[0]
        raw = self._ocr.ocr(image_bgr, cls=True)
        lines = raw[0] if raw and raw[0] else []

        parsed = []
        for bbox, (text, _confidence) in lines:
            if not text or not text.strip():
                continue
            ys = [point[1] for point in bbox]
            xs = [point[0] for point in bbox]
            parsed.append(
                {
                    "text": text.strip(),
                    "y": (sum(ys) / len(ys)) / height,
                    "line_height": max(ys) - min(ys),
                    "x": min(xs),
                }
            )
        # Reading order: top-to-bottom, then left-to-right for lines that
        # land on roughly the same row.
        parsed.sort(key=lambda p: (round(p["y"], 3), p["x"]))

        line_heights = [p["line_height"] for p in parsed]
        median_height = statistics.median(line_heights) if line_heights else 0.0

        blocks: list[TextBlock] = []
        for order, item in enumerate(parsed):
            is_heading = (
                median_height > 0
                and item["line_height"] > median_height * _HEADING_HEIGHT_RATIO
                and len(item["text"]) <= _HEADING_MAX_CHARS
            )
            blocks.append(
                TextBlock(
                    text=item["text"],
                    kind="heading" if is_heading else "paragraph",
                    page=page_index,
                    y=item["y"],
                    order=order,
                )
            )
        return blocks
