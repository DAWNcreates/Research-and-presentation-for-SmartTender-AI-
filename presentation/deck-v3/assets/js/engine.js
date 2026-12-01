/* Presentation engine: scaling, builds, navigation, chapter wipe, footer, packets. */
(function () {
  const W = 1920, H = 1080;
  const params = new URLSearchParams(location.search);
  const PRINT = params.has('print');
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches || PRINT;
  const stage = document.getElementById('stage');
  const NS = 'http://www.w3.org/2000/svg';

  const CHAPTERS = [
    { name: 'Context', from: 1, to: 5 },
    { name: 'Detection', from: 6, to: 8 },
    { name: 'Matching', from: 9, to: 10 },
    { name: 'Selection, dossier', from: 11, to: 13 },
    { name: 'Under the hood', from: 14, to: 16 },
    { name: 'Results', from: 17, to: 18 },
  ];

  const Deck = {
    PRINT, REDUCED, NS, controllers: {}, slides: [], idx: 0, build: 0, mainCount: 0, busy: false,
    register(id, ctrl) { this.controllers[id] = ctrl; },
    icon(name, size = 24, color = 'currentColor', stroke = 2) {
      return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${window.ICONS[name] || ''}</svg>`;
    },
    ease: { out: (t) => 1 - Math.pow(1 - t, 3), inOut: (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2), linear: (t) => t },
    timers: new Set(),
    later(ms, fn) { const id = setTimeout(() => { Deck.timers.delete(id); fn(); }, REDUCED ? 0 : ms); Deck.timers.add(id); return id; },
    clearTimers() { Deck.timers.forEach(clearTimeout); Deck.timers.clear(); },
    /* Move a square along an SVG path, drawing the path behind it when asked. */
    packet(path, opts = {}) {
      const { dur = 900, size = 13, reveal = false, keep = false, ease = Deck.ease.inOut, cls = 'packet', from = 0, to = 1 } = opts;
      const svg = path.ownerSVGElement;
      const len = path.getTotalLength();
      if (REDUCED) { path.style.strokeDasharray = ''; path.style.strokeDashoffset = ''; return Promise.resolve(); }
      const sq = document.createElementNS(NS, 'rect');
      sq.setAttribute('width', size); sq.setAttribute('height', size); sq.setAttribute('rx', 2);
      sq.setAttribute('class', cls);
      if (opts.fill) sq.style.fill = opts.fill;
      svg.appendChild(sq);
      if (reveal) { path.style.strokeDasharray = `${len} ${len}`; path.style.strokeDashoffset = len; }
      const place = (p) => { const pt = path.getPointAtLength(len * p); sq.setAttribute('x', pt.x - size / 2); sq.setAttribute('y', pt.y - size / 2); };
      place(from);
      return new Promise((resolve) => {
        const start = performance.now();
        const token = { cancelled: false };
        Deck.activePackets.add(token);
        const tick = (now) => {
          if (token.cancelled) { sq.remove(); return resolve(); }
          const t = Math.min(1, (now - start) / dur);
          const p = from + (to - from) * ease(t);
          place(p);
          if (reveal) path.style.strokeDashoffset = len * (1 - p);
          if (t < 1) requestAnimationFrame(tick);
          else {
            Deck.activePackets.delete(token);
            if (!keep) sq.remove();
            if (reveal) { path.style.strokeDasharray = ''; path.style.strokeDashoffset = ''; }
            resolve(sq);
          }
        };
        requestAnimationFrame(tick);
      });
    },
    activePackets: new Set(),
    stopPackets() { Deck.activePackets.forEach((t) => { t.cancelled = true; }); Deck.activePackets.clear(); },
    /* Count a number up inside an element, in the element's own format. */
    countUp(el, to, { dur = 900, format = (v) => Math.round(v).toLocaleString('en-US') } = {}) {
      if (REDUCED) { el.textContent = format(to); return; }
      const start = performance.now();
      const tick = (now) => {
        const t = Math.min(1, (now - start) / dur);
        el.textContent = format(to * Deck.ease.out(t));
        if (t < 1 && el.isConnected) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    },
  };
  window.Deck = Deck;

  function fit() {
    if (PRINT) return;
    const s = Math.min(innerWidth / W, innerHeight / H);
    stage.style.transform = `translate(${(innerWidth - W * s) / 2}px, ${(innerHeight - H * s) / 2}px) scale(${s})`;
  }

  function footer(slide, number) {
    if (slide.dataset.nofoot) return;
    const theme = slide.dataset.foot || slide.dataset.theme;
    const foot = document.createElement('div');
    foot.className = 'foot';
    if (slide.dataset.foot === 'navy') foot.style.cssText = '--text:#F2F5F9;--muted:#A9B6CC;--line:#3A4C75;--primary:#2FD9C7';
    foot.setAttribute('aria-hidden', 'true');
    const logo = theme === 'navy' ? 'inetum-navy.svg' : 'inetum-light.svg';
    let rail = '';
    if (number) {
      const total = Deck.mainCount;
      const segs = CHAPTERS.map((c) => {
        const span = c.to - c.from + 1;
        return `<div class="seg ${number >= c.from && number <= c.to ? 'on' : ''}" style="flex:${span}"><span>${c.name}</span></div>`;
      }).join('');
      rail = `<div class="rail">${segs}<div class="pos" style="left:${((number - .5) / total) * 100}%"></div></div>`;
    } else {
      rail = '<div class="rail"></div>';
    }
    const label = number ? `${number} / ${Deck.mainCount}` : slide.dataset.q;
    foot.innerHTML = `<img class="logo-inetum" src="assets/logos/${logo}" alt="Inetum"><img class="logo-eni" src="assets/logos/enicarthage-block.jpg" alt="ENICarthage">${rail}<div class="count">${label}</div>`;
    slide.appendChild(foot);
  }

  function setBuild(slide, b, animate, prev) {
    const hidden = PRINT ? [] : slide.querySelectorAll('[data-b]');
    hidden.forEach((el) => el.classList.toggle('pre', +el.dataset.b > b));
    const ctrl = Deck.controllers[slide.dataset.id];
    if (ctrl && ctrl.apply) ctrl.apply(b, animate && !REDUCED, prev);
  }

  function buildsOf(slide) {
    const ctrl = Deck.controllers[slide.dataset.id];
    if (ctrl && typeof ctrl.builds === 'number') return ctrl.builds;
    let max = 0;
    slide.querySelectorAll('[data-b]').forEach((el) => { max = Math.max(max, +el.dataset.b); });
    return max;
  }

  /* The wipe: a grid of Inetum's squares covers the slide in the target colour. */
  function wipe(colour, done) {
    if (REDUCED) return done();
    const cv = document.createElement('canvas');
    cv.id = 'wipe'; cv.width = W; cv.height = H;
    cv.style.cssText = 'position:absolute;inset:0;z-index:9;';
    stage.appendChild(cv);
    const g = cv.getContext('2d');
    const size = 60, cols = Math.ceil(W / size), rows = Math.ceil(H / size);
    const cells = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const d = (c + r * .55) / (cols + rows * .55);
      cells.push({ c, r, delay: d * 470 + Math.random() * 90, hue: Math.random() < .07 ? '#00AA9B' : Math.random() < .018 ? '#FD4640' : null });
    }
    const start = performance.now(), life = 130, flash = 170;
    const frame = (now) => {
      const t = now - start;
      g.clearRect(0, 0, W, H);
      let finished = true;
      for (const cell of cells) {
        const local = t - cell.delay;
        if (local <= 0) { finished = false; continue; }
        const p = Math.min(1, local / life);
        const s = size * (1 - Math.pow(1 - p, 3));
        if (local < life + flash) finished = false;
        g.fillStyle = cell.hue && local < life + flash ? cell.hue : colour;
        const x = cell.c * size + (size - s) / 2, y = cell.r * size + (size - s) / 2;
        g.fillRect(x, y, s + .5, s + .5);
      }
      if (!finished) return requestAnimationFrame(frame);
      done();
      requestAnimationFrame(() => cv.remove());
    };
    requestAnimationFrame(frame);
  }

  function show(i, b, opts = {}) {
    const next = Deck.slides[i];
    const cur = Deck.slides[Deck.idx];
    const changed = next !== cur || !opts.keep;
    Deck.clearTimers();
    Deck.stopPackets();
    const curCtrl = Deck.controllers[cur.dataset.id];
    if (changed && curCtrl && curCtrl.leave) curCtrl.leave();

    const activate = () => {
      Deck.slides.forEach((s) => s.classList.toggle('active', s === next));
      document.documentElement.style.background = next.dataset.theme === 'navy' ? '#19294B' : '#F6F8FA';
      document.body.style.background = document.documentElement.style.background;
      stage.style.background = document.body.style.background;
      Deck.idx = i; Deck.build = b;
      history.replaceState(null, '', `#${i + 1}${b ? '.' + b : ''}`);
      next.classList.add('no-anim');
      next.querySelectorAll('[data-b]').forEach((el) => el.classList.add('pre'));
      setBuild(next, -1, false, -1);
      void next.offsetWidth;
      next.classList.remove('no-anim');
      next.classList.remove('enter');
      if (opts.push && !REDUCED) {
        void next.offsetWidth;
        next.classList.add('enter');
        const done = (e) => { if (e.target !== next) return; next.classList.remove('enter'); next.removeEventListener('animationend', done); };
        next.addEventListener('animationend', done);
      }
      if (Deck.onSlide) Deck.onSlide(next);
      const ctrl = Deck.controllers[next.dataset.id];
      if (ctrl && ctrl.enter) ctrl.enter();
      requestAnimationFrame(() => setBuild(next, b, opts.animate !== false, -1));
    };

    if (next.dataset.theme !== cur.dataset.theme && next !== cur && opts.animate !== false && !opts.instant) {
      Deck.busy = true;
      wipe(next.dataset.theme === 'navy' ? '#19294B' : '#F6F8FA', () => { activate(); Deck.busy = false; });
    } else {
      opts.push = next !== cur && opts.animate !== false && !opts.instant;
      activate();
    }
  }

  function advance(dir) {
    if (Deck.busy) return;
    const slide = Deck.slides[Deck.idx];
    const isBackup = !!slide.dataset.q;
    const max = buildsOf(slide);
    if (dir > 0) {
      if (Deck.build < max) {
        Deck.clearTimers(); Deck.stopPackets();
        const prev = Deck.build; Deck.build += 1;
        history.replaceState(null, '', `#${Deck.idx + 1}.${Deck.build}`);
        setBuild(slide, Deck.build, true, prev);
      } else if (Deck.idx + 1 < (isBackup ? Deck.slides.length : Deck.mainCount)) show(Deck.idx + 1, 0);
    } else if (Deck.build > 0) {
      Deck.clearTimers(); Deck.stopPackets();
      const prev = Deck.build; Deck.build -= 1;
      history.replaceState(null, '', Deck.build ? `#${Deck.idx + 1}.${Deck.build}` : `#${Deck.idx + 1}`);
      setBuild(slide, Deck.build, false, prev);
    } else if (Deck.idx > 0) {
      const target = isBackup && Deck.idx === Deck.mainCount ? Deck.mainCount - 1 : Deck.idx - 1;
      show(target, buildsOf(Deck.slides[target]), { animate: false, instant: true });
    }
  }
  Deck.advance = advance;
  Deck.show = show;

  let typed = '';
  function onKey(e) {
    if (Deck.popup && Deck.popup.isOpen()) return Deck.popup.onKey(e);
    const k = e.key;
    if (k === 'ArrowRight' || k === ' ' || k === 'PageDown') { e.preventDefault(); advance(1); }
    else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); advance(-1); }
    else if (k === 'Home') { e.preventDefault(); show(0, 0, { instant: true }); }
    else if (k === 'End') { e.preventDefault(); const t = Deck.mainCount - 1; show(t, buildsOf(Deck.slides[t]), { animate: false, instant: true }); }
    else if (k === 'f' || k === 'F') {
      if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {});
    } else if (k === 'q' || k === 'Q') {
      if (Deck.slides.length > Deck.mainCount) show(Deck.mainCount, 0, { instant: true });
    } else if (/^[0-9]$/.test(k)) typed += k;
    else if (k === 'Enter' && typed) {
      const t = Math.min(Deck.mainCount, Math.max(1, +typed)) - 1; typed = '';
      show(t, buildsOf(Deck.slides[t]), { animate: false, instant: true });
    } else if (k === 'Escape') { typed = ''; if (Deck.slides[Deck.idx].dataset.q) { const t = Deck.mainCount - 1; show(t, buildsOf(Deck.slides[t]), { animate: false, instant: true }); } }
  }

  let idleTimer;
  function wakeCursor() {
    document.body.classList.remove('hide-cursor');
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => document.body.classList.add('hide-cursor'), 2600);
  }

  function init() {
    Deck.slides = [...document.querySelectorAll('.slide')];
    const main = Deck.slides.filter((s) => !s.dataset.q);
    Deck.mainCount = main.length;
    Deck.slides.forEach((s) => {
      const ctrl = Deck.controllers[s.dataset.id];
      if (ctrl && ctrl.init) ctrl.init(s);
      footer(s, s.dataset.q ? 0 : main.indexOf(s) + 1);
    });

    if (PRINT) {
      document.body.classList.add('print');
      Deck.slides.forEach((s) => setBuild(s, buildsOf(s), false, -1));
      document.body.dataset.ready = '1';
      return;
    }
    fit();
    addEventListener('resize', fit);
    addEventListener('keydown', onKey);
    addEventListener('mousemove', wakeCursor);
    stage.addEventListener('click', (e) => {
      if (e.target.closest('.node, .pop-wrap, button, a')) return;
      advance(1);
    });
    const m = location.hash.match(/^#(\d+)(?:\.(\d+))?/);
    const i = m ? Math.min(Deck.slides.length, +m[1]) - 1 : 0;
    const b = m && m[2] ? Math.min(+m[2], buildsOf(Deck.slides[i])) : 0;
    Deck.idx = i;
    show(i, b, { instant: true, animate: !params.has('still') });
    wakeCursor();
    document.fonts.ready.then(() => { document.body.dataset.ready = '1'; });
  }
  addEventListener('DOMContentLoaded', () => document.fonts.ready.then(init));
})();
