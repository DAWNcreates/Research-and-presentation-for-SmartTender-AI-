---
name: deck-style-brief
description: Use before designing any presentation or slide deck: interview the user in detail about style, audience and format, write a style brief, then apply it consistently.
---

# Deck style brief

Never design a slide before a style brief exists and the user has confirmed it.

## 1. Check for an existing brief

If the deck is for **SmartTender AI (PFA defense)**, the brief below has already been agreed with Sahar. Show it as a summary, ask "anything to change?" and go to step 3. For any other deck, run the interview in step 2.

## 2. Interview (AskUserQuestion, 4 rounds, max 4 questions per round)

Offer concrete options, put the recommended one first, and always allow a custom answer.

- **Round 1, context:** audience, format (animated HTML / .pptx / editable deck / PDF), language, branding or template constraints.
- **Round 2, identity:** mood, light or dark background, palette, typography (free Google Fonts only).
- **Round 3, visual language:** density, diagram style, how screenshots are shown, how much motion.
- **Round 4, content:** demo approach, presenter features, must-have slides, things to avoid.

If an answer is vague, propose 2 or 3 concrete directions and let the user pick. If two answers conflict (e.g. "dense" plus "no long bullet lists"), say how you will reconcile them and get a confirmation.

## 3. Write `style-brief.md` and confirm it

It must contain: audience, duration, format, language; colour tokens in hex; fonts and sizes; grid; content rules; conventions for diagrams, screenshots, charts and motion; the slide list with a time budget for each slide. Get explicit confirmation before building.

## 4. Apply

- Use only the tokens from the brief. No ad-hoc colours, fonts or sizes.
- After building, render every slide to a PNG at 1920×1080 and review each one for overflow, contrast, alignment, consistency, and readability at projector distance. Fix problems before delivering.
- When a style decision changes, update `style-brief.md` first, then the slides.

---

## Agreed brief: SmartTender AI, PFA defense

### Context
- **Audience:** academic jury (engineering school teachers). They grade the method, the technical depth and the results.
- **Duration:** 10 minutes, about 14 slides, about 40 s per slide.
- **Format:** animated HTML deck, 16:9, 1920×1080, fully offline, with a static PDF backup.
- **Language:** English.
- **Branding:** Inetum logo and the school logo on the title slide and in the footer of every slide, with a custom design.

### Identity
- **Mood:** modern tech, clean and product-like.
- **Background:** light.
- **Palette:** Inetum-inspired. Take the exact hex values from the official Inetum logo file Sahar provides (sample the colours, don't guess). Build these from it:
  - `--bg` near-white, `--surface` white cards, `--text` dark navy/charcoal, `--muted` gray
  - `--primary`: Inetum's main brand colour
  - `--accent`: Inetum's secondary colour, or a tint of the primary
  - `--success` and `--warning`, used only in results and scores
  - Every text/background pair must pass WCAG AA (≥ 4.5:1). Check it with a script.
- **Typography:** rounded and friendly, free fonts bundled locally as woff2:
  - Headings: **Poppins** 600/700
  - Body: **Nunito** 400/600
  - Code, model names and numbers: **JetBrains Mono**
  - Sizes at 1920×1080: title 52–60px, body ≥ 24px, labels in diagrams ≥ 18px, footer 16px

### Visual language
- **Density:** dense and technical, but not in bullet form. Detail goes into annotated diagrams, comparison tables, labelled screenshots and short captions. A slide has at most 3–4 bullets, and each bullet is one line. The title is a full sentence stating the takeaway (e.g. "Hybrid scoring ranks CVs with evidence per profile").
- **Diagrams:** isometric 3D, drawn as SVG with an isometric projection. Use rounded blocks in the palette colours and free icons (Lucide or Tabler) bundled locally. The same projection angle, block height and shadow apply in every diagram.
- **Screenshots:** a full screen inside a clean browser frame with a soft shadow, then a zoomed crop of the key component with numbered callouts. All data must be fake or anonymised.
- **Charts:** follow the dataviz skill, using palette colours with direct labels and no chart junk.
- **Motion:** rich but purposeful (see the slide-motion skill).
- **Presenter:** show slide numbers (e.g. "6 / 14") in the footer.
- **Demo:** screenshots only, no video.
- **Avoid:** emojis, stock photos, long bullet lists.

### Must-have content
UML diagrams, the Scrum and sprints timeline, the tech stack, results and metrics, the AI models used, and the three modules (Detection, CV Matching, Document Generation).

### Slide plan (about 10 min)
| # | Slide | Time |
|---|-------|------|
| 1 | Title: SmartTender AI, both logos, name, supervisors | 20s |
| 2 | Context: Inetum Tunisie, why monitoring tenders by hand is costly | 40s |
| 3 | Existing solutions vs SmartTender (comparison table), problem statement | 40s |
| 4 | Methodology: Design Sprint, then 4 Scrum sprints (timeline, 9 July to 2 September) | 40s |
| 5 | Actors and global use case diagram | 40s |
| 6 | Target architecture (isometric, animated build) | 50s |
| 7 | Tech stack and why each choice was made | 40s |
| 8 | The 3 modules: Detection (done), CV Matching (done), Document Generation (next) | 30s |
| 9 | Module 1 pipeline: TUNEPS/J360, dedup, OCR, explainable scoring, notifications (animated) | 60s |
| 10 | Module 1 in the app (screenshots with callouts) | 40s |
| 11 | Module 2 pipeline: chunking, multilingual embeddings, Qdrant, hybrid score, evidence (animated) | 60s |
| 12 | Module 2 in the app, plus the key technical hurdle and how it was solved | 40s |
| 13 | AI models used (role, why chosen, where the LLM is constrained), plus class and sequence diagrams | 50s |
| 14 | Results and metrics, Module 3 roadmap, conclusion | 50s |
