# Style brief: SmartTender AI defense deck

Status: confirmed by Sahar on 3 November 2026.

## Context

| | |
|---|---|
| Audience | Academic jury of engineering school teachers (ENICarthage). They grade method, technical depth and results, and hold the 7 October report. |
| Presenter | Sahar Jleli, alone. The title slide credits Farah Jamoussi, Ahmed Ltayef and Sahar Jleli, supervised by Skander Kechiche and Hanen Chakroun. |
| Duration | 10 minutes: 16 slides, 9:30 planned, 0:30 spare for opening pipeline nodes. |
| Format | Animated HTML deck, 16:9, 1920x1080 canvas scaled to fit, fully offline, with a `deck.pdf` backup. |
| Language | English. App screens stay in French, as the product is. |
| Branding | Inetum and ENICarthage logos on the title slide and in every footer, with the University of Carthage logo on the title slide. |

## Which source wins

| Topic | Source |
|---|---|
| AI models, RAG, guards, agent | Current code and overview (commit `41e38ac`), with no "since the report" flags |
| Sprints and dates | The report's sprint tables |
| Measured results | The report's table 4.4, plus the overview's test run (854 tests, 851 passing, 65% coverage) |
| Calibration wording | The report: off-topic 0.193 vs faithful compression 0.257 is the 0.064 gap. The overview's wording mislabels it. |

## Colour tokens

Sampled from Inetum's official artwork. Every text pair is checked to at least 4.5:1 by a script.

**Light slides (most of the deck)**

| Token | Hex | Use |
|---|---|---|
| `--bg` | `#F6F8FA` | Slide background |
| `--surface` | `#FFFFFF` | Cards and pop-ups |
| `--line` | `#DDE3EC` | Hairlines |
| `--text` | `#19294B` | Text, Inetum navy |
| `--muted` | `#4A5875` | Secondary text |
| `--primary` | `#00AA9B` | Inetum teal: fills and blocks, never small text |
| `--primary-ink` | `#007D72` | Teal text on light |
| `--deep` | `#005476` | Inetum deep blue: rule-based blocks |
| `--coral` / `--coral-ink` | `#FD4640` / `#C8341F` | Human decisions |
| `--llm` / `--llm-ink` | `#F5B83D` / `#9A6400` | Hosted LLM, optional and guarded |
| `--success` / `--warning` | `#0F7B52` / `#A85B00` | Results slide only |

**AI chapter (Inetum navy)**

| Token | Hex | Use |
|---|---|---|
| `--bg` | `#19294B` | Slide background |
| `--surface` | `#22355E` | Cards |
| `--line` | `#3A4C75` | Hairlines |
| `--text` / `--muted` | `#F2F5F9` / `#A9B6CC` | Text |
| `--primary` | `#2FD9C7` | Teal tint, for text and lines on navy |
| `--llm` | `#F5B83D` | Hosted LLM |
| `--coral` | `#FF7A6E` | Human decisions |

## Typography

Bundled locally as woff2.

| Role | Face | Size at 1920x1080 |
|---|---|---|
| Cover title (one exception) | Poppins 700 | 132px |
| Slide title | Poppins 600 | 52 to 60px |
| Body | Nunito 400/600 | 24px or more |
| Diagram labels | Nunito 600 | 18px or more |
| Code, model names, numbers | JetBrains Mono | 18px or more |
| Footer | Nunito | 16px |

## Grid

Margins 96px left and right, 72px top. A 64px footer band holds the logos, a progress rail and "6 / 16". 12 columns with 24px gutters, on an 8px spacing unit.

## Content rules

- Each title is a full sentence stating the takeaway.
- At most 3 or 4 one-line bullets on a slide. Detail lives in diagrams, tables and pop-ups.
- Every number traces to a source above. Nothing is invented, and no metric the project doesn't have appears.
- No emojis, no stock photos, no long bullet lists.

## Diagram conventions

- **Isometric blocks:** 30 degree projection, one block height, one shadow, rounded corners, everywhere they appear (tech architecture, pipeline nodes).
- **Pipeline layout:** isometric blocks on a readable left-to-right layout, with upright labels, so 23 nodes stay legible.
- **UML:** flat, in standard notation, because the jury grades the notation. Palette and type match the deck.
- **Node types use colour and shape, never colour alone:**

| Type | Look |
|---|---|
| Rule-based | Deep blue block |
| Local model | Teal block with a model marker |
| Hosted LLM, optional | Amber block with a dashed outline |
| Human decision | Coral block with a gate marker |

- Icons: Lucide, bundled locally.

## Screenshots

Real screens from the jury's report, cropped for legibility. The running app's database holds one tender and no CVs, so fresh captures would show empty states. They appear only inside pipeline pop-ups, in a clean browser frame with a soft shadow and at most 3 numbered callouts. The one report screen showing a person's name (image45) is not used.

