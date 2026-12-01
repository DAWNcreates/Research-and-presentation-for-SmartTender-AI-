"""End-to-end smoke test against a real PDF and a real local Ollama server.

Skipped automatically unless both are available, so `pytest` (no args) stays
fast and dependency-light for everyday use. To actually run this:

    1. Drop at least one .pdf into data/input_pdfs/
    2. `ollama serve` running locally with the configured model pulled
    3. pytest -m integration -v
"""

from __future__ import annotations

from pathlib import Path

import pytest

from pipeline.config import get_settings

DATA_DIR = Path(__file__).resolve().parent.parent / "data" / "input_pdfs"


def _sample_pdf() -> Path | None:
    if not DATA_DIR.exists():
        return None
    pdfs = sorted(DATA_DIR.glob("*.pdf"))
    return pdfs[0] if pdfs else None


def _ollama_reachable(host: str) -> bool:
    try:
        import ollama

        ollama.Client(host=host).list()
        return True
    except Exception:
        return False


@pytest.mark.integration
def test_full_pipeline_on_sample_pdf():
    sample = _sample_pdf()
    if sample is None:
        pytest.skip("Aucun PDF dans data/input_pdfs/ — ajoutez-en un pour exécuter ce test.")

    settings = get_settings()
    if not _ollama_reachable(settings.ollama_host):
        pytest.skip(f"Ollama injoignable sur {settings.ollama_host} — lancez `ollama serve`.")

    from pipeline.pipeline import TenderPipeline

    result = TenderPipeline(settings).process_file(sample)

    assert result.source_file == sample.name
    assert result.nb_pages > 0
    assert result.methode_extraction in {"digital", "ocr", "mixed"}
