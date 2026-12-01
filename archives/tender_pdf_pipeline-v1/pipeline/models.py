"""Output schema — the contract between the LLM extraction step and everything
downstream that consumes it.

Domain fields use French field names on purpose: the source documents are
French-language appels d'offres (Tunisian public procurement), and the
vocabulary in the schema matches the vocabulary in the document, which is
what the extraction prompt points the model at. Pipeline bookkeeping fields
(how the document was read, not what it says) stay in English to separate
"what the LLM extracted" from "what the pipeline observed".
"""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class Lot(BaseModel):
    """One lot (lot technique/financier) of a multi-lot tender."""

    model_config = ConfigDict(extra="forbid")

    numero: str | None = Field(default=None, description="Numéro ou identifiant du lot")
    intitule: str | None = Field(default=None, description="Intitulé / objet du lot")
    description: str | None = None
    montant_estime: str | None = Field(
        default=None, description="Montant estimé tel qu'écrit dans le document"
    )


class Contact(BaseModel):
    model_config = ConfigDict(extra="forbid")

    nom: str | None = None
    fonction: str | None = None
    email: str | None = None
    telephone: str | None = None


class CritereEvaluation(BaseModel):
    model_config = ConfigDict(extra="forbid")

    critere: str
    ponderation: str | None = Field(
        default=None, description="Pondération / poids du critère, ex: '30%' ou '30 points'"
    )


class TenderExtraction(BaseModel):
    """Structured representation of one appel d'offres.

    Every domain field is optional: the model must be free to say "not found"
    (None) rather than hallucinate a value, and a partially-readable scan
    should still produce a usable partial record instead of failing schema
    validation outright.
    """

    model_config = ConfigDict(extra="forbid")

    # --- Identification ---------------------------------------------------
    reference_appel_offres: str | None = None
    intitule: str | None = Field(default=None, description="Titre / intitulé de l'appel d'offres")
    organisme_acheteur: str | None = None
    type_procedure: str | None = Field(
        default=None, description="Ex: appel d'offres ouvert, restreint, consultation..."
    )

    # --- Dates --------------------------------------------------------------
    date_publication: str | None = None
    date_limite_remise_offres: str | None = None
    date_ouverture_plis: str | None = None

    # --- Volet financier -----------------------------------------------------
    budget_estime: str | None = None
    devise: str | None = None
    caution_provisoire: str | None = None

    # --- Objet et structure ---------------------------------------------------
    objet: str | None = Field(default=None, description="Objet du marché, résumé")
    lots: list[Lot] = Field(default_factory=list)
    cpv_codes: list[str] = Field(default_factory=list)

    # --- Modalités d'exécution -------------------------------------------------
    lieu_execution: str | None = None
    duree_marche: str | None = None
    langue_procedure: str | None = None

    # --- Soumission ------------------------------------------------------------
    adresse_soumission: str | None = None
    contacts: list[Contact] = Field(default_factory=list)

    # --- Évaluation et conformité -----------------------------------------------
    criteres_evaluation: list[CritereEvaluation] = Field(default_factory=list)
    documents_requis: list[str] = Field(default_factory=list)
    conditions_participation: list[str] = Field(default_factory=list)

    # --- Pipeline metadata (filled by the orchestrator, not the LLM) ------------
    source_file: str = ""
    nb_pages: int = 0
    pages_ocr: list[int] = Field(default_factory=list)
    methode_extraction: Literal["digital", "ocr", "mixed", "none"] = "none"
    chunks_utilises: int = 0
    chunks_disponibles: int = 0
    contexte_tronque: bool = False
    avertissements: list[str] = Field(default_factory=list)
    extrait_le: str = ""


#: Fields the LLM is allowed to fill. Kept separate from the metadata fields
#: above so the JSON schema handed to the model never invites it to guess at
#: pipeline bookkeeping (page counts, OCR flags) it has no way to know.
LLM_SCHEMA = TenderExtraction.model_json_schema(
    ref_template="#/$defs/{model}",
)
_META_FIELDS = {
    "source_file",
    "nb_pages",
    "pages_ocr",
    "methode_extraction",
    "chunks_utilises",
    "chunks_disponibles",
    "contexte_tronque",
    "avertissements",
    "extrait_le",
}


def llm_facing_schema() -> dict:
    """The JSON schema handed to the model: domain fields only."""
    schema = dict(LLM_SCHEMA)
    schema["properties"] = {
        k: v for k, v in schema["properties"].items() if k not in _META_FIELDS
    }
    schema["required"] = [f for f in schema.get("required", []) if f not in _META_FIELDS]
    return schema


#: Domain field names the LLM is trusted to populate. Used to filter a raw
#: model response before it is merged into a TenderExtraction, so a model
#: that hallucinates an extra key degrades to "key ignored" rather than a
#: hard validation failure (TenderExtraction forbids extra keys).
DOMAIN_FIELDS = set(TenderExtraction.model_fields.keys()) - _META_FIELDS
