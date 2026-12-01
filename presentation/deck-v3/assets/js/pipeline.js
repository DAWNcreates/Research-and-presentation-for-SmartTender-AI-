/* Isometric pieces, the 23-step pipeline, its camera and its pop-ups. */
(function () {
  const COLORS = {
    rule: { top: '#1F7C9F', left: '#005476', right: '#003D57', icon: '#FFFFFF' },
    local: { top: '#33C7B9', left: '#00AA9B', right: '#008578', icon: '#19294B' },
    llm: { top: '#FFD877', left: '#F5B83D', right: '#CF9427', icon: '#19294B' },
    human: { top: '#FF8278', left: '#FD4640', right: '#CF2F2A', icon: '#19294B' },
    slate: { top: '#E9EDF3', left: '#C5CEDB', right: '#AEB9CA', icon: '#19294B' },
    navy: { top: '#34497A', left: '#22355E', right: '#182748', icon: '#FFFFFF' },
  };
  const TAN30 = Math.tan(Math.PI / 6);

  /* One rounded isometric block: top-face centre at (cx, cy). */
  function block(cx, cy, w, h, c) {
    const a = w / 2, b = a * TAN30;
    const T = `${cx},${cy - b}`, R = `${cx + a},${cy}`, B = `${cx},${cy + b}`, L = `${cx - a},${cy}`;
    const Bd = `${cx},${cy + b + h}`, Rd = `${cx + a},${cy + h}`, Ld = `${cx - a},${cy + h}`;
    return `<g stroke-linejoin="round" stroke-width="6">
      <polygon points="${L} ${B} ${Bd} ${Ld}" fill="${c.left}" stroke="${c.left}"/>
      <polygon points="${R} ${B} ${Bd} ${Rd}" fill="${c.right}" stroke="${c.right}"/>
      <polygon points="${T} ${R} ${B} ${L}" fill="${c.top}" stroke="${c.top}"/>
    </g>`;
  }
  function shadow(cx, cy, w, h) {
    const a = w / 2 + 5, b = a * TAN30, y = cy + h + 10, x = cx + 7;
    return `<polygon points="${x},${y - b} ${x + a},${y} ${x},${y + b} ${x - a},${y}" fill="#19294B" opacity=".16" filter="url(#iso-soft)"/>`;
  }
  /* A Lucide icon lying on a block's top face. */
  function faceIcon(name, cx, cy, size, color) {
    const s = size / 24;
    return `<g transform="translate(${cx} ${cy}) matrix(.866 .5 -.866 .5 0 0) scale(${s}) translate(-12 -12)" fill="none" stroke="${color}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${window.ICONS[name] || ''}</g>`;
  }
  function floorRing(cx, cy, w, dashed, color) {
    const a = w / 2 + 13, b = a * TAN30;
    return `<polygon points="${cx},${cy - b} ${cx + a},${cy} ${cx},${cy + b} ${cx - a},${cy}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linejoin="round" ${dashed ? 'stroke-dasharray="7 6"' : ''}/>`;
  }

  /* Type grammar: colour and shape. LLM floats above a dashed footprint; a person stands in a solid ring. */
  function typedBlock(type, cx, cy, w, h, iconName) {
    const c = COLORS[type];
    let out = '';
    const floor = cy + h;
    if (type === 'llm') {
      out += floorRing(cx, floor, w, true, '#9A6400');
      out += block(cx, cy - 11, w, h, c);
      out += faceIcon(iconName, cx, cy - 11, w * .4, c.icon);
      return out;
    }
    out += shadow(cx, cy, w, h);
    if (type === 'human') out += floorRing(cx, floor, w, false, '#C8341F');
    out += block(cx, cy, w, h, c);
    if (type === 'local') {
      const a = w * .4, b = a * TAN30;
      out += `<polygon points="${cx},${cy - b} ${cx + a},${cy} ${cx},${cy + b} ${cx - a},${cy}" fill="none" stroke="#19294B" stroke-width="1.6" opacity=".55"/>`;
    }
    out += faceIcon(iconName, cx, cy, w * .4, c.icon);
    return out;
  }

  window.ISO = { COLORS, TAN30, block, shadow, faceIcon, floorRing, typedBlock };

  /* ---------- Layout ---------- */
  const COL = (i) => 211 + i * 214;
  const VIEW_TOP = 186;
  const LANES = { 1: { y: 6, h: 216 }, 2: { y: 234, h: 324 }, 3: { y: 570, h: 240 } };
  const W = 96, H = 30, B = (W / 2) * TAN30;

  function geometry(n) {
    const lane = LANES[n.m];
    const cy = n.m === 2 ? (n.track === 0 ? lane.y + 66 : lane.y + 178) : lane.y + 70;
    return { cx: COL(n.col), cy, mid: cy + 15 };
  }

  function elbow(points, r = 14) {
    let d = `M${points[0][0]} ${points[0][1]}`;
    for (let i = 1; i < points.length - 1; i++) {
      const [px, py] = points[i - 1], [x, y] = points[i], [nx, ny] = points[i + 1];
      const v1 = Math.hypot(x - px, y - py), v2 = Math.hypot(nx - x, ny - y);
      const rr = Math.min(r, v1 / 2, v2 / 2);
      const ax = x + ((px - x) / v1) * rr, ay = y + ((py - y) / v1) * rr;
      const bx = x + ((nx - x) / v2) * rr, by = y + ((ny - y) / v2) * rr;
      d += ` L${ax} ${ay} Q${x} ${y} ${bx} ${by}`;
    }
    const last = points[points.length - 1];
    return `${d} L${last[0]} ${last[1]}`;
  }

  function buildLinks(by) {
    const g = (id) => geometry(by[id]);
    const edge = (id, side) => { const p = g(id); return [p.cx + side * (W / 2 + 12), p.mid]; };
    const straight = (a, b) => elbow([edge(a, 1), edge(b, -1)]);
    const links = [];
    const add = (id, from, to, d, cls = '', module = by[from] ? by[from].m : 1) => links.push({ id, from, to, d, cls, module });

    const m1 = ['sources', 'validation', 'dedup', 'storage', 'extraction', 'indexing', 'relevance', 'notify'];
    m1.slice(1).forEach((id, i) => add(`${m1[i]}-${id}`, m1[i], id, straight(m1[i], id)));

    const rel = g('relevance'), req = g('requirements');
    const bx = COL(6) + 107;
    add('relevance-requirements', 'relevance', 'requirements',
      elbow([[bx, rel.mid], [bx, LANES[2].y - 6], [req.cx, LANES[2].y - 6], [req.cx, req.cy - B - 22]]), '', 2);

    const m2 = ['cv', 'criteria', 'embed', 'search', 'hybrid', 'ranked'];
    m2.slice(1).forEach((id, i) => add(`${m2[i]}-${id}`, m2[i], id, straight(m2[i], id), '', 2));
    const search = g('search');
    add('requirements-search', 'requirements', 'search', elbow([[req.cx, req.cy + B + H + 6], [search.cx, search.cy - B - 8]]), '', 2);

    const ranked = g('ranked'), sel = g('shortlist');
    const rx = COL(6) + 150;
    add('ranked-shortlist', 'ranked', 'shortlist',
      elbow([edge('ranked', 1), [rx, ranked.mid], [rx, LANES[3].y - 6], [112, LANES[3].y - 6], [112, sel.mid], edge('shortlist', -1)]), '', 3);

    const m3 = ['shortlist', 'template', 'recall', 'reword', 'guards', 'render', 'approve', 'export'];
    m3.slice(1).forEach((id, i) => add(`${m3[i]}-${id}`, m3[i], id, straight(m3[i], id), '', 3));

    const ap = g('approve'), rc = g('recall');
    const ly = LANES[3].y + 226;
    add('approve-recall', 'approve', 'recall',
      elbow([[COL(6) + 107, ap.mid], [COL(6) + 107, ly], [COL(2) - 107, ly], [COL(2) - 107, rc.mid]]), 'loop', 3);
    return links;
  }

  function nameLines(n) { return n.name.split('\n'); }
  /* Mono is for identifiers and measurements; prose stays in the body face. */
  function codeLike(s) { return /[_/{}()=+]|^POST|^GET|^\.|\d+\s?(ms|s|MB|GB)\b|^\d[\d,.]*$|SHA-|UUID|mistral-|MANIFESTE|task_|threshold|≥|≤|<|fra\+/.test(s) ? 'code' : ''; }

  function nodeSVG(n) {
    const { cx, cy } = geometry(n);
    const lines = nameLines(n);
    const sideLabel = n.id === 'requirements';
    let label;
    if (sideLabel) {
      label = `<text class="nname" x="${cx + 74}" y="${cy + 6}">${n.name}</text><text class="nkey ${codeLike(n.key)}" x="${cx + 74}" y="${cy + 31}">${n.key}</text>`;
    } else {
      const base = cy + B + H + 34;
      label = lines.map((l, i) => `<text class="nname" x="${cx}" y="${base + i * 25}" text-anchor="middle">${l}</text>`).join('')
        + `<text class="nkey ${codeLike(n.key)}" x="${cx}" y="${base + lines.length * 25 - 1}" text-anchor="middle">${n.key}</text>`;
    }
    const hitX = sideLabel ? cx - 60 : cx - 100;
    const hitW = sideLabel ? 280 : 200;
    return `<g class="node" data-id="${n.id}" tabindex="0" role="button" aria-label="${n.name.replace('\n', ' ')}: open details">
      <rect x="${hitX}" y="${cy - B - 14}" width="${hitW}" height="${sideLabel ? 120 : 196}" fill="transparent"/>
      <g class="lift">${typedBlock(n.type, cx, cy, W, H, n.icon)}</g>
      ${label}
    </g>`;
  }

  function legendItem(type) {
    const d = window.PIPELINE.types[type];
    const small = typedBlock(type, 22, 18, 30, 10, 'x').replace(/<g transform="translate[\s\S]*?<\/g>/, '');
    return `<div><svg width="44" height="40" viewBox="0 0 44 40" style="overflow:visible">${small}</svg>${d.label}</div>`;
  }

  /* ---------- Pop-up ---------- */
  const Popup = {
    wrap: null, panel: null, order: [], current: -1, host: null,
    isOpen() { return this.current >= 0; },
    onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); this.close(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); this.step(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); this.step(-1); }
    },
    step(dir) {
      const next = this.current + dir;
      if (next >= 0 && next < this.order.length) this.render(next);
    },
    render(i) {
      this.current = i;
      const n = this.order[i];
      this.host.querySelectorAll('.node.current').forEach((x) => x.classList.remove('current'));
      const el = this.host.querySelector(`.node[data-id="${n.id}"]`);
      if (el) el.classList.add('current');
      this.panel.innerHTML = popupHTML(n, i, this.order.length);
      this.panel.querySelector('.pop-x').addEventListener('click', () => this.close());
      this.panel.setAttribute('tabindex', '-1');
      this.panel.focus({ preventScroll: true });
    },
    open(id, origin) {
      const i = this.order.findIndex((n) => n.id === id);
      this.wrap.classList.add('open');
      this.host.classList.add('pop-on');
      this.render(i);
      if (origin) this.panel.style.transformOrigin = `${origin.x - this.panel.offsetLeft}px ${origin.y - this.panel.offsetTop}px`;
      void this.wrap.offsetWidth;
      this.wrap.classList.add('show');
    },
    close() {
      const n = this.order[this.current];
      this.current = -1;
      this.wrap.classList.remove('show');
      this.host.classList.remove('pop-on');
      this.host.querySelectorAll('.node.current').forEach((x) => x.classList.remove('current'));
      setTimeout(() => { if (this.current < 0) this.wrap.classList.remove('open'); }, Deck.REDUCED ? 0 : 280);
      const el = n && this.host.querySelector(`.node[data-id="${n.id}"]`);
      if (el) el.focus({ preventScroll: true });
    },
  };

  function popupHTML(n, i, total) {
    const type = window.PIPELINE.types[n.type];
    const mod = window.PIPELINE.modules[n.m - 1];
    const typeColor = { rule: 'var(--deep)', local: 'var(--primary-ink)', llm: 'var(--llm-ink)', human: 'var(--coral-ink)' }[n.type];
    let side = '';
    if (n.screen) {
      const s = n.screen;
      const calls = s.calls || [];
      const dots = calls.map((c, k) => `<span class="callout" style="left:${c.x}%;top:${c.y}%">${k + 1}</span>`).join('');
      const frameWidth = s.w ? `style="width:${s.w}px;align-self:center"` : '';
      side = `<div class="frame" ${frameWidth}>
          <div class="frame-bar"><i></i><i></i><i></i><span>localhost:3000${s.url}</span></div>
          <div class="frame-shot ${calls.length ? '' : 'clip'}"><img src="assets/screens/${s.src}.png" alt="SmartTender screen, ${n.name.replace('\n', ' ')}">${dots}</div>
        </div>`;
      if (calls.length) side += `<div class="calls">${calls.map((c, k) => `<div><b>${k + 1}</b>${c.text}</div>`).join('')}</div>`;
      if (s.note) side += `<p class="spec-note">${s.note}</p>`;
    } else if (n.spec) {
      side = `<div class="spec">${n.spec.rows.map((r) => `<div class="row"><span class="${codeLike(r[0])}">${r[0]}</span><span class="${codeLike(r[1])}">${r[1]}</span></div>`).join('')}</div>`
        + (n.spec.note ? `<p class="spec-note">${n.spec.note}</p>` : '');
    }
    return `<div class="pop-head">
        <span class="pop-num">${String(i + 1).padStart(2, '0')} / ${total}</span>
        <div class="pop-name">${n.name.replace('\n', ' ')}</div>
        <span class="pop-type" style="color:${typeColor}">${Deck.icon(type.icon, 22, typeColor)}${n.typeLabel || type.label}</span>
        <button class="pop-x" aria-label="Close">${Deck.icon('x', 26)}</button>
      </div>
      <div class="pop-body">
        <div class="pop-text">
          <div><div class="pop-h">In plain words</div><p class="pop-p">${n.what}</p></div>
          <div><div class="pop-h">Why</div><p class="pop-p">${n.why}</p></div>
          <div class="pop-facts">${n.facts.slice(0, n.id === 'relevance' ? 7 : 3).map((f) => `<span class="chip ${codeLike(f)}">${f}</span>`).join('')}</div>
        </div>
        <div class="pop-side">${side}</div>
      </div>
      <div class="pop-foot"><span>${mod.title}</span><span style="margin-left:auto"><kbd>←</kbd> <kbd>→</kbd> neighbouring step &nbsp; <kbd>Esc</kbd> close</span></div>`;
  }
  Deck.popup = Popup;
  Deck.popupHTML = popupHTML;

  /* ---------- Controller ---------- */
  Deck.register('pipeline', {
    builds: 4,
    init(slide) {
      const data = window.PIPELINE;
      const by = Object.fromEntries(data.nodes.map((n) => [n.id, n]));
      this.by = by; this.slide = slide;
      this.links = buildLinks(by);
      Popup.order = ['sources', 'validation', 'dedup', 'storage', 'extraction', 'indexing', 'relevance', 'notify', 'cv', 'criteria', 'embed', 'requirements', 'search', 'hybrid', 'ranked', 'shortlist', 'template', 'recall', 'reword', 'guards', 'render', 'approve', 'export'].map((id) => by[id]);
      Popup.host = slide;

      slide.querySelector('.legend').innerHTML = ['rule', 'local', 'llm', 'human'].map(legendItem).join('');

      const lanes = data.modules.map((m) => {
        const l = LANES[m.id];
        return `<g class="lane-g" data-m="${m.id}"><rect class="lane" x="96" y="${l.y}" width="1728" height="${l.h}" rx="14"/>
          <text class="lane-title" x="132" y="${l.y + 36}">${m.title}</text>
          <text class="lane-note" x="1800" y="${l.y + 33}" text-anchor="end">${m.note}</text></g>`;
      }).join('');

      const paths = this.links.map((l) => `<path class="link ${l.cls}" id="lk-${l.id}" data-m="${l.module}" d="${l.d}" ${l.cls ? '' : 'marker-end="url(#arrow)"'}/>`).join('');
      const sideNotes = `<text class="lane-note" x="132" y="${LANES[2].y + 112}">Indexed once, when a CV is imported</text>
        <text class="lane-note" x="1330" y="${LANES[2].y + 74}">Searched on demand, when a person opens a tender</text>`;
      const loopLabel = `<g class="loop-label" data-m="3"><rect x="${COL(4) - 210}" y="${LANES[3].y + 213}" width="420" height="26" fill="var(--surface)"/><text class="lane-note" x="${COL(4)}" y="${LANES[3].y + 232}" text-anchor="middle" style="fill:var(--primary-ink)">Approved text guides the style of later drafts</text></g>`;

      slide.querySelector('.world').innerHTML = `<svg width="1920" height="830" viewBox="0 0 1920 830">
        <defs>
          <filter id="iso-soft" x="-40%" y="-80%" width="180%" height="260%"><feGaussianBlur stdDeviation="7"/></filter>
          <marker id="arrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse"><path d="M1 1 L8 5 L1 9" fill="none" stroke="#005476" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></marker>
        </defs>
        ${lanes}${sideNotes}${paths}${loopLabel}
        ${data.nodes.map(nodeSVG).join('')}
      </svg>`;

      slide.querySelectorAll('.node').forEach((el) => {
        const open = () => {
          const r = el.getBoundingClientRect(), st = document.getElementById('stage').getBoundingClientRect();
          const s = st.width / 1920;
          Popup.open(el.dataset.id, { x: (r.left + r.width / 2 - st.left) / s, y: (r.top + 60 - st.top) / s });
        };
        el.addEventListener('click', (e) => { e.stopPropagation(); open(); });
        el.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.stopPropagation(); e.preventDefault(); open(); } });
      });

      Popup.wrap = slide.querySelector('.pop-wrap');
      Popup.panel = slide.querySelector('.pop');
      Popup.wrap.addEventListener('click', (e) => { if (e.target === Popup.wrap) Popup.close(); });
    },
    leave() {
      if (Popup.isOpen()) Popup.close();
      const world = this.slide.querySelector('.world');
      world.getAnimations().forEach((a) => a.cancel());
      world.style.transform = '';
    },
    /* The camera: transforms the world so a point sits at the viewport centre. */
    cam(s, x, y, dur, easing = 'cubic-bezier(.45,0,.2,1)') {
      const world = this.slide.querySelector('.world');
      const vw = 1920, vh = 830;
      const target = `translate(${vw / 2 - s * x}px, ${vh / 2 - s * y}px) scale(${s})`;
      if (Deck.REDUCED || !dur) { world.style.transform = target; return; }
      const from = getComputedStyle(world).transform;
      const anim = world.animate([{ transform: from }, { transform: target }], { duration: dur, easing, fill: 'forwards' });
      anim.onfinish = () => { world.style.transform = target; anim.cancel(); };
    },
    camHome(dur) { this.cam(1, 960, 415, dur); },
    setState(active) {
      /* active: 'all' or a module number. */
      const slide = this.slide;
      slide.querySelectorAll('.node').forEach((el) => {
        const n = this.by[el.dataset.id];
        el.classList.toggle('ghost', active !== 'all' && n.m !== active);
      });
      slide.querySelectorAll('.link').forEach((el) => {
        el.classList.toggle('ghost', active !== 'all' && +el.dataset.m !== active);
      });
    },
    /* Rise blocks and run packets through an ordered list of [node, incoming link]. */
    walk(sequence, stepMs) {
      const slide = this.slide;
      sequence.forEach(([id, link], i) => {
        Deck.later(i * stepMs, () => {
          const el = slide.querySelector(`.node[data-id="${id}"]`);
          if (el) { el.classList.remove('rise'); void el.getBoundingClientRect(); el.classList.add('rise'); }
          if (link) {
            const path = slide.querySelector(`#lk-${link}`);
            if (path) Deck.packet(path, { dur: stepMs * .95, ease: Deck.ease.linear, size: 14 });
          }
        });
      });
    },
    tour(m) {
      const seqs = {
        1: [['sources'], ['validation', 'sources-validation'], ['dedup', 'validation-dedup'], ['storage', 'dedup-storage'], ['extraction', 'storage-extraction'], ['indexing', 'extraction-indexing'], ['relevance', 'indexing-relevance'], ['notify', 'relevance-notify']],
        2: [['cv'], ['criteria', 'cv-criteria'], ['embed', 'criteria-embed'], ['requirements', 'relevance-requirements'], ['search', 'embed-search'], ['hybrid', 'search-hybrid'], ['ranked', 'hybrid-ranked']],
        3: [['shortlist', 'ranked-shortlist'], ['template', 'shortlist-template'], ['recall', 'template-recall'], ['reword', 'recall-reword'], ['guards', 'reword-guards'], ['render', 'guards-render'], ['approve', 'render-approve'], ['export', 'approve-export']],
      }[m];
      const stepMs = 430;
      const lane = LANES[m], s = 1.42;
      /* Keep the world inside the viewport so no blank space shows above or below a lane. */
      const laneY = Math.max(415 / s, Math.min(830 - 415 / s, lane.y + lane.h / 2));
      const firstX = COL(0) + 300, lastX = COL(7) - 300;
      if (Deck.REDUCED) { this.camHome(0); return; }
      this.cam(s, firstX, laneY, 650);
      Deck.later(620, () => {
        this.walk(seqs, stepMs);
        this.cam(s, lastX, laneY, stepMs * (seqs.length - 1), 'cubic-bezier(.35,.02,.65,.98)');
        Deck.later(stepMs * (seqs.length - 1) + 240, () => this.camHome(950));
      });
    },
    ambient() {
      const slide = this.slide;
      const run = (ids, gap) => {
        const loop = () => {
          if (Deck.slides[Deck.idx] !== slide || Deck.build !== 4) return;
          ids.reduce((chain, id) => chain.then(() => {
            const p = slide.querySelector(`#lk-${id}`);
            if (!p) return null;
            const node = slide.querySelector(`.node[data-id="${id.split('-').pop()}"]`);
            return Deck.packet(p, { dur: Math.max(380, p.getTotalLength() * 2.6), ease: Deck.ease.linear, size: 12 }).then(() => {
              if (!node) return;
              node.classList.remove('pulse'); void node.getBoundingClientRect(); node.classList.add('pulse');
            });
          }), Promise.resolve()).then(() => Deck.later(gap, loop));
        };
        loop();
      };
      run(['sources-validation', 'validation-dedup', 'dedup-storage', 'storage-extraction', 'extraction-indexing', 'indexing-relevance', 'relevance-requirements', 'requirements-search', 'search-hybrid', 'hybrid-ranked', 'ranked-shortlist', 'shortlist-template', 'template-recall', 'recall-reword', 'reword-guards', 'guards-render', 'render-approve', 'approve-recall'], 700);
      Deck.later(2600, () => run(['cv-criteria', 'criteria-embed', 'embed-search'], 3200));
    },
    apply(b, animate, prev) {
      const slide = this.slide;
      const world = slide.querySelector('.world');
      if (b < 0) { this.setState('all'); world.classList.add('keys-off'); this.camHome(0); return; }
      world.classList.add('keys-off');
      if (b === 0) {
        this.setState('all');
        this.camHome(animate && prev > 0 ? 700 : 0);
        if (animate) {
          const order = Popup.order.map((n) => n.id);
          order.forEach((id, i) => Deck.later(i * 38, () => {
            const el = slide.querySelector(`.node[data-id="${id}"]`);
            el.classList.remove('rise'); void el.getBoundingClientRect(); el.classList.add('rise');
          }));
        }
      } else if (b <= 3) {
        this.setState(b);
        if (animate) this.tour(b); else this.camHome(0);
      } else {
        this.setState('all');
        this.camHome(animate ? 800 : 0);
        if (animate) {
          const loop = slide.querySelector('#lk-approve-recall');
          Deck.later(500, () => Deck.packet(loop, { dur: 2200, size: 14 }));
          Deck.later(2800, () => this.ambient());
        }
      }
    },
  });
})();
