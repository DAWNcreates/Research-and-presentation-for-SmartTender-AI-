# Tender PDF Extraction Pipeline

Turns a tender PDF (appel d'offres) — digital, scanned, or hybrid — into a
validated, structured JSON record. Standalone module, meant to be dropped
into a bigger ingestion pipeline once it's proven out locally.

```
PDF
 │
 ▼
[classify per page: digital vs scanned]───────────────┐
 │digital                                              │scanned
 ▼                                                      ▼
pdfplumber                                        OpenCV (deskew, denoise,
(words+size → headings,                            contrast — no hard
 ruled tables)                                       binarisation)
 │                                                      │
 │                                                       ▼
 │                                                 PaddleOCR (text + bbox)
 │                                                      │
 │                                          ┌───────────┴───────────┐
 │                                    plain text              table / multi-column
 │                                    (fast path)              (OpenCV heuristic)
 │                                          │                       ▼
 │                                          │                 PP-Structure
 │                                          │              (layout + table HTML)
 │                                          └───────────┬───────────┘
 └──────────────────────────────┬──────────────────────┘
                                 ▼
                     DocumentContent (unified blocks)
                                 ▼
                  NETTOYAGE — normalisation & découpage
          (encodage → en-têtes/pieds → artefacts OCR → chunking)
                                 ▼
                      Mistral, local via Ollama
                (JSON-schema-constrained decoding)
                                 ▼
                    Pydantic validation → JSON
```

## Why this shape (the complexity decisions)

- **Per-page routing, not per-document.** Tender PDFs are routinely hybrid —
  a digital cover page + cahier des charges, then a scanned, stamped annex.
  `pdf_analyzer.classify_pages` decides *per page*. A digital page never
  touches OpenCV, PaddleOCR or PP-Structure — it goes through `pdfplumber`
  only. That's the single biggest cost saving in the pipeline: OCR-ing a
  100-page digital tender end to end would be minutes of GPU/CPU time for
  zero accuracy gain over its own text layer.

- **Adaptive PP-Structure.** PP-Structure (layout + table recovery) is
  several times more expensive than plain PaddleOCR text detection. It's
  only invoked when a cheap OpenCV heuristic (`preprocessing.detect_layout_hint`
  — ruling-line density + column-gutter detection, both O(pixels)) flags a
  scanned page as carrying a table grid or multi-column layout. A plain
  scanned paragraph page stops at PaddleOCR.

- **No hard binarisation before PaddleOCR.** Unlike a Tesseract pipeline,
  PaddleOCR's neural detector/recogniser are trained on natural, anti-
  aliased scans; a black/white threshold measurably *hurts* its accuracy.
  `preprocessing.py` deskews, denoises and contrast-enhances, and stops there.

- **One unified intermediate representation.** Both routes (digital /
  scanned) converge on `DocumentContent` — a list of pages, each a list of
  `TextBlock(text, kind, page, y, order)` — before NETTOYAGE ever runs.
  Cleaning, header/footer stripping and chunking are written once and behave
  identically regardless of which route produced the text.

- **NETTOYAGE is four linear passes.** Encoding, header/footer removal, OCR
  artifact cleanup and chunking are each a single O(blocks) or O(chars) scan
  — no pairwise page comparisons, no re-parsing. For a document with *B*
  blocks and *C* characters, cleaning runs in O(B + C) regardless of page
  count. See `pipeline/cleaning.py` for the reasoning behind each pass.

- **Single-pass LLM extraction with a safe cap, not map-reduce.** The cleaned
  document is chunked into logical sections (heading-aware, with a sliding-
  window fallback for unstructured OCR text). Chunks are packed into one
  Mistral call up to a character budget derived from `OLLAMA_NUM_CTX`,
  **priority chunks first** — sections whose heading matches a key
  administrative topic (objet, délais, montants, critères...) — so a
  document that has to be truncated still keeps what the schema is most
  likely to need. Truncation is never silent: `contexte_tronque=True` and
  `avertissements` record exactly what happened.

- **Model singletons.** `OCREngine` and `StructureEngine` load their PaddleOCR
  weights once per process (a multi-second cost) and are reused across every
  page of every PDF in a batch run — see `ocr_engine.py`.

- **Degrade, don't crash.** A single unreadable PDF, a page that fails OCR,
  an LLM response that doesn't validate — each of these produces a partial
  result with a warning, never an unhandled exception that kills the batch.

## Project layout

```
tender_pdf_pipeline/
├── pipeline/
│   ├── config.py             # all tunables, env-driven
│   ├── models.py              # Pydantic output schema (TenderExtraction)
│   ├── doc_model.py           # shared intermediate representation
│   ├── pdf_analyzer.py        # Step 0: digital vs scanned, page rendering
│   ├── preprocessing.py       # Step 1: OpenCV (deskew/denoise/contrast + layout hint)
│   ├── ocr_engine.py          # Step 2: PaddleOCR
│   ├── structure_engine.py    # Step 3: PP-Structure (adaptive)
│   ├── digital_structure.py   # digital-page counterpart to steps 2-3 (pdfplumber)
│   ├── cleaning.py            # NETTOYAGE: normalisation & découpage
│   ├── llm_extractor.py       # Steps 5-6: Ollama/Mistral + schema filtering
│   └── pipeline.py            # orchestrator (TenderPipeline)
├── run.py                     # CLI entrypoint
├── data/
│   ├── input_pdfs/            # <-- put your test PDFs here
│   └── output/                # one JSON per PDF lands here
├── tests/
│   ├── test_cleaning.py       # unit tests, no heavy deps needed
│   └── test_pipeline_smoke.py # full pipeline, skipped unless PDF + Ollama available
├── requirements.txt
├── .env.example
└── pytest.ini
```

## Requirements

- **Python 3.10+**
- **[Ollama](https://ollama.com)** installed and running locally (`ollama serve`),
  with a Mistral model pulled: `ollama pull mistral`
  (Ollama itself is a standalone application, not a pip package.)
- On Windows, PaddlePaddle may need the
  [Visual C++ Redistributable](https://aka.ms/vs/17/release/vc_redist.x64.exe)
  if you hit a DLL load error on first import.
- PaddleOCR downloads its detection/recognition/classification model weights
  the first time it runs (~a few hundred MB) — needs internet once, then
  works fully offline.

### GPU (optional)

The default install is CPU-only and works fine for local testing. For GPU:

```
pip uninstall paddlepaddle
pip install paddlepaddle-gpu   # match the CUDA build to your driver, see
                                # https://www.paddlepaddle.org.cn/en/install/quick
```

Then set `OCR_USE_GPU=true` in `.env`.

## Setup

```powershell
# From tender_pdf_pipeline/
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt

copy .env.example .env
# edit .env if you want a different Ollama model / OCR language / etc.

ollama pull mistral
```

## Running it

```powershell
# 1. Drop your test PDFs into data/input_pdfs/
# 2. Make sure `ollama serve` is running (it usually runs as a background service after install)

python run.py
```

Output: one `<filename>.json` per PDF in `data/output/`, matching the
`TenderExtraction` schema in `pipeline/models.py` — reference, intitulé,
organisme acheteur, dates, budget, lots, critères d'évaluation, documents
requis, contacts, plus pipeline metadata (`methode_extraction`, `pages_ocr`,
`chunks_utilises`, `contexte_tronque`, `avertissements`).

Useful flags:

```powershell
python run.py --input path\to\one_file.pdf          # single file
python run.py --input path\to\dir --output out\      # custom dirs
python run.py --limit 3                              # smoke-test on the first 3
```

## Tests

```powershell
pytest                    # fast, unit-level: cleaning/chunking logic only
pytest -m integration -v  # full pipeline against a real PDF + running Ollama
```

## Using it as a module

```python
from pipeline.config import get_settings
from pipeline.pipeline import TenderPipeline

# Construct once per batch — this is what makes model loading happen once.
tender_pipeline = TenderPipeline(get_settings())

extraction = tender_pipeline.process_file("path/to/tender.pdf")
# or: tender_pipeline.process_bytes(pdf_bytes, source_name="tender.pdf")

data = extraction.model_dump()  # plain dict, ready to hand off downstream
```

## Tuning notes

- `MIN_CHARS_DIGITAL_PAGE` (default 40): a page whose native text layer has
  fewer characters than this is treated as scanned. Lower it if thin digital
  pages (e.g. a title page with just a heading) are wrongly routed to OCR.
- `CHUNK_MAX_CHARS` / `CHUNK_OVERLAP_CHARS`: section size fed to the LLM.
  Larger chunks mean fewer, more contextual sections; smaller chunks mean
  finer-grained priority selection when a document must be truncated.
- `OLLAMA_NUM_CTX` / `CHARS_PER_TOKEN`: raise `OLLAMA_NUM_CTX` (and pull a
  Mistral variant with a larger context, e.g. `mistral-nemo`) if you're
  seeing `contexte_tronque=True` often on large multi-lot tenders.
- `OCR_LANG`: set to `ar` for Arabic-language tenders — PaddleOCR ships a
  dedicated Arabic model.
