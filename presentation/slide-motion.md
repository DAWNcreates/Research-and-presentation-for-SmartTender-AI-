---
name: slide-motion
description: Use when a presentation should feel alive: animated builds, animated architecture/pipeline diagrams, counters, score bars and transitions in an HTML deck.
---

# Slide motion

Motion has to explain something. Before adding an animation, answer: "what does this help the audience understand?" If there's no answer, drop it.

## What to animate

- **Architecture (isometric):** build it layer by layer, from data sources to processing to storage to the UI. Each layer rises into place.
- **Pipelines:** show the steps one after another, with a small glowing data packet moving along the connectors from source to output. For SmartTender Module 1: TUNEPS/J360 → dedup → OCR/extraction → scoring → notification. For Module 2: CV → chunks → embeddings → Qdrant → hybrid score → ranked profiles with evidence.
- **Scores and comparisons:** bars grow to their value and the best result gets highlighted. Each part of the hybrid score fills in turn, then they combine.
- **Key metrics:** counters tick up to the final number in a monospace font.
- **Timelines:** the Scrum timeline draws from left to right, and each sprint appears on its date.
- **Screenshots:** the full frame appears, the zoomed crop slides out of its source area, and the callouts pop in one by one.

Don't animate titles, logos, the footer or decorative backgrounds. Use one main motion idea per slide.

## Timing

- Entrances take 300–600 ms with ease-out. Staggers are 80–150 ms.
- Builds advance on click or the right arrow, so the presenter sets the pace. A subtle ambient loop (data packets on a pipeline) may run automatically after the build is complete.
- No bounces, spins, flying text or motion that loops for no reason.
- All the motion on a slide has to fit in the speaker's time for that slide.

## Implementation (animated HTML deck)

- A single self-contained deck: `index.html` plus local `assets/` (fonts, icons, SVGs, screenshots). **No CDN.** It must run with Wi-Fi off.
- Use CSS transitions and keyframes plus the Web Animations API. A small animation library is fine only if it's bundled locally.
- Draw isometric diagrams as SVG and animate them with transforms and `stroke-dashoffset` for connectors.
- Navigation: → / space / click moves to the next build or slide, ← goes back, `F` toggles fullscreen, `Home` / `End` jump to the first or last slide. Show the slide number in the footer.
- Scale the 1920×1080 canvas to fit any screen (letterbox), so the layout never reflows.
- Respect `prefers-reduced-motion`. The final state of every slide must be complete and readable without animation.
- **PDF backup:** a print mode that renders every slide in its final state, exported with Playwright to `deck.pdf`.

## Other formats

- **PowerPoint (.pptx):** use native appear animations for simple builds. For animated diagrams, build the animation in HTML, record it with Playwright at 1920×1080, export to MP4 (H.264, `-preset veryfast`) and embed the clip with a static poster frame.
- **Editable deck or PDF:** simulate builds with sequential slides (same layout, one more element on each).

## Check

Run the whole deck with Wi-Fi off, at real speed, with a timer. Verify the builds come in the right order, nothing flickers or overlaps, text stays readable during motion, and the PDF backup matches the final slides. Render every slide as a PNG and review it.
