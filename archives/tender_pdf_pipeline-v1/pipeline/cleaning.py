"""NETTOYAGE — normalisation & découpage.

Runs once on the merged document (digital + OCR pages combined), after
extraction and before the LLM ever sees the text. Four passes, each a single
linear scan, in this order (order matters — encoding must be fixed before
pattern matching on it, headers/footers must be stripped before they can
pollute chunk boundaries, artifacts must be cleaned before headings are
detected from the cleaned text):

    1. Encodage            — mojibake/ligatures/control chars -> clean unicode
    2. En-têtes/pieds       — lines repeated across pages, in the margin zone
    3. Artefacts OCR        — hyphenation rejoin, stray glyphs, spacing
    4. Découpage            — heading-aware sectioning, sliding-window fallback

Complexity: every pass is O(total blocks) or O(total chars) — one pass over
the document, no pairwise comparisons. For a document with B blocks and C
characters this module runs in O(B + C) regardless of page count.
"""

from __future__ import annotations

import re
import unicodedata
from collections import defaultdict

from pipeline.doc_model import Chunk, DocumentContent, TextBlock

# ---------------------------------------------------------------------------
# 1. Encodage
# ---------------------------------------------------------------------------

#: Ligatures, curly punctuation and dashes that PDF producers and OCR engines
#: both emit, and that break exact keyword/regex matching downstream.
_ARTIFACT_MAP = {
    "ﬀ": "ff", "ﬁ": "fi", "ﬂ": "fl", "ﬃ": "ffi", "ﬄ": "ffl",
    "‘": "'", "’": "'", "“": '"', "”": '"',
    "–": "-", "—": "-", "­": "",  # soft hyphen
    " ": " ",  # non-breaking space
}
_CONTROL_CHARS_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")


def normalize_encoding(text: str) -> str:
    try:
        import ftfy

        text = ftfy.fix_text(text)
    except ImportError:  # pragma: no cover — ftfy is a declared dependency
        pass
    text = unicodedata.normalize("NFC", text)
    for bad, good in _ARTIFACT_MAP.items():
        text = text.replace(bad, good)
    return _CONTROL_CHARS_RE.sub("", text)


# ---------------------------------------------------------------------------
# 2. En-têtes / pieds de page répétés
# ---------------------------------------------------------------------------

_HEADER_FOOTER_ZONE = 0.12  # top/bottom 12% of the page counts as margin
_DIGITS_RE = re.compile(r"\d+")
_WHITESPACE_RE = re.compile(r"\s+")


def _margin_key(text: str) -> str:
    """Normalise a candidate line so that 'Page 3/27' and 'Page 4/27' collapse
    to the same key — running page numbers must not defeat repetition
    detection just because the number itself changes per page."""
    key = text.strip().lower()
    key = _WHITESPACE_RE.sub(" ", key)
    return _DIGITS_RE.sub("#", key)


def strip_repeated_headers_footers(
    doc: DocumentContent, *, min_fraction: float, min_pages: int
) -> list[str]:
    """Removes lines that repeat, in the page margin, across most pages.
    Mutates `doc` in place. Returns the distinct removed line samples, for
    logging/warnings."""
    total_pages = len(doc.pages)
    if total_pages < min_pages:
        return []

    occurrences: dict[str, set[int]] = defaultdict(set)
    samples: dict[str, str] = {}
    for page in doc.pages:
        for block in page.blocks:
            if block.kind == "table":
                continue
            if block.y <= _HEADER_FOOTER_ZONE or block.y >= 1 - _HEADER_FOOTER_ZONE:
                key = _margin_key(block.text)
                if key:
                    occurrences[key].add(page.index)
                    samples.setdefault(key, block.text.strip())

    threshold = max(min_pages, round(total_pages * min_fraction))
    repeated = {key for key, pages in occurrences.items() if len(pages) >= threshold}
    if not repeated:
        return []

    for page in doc.pages:
        page.blocks = [
            b
            for b in page.blocks
            if not (
                b.kind != "table"
                and (b.y <= _HEADER_FOOTER_ZONE or b.y >= 1 - _HEADER_FOOTER_ZONE)
                and _margin_key(b.text) in repeated
            )
        ]
    return [samples[k] for k in repeated]


# ---------------------------------------------------------------------------
# 3. Artefacts OCR
# ---------------------------------------------------------------------------

_MULTI_SPACE_RE = re.compile(r"[ \t]+")
_BULLET_PREFIX_RE = re.compile(r"^[•●▪◦‣∙]\s*")
#: A 1-2 character block containing no word character is near-certainly OCR
#: noise (a mis-segmented glyph, a stray rule fragment) rather than content.
_NOISE_RE = re.compile(r"^[^\w]{1,2}$", re.UNICODE)
_TRAILING_HYPHEN_RE = re.compile(r"[\w]-$", re.UNICODE)


def clean_block_text(text: str) -> str:
    text = normalize_encoding(text)
    text = _BULLET_PREFIX_RE.sub("- ", text)
    text = _MULTI_SPACE_RE.sub(" ", text).strip()
    return text


def clean_ocr_artifacts(doc: DocumentContent) -> None:
    """Per-block text cleanup, then a hyphenation-rejoin pass across adjacent
    paragraph blocks (OCR/PDF extraction breaks 'développe-' / 'ment' across
    two lines; rejoining is what makes keyword matching on 'développement'
    work downstream)."""
    for page in doc.pages:
        cleaned = []
        for block in page.blocks:
            text = clean_block_text(block.text)
            if not text or _NOISE_RE.match(text):
                continue
            block.text = text
            cleaned.append(block)
        page.blocks = cleaned

    for page in doc.pages:
        merged: list[TextBlock] = []
        for block in page.blocks:
            if (
                merged
                and merged[-1].kind == "paragraph"
                and block.kind == "paragraph"
                and _TRAILING_HYPHEN_RE.search(merged[-1].text)
                and block.text[:1].islower()
            ):
                merged[-1].text = merged[-1].text[:-1] + block.text
            else:
                merged.append(block)
        page.blocks = merged


