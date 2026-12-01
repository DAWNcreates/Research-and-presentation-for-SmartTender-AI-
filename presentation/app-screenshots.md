---
name: app-screenshots
description: Use when the user wants screenshots or short screen recordings of their own running application (web front-end) for a presentation, report or README.
---

# App screenshots & recordings

Capture clean, consistent visuals of the user's running app with Playwright. Use only free tools and services.

## 1. Get the app running

1. Inspect the project for its stack and start commands: `package.json` scripts, `docker-compose.yml`, `pom.xml` / `build.gradle`, `requirements.txt` / `pyproject.toml`, `.env.example`, the README.
2. Ask the user only for what you can't find: env variables, API keys, a demo login, which services are required.
3. Start the services in the background (database, vector DB such as Qdrant, backend, frontend) and log their output to files.
4. Poll each port until it answers (curl, about 2 min timeout) before capturing. If something fails, read the logs and report the exact error. Don't guess.

## 2. Demo data: privacy first

- Never capture real personal data: no real CVs, names, emails, phone numbers or confidential client documents.
- Seed realistic **fake** data, or mask sensitive areas (Playwright's `mask` option, or CSS blur injected with `page.addStyleTag`).
- Make the screens look alive: filled tables, non-zero dashboards, a few notifications. Empty states make the app look unfinished.

## 3. Shot list (confirm with the user before capturing)

Make a table: screen → route → state or action needed (logged in, filter applied, modal open) → which slide or section it goes in → which component to zoom in on.

For SmartTender AI, the starting list is: dashboard; tender list; tender detail with its explainable score; detection or scraping run; CV import; job description search with ranked CVs and evidence per profile; tracking and admin.

## 4. Capture

- Viewport 1920×1080 (16:9, to match slides), `deviceScaleFactor: 2`.
- Keep the theme, user, language and zoom the same in every shot.
- Hide noise: cookie banners, dev toolbars, error overlays, scrollbars.
- Before each shot, wait for network idle and for spinners and skeletons to disappear.
- For each key screen, produce two files:
  - `NN-screen-full.png`: the full viewport
  - `NN-screen-zoom.png`: a `locator.screenshot()` of the key component (score card, chart, ranked results, evidence panel)
- Save everything in `screenshots/`.

## 5. Presentation treatment (when used in a deck)

- Put the full screenshot inside a clean browser frame (a simple top bar with three dots and a URL pill in neutral grey) with a soft shadow and rounded corners.
- Show the zoomed crop next to it or over it, linked to its source area by a thin outline or connector.
- Add numbered callouts (circles in the deck's primary colour) with a 3–6 word caption each. Use at most 3 callouts per screenshot.

## 6. Short recordings (only when the user asks for video)

Skip this step when the user wants screenshots only.

- Use Playwright `recordVideo` at 1920×1080 with scripted actions and short human-like pauses (`waitForTimeout(600–1200)`). Type slowly into search fields.
- Keep each clip 10–30 s and show one flow per clip (e.g. "launch scraping → results appear", "upload job description → ranked CVs with evidence").
- Convert with ffmpeg to MP4 H.264 (`-preset veryfast -crf 23`) for slides. Make a GIF only if required, using palettegen for quality.

## 7. Check

Open every image and clip and check: no personal data, no errors on screen, readable text, the same framing throughout. Re-shoot anything that fails. Deliver the folder with an `index.md` that lists each file, what it shows, and where it is used.
