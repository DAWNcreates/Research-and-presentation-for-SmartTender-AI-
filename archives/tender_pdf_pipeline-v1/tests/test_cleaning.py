"""Unit tests for NETTOYAGE (pipeline/cleaning.py).

Deliberately independent of PaddleOCR/Ollama/pdfplumber: these build
DocumentContent objects by hand, so `pytest` runs in under a second with
only pydantic/ftfy installed — no model weights, no GPU, no running Ollama
server required.
"""

from __future__ import annotations

from pipeline.cleaning import (
    chunk_document,
    clean_ocr_artifacts,
    normalize_encoding,
    strip_repeated_headers_footers,
)
from pipeline.doc_model import DocumentContent, PageContent, TextBlock


def _block(text: str, *, kind: str = "paragraph", page: int = 0, y: float = 0.5, order: int = 0) -> TextBlock:
    return TextBlock(text=text, kind=kind, page=page, y=y, order=order)


# ---------------------------------------------------------------------------
# Encodage
# ---------------------------------------------------------------------------


def test_normalize_encoding_fixes_ligatures_and_dashes():
    raw = "L’ofﬁce ﬁnance le proﬁl — délai de réponse"
    cleaned = normalize_encoding(raw)
    assert "ﬁ" not in cleaned
    assert "’" not in cleaned
    assert "—" not in cleaned
    assert "office" in cleaned.lower()


def test_normalize_encoding_strips_control_chars():
    raw = "Texte\x0cavec\x00artefact"
    cleaned = normalize_encoding(raw)
    assert "\x0c" not in cleaned
    assert "\x00" not in cleaned


# ---------------------------------------------------------------------------
# En-têtes / pieds de page répétés
# ---------------------------------------------------------------------------


def test_strip_repeated_headers_footers_removes_running_header():
    pages = []
    for i in range(5):
        blocks = [
            _block("CAHIER DES CHARGES - APPEL D'OFFRES N°12/2026", kind="paragraph", page=i, y=0.02),
            _block(f"Page {i + 1}/5", kind="paragraph", page=i, y=0.97),
            _block(f"Contenu spécifique de la page {i}", kind="paragraph", page=i, y=0.5),
        ]
        pages.append(PageContent(index=i, is_scanned=False, blocks=blocks))
    doc = DocumentContent(pages=pages)

    removed = strip_repeated_headers_footers(doc, min_fraction=0.6, min_pages=3)

    assert removed  # something was detected as repeated
    for page in doc.pages:
        texts = [b.text for b in page.blocks]
        assert not any("CAHIER DES CHARGES" in t for t in texts)
        assert not any(t.startswith("Page ") for t in texts)
        assert any("Contenu spécifique" in t for t in texts)


def test_strip_repeated_headers_footers_keeps_unique_body_text():
    pages = []
    for i in range(4):
        blocks = [_block(f"Paragraphe unique numéro {i}", page=i, y=0.5)]
        pages.append(PageContent(index=i, is_scanned=False, blocks=blocks))
    doc = DocumentContent(pages=pages)

    removed = strip_repeated_headers_footers(doc, min_fraction=0.6, min_pages=3)

    assert removed == []
    assert sum(len(p.blocks) for p in doc.pages) == 4


def test_strip_repeated_headers_footers_skips_small_documents():
    pages = [
        PageContent(index=0, is_scanned=False, blocks=[_block("En-tête répété", y=0.02)]),
        PageContent(index=1, is_scanned=False, blocks=[_block("En-tête répété", y=0.02)]),
    ]
    doc = DocumentContent(pages=pages)

    removed = strip_repeated_headers_footers(doc, min_fraction=0.6, min_pages=3)

    assert removed == []  # below header_footer_min_pages: too little evidence to act on


# ---------------------------------------------------------------------------
# Artefacts OCR
# ---------------------------------------------------------------------------


def test_clean_ocr_artifacts_rejoins_hyphenated_word():
    blocks = [_block("Le présent développe-", order=0), _block("ment concerne le lot 3.", order=1)]
    doc = DocumentContent(pages=[PageContent(index=0, is_scanned=True, blocks=blocks)])

    clean_ocr_artifacts(doc)

    joined = " ".join(b.text for b in doc.pages[0].blocks)
    assert "développement" in joined


def test_clean_ocr_artifacts_drops_noise_lines():
    blocks = [
        _block("Texte normal et exploitable", order=0),
        _block("¬", order=1),
        _block("..", order=2),
    ]
    doc = DocumentContent(pages=[PageContent(index=0, is_scanned=True, blocks=blocks)])

    clean_ocr_artifacts(doc)

    texts = [b.text for b in doc.pages[0].blocks]
    assert texts == ["Texte normal et exploitable"]


def test_clean_ocr_artifacts_collapses_whitespace():
    blocks = [_block("Trop    d'espaces     ici", order=0)]
    doc = DocumentContent(pages=[PageContent(index=0, is_scanned=True, blocks=blocks)])

    clean_ocr_artifacts(doc)

    assert doc.pages[0].blocks[0].text == "Trop d'espaces ici"


# ---------------------------------------------------------------------------
# Découpage en sections logiques
# ---------------------------------------------------------------------------


def test_chunk_document_splits_on_headings():
    blocks = [
        _block("ARTICLE 1 - OBJET DU MARCHE", kind="heading", order=0),
        _block("Le présent marché a pour objet la fourniture de matériel informatique.", order=1),
        _block("ARTICLE 2 - DELAI DE LIVRAISON", kind="heading", order=2),
        _block("Le délai de livraison est fixé à 30 jours.", order=3),
    ]
    doc = DocumentContent(pages=[PageContent(index=0, is_scanned=False, blocks=blocks)])

    chunks = chunk_document(doc, max_chars=3500, overlap_chars=100)

    assert len(chunks) == 2
    assert chunks[0].heading == "ARTICLE 1 - OBJET DU MARCHE"
    assert chunks[1].heading == "ARTICLE 2 - DELAI DE LIVRAISON"
    assert chunks[0].priority is True  # "objet" is a priority keyword
    assert chunks[1].priority is True  # "delai" is a priority keyword


def test_chunk_document_falls_back_to_sliding_window_without_headings():
    long_paragraph = "Ceci est une phrase de test répétée. " * 400  # no heading anywhere
    blocks = [_block(long_paragraph, kind="paragraph", order=0)]
    doc = DocumentContent(pages=[PageContent(index=0, is_scanned=True, blocks=blocks)])

    chunks = chunk_document(doc, max_chars=500, overlap_chars=50)

    assert len(chunks) > 1
    assert all(len(c.text) <= 600 for c in chunks)  # window size + small overlap slack


def test_chunk_document_empty_document_returns_no_chunks():
    doc = DocumentContent(pages=[])
    assert chunk_document(doc, max_chars=1000, overlap_chars=100) == []
