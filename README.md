# SmartTender AI — stage d’été (Inetum Tunisie)

| Dossier | Contenu |
|---|---|
| `code/` | Les versions de l’application SmartTender (voir ci-dessous) |
| `pipeline-pdf-ocr/` | Le pipeline d’extraction PDF + PaddleOCR (dépôt `pdf-Extraction-and-paddle-ocr`), version API |
| `recherche-cv-qdrant/` | La recherche de CV par similarité (dépôt `Quadrant-vector-Database`), avec son index `qdrant_db/` et `Resume.csv` |
| `datasets/resumes-pdf-kaggle/` | Le jeu de CV PDF par métier (Kaggle), extrait |
| `rapport/` | Le rapport de stage (`.docx` et `.pdf`), le journal de stage, les captures, les sources UML, les anciennes versions |
| `presentation/` | La présentation : `deck-v1`, `deck-v2`, `deck-v3` (la plus récente), la vidéo, les briefs de style, les outils |
| `ressources/` | Exemples de fiches de poste (tests du rapprochement CV), un appel d’offres exemple, le parcours HTML |
| `archives/` | Anciennes versions : pipeline v1 (avant l’API), variantes de `.env`, anciens briefs de la présentation |

## Les versions du code (`code/`)

Chaque dossier est un clone du même dépôt `LtayefAhmed/SmartTender`, à un état différent. Aucune
n’a été supprimée : chacune contient des modifications non commitées qui n’existent nulle part ailleurs.

| Dossier | Branche | Dernier commit | Modifications non commitées |
|---|---|---|---|
| `smarttender-branche-ahmed/` | `ahmed` | 3 nov. 2026 — *module 3 improvements* (la plus récente) | 4 |
| `smarttender-branche-sahar/` | `sahar` | 28 août 2026 — *Add CV job matching and proposal features* | 27 |
| `smarttender-v1/` | `main` | 4 août 2026 — première version | 17 |
| `smarttender-main-archive-inetum/` | — | instantané téléchargé (sans git) | — |

Les environnements Python (`.venv`) déplacés ne fonctionnent plus à leur nouvel emplacement :
les recréer avec `python -m venv .venv` puis `pip install -r requirements.txt` si besoin.
