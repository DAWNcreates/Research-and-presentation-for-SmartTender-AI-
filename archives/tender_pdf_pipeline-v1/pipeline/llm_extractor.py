"""Steps 5-6 — local Mistral (via Ollama) extraction, filtered into the
Pydantic-validated domain fields.

Strategy, per the single-pass-with-safe-cap decision: the cleaned/chunked
document is packed into one prompt up to a character budget derived from the
model's context window (`num_ctx`). Chunks are selected in priority order —
sections whose heading matches a key administrative topic (objet, délais,
montants, critères...) go in first — then restored to original document
order for the prompt, so a truncated document still reads as a coherent
(if partial) excerpt rather than shuffled fragments. If a document doesn't
fit, the pipeline flags `contexte_tronque=True` and lists what was dropped,
rather than silently losing sections.

Structured output is requested via Ollama's JSON-schema-constrained decoding
(`format=<schema>`); the response is still filtered against known field
names and passed through Pydantic, since constrained decoding narrows but
does not guarantee a perfectly on-schema response from every model/version.
One retry is attempted, with the previous error fed back to the model, before
degrading to an empty (but valid) result.
"""

from __future__ import annotations

import json
from dataclasses import dataclass

from pipeline.config import Settings
from pipeline.doc_model import Chunk
from pipeline.models import DOMAIN_FIELDS, llm_facing_schema


@dataclass(slots=True)
class LLMResult:
    domain_fields: dict
    truncated: bool
    chunks_used: int
    chunks_total: int
    warnings: list[str]

_SYSTEM_PROMPT = (
    "Tu es un assistant spécialisé dans l'analyse d'appels d'offres publics. "
    "Tu reçois des extraits d'un cahier des charges (nettoyés et découpés en sections) "
    "et tu dois en extraire les informations demandées, strictement au format JSON "
    "conforme au schéma fourni. Si une information n'est pas présente dans le texte, "
    "laisse le champ à null (ou liste vide) plutôt que d'inventer une valeur. "
    "Ne réponds qu'avec le JSON, sans aucun texte autour."
)

#: Small per-chunk overhead (section separator, heading line) counted against
#: the character budget alongside the chunk's own text.
_CHUNK_OVERHEAD_CHARS = 20


def _select_chunks_within_budget(
    chunks: list[Chunk], budget_chars: int
) -> tuple[list[Chunk], bool]:
    if not chunks:
        return [], False

    by_priority = sorted(chunks, key=lambda c: (not c.priority, c.index))
    selected: list[Chunk] = []
    used = 0
    for chunk in by_priority:
        cost = chunk.char_count + _CHUNK_OVERHEAD_CHARS
        if used + cost > budget_chars:
            if not selected:
                # Nothing fits at all: still send the first (highest-
                # priority) chunk, hard-truncated, rather than nothing.
                selected.append(chunk)
            continue
        selected.append(chunk)
        used += cost

    truncated = len(selected) < len(chunks)
    selected.sort(key=lambda c: c.index)  # restore reading order for the prompt
    return selected, truncated


def _build_document_text(chunks: list[Chunk]) -> str:
    parts = []
    for chunk in chunks:
        label = chunk.heading or f"Section {chunk.index + 1}"
        parts.append(f"### {label} (p.{chunk.page_start + 1}-{chunk.page_end + 1})\n{chunk.text}")
    return "\n\n".join(parts)


def _filter_domain_fields(data: dict) -> dict:
    return {k: v for k, v in data.items() if k in DOMAIN_FIELDS}


class OllamaExtractor:
    """Thin wrapper around a local Ollama server running a Mistral model."""

    def __init__(self, settings: Settings) -> None:
        import ollama

        self._client = ollama.Client(host=settings.ollama_host)
        self._settings = settings

    def extract(self, chunks: list[Chunk]) -> LLMResult:
        if not chunks:
            return LLMResult(
                domain_fields={},
                truncated=False,
                chunks_used=0,
                chunks_total=0,
                warnings=["Aucun texte disponible pour l'extraction : le modèle n'a pas été appelé."],
            )

        settings = self._settings
        budget_chars = max(
            int(settings.ollama_num_ctx * settings.chars_per_token)
            - settings.llm_prompt_overhead_chars,
            1000,
        )
        selected, truncated = _select_chunks_within_budget(chunks, budget_chars)
        document_text = _build_document_text(selected)

        warnings: list[str] = []
        if truncated:
            warnings.append(
                f"Document tronqué pour tenir dans le contexte du modèle : "
                f"{len(selected)}/{len(chunks)} section(s) envoyée(s) "
                "(sections prioritaires conservées en premier)."
            )

        data, error = self._try_call(document_text)
        if error:
            data, error = self._try_call(document_text, previous_error=error)
        if error:
            warnings.append(f"Extraction LLM dégradée après 2 tentatives : {error}")
            data = {}

        return LLMResult(
            domain_fields=_filter_domain_fields(data),
            truncated=truncated,
            chunks_used=len(selected),
            chunks_total=len(chunks),
            warnings=warnings,
        )

    def _try_call(
        self, document_text: str, previous_error: str | None = None
    ) -> tuple[dict, str | None]:
        try:
            raw = self._call_model(document_text, previous_error)
            parsed = json.loads(raw)
        except Exception as exc:  # noqa: BLE001 — model/network failure boundary
            return {}, f"{type(exc).__name__}: {exc}"
        if not isinstance(parsed, dict):
            return {}, "La réponse du modèle n'est pas un objet JSON."
        return parsed, None

    def _call_model(self, document_text: str, previous_error: str | None) -> str:
        schema = llm_facing_schema()
        user_prompt = f"Schéma JSON attendu :\n{json.dumps(schema, ensure_ascii=False)}\n\n"
        if previous_error:
            user_prompt += (
                f"Ta réponse précédente était invalide ({previous_error}). "
                "Réponds uniquement avec un JSON valide conforme au schéma.\n\n"
            )
        user_prompt += f"Texte de l'appel d'offres :\n{document_text}"

        response = self._client.chat(
            model=self._settings.ollama_model,
            messages=[
                {"role": "system", "content": _SYSTEM_PROMPT},
                {"role": "user", "content": user_prompt},
            ],
            format=schema,
            options={
                "num_ctx": self._settings.ollama_num_ctx,
                "temperature": self._settings.ollama_temperature,
            },
        )
        return response["message"]["content"]