# ---------------------------------------------------------------------------
# 4. Découpage en sections logiques (chunking)
# ---------------------------------------------------------------------------

_HEADING_PATTERNS = (
    re.compile(r"^(chapitre|article|section|annexe|lot|titre)\b", re.IGNORECASE),
    re.compile(r"^([ivxlcdm]{1,6}|[a-z]|\d+)(\.\d+)*[.\-)]\s+\S", re.IGNORECASE),
)
_PRIORITY_KEYWORDS = (
    "objet", "delai", "délai", "montant", "budget", "critere", "critère",
    "lot", "soumission", "depot", "dépôt", "date", "caution", "garantie",
    "piece", "pièce", "document", "eligibilite", "éligibilité",
)


def _looks_like_heading(text: str) -> bool:
    stripped = text.strip()
    if not stripped or len(stripped) > 120:
        return False
    if any(p.match(stripped) for p in _HEADING_PATTERNS):
        return True
    letters = [c for c in stripped if c.isalpha()]
    return len(letters) >= 3 and all(c.isupper() for c in letters) and len(stripped.split()) <= 12


def _is_priority_heading(heading: str | None) -> bool:
    if not heading:
        return False
    low = heading.lower()
    return any(keyword in low for keyword in _PRIORITY_KEYWORDS)


def _flatten(doc: DocumentContent) -> list[TextBlock]:
    ordered_pages = sorted(doc.pages, key=lambda p: p.index)
    flat: list[TextBlock] = []
    for page in ordered_pages:
        flat.extend(sorted(page.blocks, key=lambda b: b.order))
    return flat


def _pack_paragraphs(paragraphs: list[str], max_chars: int, overlap_chars: int) -> list[str]:
    """Greedily pack paragraphs into <= max_chars windows, never splitting a
    paragraph unless it alone exceeds max_chars (then hard-split on
    whitespace). Consecutive windows share `overlap_chars` of trailing
    context, the standard RAG-chunking device for preserving continuity
    across a cut a human wouldn't have made."""
    windows: list[str] = []
    current = ""
    for para in paragraphs:
        candidate = f"{current}\n\n{para}" if current else para
        if len(candidate) <= max_chars:
            current = candidate
            continue
        if current:
            windows.append(current)
            tail = current[-overlap_chars:] if overlap_chars else ""
            current = f"{tail}\n\n{para}" if tail else para
        else:
            current = para
        while len(current) > max_chars:
            split_at = current.rfind(" ", 0, max_chars)
            split_at = split_at if split_at > 0 else max_chars
            windows.append(current[:split_at])
            tail = current[max(0, split_at - overlap_chars) : split_at]
            current = (tail + current[split_at:]).lstrip()
    if current:
        windows.append(current)
    return windows or [""]


def chunk_document(doc: DocumentContent, *, max_chars: int, overlap_chars: int) -> list[Chunk]:
    flat = _flatten(doc)
    if not flat:
        return []

    sections: list[tuple[str | None, list[TextBlock]]] = []
    for block in flat:
        if block.kind == "heading" and _looks_like_heading(block.text):
            sections.append((block.text.strip(), []))
        else:
            if not sections:
                sections.append((None, []))  # preamble before the first real heading
            sections[-1][1].append(block)

    # No structural heading anywhere (fully unstructured OCR dump): fall back
    # to one big pseudo-section and let the sliding window carry all the
    # segmentation work.
    if all(heading is None for heading, _ in sections):
        sections = [(None, flat)]

    chunks: list[Chunk] = []
    for heading, blocks in sections:
        if not blocks:
            continue
        pages = [b.page for b in blocks]
        paragraphs = [b.text for b in blocks if b.text.strip()]
        body = "\n\n".join(paragraphs)
        full_text = f"{heading}\n\n{body}" if heading else body
        windows = (
            [full_text]
            if len(full_text) <= max_chars
            else _pack_paragraphs(
                [heading] * bool(heading) + paragraphs, max_chars, overlap_chars
            )
        )
        for window in windows:
            if not window.strip():
                continue
            chunks.append(
                Chunk(
                    index=len(chunks),
                    heading=heading,
                    text=window.strip(),
                    page_start=min(pages),
                    page_end=max(pages),
                    priority=_is_priority_heading(heading),
                )
            )
    return chunks


# ---------------------------------------------------------------------------
# Orchestration entry point
# ---------------------------------------------------------------------------


def clean_and_chunk(
    doc: DocumentContent, *, max_chars: int, overlap_chars: int,
    header_footer_min_fraction: float, header_footer_min_pages: int,
) -> tuple[list[Chunk], list[str]]:
    warnings: list[str] = []

    for page in doc.pages:
        for block in page.blocks:
            block.text = normalize_encoding(block.text)

    removed = strip_repeated_headers_footers(
        doc, min_fraction=header_footer_min_fraction, min_pages=header_footer_min_pages
    )
    if removed:
        preview = "; ".join(r[:60] for r in removed[:3])
        warnings.append(
            f"{len(removed)} ligne(s) d'en-tête/pied de page répétée(s) supprimée(s) "
            f"(ex: {preview})."
        )

    clean_ocr_artifacts(doc)

    chunks = chunk_document(doc, max_chars=max_chars, overlap_chars=overlap_chars)
    if not chunks:
        warnings.append("Aucun texte exploitable après nettoyage.")
    return chunks, warnings
