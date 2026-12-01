"""Central configuration, loaded from environment variables / .env.

Every tunable in the pipeline lives here so the rest of the code never reads
os.environ directly. Defaults are safe for a first local run.
"""

from __future__ import annotations

import os
from dataclasses import dataclass, field

from dotenv import load_dotenv

load_dotenv()


def _env_str(name: str, default: str) -> str:
    return os.environ.get(name, default)


def _env_int(name: str, default: int) -> int:
    raw = os.environ.get(name)
    return int(raw) if raw else default


def _env_float(name: str, default: float) -> float:
    raw = os.environ.get(name)
    return float(raw) if raw else default


@dataclass(slots=True)
class Settings:
    # --- OCR / layout ---------------------------------------------------
    ocr_lang: str = field(default_factory=lambda: _env_str("OCR_LANG", "fr"))
    render_dpi: int = field(default_factory=lambda: _env_int("RENDER_DPI", 300))
    #: A page whose native text layer has fewer characters than this is
    #: treated as scanned and routed through OpenCV -> OCR instead.
    min_chars_digital_page: int = field(
        default_factory=lambda: _env_int("MIN_CHARS_DIGITAL_PAGE", 40)
    )
    max_pages: int = field(default_factory=lambda: _env_int("MAX_PAGES", 300))
    use_gpu_ocr: bool = field(
        default_factory=lambda: _env_str("OCR_USE_GPU", "false").lower() == "true"
    )

    # --- Cleaning / chunking ---------------------------------------------
    chunk_max_chars: int = field(default_factory=lambda: _env_int("CHUNK_MAX_CHARS", 3500))
    chunk_overlap_chars: int = field(
        default_factory=lambda: _env_int("CHUNK_OVERLAP_CHARS", 200)
    )
    #: A line repeated on at least this fraction of pages (top/bottom margin
    #: only) is considered a running header/footer and stripped everywhere.
    header_footer_min_page_fraction: float = field(
        default_factory=lambda: _env_float("HEADER_FOOTER_MIN_PAGE_FRACTION", 0.6)
    )
    header_footer_min_pages: int = field(
        default_factory=lambda: _env_int("HEADER_FOOTER_MIN_PAGES", 3)
    )

    # --- LLM extraction (local Mistral via Ollama) -----------------------
    ollama_host: str = field(
        default_factory=lambda: _env_str("OLLAMA_HOST", "http://localhost:11434")
    )
    ollama_model: str = field(default_factory=lambda: _env_str("OLLAMA_MODEL", "mistral"))
    ollama_num_ctx: int = field(default_factory=lambda: _env_int("OLLAMA_NUM_CTX", 8192))
    ollama_temperature: float = field(
        default_factory=lambda: _env_float("OLLAMA_TEMPERATURE", 0.0)
    )
    #: Characters reserved out of the context window for the system prompt,
    #: the JSON schema and the model's own output. The remainder is the
    #: budget available for document text.
    llm_prompt_overhead_chars: int = field(
        default_factory=lambda: _env_int("LLM_PROMPT_OVERHEAD_CHARS", 3000)
    )
    #: Rough chars-per-token used to size the text budget. French legal
    #: prose runs close to 4 chars/token for Mistral's tokenizer; kept
    #: configurable rather than pulled in as a tokenizer dependency.
    chars_per_token: float = field(default_factory=lambda: _env_float("CHARS_PER_TOKEN", 3.5))

    # --- I/O ---------------------------------------------------------------
    input_dir: str = field(default_factory=lambda: _env_str("INPUT_DIR", "data/input_pdfs"))
    output_dir: str = field(default_factory=lambda: _env_str("OUTPUT_DIR", "data/output"))


def get_settings() -> Settings:
    return Settings()
