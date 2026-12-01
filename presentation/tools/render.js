// Renders every slide to PNG at 1920x1080 in its final state, plus requested pop-ups and the PDF.
// Usage: VENDOR=<dir with playwright-core> OUT=<png dir> node tools/render.js [png|pdf|pop:id,id]
const path = require('path');
const fs = require('fs');
const { chromium } = require(path.join(process.env.VENDOR, 'node_modules', 'playwright-core'));
const deck = 'file:///' + path.resolve((process.env.DECK || 'deck') + '/index.html').split(path.sep).join('/');
const OUT = process.env.OUT || 'renders';
const mode = process.argv[2] || 'png';
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('requestfailed', (r) => errors.push('failed: ' + r.url()));
  if (mode === 'pdf') {
    await page.goto(deck + '?print=1', { waitUntil: 'networkidle' });
    await page.waitForFunction(() => document.body.dataset.ready === '1');
    await page.waitForTimeout(800);
    await page.pdf({ path: path.resolve((process.env.DECK || 'deck') + '/deck.pdf'), width: '1920px', height: '1080px', printBackground: true, preferCSSPageSize: true });
    console.log('pdf written');
  } else if (mode.startsWith('pop:')) {
    await page.goto(deck + '#' + (process.env.PIPE || '7.4'), { waitUntil: 'networkidle' });
    await page.waitForFunction(() => document.body.dataset.ready === '1');
    await page.waitForTimeout(300);
    for (const id of mode.slice(4).split(',')) {
      await page.evaluate((nid) => { if (Deck.popup.isOpen()) Deck.popup.close(); document.querySelector(`.node[data-id="${nid}"]`).dispatchEvent(new MouseEvent('click', { bubbles: true })); }, id);
      await page.waitForTimeout(700);
      await page.screenshot({ path: path.join(OUT, `pop-${id}.png`) });
      const fit = await page.evaluate(() => {
        const body = document.querySelector('.pop-body');
        const text = document.querySelector('.pop-text');
        const side = document.querySelector('.pop-side');
        const limit = body.getBoundingClientRect().bottom + 1;
        const over = (el) => Math.max(0, ...[...el.children].map((c) => c.getBoundingClientRect().bottom - limit));
        return { text: Math.round(over(text)), side: Math.round(over(side)), textScroll: text.scrollHeight - text.clientHeight };
      });
      if (fit.text > 0 || fit.side > 0 || fit.textScroll > 1) console.log('POPUP OVERFLOW', id, JSON.stringify(fit));
      await page.keyboard.press('Escape');
      await page.waitForTimeout(350);
    }
  } else {
    await page.goto(deck + '?still=1#1', { waitUntil: 'networkidle' });
    await page.waitForFunction(() => document.body.dataset.ready === '1');
    const n = await page.evaluate(() => Deck.slides.length);
    for (let i = 0; i < n; i++) {
      await page.evaluate((k) => { const s = Deck.slides[k]; const c = Deck.controllers[s.dataset.id]; let m = c && typeof c.builds === 'number' ? c.builds : 0; s.querySelectorAll('[data-b]').forEach((e) => { m = Math.max(m, +e.dataset.b); }); Deck.show(k, m, { animate: false, instant: true }); }, i);
      await page.waitForTimeout(1500);
      await page.screenshot({ path: path.join(OUT, `s${String(i + 1).padStart(2, '0')}.png`) });
    }
    const overflow = await page.evaluate(() => {
      const out = [];
      Deck.slides.forEach((s, i) => {
        s.querySelectorAll('h2, p, .pick, .why, .no, .tl-do, .role-v, table, .rag-row').forEach((el) => {
          const r = el.getBoundingClientRect();
          if (!r.width) return;
          const parent = s.getBoundingClientRect();
          if (r.right > parent.right + 1 || r.bottom > parent.bottom + 1) out.push(`${i + 1}: ${el.tagName} "${(el.textContent || '').slice(0, 40)}"`);
        });
      });
      return out;
    });
    console.log('slides', n, 'overflow', JSON.stringify(overflow));
  }
  console.log('errors', JSON.stringify(errors));
  await browser.close();
})();
