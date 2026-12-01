"""Step 1 — OpenCV preprocessing for scanned pages.

Deliberately stops short of hard binarisation. PaddleOCR's detector (DB) and
recogniser (CRNN/SVTR) are trained on natural, anti-aliased scans; a hard
black/white threshold — the right move for Tesseract — throws away stroke
information PaddleOCR actually uses and measurably *hurts* its accuracy.
What scanned tender documents need is: straightened, de-noised, contrast-
normalised. That's what this module does and nothing more.

Also does the adaptive routing check: is this page plain running text (fast
path — OCR only), or does it look like it carries a table / multi-column
layout (slow path — escalate to PP-Structure for real layout recovery)?

All operations are O(W*H) per page — pixel-local filters and one Hough/
projection pass — negligible next to the cost of a neural OCR forward pass.
"""

from __future__ import annotations

from dataclasses import dataclass

import cv2
import numpy as np

#: Skew corrections beyond this are almost always a misfiring angle estimate
#: (e.g. a page dominated by a stamp or a table grid), not real page skew.
_MAX_DESKEW_ANGLE = 15.0


def _estimate_skew_angle(gray: np.ndarray) -> float:
    inverted = cv2.bitwise_not(gray)
    _, binary = cv2.threshold(inverted, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    coords = cv2.findNonZero(binary)
    if coords is None or len(coords) < 50:
        return 0.0
    angle = cv2.minAreaRect(coords)[-1]
    # cv2.minAreaRect's angle convention wraps at -90/0; fold it into [-45, 45].
    if angle < -45:
        angle = 90 + angle
    return float(angle)


def deskew(gray: np.ndarray) -> np.ndarray:
    angle = _estimate_skew_angle(gray)
    if abs(angle) < 0.1 or abs(angle) > _MAX_DESKEW_ANGLE:
        return gray
    h, w = gray.shape[:2]
    matrix = cv2.getRotationMatrix2D((w / 2, h / 2), angle, 1.0)
    return cv2.warpAffine(
        gray, matrix, (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE
    )


def denoise(gray: np.ndarray) -> np.ndarray:
    return cv2.fastNlMeansDenoising(gray, h=10, templateWindowSize=7, searchWindowSize=21)


def enhance_contrast(gray: np.ndarray) -> np.ndarray:
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    return clahe.apply(gray)


def preprocess_for_ocr(image_bgr: np.ndarray) -> np.ndarray:
    """Full scanned-page cleanup, returned as a 3-channel BGR array (what
    PaddleOCR expects)."""
    gray = cv2.cvtColor(image_bgr, cv2.COLOR_BGR2GRAY)
    gray = denoise(gray)
    gray = deskew(gray)
    gray = enhance_contrast(gray)
    return cv2.cvtColor(gray, cv2.COLOR_GRAY2BGR)


@dataclass(slots=True)
class LayoutHint:
    has_table_grid: bool
    has_multi_column: bool

    @property
    def needs_structure_analysis(self) -> bool:
        return self.has_table_grid or self.has_multi_column


def detect_layout_hint(gray: np.ndarray) -> LayoutHint:
    """Cheap heuristics deciding whether a page is worth PP-Structure's cost.

    Table grid: morphological opening with long horizontal/vertical kernels
    isolates ruling lines; enough of them surviving means a real grid.
    Multi-column: the vertical ink-density profile of a single-column page
    has one broad hump; a sustained near-zero gap in the middle points at a
    column gutter.
    """
    inverted = cv2.bitwise_not(gray)
    _, binary = cv2.threshold(inverted, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    h, w = binary.shape[:2]

    horiz_kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (max(w // 20, 20), 1))
    vert_kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (1, max(h // 20, 20)))
    horiz_lines = cv2.morphologyEx(binary, cv2.MORPH_OPEN, horiz_kernel)
    vert_lines = cv2.morphologyEx(binary, cv2.MORPH_OPEN, vert_kernel)
    line_pixel_ratio = (cv2.countNonZero(horiz_lines) + cv2.countNonZero(vert_lines)) / (h * w)
    has_table_grid = line_pixel_ratio > 0.0015

    column_profile = binary.sum(axis=0) / 255.0
    margin = w // 12  # ignore outer margins, which are legitimately blank
    core = column_profile[margin : w - margin]
    if core.size:
        gap_threshold = core.max() * 0.02
        gap_mask = core < gap_threshold
        # Longest run of near-empty columns, restricted to the middle third
        # (a real column gutter, not a ragged paragraph edge).
        third = core.size // 3
        central = gap_mask[third : 2 * third]
        longest_run = _longest_true_run(central)
        has_multi_column = longest_run > (core.size * 0.02)
    else:
        has_multi_column = False

    return LayoutHint(has_table_grid=has_table_grid, has_multi_column=has_multi_column)


def _longest_true_run(mask: np.ndarray) -> int:
    if mask.size == 0:
        return 0
    best = current = 0
    for value in mask:
        if value:
            current += 1
            best = max(best, current)
        else:
            current = 0
    return best
