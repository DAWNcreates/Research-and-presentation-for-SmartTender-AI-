"""CLI entrypoint — process every PDF in a folder (or a single file) through
the full pipeline and write one JSON per document.

Usage:
    python run.py                                    # data/input_pdfs -> data/output
    python run.py --input path/to/file.pdf
    python run.py --input path/to/dir --output out/ --limit 5
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from pipeline.config import get_settings
from pipeline.pipeline import TenderPipeline


def _iter_pdfs(input_path: Path) -> list[Path]:
    if input_path.is_file():
        return [input_path]
    if not input_path.exists():
        return []
    return sorted(input_path.glob("*.pdf"))


def main() -> int:
    parser = argparse.ArgumentParser(description="Extraction structurée d'appels d'offres PDF.")
    parser.add_argument(
        "--input", default=None, help="Fichier PDF ou dossier (défaut: data/input_pdfs)"
    )
    parser.add_argument(
        "--output", default=None, help="Dossier de sortie JSON (défaut: data/output)"
    )
    parser.add_argument("--limit", type=int, default=None, help="Ne traiter que les N premiers PDFs")
    args = parser.parse_args()

    settings = get_settings()
    input_path = Path(args.input or settings.input_dir)
    output_dir = Path(args.output or settings.output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)

    pdfs = _iter_pdfs(input_path)
    if args.limit:
        pdfs = pdfs[: args.limit]

    if not pdfs:
        print(f"Aucun PDF trouvé dans '{input_path}'. Déposez des fichiers .pdf puis relancez.")
        return 1

    print(f"{len(pdfs)} PDF(s) à traiter depuis '{input_path}'\n")
    tender_pipeline = TenderPipeline(settings)

    ok = failed = ocr_docs = truncated_docs = 0
    for i, pdf_path in enumerate(pdfs, start=1):
        print(f"[{i}/{len(pdfs)}] {pdf_path.name} ...", end=" ", flush=True)
        try:
            extraction = tender_pipeline.process_file(pdf_path)
        except Exception as exc:  # noqa: BLE001 — one bad PDF must not kill the batch
            print(f"ECHEC ({exc})")
            failed += 1
            continue

        out_file = output_dir / f"{pdf_path.stem}.json"
        out_file.write_text(
            json.dumps(extraction.model_dump(), ensure_ascii=False, indent=2), encoding="utf-8"
        )
        ok += 1
        ocr_docs += bool(extraction.pages_ocr)
        truncated_docs += extraction.contexte_tronque
        print(
            f"OK -> {out_file.name} (methode={extraction.methode_extraction}, "
            f"{len(extraction.pages_ocr)} page(s) OCR, "
            f"{extraction.chunks_utilises}/{extraction.chunks_disponibles} chunk(s))"
        )

    print("\n--- Resume ---")
    print(f"Traites avec succes : {ok}/{len(pdfs)}")
    print(f"Echecs              : {failed}")
    print(f"Documents avec OCR  : {ocr_docs}")
    print(f"Documents tronques  : {truncated_docs}")
    return 0 if failed == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
