# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Plain static HTML, CSS and JavaScript, pinned by the slide-motion skill: one `index.html` plus local assets, no CDN, must run with Wi-Fi off. Any library must be bundled locally.

## Users

An academic jury of engineering school teachers at ENICarthage, watching a projected 10-minute internship defense. They grade method, technical depth and results, and they hold the 7 October 2026 report. Sahar Jleli presents alone, on behalf of a team of three.

## Product Purpose

The deck defends SmartTender AI, a platform built at Inetum Tunisie that goes from a detected public tender to a validated response file. Success means the jury understands the three modules end to end, believes the AI choices were measured and deliberate, and can see who decides at each step.

## Positioning

AI improves results but is never required. Every LLM step has a deterministic fallback, invention is rejected by code rather than by prompt, and a person approves each document before it can leave the platform.

## Operating Context

Presented live on a projector, driven by keyboard, with the option of opening pipeline nodes on demand. Followed by jury questions. A static PDF is the backup if the room's machine fails.

## Capabilities and Constraints

- Module 1, Detection: collect from TUNEPS and J360, validate, deduplicate, extract with OCR, score, notify.
- Module 2, Matching: index CVs, rank against a tender or job description, with evidence per result.
- Module 3, Document generation: freeze a shortlist under human decision, generate from templates, check, approve, export.
- AI content follows the current code on branch `ahmed`, commit `41e38ac`, without flagging differences from the report (Sahar's decision).
- Sprint content follows the report's sprint tables (Sahar's decision).

## Brand Commitments

Inetum and ENICarthage logos are required. Colours are sampled from Inetum's official artwork. Avoid emojis, stock photos and long bullet lists.

## Evidence on Hand

- Report for the jury: `C:\Users\Lrnovo\Desktop\sahar.jleli.docx`, with 47 images including the logos.
- Project overview: `projectoverview.md.txt`.
- Running app: http://localhost:3000.
- UML sources: `Desktop\pdf-Extraction-and-paddle-ocr\Rapport_SmartTender\sources_diagrammes`.
- Absent, must not be invented: precision-style ranking metrics, a current headcount for Inetum Tunisie, and any real CV data on screen.

## Product Principles

1. Motion has to explain something, or it goes.
2. Every number on a slide traces back to the report, the overview or the code.
3. Show where AI is used and where it deliberately isn't.
4. A person decides, and the deck should make that visible.

## Accessibility & Inclusion

Projector legibility: body text at least 24px and diagram labels at least 18px on the 1920x1080 canvas, WCAG AA on every text pair, meaning never carried by colour alone, and `prefers-reduced-motion` respected.
