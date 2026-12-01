"""Intermediate document representation.

Both extraction routes — the digital path (pdfplumber) and the scanned path
(OpenCV -> PaddleOCR -> PP-Structure) — converge on this same shape before
NETTOYAGE runs. That convergence is the point: cleaning, header/footer
removal and chunking are written once and behave identically regardless of
which route produced the text.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Literal

BlockKind = Literal["heading", "paragraph", "table", "list_item"]


@dataclass(slots=True)
class TextBlock:
    text: str
    kind: BlockKind
    page: int
    #: Vertical position normalised to [0, 1] (0 = top of page). Used only to
    #: decide whether a line sits in the header/footer margin.
    y: float
    order: int


@dataclass(slots=True)
class PageContent:
    index: int
    is_scanned: bool
    blocks: list[TextBlock] = field(default_factory=list)


@dataclass(slots=True)
class DocumentContent:
    pages: list[PageContent] = field(default_factory=list)
    pages_ocr: list[int] = field(default_factory=list)

    @property
    def method(self) -> Literal["digital", "ocr", "mixed", "none"]:
        total = len(self.pages)
        if total == 0:
            return "none"
        ocr = len(self.pages_ocr)
        if ocr == 0:
            return "digital"
        if ocr == total:
            return "ocr"
        return "mixed"


@dataclass(slots=True)
class Chunk:
    """One logical section produced by NETTOYAGE, ready to be handed to the
    LLM (in full or in priority order, depending on the context budget)."""

    index: int
    heading: str | None
    text: str
    page_start: int
    page_end: int
    #: True when the heading matches a key administrative section (objet,
    #: délais, montants, critères...) — used to prioritise which chunks make
    #: it into the LLM's context budget when a document must be truncated.
    priority: bool = False

    @property
    def char_count(self) -> int:
        return len(self.text)