## Charts

Follow the dataviz skill: palette colours, direct labels, no chart junk.

## Motion

One idea per slide, and each must explain something. Entrances 300 to 600ms with ease-out, staggers 80 to 150ms. No bounces, spins or flying text. Titles, logos and the footer don't animate.

Three signature ideas tie the deck together:

1. **One tender travels through the talk.** The small teal square from Inetum's logo is the data packet in every pipeline, and the footer's progress rail.
2. **The pipeline camera.** On the hero slide, each click moves the camera to the next module, then pulls back to reveal the whole flow, including the loop from approved documents back to the style memory.
3. **The drop into the AI chapter.** A grid of Inetum's squares flips the slide to navy on the way in, and back to light on the way out. Used exactly twice.

**Controls:** right arrow, Space or a click on empty space advances. Left arrow goes back. `F` toggles fullscreen, `Home` and `End` jump, and a slide number followed by `Enter` jumps to that slide. Clicking a pipeline node opens its pop-up without advancing, arrow keys walk to the neighbouring step while it is open, and `Esc` closes it. `Q` opens the five backup slides, and `Esc` returns to the close.

**Fallbacks:** `prefers-reduced-motion` shows final states. The PDF shows every slide in its final state, plus appendix pages holding the pop-up content.

## Slide plan

| # | Slide | Takeaway | Time |
|---|---|---|---|
| 1 | Title | From a detected tender to a validated response file | 0:15 |
| 2 | Inetum and Inetum Tunisie | Public tenders are a main sales channel for Inetum Tunisie | 0:30 |
| 3 | The need | Four manual steps, and one missed deadline loses the bid | 0:35 |
| 4 | UML: use cases | Six actors, and a person validates what the machine produces | 0:25 |
| 5 | UML: sequence, adapted CV | The LLM rewords, guards check, a person approves | 0:35 |
| 6 | Scrum | A Design Sprint and four two-week sprints, following the report | 0:25 |
| 7 | **Full pipeline (interactive)** | Three modules, one flow, 23 steps that each open | **1:50** |
| 8 | Technical choices | Isometric architecture: each block with its choice and the rejected alternative | 0:30 |
| 9 | AI map (navy begins) | Five engines with narrow jobs, and the rest is deliberately rule-based | 0:30 |
| 10 | Embeddings | Why multilingual MiniLM on local ONNX: 0.042 vs 0.166 on unrelated pairs | 0:30 |
| 11 | RAG | Four collections, and retrieved text is style, never facts | 0:40 |
| 12 | Hybrid score | Cosine alone fails, so 0.45, 0.35, 0.20 plus a veto | 0:40 |
| 13 | LLM under guard | Three locks, four guards, a fallback at every step | 0:40 |
| 14 | Research agent (navy ends) | The one true agent, bounded to 8 iterations and 40,000 tokens | 0:25 |
| 15 | Results | 572 tenders down to 88 relevant, a CV in 289ms | 0:30 |
| 16 | Future prospects and close | Next: authentication, TUNTRUST, learning from outcomes | 0:30 |

The pipeline and the AI chapter take 5:15, more than half the talk.

## Pipeline nodes (each opens a pop-up)

| Module | Nodes |
|---|---|
| 1 Detection | Sources, Validation, Deduplication, Storage, Extraction and OCR, Relevance score, Indexing, Notifications |
| 2 Matching | CV import, Criteria and timeline, Chunking and embeddings, Requirements, Vector search, Hybrid score and veto, Ranked evidence |
| 3 Generation | Human selection, Template, Knowledge recall, LLM rewording, Guards, Render and checks, Human approval, Export and audit |

Each pop-up holds what happens, why it is built that way, the key numbers, its type, and a real screen where one exists.

## Screens used in pop-ups

| Pop-up | Report image | Crop |
|---|---|---|
| Sources | image34 | Launch scraping form |
| Validation | image35 | Manual import |
| Deduplication | image32 | One IT tender row, with the ×2 badge |
| Relevance score | image33 | Score explanation |
| CV import | image38 | List, with numeric filenames |
| Requirements, Hybrid score | image40 | Counters and stacked score chart |
| Ranked evidence | image39 | Results, by job title |
| Human selection | image41 | Counters and decisions |
| Template | image43 | Library |
| LLM rewording | image42 | Dossier panel |
| Export and audit | image44 | Dossier list |

## Backup slides (press Q)

1. How good is the ranking? Separation and veto rate, not yet precision.
2. Why not an existing tool? The comparison table from the report.
3. Why do 3 tests fail? Causes, and coverage by area.
4. Is it production-ready? The known gaps.
5. How is personal data protected, and what can the guards not catch?

## Company facts

