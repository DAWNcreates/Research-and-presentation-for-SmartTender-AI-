/* Slides 1 to 6 and 8: context and design. */
(function () {
  const { COLORS, block, shadow, faceIcon } = window.ISO;
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

  /* ---------- 1. Title ---------- */
  Deck.register('title', {
    builds: 0,
    init(slide) {
      const svg = slide.querySelector('.title-art');
      const stops = [
        { x: 200, name: 'Detection', sub: 'Find, read and score' },
        { x: 680, name: 'Matching', sub: 'Rank CVs, with evidence' },
        { x: 1160, name: 'Selection', sub: 'A person decides', human: true },
        { x: 1640, name: 'Dossier', sub: 'Generate, check, approve' },
      ];
      const y = 852;
      /* Inetum's squares step out of the band at the top right. */
      const squares = [
        [1720, 628, 64, '#005476'], [1656, 664, 36, '#00AA9B'], [1784, 586, 40, '#00AA9B'], [1600, 628, 28, '#005476'],
        [1820, 650, 52, '#FD4640'], [1540, 660, 24, '#00AA9B'],
        [80, 980, 44, '#005476'], [1830, 720, 60, '#005476'], [1490, 724, 44, '#005476'],
      ];
      const nodes = stops.map((s) => {
        const c = s.human ? COLORS.human : COLORS.local;
        return `<g>${block(s.x, y - 32, 72, 22, c)}
          <text x="${s.x}" y="${y + 56}" text-anchor="middle" style="font:600 30px var(--head);fill:#fff">${s.name}</text>
          <text x="${s.x}" y="${y + 90}" text-anchor="middle" style="font:600 23px var(--body);fill:#A9B6CC">${s.sub}</text></g>`;
      }).join('');
      svg.innerHTML = `${squares.map(([x, yy, s, c]) => `<rect x="${x}" y="${yy}" width="${s}" height="${s}" fill="${c}"/>`).join('')}
        <path id="title-rail" d="M200 ${y - 8} L1640 ${y - 8}" fill="none" stroke="#3A4C75" stroke-width="3"/>
        ${nodes}`;
      this.rail = svg.querySelector('#title-rail');
    },
    enter() {
      this.loop = () => {
        Deck.packet(this.rail, { dur: 5200, size: 15, ease: Deck.ease.inOut, cls: 'packet title-packet', fill: '#2FD9C7' }).then(() => {
          if (Deck.slides[Deck.idx].dataset.id === 'title') Deck.later(1400, this.loop);
        });
      };
      if (!Deck.PRINT) Deck.later(500, this.loop);
    },
  });

  /* ---------- 2. Inetum ---------- */
  Deck.register('inetum', {
    builds: 1,
    init(slide) {
      this.slide = slide;
      const grid = slide.querySelector('#units');
      /* 270 squares of 100 people; 3.5 of them are Tunisia. */
      let html = '';
      for (let i = 0; i < 270; i++) html += `<i data-k="${i}"></i>`;
      grid.innerHTML = html;
      const acts = [['act-erp', 'workflow', 'ERP integration'], ['act-app', 'file-code-2', 'Applications'], ['act-cloud', 'cloud', 'Cloud services'], ['act-ai', 'cpu', 'Artificial intelligence']];
      acts.forEach(([id, icon, text]) => { slide.querySelector('#' + id).innerHTML = Deck.icon(icon, 34, 'var(--deep)', 1.8) + `<span>${text}</span>`; });
    },
    apply(b, animate) {
      const grid = this.slide.querySelector('#units');
      const cells = [...grid.children];
      const link = this.slide.querySelector('.units-link');
      if (b < 0) { grid.classList.add('hide'); cells.forEach((c) => c.classList.remove('tn', 'half', 'mute')); link.innerHTML = ''; return; }
      if (b === 0) {
        cells.forEach((c) => c.classList.remove('tn', 'half', 'mute'));
        link.innerHTML = '';
        grid.classList.remove('hide');
        if (animate) cells.forEach((c, i) => { c.style.transitionDelay = `${(i % 27) * 15 + Math.floor(i / 27) * 24}ms`; });
        else cells.forEach((c) => { c.style.transitionDelay = ''; });
      }
      if (b >= 1) {
        grid.classList.remove('hide');
        cells.forEach((c, i) => {
          c.style.transitionDelay = '';
          c.classList.toggle('tn', i >= 266 && i < 269);
          c.classList.toggle('half', i === 269);
          c.classList.toggle('mute', i < 266);
        });
        /* The last squares sit at the end of the grid; a rail leads to the Tunisia column. */
        const box = this.slide.getBoundingClientRect();
        const s = box.width / 1920 || 1;
        const r = cells[269].getBoundingClientRect();
        const px = (r.right - box.left) / s + 8, py = (r.top + r.height / 2 - box.top) / s;
        link.innerHTML = `<path id="tn-link" d="M${px} ${py} H1006 Q1028 ${py} 1028 ${py - 22} V300 Q1028 278 1050 278 H1076" fill="none" stroke="#007D72" stroke-width="3" stroke-linecap="round"/>`;
        if (animate) Deck.packet(link.querySelector('#tn-link'), { dur: 700, reveal: true, size: 12, fill: '#00AA9B' });
      }
    },
  });

  /* ---------- 3. The need ---------- */
  Deck.register('need', {
    builds: 1,
    init(slide) {
      const svg = slide.querySelector('.need-art');
      this.slide = slide; this.svg = svg;
      const xs = [96, 548, 1000, 1452];
      const icons = ['radar', 'file-text', 'search', 'file-code-2'];
      const railY = 440;
      const blocks = xs.map((x, i) => `<g>${shadow(x + 60, 354, 96, 30)}${block(x + 60, 354, 96, 30, COLORS.slate)}${faceIcon(icons[i], x + 60, 354, 38, '#19294B')}</g>`).join('');
      svg.innerHTML = `${blocks}
        <line x1="96" y1="${railY}" x2="1824" y2="${railY}" stroke="#DDE3EC" stroke-width="4"/>
        ${xs.map((x) => `<rect x="${x + 53}" y="${railY - 7}" width="14" height="14" fill="#4A5875"/>`).join('')}
        <path class="need-track" d="M156 ${railY} L1824 ${railY}" stroke="none" fill="none"/>
        <g class="dl"><line x1="0" y1="262" x2="0" y2="476" stroke="#19294B" stroke-width="4"/>
          <rect x="-55" y="230" width="110" height="34" rx="6" fill="#19294B"/><text x="0" y="254" text-anchor="middle" style="font:700 20px var(--body);fill:#fff">Deadline</text></g>
        <rect class="tender" width="18" height="18" y="${railY - 9}" fill="#00AA9B"/>
        <g class="missed" opacity="0"><text x="1400" y="256" text-anchor="start" style="font:600 28px var(--head);fill:#19294B">Too late: the bid is eliminated</text></g>`;
    },
    place(p) {
      const svg = this.svg;
      const meetX = 1330;
      svg.querySelector('.tender').setAttribute('x', 156 + (meetX - 164 - 156) * p);
      svg.querySelector('.dl').setAttribute('transform', `translate(${1790 + (meetX - 1790) * p} 0)`);
      svg.querySelector('.missed').setAttribute('opacity', p >= 1 ? 1 : 0);
      svg.querySelector('.missed text').setAttribute('x', meetX + 72);
    },
    apply(b, animate, prev) {
      if (b < 0) { this.place(0); return; }
      if (b === 0 && animate && prev < 0) {
        const start = performance.now(), dur = 3800;
        this.place(0);
        const tick = (now) => {
          const t = Math.min(1, (now - start) / dur);
          this.place(t);
          if (t < 1 && Deck.slides[Deck.idx] === this.slide) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      } else this.place(1);
    },
  });

  /* ---------- 4. Use cases ---------- */
  Deck.register('usecases', {
    builds: 3,
    init(slide) {
      const svg = slide.querySelector('.uc-art');
      this.slide = slide;
      const box = { x: 372, y: 188, w: 1178, h: 812 };
      const colA = 660, colB = 1240;
      const a = ['View the dashboard', 'Browse tenders', 'Launch a scrape', 'Import a tender', 'Receive notifications', 'Import CVs', 'Rank CVs against a tender', 'Search CVs by job description', 'Freeze and validate a selection', 'Generate response documents', 'Export the dossier, view the audit'];
      const b = [
        { id: 'score', t: 'View the score explanation', y: 1 },
        { id: 'run', t: 'Run a scheduled scrape', y: 2.6 },
        { id: 'sched', t: 'Manage schedules', y: 3.5 },
        { id: 'src', t: 'Supervise sources', y: 4.3 },
        { id: 'adm', t: 'Administer scoring', y: 5.1 },
        { id: 'tpl', t: 'Manage document templates', y: 5.9 },
        { id: 'appr', t: 'Approve or send back a document', y: 9.25 },
      ];
      const rowH = (box.h - 56) / a.length;
      const yA = (i) => box.y + 44 + rowH * i + rowH / 2 - 6;
      const pos = {};
      a.forEach((t, i) => { pos['a' + i] = { x: colA, y: yA(i), t }; });
      b.forEach((u) => { pos[u.id] = { x: colB, y: yA(u.y), t: u.t }; });

      const actor = (x, y, lines, cls = '') => {
        const head = y - 38;
        const col = cls === 'human' ? '#C8341F' : cls === 'llm' ? '#9A6400' : '#19294B';
        return `<g class="actor ${cls}"><circle class="uml-actor" cx="${x}" cy="${head}" r="13" style="stroke:${col}"/>
          <path class="uml-actor" d="M${x} ${head + 13} V${head + 44} M${x - 18} ${head + 24} H${x + 18} M${x} ${head + 44} L${x - 15} ${head + 68} M${x} ${head + 44} L${x + 15} ${head + 68}" style="stroke:${col}"/>
          ${lines.map((l, i) => `<text class="uml-actor-t" x="${x}" y="${cls === 'top' ? head - 44 + i * 22 : head + 92 + i * 22}">${l}</text>`).join('')}</g>`;
      };
      const actors = {
        com: { x: 200, y: 560, lines: ['Commercial', '(business officer)'] },
        plan: { x: 1720, y: 262, lines: ['Scheduler', '(Celery Beat)'] },
        portal: { x: 1720, y: 418, lines: ['Portal', '(TUNEPS, J360)'] },
        admin: { x: 1720, y: 590, lines: ['Administrator'] },
        llm: { x: 1720, y: 742, lines: ['LLM service', '(Mistral)'] },
        val: { x: 1720, y: 900, lines: ['Validator'] },
      };
      const P = (k) => pos[k];
      const line = (x1, y1, x2, y2, group, extra = '') => `<line class="uml-l" data-g="${group}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${extra}/>`;
      const edge = (id, side) => { const u = P(id); return [u.x + side * 248, u.y]; };
      const toActor = (ak, offset = 40) => { const c = actors[ak]; return [c.x + offset * (c.x > 960 ? -1 : 1), c.y - 18]; };

      let lines = '';
      a.forEach((_, i) => { const [x, y] = edge('a' + i, -1); const [ax, ay] = toActor('com', 34); lines += line(ax, ay, x, y, 'com'); });
      ['sched', 'src', 'adm', 'tpl'].forEach((id) => { const [x, y] = edge(id, 1); const [ax, ay] = toActor('admin'); lines += line(x, y, ax, ay, 'admin'); });
      { const [x, y] = edge('run', 1); const [ax, ay] = toActor('plan'); lines += line(x, y, ax, ay, 'admin'); }
      { const [x, y] = edge('run', 1); const [ax, ay] = toActor('portal'); lines += line(x, y, ax, ay, 'sec'); }
      { const [x, y] = edge('a2', 1); const [ax, ay] = toActor('portal'); lines += line(x, y, ax, ay, 'sec'); }
      ['a7', 'a9'].forEach((id) => { const [x, y] = edge(id, 1); const [ax, ay] = toActor('llm'); lines += line(x, y, ax, ay, 'llm'); });
      { const [x, y] = edge('appr', 1); const [ax, ay] = toActor('val'); lines += line(x, y, ax, ay, 'val'); }
      /* Administrator inherits Commercial, routed below the system boundary. */
      const genY = box.y + box.h + 8;
      const gen = `<path class="uml-l" data-g="admin" d="M1720 ${actors.admin.y + 70} H1648 V${genY} H200 V${actors.com.y + 96}" fill="none"/>
        <polygon data-g="admin" class="uml-gen" points="200,${actors.com.y + 80} 190,${actors.com.y + 98} 210,${actors.com.y + 98}" fill="var(--bg)" stroke="#4A5875" stroke-width="1.5"/>`;
      /* <<extend>>: score explanation extends Browse tenders. */
      const ex1 = P('a1'), ex2 = P('score');
      const ext = `<line class="uml-l" data-g="com" x1="${ex2.x - 214}" y1="${ex2.y}" x2="${ex1.x + 200}" y2="${ex1.y}" stroke-dasharray="6 5" marker-end="url(#uc-open)"/>
        <text x="${(ex1.x + 200 + ex2.x - 214) / 2}" y="${ex1.y - 8}" text-anchor="middle" style="font:400 17px var(--mono);fill:#4A5875">«extend»</text>`;

      const uc = Object.entries(pos).map(([k, u]) => `<g class="uc" data-k="${k}"><ellipse class="uml-u" cx="${u.x}" cy="${u.y}" rx="${k[0] === 'a' ? 252 : 234}" ry="${k[0] === 'a' ? (rowH / 2) - 5 : 24}"/><text class="uml-t" x="${u.x}" y="${u.y + 7}" text-anchor="middle">${esc(u.t)}</text></g>`).join('');

      svg.innerHTML = `<defs><marker id="uc-open" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" orient="auto"><path d="M1 1 L9 5 L1 9" fill="none" stroke="#4A5875" stroke-width="1.5"/></marker></defs><rect class="uml-sys" x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h}" rx="8"/>
        <text x="${box.x + 20}" y="${box.y + 30}" style="font:600 22px var(--head);fill:#19294B">SmartTender AI</text>
        ${lines}${gen}${ext}${uc}
        ${actor(actors.com.x, actors.com.y, actors.com.lines, 'top')}
        ${actor(actors.plan.x, actors.plan.y, actors.plan.lines)}
        ${actor(actors.portal.x, actors.portal.y, actors.portal.lines)}
        ${actor(actors.admin.x, actors.admin.y, actors.admin.lines)}
        ${actor(actors.llm.x, actors.llm.y, actors.llm.lines, 'llm')}
        ${actor(actors.val.x, actors.val.y, actors.val.lines, 'human')}`;
      this.svg = svg;
    },
    apply(b, animate) {
      const svg = this.svg;
      const stageMap = { 0: 'com', 1: 'admin', 2: 'sec', 3: 'val' };
      const groups = Object.values(stageMap).slice(0, Math.max(0, b + 1));
      const allShown = b >= 3;
      svg.querySelectorAll('.uml-l').forEach((l) => {
        const g = l.dataset.g;
        const shown = b >= 0 && (groups.includes(g) || (g === 'llm' && b >= 2));
        l.style.opacity = shown ? 1 : .0;
        l.classList.toggle('hl', b >= 0 && !allShown && g === stageMap[b]);
        l.classList.toggle('hl-coral', allShown && g === 'val');
        l.classList.toggle('hl-llm', b >= 2 && g === 'llm');
      });
      const gen = svg.querySelector('.uml-gen');
      if (gen) gen.style.opacity = b >= 1 ? 1 : 0;
      svg.querySelectorAll('.actor').forEach((a, i) => {
        const needs = [0, 1, 2, 1, 2, 3][i];
        a.style.transition = 'opacity .4s';
        a.style.opacity = b >= needs ? 1 : .15;
      });
      const hl = {
        0: ['a0', 'a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8', 'a9', 'a10', 'score'],
        1: ['sched', 'src', 'adm', 'tpl', 'run'],
      };
      svg.querySelectorAll('.uc').forEach((u) => {
        const k = u.dataset.k;
        u.classList.toggle('hl', b >= 0 && !allShown && (hl[b] || []).includes(k));
        u.classList.toggle('hl-coral', allShown && k === 'appr');
        u.classList.toggle('hl-llm', b >= 2 && (k === 'a7' || k === 'a9'));
      });
    },
  });

  /* ---------- 5. Sequence ---------- */
  Deck.register('sequence', {
    builds: 3,
    init(slide) {
      const svg = slide.querySelector('.seq-art');
      this.slide = slide; this.svg = svg;
      const P = ['Commercial', 'Validator', 'Dossier panel', 'API router', 'Generation', 'AI worker', 'Mistral API', 'Checks', 'PostgreSQL, MinIO', 'Qdrant'];
      const x = (i) => 150 + i * 180;
      const top = 194, rowH = 31, first = top + 34;
      /* [from, to, text, kind, stage] kind: '', 'dash', 'self'. tone: '', 'llm', 'human' */
      const M = [
        [0, 2, 'CV type, template, adapt?', '', 0],
        [2, 3, 'POST /shortlists/{id}/documents', '', 0],
        [3, 8, 'selection validated? active template', '', 0],
        ['gap', 0, '', 'gap', 0],
        [3, 4, 'generate_cv(template, cv, entry)', '', 0],
        [4, 4, 'build_cv_context()', 'self', 0],
        ['gap', 0, '', 'gap', 1],
        [4, 5, 'task on queue ai', '', 1],
        [5, 9, 'recall_responses(), at most 3 passages', '', 1],
        [5, 6, 'redacted missions', '', 1, 'llm'],
        [6, 5, 'rewordings', 'dash', 1, 'llm'],
        [5, 5, '4 guards', 'self', 1],
        [5, 4, 'adapted experiences, report', 'dash', 1],
        [4, 4, 'render_template() + watermark', 'self', 2],
        [4, 7, 'review(rendered text)', '', 2],
        ['gap', 0, '', 'gap', 2],
        [7, 4, 'failing sections: repair_context()', 'dash', 2],
        [4, 8, 'store the draft', '', 2],
        [3, 2, '201 {produced, refused}', 'dash', 2],
        [1, 2, 'approve', '', 3, 'human'],
        [2, 3, 'POST /documents/{id}/approve', '', 3],
        [3, 4, 'generate_cv(approved=True), no LLM', '', 3],
        [3, 8, 'same key, status approved, approved_by', '', 3],
        [3, 9, 'index_response() into past_responses', '', 3],
      ];
      const bottom = first + rowH * M.length + 6;
      const heads = P.map((p, i) => {
        const human = i <= 1;
        const llm = i === 6;
        const col = i === 1 ? '#C8341F' : llm ? '#9A6400' : '#19294B';
        return `<text class="seq-h" x="${x(i)}" y="${top}" style="fill:${col}">${p}</text><line class="seq-ll" x1="${x(i)}" y1="${top + 10}" x2="${x(i)}" y2="${bottom}"/>`;
      }).join('');
      const frag = (i1, i2, xa, xb, label) => {
        const y1 = first + rowH * i1 - 2, y2 = first + rowH * (i2 + 1) - 6;
        const w = 12 + label.length * 10.4;
        return `<g><rect class="seq-frag" x="${xa}" y="${y1}" width="${xb - xa}" height="${y2 - y1}" rx="4"/>
          <rect x="${xa}" y="${y1}" width="${w}" height="24" fill="var(--bg)" stroke="#4A5875" stroke-width="1.2"/>
          <text class="seq-frag-t" x="${xa + 6}" y="${y1 + 17}">${label}</text></g>`;
      };
      const rows = M.map(([a, b, text, kind, stage, tone], i) => {
        if (kind === 'gap') return '';
        const y = first + rowH * i + rowH - 8;
        let art;
        if (kind === 'self') {
          art = `<path class="seq-a" d="M${x(a)} ${y - 10} h26 v12 h-26" marker-end="url(#seq-arrow)"/><text class="seq-m" x="${x(a) + 34}" y="${y}" paint-order="stroke" stroke="var(--bg)" stroke-width="6">${esc(text)}</text>`;
        } else {
          const dir = b > a ? 1 : -1;
          const tx = dir > 0 ? x(a) + 10 : x(b) + 12;
          art = `<line class="seq-a ${kind === 'dash' ? 'dash' : ''}" x1="${x(a)}" y1="${y}" x2="${x(b) - dir * 6}" y2="${y}" marker-end="url(#seq-arrow)"/><text class="seq-m" x="${tx}" y="${y - 7}" paint-order="stroke" stroke="var(--bg)" stroke-width="6">${esc(text)}</text>`;
        }
        return `<g class="seq-row ${tone || ''}" data-stage="${stage}">${art}</g>`;
      }).join('');
      svg.innerHTML = `<defs><marker id="seq-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M1 1 L8 5 L1 9" fill="none" stroke="context-stroke" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></marker></defs>
        <rect class="seq-frag" x="96" y="136" width="1728" height="${bottom - 124}" rx="6"/>
        <path d="M96 170 H404 L420 154 V136" fill="none" stroke="#4A5875" stroke-width="1.2"/>
        <text x="108" y="161" style="font:600 19px var(--mono);fill:#19294B">sd Generate an adapted CV</text>
        ${heads}
        <g class="frags">${frag(3, 17, x(3) - 22, x(9) + 22, 'loop each retained profile').replace('<g>', '<g data-fstage="0">')}
        ${frag(6, 12, x(4) - 12, x(9) + 12, 'opt adaptation requested and scope = tenders_and_cvs').replace('<g>', '<g data-fstage="1">')}
        ${frag(15, 16, x(4) - 12, x(8) + 12, 'opt blocking check').replace('<g>', '<g data-fstage="2">')}</g>
        ${rows}`;
    },
    apply(b, animate, prev) {
      const rows = [...this.svg.querySelectorAll('.seq-row')];
      this.svg.querySelectorAll('[data-fstage]').forEach((f) => { f.style.transition = 'opacity .4s'; f.style.opacity = b >= +f.dataset.fstage ? 1 : 0; });
      let delay = 0;
      rows.forEach((r) => {
        const show = b >= +r.dataset.stage;
        const fresh = show && +r.dataset.stage > prev;
        r.style.transitionDelay = animate && fresh ? `${(delay++) * 85}ms` : '0ms';
        r.classList.toggle('pre', !show);
      });
    },
  });

  /* ---------- 6. Scrum ---------- */
  Deck.register('scrum', {
    builds: 1,
    init(slide) {
      this.slide = slide;
      const svg = slide.querySelector('.tl-art');
      const start = new Date('2026-07-02'), end = new Date('2026-09-02');
      const X0 = 96, X1 = 1824, y = 276;
      const scale = (d) => X0 + ((new Date(d) - start) / (end - start)) * (X1 - X0);
      const seg = [
        { from: '2026-07-02', to: '2026-07-08', name: 'Design Sprint', date: '2 to 8 July', fill: '#005476', ink: 'Understand, diverge, decide, prototype, test' },
        { from: '2026-07-09', to: '2026-07-22', name: 'Sprint 1', date: '9 to 22 July', fill: '#00AA9B', ink: 'Platform foundation and tender collection, with no duplicates' },
        { from: '2026-07-23', to: '2026-08-05', name: 'Sprint 2', date: '23 July to 5 Aug', fill: '#00AA9B', ink: 'Text extraction, explainable scoring, notifications, dashboard' },
        { from: '2026-08-06', to: '2026-08-19', name: 'Sprint 3', date: '6 to 19 August', fill: '#00AA9B', ink: 'CV base, semantic matching, frozen selection, templates' },
        { from: '2026-08-20', to: '2026-09-02', name: 'Sprint 4', date: '20 Aug to 2 Sept', fill: '#00AA9B', ink: 'Job-description search, document generation, finalisation' },
      ];
      const bars = seg.map((s, i) => {
        const x1 = scale(s.from), x2 = i === seg.length - 1 ? X1 : scale(seg[i + 1].from) - 4;
        s.x = x1; s.w = x2 - x1;
        return `<rect class="tl-bar" data-i="${i}" x="${x1}" y="${y - 12}" width="${x2 - x1}" height="24" rx="4" fill="${s.fill}"/>`;
      }).join('');
      const miles = [['2026-07-08', 'Mock-ups validated'], ['2026-07-22', 'Review'], ['2026-08-05', 'Review'], ['2026-08-19', 'Review'], ['2026-09-02', 'Final demo']];
      const marks = miles.map(([d, label], i) => {
        const x = i === 4 ? X1 - 8 : scale(d) + 2;
        const anchor = i === 4 ? 'end' : i === 0 ? 'start' : 'middle';
        const tx = i === 0 ? X0 : i === 4 ? X1 : x;
        return `<g class="tl-mile" data-i="${i}"><polygon points="${x},${y - 34} ${x + 9},${y - 24} ${x},${y - 14} ${x - 9},${y - 24}" fill="#19294B"/><text x="${tx}" y="${y - 46}" text-anchor="${anchor}" style="font:600 19px var(--body);fill:#4A5875">${label}</text></g>`;
      }).join('');
      svg.innerHTML = `<path id="tl-rail" d="M${X0} ${y} L${X1} ${y}" stroke="#DDE3EC" stroke-width="4" fill="none"/>${bars}${marks}`;
      const cols = slide.querySelector('#tl-cols');
      cols.style.position = 'absolute';
      cols.innerHTML = seg.map((s, i) => {
        const left = s.x - X0, width = Math.max(s.w - 20, 260);
        const w = s.w - 8;
        return `<div class="abs" style="left:${left}px;width:${w}px;top:0" data-seg="${i}"><div class="tl-name">${s.name}</div><div class="tl-date">${s.date}</div><div class="tl-do">${s.ink}</div></div>`;
      }).join('');
      this.svg = svg; this.seg = seg;
    },
    apply(b, animate, prev) {
      const svg = this.svg;
      const bars = [...svg.querySelectorAll('.tl-bar')];
      const marks = [...svg.querySelectorAll('.tl-mile')];
      const cols = [...this.slide.querySelectorAll('[data-seg]')];
      const set = (show, stagger) => {
        bars.forEach((r, i) => {
          r.style.transformOrigin = `${r.getAttribute('x')}px 0`;
          r.style.transition = stagger ? `transform .55s var(--ease-out) ${i * 170}ms` : 'none';
          r.style.transform = show ? 'scaleX(1)' : 'scaleX(0)';
        });
        marks.forEach((m, i) => { m.style.transition = stagger ? `opacity .35s linear ${i * 170 + 340}ms` : 'none'; m.style.opacity = show ? 1 : 0; });
        cols.forEach((c, i) => {
          c.style.transition = stagger ? `opacity .45s var(--ease-out) ${i * 170 + 120}ms, transform .45s var(--ease-out) ${i * 170 + 120}ms` : 'none';
          c.style.opacity = show ? 1 : 0; c.style.transform = show ? 'none' : 'translateY(12px)';
        });
      };
      if (b < 0) return set(false, false);
      set(true, animate && prev < 0);
    },
  });

  /* ---------- 8. Technical choices ---------- */
  Deck.register('tech', {
    builds: 0,
    init(slide) {
      this.slide = slide;
      const svg = slide.querySelector('.tech-art');
      const rows = [
        { need: 'Interface', pick: 'React 18, TypeScript, Vite', why: 'A rich multi-screen app, typed, with data that refreshes itself', no: 'Streamlit', noWhy: 'suits a single-user prototype', c: 'local', icons: ['file-code-2', 'layers'] },
        { need: 'API and background work', pick: 'FastAPI, Celery, Redis', why: 'Strict validation, 8 queues by resource profile, retries, 202 responses', no: 'Synchronous work', noWhy: 'it would block the interface', c: 'rule', icons: ['server', 'route', 'repeat'] },
        { need: 'Data', pick: 'PostgreSQL 16, MinIO', why: 'Concurrent workers, versioned migrations, bytes kept apart from facts', no: 'SQLite, files in the DB', noWhy: 'too few writers, heavy backups', c: 'navy', icons: ['database', 'file-lock-2'] },
        { need: 'Documents', pick: 'docxtpl, sandboxed Jinja2', why: 'Templates uploaded by users, rendered with no arbitrary code', no: 'One format per funder', noWhy: 'each one needs a redeploy', c: 'rule', icons: ['file-text', 'file-check-2'] },
        { need: 'Run and observe', pick: 'Docker Compose', why: '13 services, reproducible for all three developers. Prometheus and Grafana are optional', no: 'Kubernetes', noWhy: 'oversized for this project', c: 'slate', icons: ['cpu', 'gauge'] },
      ];
      slide.querySelector('#tech-rows').innerHTML = rows.map((r, i) => `<div class="tr" data-b="0" style="--i:${4 - i}">
        <div class="need">${r.need}</div>
        <div><div class="pick">${r.pick}</div><div class="why">${r.why}</div></div>
        <div class="no"><b>Rejected</b>${r.no}: ${r.noWhy}</div></div>`).join('');
      const cx = 340, W = 380;
      const slabs = rows.map((r, i) => {
        const cy = 306 + i * 138;
        const c = COLORS[r.c];
        const k = W / 2;
        const items = r.icons.map((ic, j) => {
          const n = r.icons.length;
          const x = n === 2 ? cx + (j ? 84 : -84) : cx + (j - 1) * 112;
          const y = n === 2 ? cy + 14 : cy + (j === 1 ? 46 : 2);
          const mini = r.c === 'slate' ? COLORS.navy : r.c === 'local' ? COLORS.rule : COLORS.local;
          return `${block(x, y - 6, 64, 18, mini)}${faceIcon(ic, x, y - 6, 28, mini.icon)}`;
        }).join('');
        const leaderY = cy + 9;
        return `<g class="slab" data-i="${i}">
          ${shadow(cx, cy, W, 18)}
          ${block(cx, cy, W, 18, c)}
          ${items}
          <path d="M${cx + k + 10} ${leaderY} H630" fill="none" stroke="#4A5875" stroke-width="1.5"/>
        </g>`;
      }).reverse().join('');
      svg.innerHTML = `<defs><filter id="tech-soft" x="-40%" y="-80%" width="180%" height="260%"><feGaussianBlur stdDeviation="9"/></filter></defs>${slabs.replace(/url\(#iso-soft\)/g, 'url(#tech-soft)')}`;
      this.svg = svg;
    },
    apply(b, animate) {
      const slabs = [...this.svg.querySelectorAll('.slab')];
      slabs.forEach((s) => {
        const i = +s.dataset.i;
        s.style.transition = animate ? `transform .6s var(--ease-out) ${(4 - i) * 120}ms, opacity .4s linear ${(4 - i) * 120}ms` : 'none';
        s.style.transform = b < 0 ? 'translateY(34px)' : 'none';
        s.style.opacity = b < 0 ? 0 : 1;
      });
    },
  });
})();
