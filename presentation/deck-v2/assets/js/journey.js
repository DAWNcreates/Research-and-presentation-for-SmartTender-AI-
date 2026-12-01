/* The journey chapter: one sample tender (AO 42/2026) through the four phases.
   Every step has a settled state, used for back navigation, deep links and the PDF,
   and an optional animation that plays only when the presenter moves forward into it. */
(function () {
  const EASE = 'cubic-bezier(.16, 1, .3, 1)';
  const IO = 'cubic-bezier(.65, 0, .35, 1)';
  const $ = (root, sel) => root.querySelector(sel);
  const $$ = (root, sel) => [...root.querySelectorAll(sel)];
  const icon = (n, s = 24, c = 'currentColor', w = 2) => Deck.icon(n, s, c, w);
  const PHASES = ['Detection', 'Matching', 'Selection', 'Dossier'];
  const show = (els, on) => [].concat(els).forEach((e) => e && e.classList.toggle('hid', !on));

  /* Phase eyebrow and the tender's ticket, the thread that runs through the chapter. */
  function chrome(slide) {
    const p = +slide.dataset.phase;
    if (!p) return;
    const eb = document.createElement('div');
    eb.className = 'eyebrow';
    eb.innerHTML = `<span>Phase ${p} of 4 · ${slide.dataset.pname}</span><span class="bars">${PHASES.map((_, i) => `<i class="${i + 1 < p ? 'done' : i + 1 === p ? 'on' : ''}"></i>`).join('')}</span>`;
    slide.appendChild(eb);
    const tk = document.createElement('div');
    tk.className = 'ticket';
    tk.innerHTML = `<div class="tk-a"><span class="tk-id">AO 42/2026</span><span class="tk-name">Plateforme SI</span></div><div class="tk-s">${slide.dataset.status}</div>`;
    slide.appendChild(tk);
  }

  function scene(id, def) {
    const ctrl = {
      builds: def.steps.length - 1,
      init(slide) {
        this.slide = slide;
        this.sc = $(slide, '.scene');
        this.anims = new Set(); this.temps = new Set(); this.tokens = new Set();
        chrome(slide);
        if (def.init) def.init.call(this, slide);
      },
      apply(b, animate, prev) {
        this.cancel();
        def.reset.call(this);
        for (let k = 0; k <= b && k < def.steps.length; k++) {
          const s = def.steps[k];
          s.settle.call(this);
          if (animate && k === b && prev === b - 1 && s.fx && !Deck.REDUCED) s.fx.call(this);
        }
        $$(this.slide, '.who').forEach((w) => w.classList.toggle('now', +w.dataset.b === b));
      },
      leave() { this.cancel(); },
      cancel() {
        this.anims.forEach((a) => a.cancel()); this.anims.clear();
        this.temps.forEach((e) => e.remove()); this.temps.clear();
        this.tokens.forEach((t) => { t.dead = true; }); this.tokens.clear();
      },
      /* Animate from a starting frame to the element's current, settled style. */
      from(el, frame, o = {}) {
        if (!el || Deck.REDUCED) return null;
        const cs = getComputedStyle(el), to = {};
        Object.keys(frame).forEach((k) => { to[k] = cs[k]; });
        return this.track(el.animate([frame, to], Object.assign({ duration: 600, easing: EASE, fill: 'backwards' }, o)));
      },
      /* Free keyframes, for transient motion that does not change the settled state. */
      play(el, frames, o = {}) {
        if (!el || Deck.REDUCED) return null;
        return this.track(el.animate(frames, Object.assign({ duration: 600, easing: EASE, fill: 'both' }, o)));
      },
      track(a) { this.anims.add(a); a.finished.then(() => this.anims.delete(a), () => {}); return a; },
      temp(el, parent) { (parent || this.sc).appendChild(el); this.temps.add(el); return el; },
      at(ms, fn) { Deck.later(ms, fn); },
      count(el, to, { dur = 900, delay = 0, from = 0, fmt = (v) => String(Math.round(v)) } = {}) {
        el.textContent = fmt(to);
        if (Deck.REDUCED) return;
        const tok = { dead: false };
        this.tokens.add(tok);
        el.textContent = fmt(from);
        const t0 = performance.now() + delay;
        const tick = (now) => {
          if (tok.dead) return;
          const t = Math.max(0, Math.min(1, (now - t0) / dur));
          el.textContent = fmt(from + (to - from) * (1 - Math.pow(1 - t, 3)));
          if (t < 1) requestAnimationFrame(tick); else this.tokens.delete(tok);
        };
        requestAnimationFrame(tick);
      },
      /* Position of an element inside the scene, in canvas pixels. */
      pos(el) {
        const s = this.sc.getBoundingClientRect(), r = el.getBoundingClientRect();
        const k = s.width / this.sc.offsetWidth || 1;
        return { x: (r.left - s.left) / k, y: (r.top - s.top) / k, w: r.width / k, h: r.height / k };
      },
      cursor(path, { dur, clicks = [] }) {
        const c = this.temp(Object.assign(document.createElement('div'), { className: 'cursor', innerHTML: '<svg width="34" height="40" viewBox="0 0 34 40"><path d="M3 2 L3 33 L11 26 L17 38 L22 36 L16 24 L27 24 Z" fill="#fff" stroke="#19294B" stroke-width="2.4" stroke-linejoin="round"/></svg>' }));
        const frames = path.map(([x, y, t], i) => ({ transform: `translate(${x}px, ${y}px)`, offset: t / dur, opacity: i === 0 || i === path.length - 1 ? 0 : 1 }));
        this.play(c, frames, { duration: dur, easing: 'linear', fill: 'both' });
        clicks.forEach(([x, y, t]) => this.at(t, () => {
          const r = this.temp(Object.assign(document.createElement('div'), { className: 'ripple' }));
          r.style.left = `${x}px`; r.style.top = `${y}px`;
          this.play(r, [{ transform: 'scale(.3)', opacity: 1 }, { transform: 'scale(1.5)', opacity: 0 }], { duration: 520, easing: 'ease-out' });
        }));
      },
    };
    Object.keys(def).forEach((k) => { if (!['init', 'reset', 'steps'].includes(k)) ctrl[k] = def[k]; });
    Deck.register(id, ctrl);
  }

  /* ---------- 5. One tender, four phases ---------- */
  scene('journey', {
    init() {
      this.doc = $(this.sc, '.jr-doc');
      this.rows = $$(this.sc, '.jr-ph');
      this.line = $(this.sc, '.jr-line');
      this.rows.forEach((r, i) => {
        r.querySelector('.jr-a').insertAdjacentHTML('afterbegin', icon(i === 2 ? 'user-check' : 'arrow-right', 26, 'currentColor', 2.2));
      });
    },
    reset() { show([...this.rows, this.line], false); },
    steps: [
      {
        settle() {},
        fx() {
          this.from(this.doc, { opacity: 0, transform: 'translateY(-70px) rotate(-7deg) scale(.95)' }, { duration: 1000 });
          $$(this.doc, '.jr-req span').forEach((s, i) => this.from(s, { opacity: 0, transform: 'translateY(12px)' }, { delay: 650 + i * 80, duration: 450 }));
        },
      },
      {
        settle() { show([...this.rows, this.line], true); },
        fx() {
          this.from(this.line, { transform: 'scaleY(0)' }, { duration: 1300, easing: IO });
          this.rows.forEach((r, i) => {
            this.from(r, { opacity: 0, transform: 'translateX(46px)' }, { delay: 120 + i * 300, duration: 650 });
            this.from(r.querySelector('.jr-n'), { transform: 'scale(.3)' }, { delay: 120 + i * 300, duration: 650 });
          });
        },
      },
    ],
  });

  /* ---------- 6. Detection: collect, deduplicate, read ---------- */
  scene('p1find', {
    init() {
      const sc = this.sc;
      $(sc, '#p1-tuneps').innerHTML = `${icon('globe', 40, '#2FD9C7', 1.8)}<div class="nm">TUNEPS</div><div class="sb">Public procurement portal</div><span class="pill mono">Playwright robot</span>`;
      $(sc, '#p1-j360').innerHTML = `${icon('radar', 40, '#2FD9C7', 1.8)}<div class="nm">J360</div><div class="sb">Paid tender aggregator</div><span class="pill mono">JSON API</span>`;
      $(sc, '.p1-gate').innerHTML = `${icon('shield-check', 42, '#2FD9C7', 1.8)}${icon('list-checks', 34, '#A9B6CC', 1.8)}`;
      const lines = ['ANNEXE 2 · CCTP', 'Java / Spring Boot,', 'Angular ou React,', 'PostgreSQL, Docker', 'et Kubernetes, CI/CD,', 'sécurité applicative,', 'gestion des identités.', 'Trois références', 'similaires sur 5 ans.'];
      const html = lines.map((l, i) => `<div class="ln" style="${i ? '' : 'font-weight:800;margin-bottom:4px'}">${l}</div>`).join('');
      $(sc, '.p1-scan-layer').innerHTML = html;
      $(sc, '.p1-text-layer').innerHTML = html;
      const svg = $(sc, '.p1-path');
      const st = 'fill="none" stroke="#3A4C75" stroke-width="3" stroke-linecap="round" stroke-dasharray="2 10"';
      svg.innerHTML = `<path class="d1" d="M290 156 C 336 156, 330 300, 372 300" ${st}/>
        <path class="d2" d="M290 526 C 336 526, 330 400, 372 400" ${st}/>
        <path class="d3" d="M462 338 L 528 338" ${st}/>
        <path class="d4" d="M812 338 L 876 338" ${st}/>`;
      this.el = {
        portals: $$(sc, '.p1-portal'), gate: $(sc, '.p1-gate'), gateL: $(sc, '.p1-gate-l'),
        ao: $(sc, '.p1-ao'), x2: $(sc, '.p1-x2'), dedup: $(sc, '.p1-dedup'),
        dig: $(sc, '.p1-page.dig'), scan: $(sc, '.p1-page.scan'), scanL: $(sc, '.p1-scan-layer'), textL: $(sc, '.p1-text-layer'),
        bar: $(sc, '.p1-scanbar'), pcap: $(sc, '.p1-pcap'), d3: $(svg, '.d3'), d4: $(svg, '.d4'),
      };
    },
    reset() {
      const e = this.el;
      show([e.ao, e.dedup, e.dig, e.scan, e.pcap, e.d3, e.d4], false);
      e.textL.style.clipPath = 'inset(0 0 100% 0)';
      e.scanL.style.clipPath = 'inset(0 0 0 0)';
    },
    steps: [
      {
        settle() {},
        fx() {
          const e = this.el;
          e.portals.forEach((p, i) => this.from(p, { opacity: 0, transform: 'translateX(-36px)' }, { delay: i * 140 }));
          this.from(e.gate, { opacity: 0, transform: 'scaleY(.5)' }, { delay: 300, duration: 700 });
          const T = [[260, 156], [338, 214], [416, 300], [416, 338], [508, 338]];
          const J = [[260, 526], [338, 468], [416, 400], [416, 338], [508, 338]];
          for (let i = 0; i < 22; i++) {
            const pts = i % 2 ? J : T;
            const chip = this.temp(Object.assign(document.createElement('div'), { className: 'p1-chip', innerHTML: '<i></i><i></i><i style="width:60%"></i>' }));
            const tr = ([x, y], s = 1) => `translate(${x - 37}px, ${y - 25}px) scale(${s})`;
            const a = this.play(chip, [
              { transform: tr(pts[0], .7), opacity: 0, offset: 0 },
              { transform: tr(pts[1]), opacity: 1, offset: .24 },
              { transform: tr(pts[2], .9), opacity: 1, offset: .5 },
              { transform: tr(pts[3], .7), opacity: .9, offset: .72 },
              { transform: tr(pts[4], .5), opacity: 0, offset: 1 },
            ], { duration: 1500, delay: 500 + i * 120, easing: 'linear', fill: 'both' });
            if (a) a.finished.then(() => { chip.remove(); this.temps.delete(chip); }, () => {});
          }
        },
      },
      {
        settle() { show([this.el.ao, this.el.dedup, this.el.d3], true); },
        fx() {
          const e = this.el;
          const mk = () => this.temp(Object.assign(document.createElement('div'), { className: 'p1-ao', innerHTML: '<div class="a">AO 42/2026</div><div class="b">Plateforme SI</div>' }));
          const run = (pts) => this.play(mk(), pts.map(([dx, dy, o], i) => ({ transform: `translate(${dx}px, ${dy}px) scale(${i ? 1 : .6})`, opacity: o, offset: [0, .35, .72, 1][i] })), { duration: 1800, easing: IO, fill: 'forwards' });
          run([[-410, -182, 0], [-254, -38, 1], [0, -140, 1], [0, 0, 1]]);
          run([[-410, 188, 0], [-254, 38, 1], [0, 140, 1], [0, 0, 1]]);
          this.at(1800, () => { this.temps.forEach((t) => { if (t.classList.contains('p1-ao')) { t.remove(); this.temps.delete(t); } }); });
          this.from(e.ao, { opacity: 0 }, { delay: 1720, duration: 200 });
          this.from(e.x2, { opacity: 0, transform: 'scale(.2)' }, { delay: 1900, duration: 500 });
          const ring = this.temp(Object.assign(document.createElement('div'), { style: 'left:530px;top:286px;width:280px;height:104px;border-radius:14px;border:3px solid #2FD9C7;pointer-events:none;z-index:4' }));
          this.play(ring, [{ transform: 'scale(1)', opacity: 0 }, { transform: 'scale(1)', opacity: 1, offset: .01 }, { transform: 'scale(1.25)', opacity: 0 }], { delay: 1780, duration: 700, easing: 'ease-out' });
          this.from(e.dedup, { opacity: 0, transform: 'translateY(14px)' }, { delay: 2150 });
          this.from(e.d3, { opacity: 0 }, { delay: 1700 });
        },
      },
      {
        settle() {
          const e = this.el;
          show([e.dig, e.scan, e.pcap, e.d4], true);
          e.textL.style.clipPath = 'inset(0 0 0 0)';
          e.scanL.style.clipPath = 'inset(100% 0 0 0)';
        },
        fx() {
          const e = this.el;
          this.from(e.d4, { opacity: 0 });
          this.from(e.dig, { opacity: 0, transform: 'translateX(-90px) rotate(-3deg) scale(.9)' }, { duration: 700 });
          this.from(e.scan, { opacity: 0, transform: 'translateX(-90px) scale(.9)' }, { delay: 160, duration: 700 });
          const scan = { delay: 950, duration: 1900, easing: 'linear' };
          this.from(e.textL, { clipPath: 'inset(0 0 100% 0)' }, scan);
          this.from(e.scanL, { clipPath: 'inset(0% 0 0 0)' }, scan);
          this.play(e.bar, [{ transform: 'translateY(22px)', opacity: 1 }, { transform: 'translateY(318px)', opacity: 1 }], Object.assign({}, scan, { fill: 'none' }));
          $$(e.pcap, 'div').forEach((d, i) => this.from(d, { opacity: 0, transform: 'translateX(-14px)' }, { delay: i ? 2900 : 700 }));
        },
      },
    ],
  });

  /* ---------- 7. Detection: explainable score, then a notification ---------- */
  const CRIT = [
    ['Field of work', .38, .90, 'Custom software and integration: in the catalogue'],
    ['Deadline', .22, 1, 'Enough days left to prepare a response'],
    ['Keywords', .13, .60, '“microservices”, “API REST”, “cloud” found'],
    ['Location', .13, 1, '“Tunis” matches the preferred “Tunisie”'],
    ['Budget', .09, .70, '2.4 M TND, inside the usual range'],
    ['Buyer', .05, 1, 'A ministry, so a public buyer'],
  ];
  const TOTAL = CRIT.reduce((s, c) => s + c[1] * c[2], 0);
  scene('p1score', {
    init() {
      const sc = this.sc;
      $(sc, '.p1-crit').innerHTML = CRIT.map(([n, w, v, r]) => `<div class="cr">
        <div class="cr-a"><span class="cr-n">${n}</span><span class="cr-w">× ${w.toFixed(2)}</span><span class="cr-v">+${(w * v).toFixed(2)}</span></div>
        <div class="cr-bar"><i style="width:${v * 100}%"></i></div>
        <div class="cr-r">${r}</div></div>`).join('');
      const R = 112, C = 2 * Math.PI * R;
      this.C = C;
      const tick = (v, label, dx, dy, anchor) => {
        const a = (v * 360 - 90) * Math.PI / 180;
        const x1 = 150 + (R - 16) * Math.cos(a), y1 = 150 + (R - 16) * Math.sin(a), x2 = 150 + (R + 16) * Math.cos(a), y2 = 150 + (R + 16) * Math.sin(a);
        return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#F2F5F9" stroke-width="3"/>
          <text x="${x2 + dx}" y="${y2 + dy}" text-anchor="${anchor}" style="font:400 18px var(--mono);fill:#A9B6CC">${label}</text>`;
      };
      $(sc, '.p1-gauge svg').innerHTML = `<circle cx="150" cy="150" r="${R}" fill="none" stroke="#3A4C75" stroke-width="18"/>
        <circle class="arc" cx="150" cy="150" r="${R}" fill="none" stroke="#2FD9C7" stroke-width="18" stroke-linecap="round"
          stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - TOTAL)}" transform="rotate(-90 150 150)" style="filter:drop-shadow(0 0 10px rgba(47,217,199,.45))"/>
        ${tick(.5, '0.50', 0, 24, 'middle')}${tick(.75, '0.75', -8, 6, 'end')}`;
      $(sc, '.p1-toast .bell').innerHTML = icon('bell', 26, '#2FD9C7', 2);
      this.el = {
        rows: $$(sc, '.cr'), gauge: $(sc, '.p1-gauge'), arc: $(sc, '.arc'), num: $(sc, '.g-num'), band: $(sc, '.p1-band'),
        funnel: $(sc, '.p1-funnel'), toast: $(sc, '.p1-toast'),
      };
    },
    reset() { const e = this.el; show([...e.rows, e.gauge, e.band, e.funnel, e.toast], false); },
    steps: [
      {
        settle() { show(this.el.rows, true); },
        fx() {
          this.el.rows.forEach((r, i) => {
            const d = 150 + i * 170;
            this.from(r, { opacity: 0, transform: 'translateY(16px)' }, { delay: d });
            this.from(r.querySelector('.cr-bar i'), { width: '0%' }, { delay: d + 150, duration: 900 });
            const w = CRIT[i][1] * CRIT[i][2];
            this.count(r.querySelector('.cr-v'), w, { delay: d + 150, dur: 900, fmt: (v) => `+${v.toFixed(2)}` });
          });
        },
      },
      {
        settle() {
          const e = this.el;
          show([e.gauge, e.band, e.funnel], true);
          e.num.textContent = TOTAL.toFixed(2);
          $$(e.funnel, 'b[data-n]').forEach((b) => { b.textContent = b.dataset.n; });
        },
        fx() {
          const e = this.el;
          this.from(e.gauge, { opacity: 0, transform: 'scale(.9)' }, { duration: 500 });
          this.from(e.arc, { strokeDashoffset: `${this.C}px` }, { delay: 150, duration: 1500, easing: IO });
          this.count(e.num, TOTAL, { delay: 150, dur: 1500, fmt: (v) => v.toFixed(2) });
          this.from(e.band, { opacity: 0, transform: 'scale(.8)' }, { delay: 1550, duration: 450 });
          $$(e.funnel, '.lbl, .fn').forEach((f, i) => this.from(f, { opacity: 0, transform: 'translateY(10px)' }, { delay: 1900 + i * 200 }));
          $$(e.funnel, '.fn-bar').forEach((b, i) => this.from(b, { transform: 'scaleX(0)' }, { delay: 2100 + i * 200, duration: 900 }));
          $$(e.funnel, 'b[data-n]').forEach((b, i) => this.count(b, +b.dataset.n, { delay: 2100 + i * 200, dur: 900 }));
        },
      },
      {
        settle() { show(this.el.toast, true); },
        fx() {
          const t = this.el.toast;
          this.from(t, { opacity: 0, transform: 'translateY(-30px) scale(.96)' }, { duration: 600 });
          this.play(t.querySelector('.bell'), [{ boxShadow: '0 0 0 0 rgba(47,217,199,.75)' }, { boxShadow: '0 0 0 18px rgba(47,217,199,0)' }], { delay: 450, duration: 900, iterations: 2, easing: 'ease-out', fill: 'none' });
        },
      },
    ],
  });

  /* ---------- 8. Matching: read the requirements, embed the CVs ---------- */
  const REQS = ['Java / Spring Boot', 'Angular or React', 'PostgreSQL', 'Docker, Kubernetes', 'CI/CD', 'Security, identity', 'Public-sector transformation'];
  const STRIPS = ['Spring Boot microservices, bank', 'Kubernetes and GitLab CI/CD', 'PostgreSQL schema and tuning', 'MSc, software engineering'];
  scene('p2read', {
    init() {
      const sc = this.sc;
      $(sc, '.p2-reqs .chips').innerHTML = REQS.map((r) => `<span class="pill amber">${r}</span>`).join('');
      let seed = 7;
      const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
      $(sc, '.p2-strips').innerHTML = STRIPS.map((s) => `<div class="p2-strip"><div class="tx">${s}</div><div class="p2-vec">${Array.from({ length: 44 }, () => `<b style="height:${Math.round(18 + rnd() * 82)}%"></b>`).join('')}</div></div>`).join('')
        + '<div class="cap" style="margin-top:-2px">Passages of 1,200 characters. Each becomes 384 numbers.</div>';
      $(sc, '.p2-map svg').innerHTML = `<path class="lk" d="M47 104 L47 152" stroke="#2FD9C7" stroke-width="2.5" stroke-dasharray="5 6" fill="none"/>
        <path class="lk" d="M275 200 L275 238" stroke="#2FD9C7" stroke-width="2.5" stroke-dasharray="5 6" fill="none"/>`;
      const dots = $$(sc, '.p2-dot');
      dots[2].style.top = '182px'; dots[3].style.top = '236px';
      this.el = {
        art: $(sc, '.p2-art'), marks: $$(sc, '.p2-art mark'), reqs: $(sc, '.p2-reqs'), chips: $$(sc, '.p2-reqs .pill'),
        cv: $(sc, '.p2-cv'), strips: $(sc, '.p2-strips'), map: $(sc, '.p2-map'), dots, links: $$(sc, '.p2-map .lk'),
      };
      this.el.marks.forEach((m) => { m.style.transition = 'background-size .55s cubic-bezier(.16,1,.3,1)'; });
    },
    reset() {
      const e = this.el;
      e.marks.forEach((m) => m.classList.remove('on'));
      show([e.reqs, e.cv, e.strips, e.map], false);
    },
    steps: [
      {
        settle() {},
        fx() { this.from(this.el.art, { opacity: 0, transform: 'translateY(30px)' }, { duration: 700 }); },
      },
      {
        settle() { this.el.marks.forEach((m) => m.classList.add('on')); show(this.el.reqs, true); },
        fx() {
          const e = this.el;
          e.marks.forEach((m) => m.classList.remove('on'));
          this.from($(e.reqs, '.lbl'), { opacity: 0 }, { delay: 200 });
          e.marks.forEach((m, i) => {
            this.at(250 + i * 260, () => m.classList.add('on'));
            this.from(e.chips[i], { opacity: 0, transform: 'translateY(-18px) scale(.85)' }, { delay: 480 + i * 260, duration: 500 });
          });
        },
      },
      {
        settle() { show([this.el.cv, this.el.strips], true); },
        fx() {
          const e = this.el;
          this.from(e.cv, { opacity: 0, transform: 'translateY(26px)' }, { duration: 600 });
          $$(e.strips, '.p2-strip').forEach((s, i) => {
            this.from(s, { opacity: 0, transform: 'translateX(-230px) scaleX(.55)' }, { delay: 500 + i * 200, duration: 700 });
            $$(s, 'b').forEach((b, j) => this.from(b, { transform: 'scaleY(0)' }, { delay: 1000 + i * 200 + j * 14, duration: 380 }));
          });
          this.from($(e.strips, '.cap'), { opacity: 0 }, { delay: 1900 });
        },
      },
      {
        settle() { show(this.el.map, true); },
        fx() {
          const e = this.el;
          this.from(e.map, { opacity: 0, transform: 'translateY(20px)' }, { duration: 550 });
          e.dots.forEach((d, i) => this.from(d, { opacity: 0, transform: 'scale(.4)' }, { delay: 400 + i * 220, duration: 500 }));
          e.links.forEach((l, i) => this.from(l, { opacity: 0 }, { delay: 1100 + i * 400, duration: 500 }));
          this.from($(e.map, '.cap'), { opacity: 0 }, { delay: 1800 });
        },
      },
    ],
  });

  /* ---------- 9. Matching: hybrid score, veto, evidence ---------- */
  const PROF = [
    { id: 'A', role: 'Java / Spring architect', sim: .66, cov: 6 / 7, tech: 5 / 7 },
    { id: 'B', role: 'Full-stack, Angular + Spring', sim: .64, cov: 5 / 7, tech: 4 / 7 },
    { id: 'C', role: 'DevOps, Kubernetes', sim: .61, cov: 4 / 7, tech: 3 / 7 },
    { id: 'D', role: 'Junior Java developer', sim: .63, cov: 3 / 7, tech: 2 / 7 },
    { id: 'E', role: 'Data analyst, Power BI', sim: .60, cov: 1 / 7, tech: 0 },
    { id: 'F', role: 'Accountant, ERP user', sim: .62, cov: 1 / 7, tech: 0 },
  ];
  const BW = 300, ROW0 = 60, ROWH = 92;
  const hyb = (p) => .45 * p.sim + .35 * p.cov + .2 * p.tech;
  function rankState(k) {
    /* k = 0: similarity only. 1: hybrid. 2+: hybrid with the technology lock. */
    const veto = (p) => k >= 2 && p.tech === 0;
    const score = (p) => (k === 0 ? p.sim : veto(p) ? 0 : hyb(p));
    const order = [...PROF].sort((a, b) => (k === 0 ? b.sim - a.sim : hyb(b) - hyb(a)));
    const st = {};
    order.forEach((p, i) => {
      st[p.id] = {
        top: ROW0 + i * ROWH, score: score(p), veto: veto(p),
        w: k === 0 ? [p.sim * BW, 0, 0] : veto(p) ? [0, 0, 0] : [.45 * p.sim * BW, .35 * p.cov * BW, .2 * p.tech * BW],
      };
    });
    return st;
  }
  scene('p2rank', {
    init() {
      const board = $(this.sc, '.p2-board');
      board.insertAdjacentHTML('beforeend', PROF.map((p) => `<div class="rk" data-id="${p.id}">
        <div><div class="rk-id">PROFILE ${p.id}</div><div class="rk-r">${p.role}</div></div>
        <div class="rk-bar"><i style="background:#5B9BF0"></i><i style="background:#2FD9C7"></i><i style="background:#F08A4B"></i><span class="rk-veto">Refused: no required technology</span></div>
        <div class="rk-s">0.00</div></div>`).join(''));
      $(this.sc, '.p2-veto b').insertAdjacentHTML('afterbegin', icon('lock', 24, '#FF8E84', 2.2));
      this.rows = Object.fromEntries($$(board, '.rk').map((r) => [r.dataset.id, r]));
      this.el = {
        leg: $$(board, '.lg2, .lg3'), n0: $(this.sc, '.n0'), n2: $(this.sc, '.n2'),
        formula: $(this.sc, '.p2-formula'), veto: $(this.sc, '.p2-veto'), ev: $(this.sc, '.p2-ev'),
      };
    },
    setState(k) {
      const st = rankState(k);
      PROF.forEach((p) => {
        const r = this.rows[p.id], s = st[p.id];
        r.style.top = `${s.top}px`;
        $$(r, '.rk-bar i').forEach((seg, j) => { seg.style.width = `${s.w[j]}px`; });
        r.querySelector('.rk-s').textContent = s.score.toFixed(2);
        r.querySelector('.rk-veto').style.opacity = s.veto ? 1 : 0;
        r.classList.toggle('out', s.veto);
        r.classList.toggle('hl', k >= 3 && p.id === 'A');
      });
    },
    moveFrom(k) {
      const a = rankState(k - 1), b = rankState(k);
      PROF.forEach((p, i) => {
        const r = this.rows[p.id];
        const dy = a[p.id].top - b[p.id].top;
        if (dy) this.from(r, { transform: `translateY(${dy}px)` }, { delay: 500, duration: 900, easing: IO });
        $$(r, '.rk-bar i').forEach((seg, j) => { if (a[p.id].w[j] !== b[p.id].w[j]) this.from(seg, { width: `${a[p.id].w[j]}px` }, { delay: j * 160, duration: 700 }); });
        if (a[p.id].score !== b[p.id].score) this.count(r.querySelector('.rk-s'), b[p.id].score, { from: a[p.id].score, dur: 800, delay: 200, fmt: (v) => v.toFixed(2) });
        if (b[p.id].veto && !a[p.id].veto) this.from(r.querySelector('.rk-veto'), { opacity: 0, transform: 'translateX(-12px)' }, { delay: 500 + i * 60 });
      });
    },
    reset() { const e = this.el; show([...Object.values(this.rows), ...e.leg, e.n0, e.n2, e.formula, e.veto, e.ev], false); },
    steps: [
      {
        settle() { show([...Object.values(this.rows), this.el.n0], true); this.setState(0); },
        fx() {
          const st = rankState(0);
          PROF.forEach((p) => {
            const r = this.rows[p.id], d = (st[p.id].top - ROW0) / ROWH * 110;
            this.from(r, { opacity: 0, transform: 'translateX(-24px)' }, { delay: d });
            this.from(r.querySelector('.rk-bar i'), { width: '0px' }, { delay: 200 + d, duration: 800 });
          });
          this.from(this.el.n0, { opacity: 0 }, { delay: 1300 });
        },
      },
      {
        settle() { show([this.el.n0], false); show([...this.el.leg, this.el.formula], true); this.setState(1); },
        fx() {
          this.el.leg.forEach((l, i) => this.from(l, { opacity: 0 }, { delay: i * 160 }));
          this.from(this.el.formula, { opacity: 0, transform: 'translateX(24px)' }, { duration: 600 });
          $$(this.el.formula, '.fx-row').forEach((f, i) => this.from(f, { opacity: 0 }, { delay: 150 + i * 160 }));
          this.moveFrom(1);
        },
      },
      {
        settle() { show([this.el.veto, this.el.n2], true); this.setState(2); },
        fx() {
          this.from(this.el.veto, { opacity: 0, transform: 'translateX(24px)' });
          this.moveFrom(2);
          this.from(this.el.n2, { opacity: 0 }, { delay: 1100 });
        },
      },
      {
        settle() { show(this.el.ev, true); this.setState(3); },
        fx() {
          this.from(this.el.ev, { opacity: 0, transform: 'translateX(24px)' }, { delay: 250 });
          $$(this.el.ev, 'q em').forEach((m, i) => this.from(m, { color: getComputedStyle(this.el.ev).color }, { delay: 900 + i * 250, duration: 500 }));
        },
      },
    ],
  });

  /* ---------- 10. Selection: a person decides, then the record is locked ---------- */
  const CARDS = [
    { id: 'A', role: 'Java / Spring architect', sc: '0.74', dec: 'keep' },
    { id: 'B', role: 'Full-stack, Angular + Spring', sc: '0.65', dec: 'keep' },
    { id: 'C', role: 'DevOps, Kubernetes', sc: '0.56', dec: 'drop', note: 'Not available in October' },
    { id: 'D', role: 'Junior Java developer', sc: '0.49', dec: null, note: 'No decision yet: not examined' },
  ];
  scene('p3select', {
    init() {
      const sc = this.sc;
      $(sc, '.p3-cards').outerHTML = CARDS.map((c, i) => `<div class="sel" data-id="${c.id}" style="top:${i * 142}px">
        <div class="sel-a"><div><div class="sel-id">PROFILE ${c.id}</div><div class="sel-r">${c.role}</div></div>
          <span class="sel-sc">${c.sc}</span><span class="btn keep">${icon('user-check', 20)}Retain</span><span class="btn drop">${icon('x', 20)}Reject</span></div>
        <div class="sel-note" style="margin-right:52px">Reason (optional)</div>
        <span class="sel-lock" style="top:84px">${icon('lock', 24)}</span></div>`).join('');
      $(sc, '.validate .vi').innerHTML = icon('lock', 24, '#fff', 2.2);
      $(sc, '.p3-stamp .si').innerHTML = icon('lock', 26, '#FF8E84', 2.2);
      $$(sc, '.p3-fact .fi').forEach((f) => { f.innerHTML = icon(f.dataset.i, 30, '#2FD9C7', 1.9); });
      $(this.slide, '.who-note .ni').innerHTML = icon('cpu', 22, '#A9B6CC', 1.9);
      this.cards = $$(sc, '.sel');
      this.el = { val: $(sc, '.validate'), vt: $(sc, '.validate .vt'), stamp: $(sc, '.p3-stamp'), facts: $$(sc, '.p3-fact') };
    },
    decide(i, on) {
      const c = CARDS[i], card = this.cards[i], note = card.querySelector('.sel-note');
      card.classList.toggle('keep', on && c.dec === 'keep');
      card.classList.toggle('drop', on && c.dec === 'drop');
      card.querySelector('.btn.keep').classList.toggle('on', on && c.dec === 'keep');
      card.querySelector('.btn.drop').classList.toggle('on', on && c.dec === 'drop');
      note.textContent = on && c.note ? c.note : 'Reason (optional)';
      note.classList.toggle('filled', !!(on && c.note && c.dec));
    },
    lock(on) {
      this.el.val.classList.toggle('done', on);
      this.el.vt.textContent = on ? 'Selection validated' : 'Validate the selection';
      this.cards.forEach((c) => c.classList.toggle('frozen', on));
    },
    reset() {
      show([...this.cards, this.el.val, this.el.stamp, ...this.el.facts], false);
      CARDS.forEach((_, i) => this.decide(i, false));
      this.lock(false);
    },
    steps: [
      {
        settle() { show([...this.cards, this.el.val], true); },
        fx() {
          this.cards.forEach((c, i) => this.from(c, { opacity: 0, transform: 'translateY(22px)' }, { delay: i * 120 }));
          this.from(this.el.val, { opacity: 0 }, { delay: 600 });
        },
      },
      {
        settle() { CARDS.forEach((_, i) => this.decide(i, true)); },
        fx() {
          CARDS.forEach((_, i) => this.decide(i, false));
          const btn = (i, kind) => { const p = this.pos(this.cards[i].querySelector(`.btn.${kind}`)); return [p.x + p.w / 2, p.y + p.h / 2]; };
          const note = this.pos(this.cards[2].querySelector('.sel-note'));
          const [ax, ay] = btn(0, 'keep'), [bx, by] = btn(1, 'keep'), [cx, cy] = btn(2, 'drop');
          const path = [[900, 640, 0], [ax, ay, 700], [ax, ay, 900], [bx, by, 1400], [bx, by, 1600], [cx, cy, 2100], [cx, cy, 2300], [note.x + 120, note.y + 18, 2700], [note.x + 120, note.y + 18, 3500], [note.x + 160, note.y + 60, 3800]];
          this.cursor(path.map(([x, y, t]) => [x - 3, y - 2, t]), { dur: 3800, clicks: [[ax, ay, 760], [bx, by, 1460], [cx, cy, 2160], [note.x + 120, note.y + 18, 2760]] });
          this.at(780, () => this.decide(0, true));
          this.at(1480, () => this.decide(1, true));
          this.at(2180, () => {
            this.decide(2, true);
            const n = this.cards[2].querySelector('.sel-note');
            n.textContent = 'Reason (optional)'; n.classList.remove('filled');
          });
          const typed = CARDS[2].note;
          for (let k = 1; k <= typed.length; k++) {
            this.at(2800 + k * 32, () => { const n = this.cards[2].querySelector('.sel-note'); n.textContent = typed.slice(0, k); n.classList.add('filled'); });
          }
          this.at(3700, () => this.decide(3, true));
        },
      },
      {
        settle() { this.lock(true); show([this.el.stamp, ...this.el.facts], true); },
        fx() {
          this.lock(false);
          const v = this.pos(this.el.val);
          const x = v.x + v.w / 2, y = v.y + v.h / 2;
          this.cursor([[x + 300, y - 60, 0], [x, y, 600], [x, y, 900], [x + 40, y + 60, 1200]], { dur: 1200, clicks: [[x, y, 660]] });
          this.at(680, () => { this.el.val.classList.add('done'); this.el.vt.textContent = 'Selection validated'; });
          this.cards.forEach((c, i) => this.at(900 + i * 110, () => c.classList.add('frozen')));
          this.from(this.el.stamp, { opacity: 0, transform: 'scale(1.25)' }, { delay: 1200, duration: 450 });
          this.el.facts.forEach((f, i) => this.from(f, { opacity: 0, transform: 'translateY(14px)' }, { delay: 1700 + i * 260 }));
        },
      },
    ],
  });

  /* ---------- 11. Dossier: template fill, rewording, guards ---------- */
  const FIELDS = [
    ['Name', '{{ nom }}', 'Profile A'], ['Position', '{{ poste }}', 'Software architect'], ['Experience', '{{ annees }}', '12 years'],
    ['Languages', '{{ langues }}', 'French, English, Arabic'], ['Missions', '{{ missions }}', '4 missions, adapted →'], ['Education', '{{ formation }}', 'MSc, software engineering'],
  ];
  const KINDS = [['Adapted CV', 'template + optional LLM', 1], ['Expert sheet', 'template'], ['Compliance matrix', 'no model'], ['Cover letter', 'LLM, with a fallback', 1], ['Proposal .pptx', 'from stored records']];
  scene('p4draft', {
    init() {
      const sc = this.sc;
      $(sc, '.p4-tpl dl').innerHTML = FIELDS.map(([l, ph, v]) => `<div class="tf"><dt>${l}</dt><dd><span class="ph">${ph}</span><span class="val">${v}</span></dd></div>`).join('');
      $(sc, '.p4-tpl .ti').innerHTML = icon('file-code-2', 20, '#4A5875', 2);
      $(sc, '.p4-kinds').innerHTML = `<div class="lbl" style="margin-bottom:6px">Five documents, one dossier</div>` + KINDS.map(([n, h, llm]) => `<div class="kd"><span>${n}</span><span class="${llm ? 'llm' : ''}">${h}</span></div>`).join('');
      $(sc, '.p4-arrow .ai').innerHTML = icon('cloud', 22, '#F5B83D', 2);
      this.el = {
        tpl: $(sc, '.p4-tpl'), ph: $$(sc, '.tf .ph'), val: $$(sc, '.tf .val'), kinds: $(sc, '.p4-kinds'),
        src: $(sc, '.p4-box.src'), arrow: $(sc, '.p4-arrow'), a1: $(sc, '.p4-box.a1'), guards: $(sc, '.p4-guards'), gd: $$(sc, '.gd'),
        a2: $(sc, '.p4-box.a2'), bad: $$(sc, '.p4-box.a2 s'),
      };
    },
    guard(state) {
      /* state: { tech, acr, year, sem } with 'pass', 'fail' or '' */
      this.el.gd.forEach((g) => {
        const s = state[g.dataset.g] || '';
        g.classList.toggle('pass', s === 'pass');
        g.classList.toggle('fail', s === 'fail');
        g.querySelector('.mk').textContent = s === 'pass' ? '✓' : s === 'fail' ? '✗' : '·';
      });
    },
    strike(on) { this.el.bad.forEach((s) => { s.classList.toggle('bad', on); s.style.setProperty('--strike', on ? 1 : 0); }); },
    reset() {
      const e = this.el;
      e.ph.forEach((p) => { p.style.opacity = 1; });
      show(e.val, false);
      show([e.kinds, e.src, e.arrow, e.a1, e.guards, e.a2], false);
      this.guard({}); this.strike(false);
    },
    steps: [
      {
        settle() { const e = this.el; e.ph.forEach((p) => { p.style.opacity = 0; }); show([...e.val, e.kinds], true); },
        fx() {
          const e = this.el;
          this.from(e.tpl, { opacity: 0, transform: 'translateY(24px)' });
          e.ph.forEach((p, i) => {
            const d = 600 + i * 300;
            this.from(p, { opacity: 1 }, { delay: d, duration: 220 });
            this.from(e.val[i], { clipPath: 'inset(0 100% 0 0)' }, { delay: d + 160, duration: 520, easing: 'steps(16, end)' });
          });
          $$(e.kinds, '.lbl, .kd').forEach((k, i) => this.from(k, { opacity: 0, transform: 'translateX(-14px)' }, { delay: 2500 + i * 110 }));
        },
      },
      {
        settle() { show([this.el.src, this.el.arrow, this.el.a1, this.el.guards], true); this.guard({ tech: 'pass', acr: 'pass', year: 'pass', sem: 'pass' }); },
        fx() {
          const e = this.el;
          this.guard({});
          this.from(e.src, { opacity: 0, transform: 'translateY(16px)' });
          this.from(e.arrow, { opacity: 0 }, { delay: 350 });
          this.from(e.a1, { opacity: 0 }, { delay: 600, duration: 300 });
          this.from(e.a1.querySelector('.tx'), { clipPath: 'inset(0 100% 0 0)' }, { delay: 700, duration: 1300, easing: 'linear' });
          this.from(e.guards, { opacity: 0 }, { delay: 1600 });
          ['tech', 'acr', 'year', 'sem'].forEach((g, i) => this.at(2100 + i * 220, () => {
            const st = {}; ['tech', 'acr', 'year', 'sem'].slice(0, i + 1).forEach((x) => { st[x] = 'pass'; }); this.guard(st);
          }));
          this.from(e.a1.querySelector('.vd'), { opacity: 0 }, { delay: 3000 });
        },
      },
      {
        settle() { show(this.el.a2, true); this.guard({ tech: 'fail', acr: 'pass', year: 'fail', sem: 'pass' }); this.strike(true); },
        fx() {
          const e = this.el;
          this.guard({ tech: 'pass', acr: 'pass', year: 'pass', sem: 'pass' });
          this.strike(false);
          this.from(e.a2, { opacity: 0 }, { duration: 300 });
          this.from(e.a2.querySelector('.tx'), { clipPath: 'inset(0 100% 0 0)' }, { delay: 150, duration: 1100, easing: 'linear' });
          this.at(1500, () => { this.guard({ tech: 'fail', acr: 'pass', year: 'pass', sem: 'pass' }); e.bad[0].classList.add('bad'); e.bad[0].style.setProperty('--strike', 1); });
          this.at(1850, () => { this.guard({ tech: 'fail', acr: 'pass', year: 'fail', sem: 'pass' }); e.bad[1].classList.add('bad'); e.bad[1].style.setProperty('--strike', 1); });
          this.at(1500, () => this.play(e.gd[0], [{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(0)' }], { duration: 320, fill: 'none', easing: 'ease-out' }));
          this.at(1850, () => this.play(e.gd[2], [{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(0)' }], { duration: 320, fill: 'none', easing: 'ease-out' }));
          this.from(e.a2.querySelector('.vd'), { opacity: 0, transform: 'translateY(8px)' }, { delay: 2300 });
        },
      },
    ],
  });

  /* ---------- 12. Dossier: checks, approval, export, and the loop back ---------- */
  scene('p4approve', {
    init() {
      const sc = this.sc;
      $(sc, '.p4-val .vi').innerHTML = icon('stamp', 26, '#FF8E84', 2);
      $(sc, '.p4-zip .zi').innerHTML = icon('package-check', 34, '#2FD9C7', 1.9);
      const m = 'marker-end="url(#lp-arrow)" fill="none" stroke="#2FD9C7" stroke-width="3" stroke-linecap="round" style="stroke-dasharray:1 1"';
      $(sc, '.p4-loop svg').innerHTML = `<defs><marker id="lp-arrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#2FD9C7"/></marker></defs>
        <path class="lp" pathLength="1" d="M150 -46 L150 84" ${m}/>
        <path class="lp" pathLength="1" d="M338 142 L408 142" ${m}/>
        <path class="lp" pathLength="1" d="M758 142 L828 142" ${m}/>
        <text x="166" y="30" style="font:600 19px var(--body);fill:#A9B6CC">once approved</text>`;
      this.el = {
        docs: $$(sc, '.p4-doc'), wm: $(sc, '.wm'), stamp: $(sc, '.stamp'), checks: $(sc, '.p4-checks'), ck: $$(sc, '.ck'), t: $(sc, '.p4-checks .ck-t'),
        val: $(sc, '.p4-val'), zip: $(sc, '.p4-zip'), li: $$(sc, '.p4-zip li'), pill: $(sc, '.p4-zip .pill').parentNode, loop: $(sc, '.p4-loop'), lp: $$(sc, '.lp'), nodes: $$(sc, '.lp-node'),
      };
    },
    reset() {
      const e = this.el;
      show([e.checks, e.stamp, e.val, e.zip, e.loop], false);
      e.wm.style.opacity = 1;
    },
    steps: [
      {
        settle() { show(this.el.checks, true); this.el.t.textContent = 'adapted CV: 289 ms'; },
        fx() {
          const e = this.el;
          e.docs.forEach((d, i) => this.from(d, { opacity: 0, transform: `translateY(36px) rotate(${[5, 2, 0][i]}deg)` }, { delay: (2 - i) * 120 }));
          this.from($(e.checks, '.lbl'), { opacity: 0 }, { delay: 500 });
          e.ck.forEach((c, i) => this.from(c, { opacity: 0, transform: 'translateX(-14px)' }, { delay: 700 + i * 220 }));
          this.from(e.t, { opacity: 0 }, { delay: 1600 });
          this.count(e.t, 289, { delay: 1600, dur: 700, fmt: (v) => `adapted CV: ${Math.round(v)} ms` });
        },
      },
      {
        settle() { show([this.el.stamp, this.el.val], true); this.el.wm.style.opacity = 0; },
        fx() {
          const e = this.el;
          this.from(e.val, { opacity: 0, transform: 'translateX(24px)' });
          this.from(e.wm, { opacity: 1 }, { delay: 700, duration: 450 });
          this.from(e.stamp, { opacity: 0, transform: 'rotate(-9deg) scale(1.7)' }, { delay: 600, duration: 360, easing: 'cubic-bezier(.5, 0, .75, 0)' });
        },
      },
      {
        settle() { show(this.el.zip, true); },
        fx() {
          const e = this.el;
          this.from(e.zip, { opacity: 0, transform: 'scale(.92)' });
          [[150, 200], [190, 210], [230, 205]].forEach(([x, y], i) => {
            const d = this.temp(Object.assign(document.createElement('div'), { className: 'paper', style: `left:${x}px;top:${y}px;width:64px;height:84px;z-index:6` }));
            this.play(d, [
              { transform: 'translate(0, 0) scale(1)', opacity: 0 },
              { transform: 'translate(0, -30px) scale(1)', opacity: 1, offset: .2 },
              { transform: `translate(${880 - x}px, ${40 - y}px) scale(.5)`, opacity: 0 },
            ], { delay: 300 + i * 180, duration: 1000, easing: IO, fill: 'both' });
          });
          e.li.forEach((l, i) => this.from(l, { opacity: 0, transform: 'translateX(-10px)' }, { delay: 900 + i * 140 }));
          this.from(e.pill, { opacity: 0 }, { delay: 1700 });
        },
      },
      {
        settle() { show(this.el.loop, true); },
        fx() {
          const e = this.el;
          e.lp.forEach((p, i) => this.from(p, { strokeDashoffset: '1px' }, { delay: [0, 900, 1700][i], duration: 600, easing: IO }));
          e.nodes.forEach((n, i) => this.from(n, { opacity: 0, transform: 'translateY(14px)' }, { delay: [450, 1300, 2100][i] }));
          this.from($(e.loop, 'text'), { opacity: 0 }, { delay: 300 });
        },
      },
    ],
  });
})();