| Fact | Source | Status |
|---|---|---|
| Digital services company, from GFI Informatique, renamed Inetum in 2020 | Report | Use |
| About 27,000 employees, 19 countries, 2.4 billion euros revenue in 2024 | Inetum's site, read from search results only | Used. Sahar should check before the defense |
| Tagline "positive digital flow" | Logo artwork in the report | Use |
| Tunis, Les Berges du Lac 2 | Inetum's Tunisia page | Use |
| ERP, applications, cloud and AI, for local and international clients | Report | Use |
| About 350 employees in Tunisia | Press release, November 2022 | Used, dated 2022, at Sahar's request |

## Version 3 (`deck-v3/`): less text, more motion

Built from version 2, on Sahar's request of 4 November 2026.

- **Needs slide (new, slide 4).** Functional needs by module, then non-functional on the next click, each with how it was built. In the PDF, the functional view is an extra page placed just before it.
- **Less text.** The "Who does the work" column and the phase eyebrow are gone. One plain sentence and the animation carry each slide, with the technical name tagged where the work happens (same type grammar as the pipeline). Backup slides keep their detail.
- **Plain language.** Each pop-up is one plain sentence and one reason. Technical terms stay, but come second.
- **New motion.** The tender's ticket is one object that holds still across slides and flies into each scene. Criterion points fly into the gauge. Passages fly onto the meaning map, and a search ring finds the neighbour. Names turn into [NOM] and [EMAIL] before the LLM. 572 real squares shrink to 88. Rejected options get struck out. Pipeline steps pulse as work passes.
- **UML stays out**, at Sahar's choice.

| # | Slide | Time |
|---|-------|------|
| 1 | Title | 15s |
| 2 | Inetum | 25s |
| 3 | The need | 30s |
| 4 | Needs and how they were built | 50s |
| 5 | Design Sprint and Scrum | 25s |
| 6 | One tender, four phases | 25s |
| 7 | Detection: collect, deduplicate, OCR | 35s |
| 8 | Detection: score | 35s |
| 9 | Matching: read and embed | 45s |
| 10 | Matching: hybrid score | 40s |
| 11 | Selection | 25s |
| 12 | Dossier: templates, rewording, guards | 40s |
| 13 | Dossier: approval, export, loop | 35s |
| 14 | Five AI engines | 25s |
| 15 | Pipeline, clickable | 25s |
| 16 | Technical choices | 25s |
| 17 | Results | 30s |
| 18 | Next steps, thank you | 20s |

Total 9:10, with 0:50 spare for opening pop-ups.

## Version 2 (`deck-v2/`): the journey edit

The first deck argued technical choices but never showed what the platform does, phase by phase, or where each AI model actually works. Version 2 keeps the same tokens, fonts and engine and changes the narrative:

- **One running example.** The fictional sample tender `samples/ao-2026-042-plateforme-si.pdf` (AO 42/2026, "Plateforme SI") is followed through the four phases. A ticket in the top-right corner of each journey slide carries its status.
- **Journey slides are navy.** Each one has a phase eyebrow, an animated scene on the left and a "Who does the work" column on the right. Every card is typed with the pipeline's grammar: teal for a local model, dashed amber for an optional hosted LLM, blue for rules, coral for a person.
- **UML removed.** The use-case and sequence diagrams are gone. The AI deep-dives (embedding choice, hybrid score, guards, RAG, agent) moved to the backup slides.
- **Motion.** Slides of the same theme push in, and theme changes keep the square wipe. Every build is click-driven and has a settled final state for back navigation and the PDF.
- **Illustrative values.** Criterion values, profile scores and the rewording example on the journey slides are illustrative and labelled as such. Corpus figures (572, 88, 36, 275 and 78, 289 ms, 6,800 passages) are measured.

| # | Slide | Time |
|---|-------|------|
| 1 | Title | 20s |
| 2 | Inetum | 30s |
| 3 | The need | 35s |
| 4 | Design Sprint and Scrum | 35s |
| 5 | One tender, four phases | 30s |
| 6 | Detection: collect, deduplicate, OCR | 45s |
| 7 | Detection: explainable score, notification | 40s |
| 8 | Matching: requirements (LLM), CV embeddings (MiniLM), meaning map | 45s |
| 9 | Matching: hybrid score, technology lock, evidence | 45s |
| 10 | Selection: a person decides, the record locks | 30s |
| 11 | Dossier: templates, LLM rewording, anti-invention guards | 45s |
| 12 | Dossier: checks, approval, export, learning loop, research agent | 40s |
| 13 | Five AI engines (summary grid) | 30s |
| 14 | Under the hood: 23-step pipeline, clickable | 25s |
| 15 | Technical choices | 30s |
| 16 | Results | 40s |
| 17 | Next steps, thank you | 25s |

Backup (press Q): embedding choice, hybrid score, guards, RAG collections, research agent, then the five question slides.
