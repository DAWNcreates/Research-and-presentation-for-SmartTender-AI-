"""Tender PDF extraction pipeline.

PDF -> OpenCV -> PaddleOCR -> PP-Structure -> NETTOYAGE (clean + chunk) -> Mistral (Ollama) -> Pydantic JSON
"""

__version__ = "0.1.0"
