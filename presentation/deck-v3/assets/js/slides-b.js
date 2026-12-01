/* Slides 9 to 16: the AI chapter, results, future, backup. */
(function () {
  const { COLORS, block, shadow, faceIcon, floorRing } = window.ISO;
  const T = { text: '#F2F5F9', muted: '#A9B6CC', line: '#3A4C75', surface: '#22355E', teal: '#2FD9C7', amber: '#F5B83D' };
  const svgText = (x, y, s, style, anchor = 'start') => `<text x="${x}" y="${y}" text-anchor="${anchor}" style="${style}">${s}</text>`;
  const body = (size, color = T.text, w = 400) => `font:${w} ${size}px var(--body);fill:${color}`;
  const head = (size, color = T.text) => `font:600 ${size}px var(--head);fill:${color}`;
  const mono = (size, color = T.text, w = 400) => `font:${w} ${size}px var(--mono);fill:${color}`;

  /* ---------- 9. AI map ---------- */
  Deck.register('aimap', {
    builds: 1,
    init(slide) {
      const svg = slide.querySelector('.mx-art');
      this.svg = svg;
      const steps = [
        ['sources', 'Sources', 1], ['validation', 'Validation', 1], ['dedup', 'Deduplication', 1], ['storage', 'Storage', 1], ['extraction', 'OCR', 1], ['indexing', 'Indexing', 1], ['relevance', 'Relevance', 1], ['notify', 'Notifications', 1],
        ['cv', 'CV import', 2], ['criteria', 'Criteria', 2], ['embed', 'Embeddings', 2], ['requirements', 'Requirements', 2], ['search', 'Vector search', 2], ['hybrid', 'Hybrid score', 2], ['ranked', 'Evidence', 2],
        ['shortlist', 'Selection', 3], ['template', 'Template', 3], ['recall', 'Recall', 3], ['reword', 'Rewording', 3], ['guards', 'Guards', 3], ['render', 'Checks', 3], ['approve', 'Approval', 3], ['export', 'Export', 3],
      ];
      const X0 = 836, CW = 33, GAP = 16;
      const colX = (i) => X0 + i * CW + (steps[i][2] - 1) * GAP;
      const rows = [
        { name: 'Tesseract OCR', sub: 'Scanned pages in French, English, Arabic. Local.', state: 'On', kind: 'on', use: ['extraction', 'cv'] },
        { name: 'paraphrase-multilingual-MiniLM', sub: '384 dimensions, 470 MB on ONNX. Local, on CPU.', state: 'On', kind: 'on', use: ['indexing', 'embed', 'search', 'hybrid', 'recall', 'guards', 'approve'] },
        { name: 'all-MiniLM-L6-v2', sub: '90 MB. The baseline, and an optional dedup backend.', state: 'Off', kind: 'off', use: ['dedup'] },
        { name: 'mistral-small-latest', sub: 'OCR repair, requirements, rewording, letters, proposal.', state: 'Needs a key', kind: 'llm', use: ['extraction', 'requirements', 'reword'] },
        { name: 'Agent LLM, configurable', sub: 'Tool calling on any OpenAI-compatible endpoint.', state: 'Needs a key', kind: 'llm', use: ['recall'] },
      ];
      const Y0 = 232, RH = 90;
      let html = '';
      [['Module 1', 0, 7], ['Module 2', 8, 14], ['Module 3', 15, 22]].forEach(([name, a, b]) => {
        html += `<line x1="${colX(a)}" y1="${Y0 - 6}" x2="${colX(b) + 25}" y2="${Y0 - 6}" stroke="${T.line}" stroke-width="2"/>`;
        html += svgText(colX(a), Y0 - 16, name, body(20, T.muted, 600));
      });
      rows.forEach((r, i) => {
        const y = Y0 + i * RH;
        html += `<g class="mx-row" data-i="${i}">`;
        html += svgText(96, y + 36, r.name, mono(23, T.text, 600));
        html += svgText(96, y + 66, r.sub, body(22, T.muted));
        steps.forEach(([id], k) => {
          const used = r.use.includes(id);
          const x = colX(k), yy = y + 24;
          let cell;
          if (!used) cell = `<rect x="${x}" y="${yy}" width="25" height="25" rx="4" fill="${T.surface}"/>`;
          else if (r.kind === 'on') cell = `<rect class="lit" x="${x}" y="${yy}" width="25" height="25" rx="4" fill="${T.teal}"/>`;
          else if (r.kind === 'off') cell = `<rect class="lit" x="${x + 1.5}" y="${yy + 1.5}" width="22" height="22" rx="4" fill="none" stroke="${T.teal}" stroke-width="2.5"/>`;
          else cell = `<rect class="lit" x="${x + 1.5}" y="${yy + 1.5}" width="22" height="22" rx="4" fill="none" stroke="${T.amber}" stroke-width="2.5" stroke-dasharray="5 3.4"/>`;
          html += cell;
        });
        html += svgText(1824, y + 44, r.state, body(21, r.kind === 'on' ? T.text : T.muted, 700), 'end');
        html += `</g><line x1="96" y1="${y + RH}" x2="1824" y2="${y + RH}" stroke="${T.line}" stroke-width="1"/>`;
      });
      const ly = Y0 + rows.length * RH + 14;
      steps.forEach(([, label], k) => {
        const x = colX(k) + 18;
        html += `<text transform="translate(${x} ${ly}) rotate(-90)" text-anchor="end" style="${body(19, T.muted, 600)}">${label}</text>`;
      });
      /* Legend sits under the engine names, left of the rotated labels. */
      const lg = ly + 10;
      html += `<rect x="96" y="${lg}" width="25" height="25" rx="4" fill="${T.teal}"/>` + svgText(132, lg + 20, 'Used, and on by default', body(22, T.text, 600));
      html += `<rect x="97.5" y="${lg + 47.5}" width="22" height="22" rx="4" fill="none" stroke="${T.teal}" stroke-width="2.5"/>` + svgText(132, lg + 67, 'Available, off by default', body(22, T.text, 600));
      html += `<rect x="97.5" y="${lg + 94.5}" width="22" height="22" rx="4" fill="none" stroke="${T.amber}" stroke-width="2.5" stroke-dasharray="5 3.4"/>` + svgText(132, lg + 114, 'Hosted, only with an API key', body(22, T.text, 600));
      html += `<g class="mx-rule">${svgText(96, 934, 'Rule-based by design:', head(26, T.text))}${svgText(420, 934, 'relevance score, default deduplication, CV criteria, career timeline, compliance matrix, document checks.', body(25, T.muted))}</g>`;
      svg.innerHTML = html;
    },
    apply(b, animate, prev) {
      const lits = [...this.svg.querySelectorAll('.lit')];
      const rule = this.svg.querySelector('.mx-rule');
      lits.forEach((c, i) => {
        c.style.transition = animate && prev < 0 ? `opacity .4s var(--ease-out) ${i * 75}ms` : 'none';
        c.style.opacity = b < 0 ? 0 : 1;
      });
      rule.style.transition = 'opacity .5s var(--ease-out)';
      rule.style.opacity = b >= 1 ? 1 : 0;
    },
  });

  /* ---------- 10. Embeddings ---------- */
  Deck.register('embed', {
    builds: 1,
    init(slide) {
      const svg = slide.querySelector('.em-art');
      this.svg = svg;
      const sx = (v) => 96 + (v / .6) * 1010;
      const rows = [
        { name: 'all-MiniLM-L6-v2', tag: 'English baseline', y: 430, un: .166, gap: '0.32', col: T.muted, chosen: false },
        { name: 'paraphrase-multilingual-MiniLM-L12-v2', tag: 'Chosen', y: 650, un: .042, gap: '0.45', col: T.teal, chosen: true },
      ];
      let html = '';
      html += `<circle cx="104" cy="256" r="9" fill="${T.text}"/>` + svgText(124, 264, 'Matching pairs', body(23, T.text, 600));
      html += `<circle cx="324" cy="256" r="8" fill="none" stroke="${T.text}" stroke-width="3"/>` + svgText(344, 264, 'Unrelated pairs', body(23, T.text, 600));
      [0, .1, .2, .3, .4, .5, .6].forEach((v) => {
        html += `<line x1="${sx(v)}" y1="330" x2="${sx(v)}" y2="760" stroke="${T.line}" stroke-width="1"/>`;
        html += svgText(sx(v), 792, v.toFixed(1), mono(19, T.muted), 'middle');
      });
      html += svgText(1106, 826, 'Mean cosine similarity', body(21, T.muted, 600), 'end');
      rows.forEach((r, i) => {
        html += `<g class="em-row" data-i="${i}">`;
        html += svgText(96, r.y - 58, r.name, mono(25, r.chosen ? T.teal : T.text, 600));
        html += svgText(96, r.y - 26, r.tag, body(22, T.muted, 600));
        html += `<line class="em-gap" x1="${sx(.49)}" y1="${r.y}" x2="${sx(r.un)}" y2="${r.y}" stroke="${r.col}" stroke-width="3"/>`;
        html += `<circle class="em-match" cx="${sx(.49)}" cy="${r.y}" r="11" fill="${r.col}"/>`;
        html += svgText(sx(.49), r.y + 44, '≈ 0.49', mono(22, T.text, 600), 'middle');
        html += `<circle class="em-un" data-x="${sx(r.un)}" data-from="${sx(.49)}" cx="${sx(r.un)}" cy="${r.y}" r="10" fill="#19294B" stroke="${r.col}" stroke-width="3.5"/>`;
        html += `<text class="em-val" x="${sx(r.un)}" y="${r.y + 44}" text-anchor="middle" style="${mono(22, T.text, 600)}">${r.un.toFixed(3)}</text>`;
        html += svgText((sx(r.un) + sx(.49)) / 2, r.y - 14, `gap ≈ ${r.gap}`, mono(22, r.chosen ? T.teal : T.muted, 600), 'middle');
        html += '</g>';
      });
      html += `<foreignObject x="96" y="844" width="1040" height="130"><div xmlns="http://www.w3.org/1999/xhtml" class="note" style="color:#A9B6CC;font-size:24px">Measured on ten French procurement pairs. Both models score matching pairs alike. The chosen one is better at <strong style="color:#F2F5F9">seeing that two texts have nothing to do with each other.</strong></div></foreignObject>`;
      svg.innerHTML = html;
      const pts = [
        ['cpu', 'Local, on CPU', 'CV text is embedded inside our own stack, never sent out.'],
        ['layers', 'ONNX Runtime, no PyTorch', 'A 60 MB image instead of 2 GB.'],
        ['languages', 'One model across languages', 'Tenders are French and CVs largely English.'],
        ['server', 'One process owns the model', 'At concurrency 8, each process loaded 470 MB: 3.7 GB and a crashed host. Now a dedicated worker runs at concurrency 1.'],
      ];
      slide.querySelector('#em-points').innerHTML = pts.map(([ic, h, p], i) => `<div class="point" data-b="1" style="--i:${i}">${Deck.icon(ic, 36, T.teal, 1.8)}<div><b>${h}</b><span>${p}</span></div></div>`).join('');
    },
    apply(b, animate, prev) {
      const un = [...this.svg.querySelectorAll('.em-un')];
      const gaps = [...this.svg.querySelectorAll('.em-gap')];
      const vals = [...this.svg.querySelectorAll('.em-val')];
      if (b < 0) {
        un.forEach((u, i) => { u.setAttribute('cx', u.dataset.from); gaps[i].setAttribute('x2', u.dataset.from); vals[i].style.opacity = 0; });
        return;
      }
      if (animate && prev < 0) {
        const start = performance.now();
        const tick = (now) => {
          const t = Math.min(1, (now - start - 300) / 1100);
          if (t >= 0) {
            const e = Deck.ease.inOut(t);
            un.forEach((u, i) => {
              const x = +u.dataset.from + (+u.dataset.x - +u.dataset.from) * e;
              u.setAttribute('cx', x); gaps[i].setAttribute('x2', x);
              vals[i].style.opacity = t;
            });
          }
          if (t < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      } else un.forEach((u, i) => { u.setAttribute('cx', u.dataset.x); gaps[i].setAttribute('x2', u.dataset.x); vals[i].style.opacity = 1; });
    },
  });

  /* ---------- 11. RAG ---------- */
  Deck.register('rag', {
    builds: 2,
    init(slide) {
      const rows = [
        { from: 'Tender passages', small: 'From the detection pipeline', name: 'tender_passages', use: 'Tender search and context', note: 'Rebuildable from PostgreSQL' },
        { from: 'CV passages', small: 'Embedded locally', name: 'cv_passages', use: 'Matching and profile search', note: 'Tenant filter inside the query' },
        { from: 'Approved documents', small: 'Only after a person approves', name: 'past_responses', use: 'RAG: offered to the LLM as style', note: 'Similarity at least 0.35, at most 3 passages', rag: true },
        { from: 'Past projects', small: 'Client names never indexed', name: 'project_references', use: 'Evidence for proposals', note: 'Similarity at least 0.45, at most 3 results' },
      ];
      slide.querySelector('#rag-rows').innerHTML = rows.map((r, i) => `<div class="rag-row" data-b="0" style="--i:${i}">
        <div class="rag-from">${r.from}<small>${r.small}</small></div>
        <div class="rag-name" style="padding-left:110px">${r.name}</div>
        <div class="rag-use" style="${r.rag ? 'color:#F5B83D' : ''}">${r.use}<small>${r.note}</small></div></div>`).join('');
      const svg = slide.querySelector('.rag-art');
      this.svg = svg;
      const cy = (i) => 232 + 59 + i * 118;
      const disc = (x, y, c, ring) => `<g><ellipse cx="${x}" cy="${y + 13}" rx="28" ry="13" fill="${c}" opacity=".55"/><ellipse cx="${x}" cy="${y + 4}" rx="28" ry="13" fill="${c}" opacity=".78"/><ellipse cx="${x}" cy="${y - 6}" rx="28" ry="13" fill="${c}"/>${ring ? `<ellipse cx="${x}" cy="${y - 6}" rx="36" ry="19" fill="none" stroke="${T.amber}" stroke-width="2" stroke-dasharray="6 5"/>` : ''}</g>`;
      let html = '';
      rows.forEach((r, i) => {
        const y = cy(i);
        const col = r.rag ? T.amber : T.teal;
        html += `<g class="rag-g" data-i="${i}">`;
        html += `<path id="rg-a${i}" d="M398 ${y} H${454}" fill="none" stroke="${T.line}" stroke-width="3"/>`;
        html += disc(486, y, T.teal, r.rag);
        html += `<path id="rg-b${i}" d="M826 ${y} H892" fill="none" stroke="${r.rag ? T.amber : T.line}" stroke-width="3"/>`;
        html += '</g>';
      });
      svg.innerHTML = html;
      /* Rows take the third column at x=800; nudge it right to clear the connector. */
      slide.querySelectorAll('.rag-row').forEach((row) => { row.style.gridTemplateColumns = '318px 492px 1fr'; });
    },
    enter() {},
    apply(b, animate, prev) {
      if (!animate || Deck.PRINT) return;
      const run = (id, delay, dur, fill) => { const p = this.svg.querySelector('#' + id); if (p) Deck.later(delay, () => Deck.packet(p, { dur, size: 12, ease: Deck.ease.linear, fill })); };
      if (b === 0 && prev < 0) {
        [0, 1, 2, 3].forEach((i) => { run(`rg-a${i}`, 250 + i * 180, 340, T.teal); run(`rg-b${i}`, 590 + i * 180, 340, i === 2 ? T.amber : T.teal); });
      }
      if (b === 2) { run('rg-a2', 120, 420, T.amber); run('rg-b2', 540, 420, T.amber); }
    },
  });

  /* ---------- 12. Hybrid ---------- */
  Deck.register('hybrid', {
    builds: 2,
    init(slide) {
      const svg = slide.querySelector('.hy-art');
      this.svg = svg;
      /* Left: cosine alone */
      const sx = (v) => 96 + ((v - .55) / .25) * 660;
      let html = svgText(96, 262, 'Cosine alone: best passage per CV', head(28));
      html += svgText(96, 294, 'Over 344 CVs. Dot: median. Ring: highest.', body(22, T.muted));
      [.55, .6, .65, .7, .75, .8].forEach((v) => {
        html += `<line x1="${sx(v)}" y1="330" x2="${sx(v)}" y2="622" stroke="${T.line}" stroke-width="1"/>` + svgText(sx(v), 654, v.toFixed(2), mono(19, T.muted), 'middle');
      });
      const rng = [
        { label: 'In domain', y: 400, med: .635, max: .715, col: T.teal },
        { label: 'Out of domain', y: 540, med: .603, max: .752, col: T.muted },
      ];
      rng.forEach((r) => {
        html += svgText(96, r.y - 26, r.label, body(24, T.text, 700));
        html += `<line x1="${sx(r.med)}" y1="${r.y}" x2="${sx(r.max)}" y2="${r.y}" stroke="${r.col}" stroke-width="3"/>`;
        html += `<circle cx="${sx(r.med)}" cy="${r.y}" r="11" fill="${r.col}"/>`;
        html += `<circle cx="${sx(r.max)}" cy="${r.y}" r="10" fill="#19294B" stroke="${r.col}" stroke-width="3.5"/>`;
        html += svgText(sx(r.med), r.y + 42, r.med.toFixed(3), mono(22, T.text, 600), 'middle');
        html += svgText(sx(r.max), r.y + 42, r.max.toFixed(3), mono(22, T.text, 600), 'middle');
      });
      html += `<foreignObject x="96" y="690" width="700" height="150"><div xmlns="http://www.w3.org/1999/xhtml" class="note" style="color:#A9B6CC;font-size:25px">Medians barely apart, and <strong style="color:#F2F5F9">the top out-of-domain CV beats the top in-domain CV.</strong> Cosine measures writing register as much as competence.</div></foreignObject>`;

      /* Right: the formula */
      const X = 880, W = 944;
      html += `<line x1="830" y1="236" x2="830" y2="980" stroke="${T.line}" stroke-width="1"/>`;
      html += svgText(X, 262, 'score = 0.45 s + 0.35 c + 0.20 t', mono(30, T.text, 600));
      const segs = [
        { k: .45, col: 'var(--sig-similarity)', name: 'Similarity', w: '0.45', desc: ['Average cosine of the best', 'passage per requirement'] },
        { k: .35, col: 'var(--sig-coverage)', name: 'Coverage', w: '0.35', desc: ['Requirements with evidence', 'at 0.45 or above'] },
        { k: .20, col: 'var(--sig-technology)', name: 'Technologies', w: '0.20', desc: ['Required ones', 'found in the CV'] },
      ];
      let x = X;
      html += `<g class="hy-bar">`;
      segs.forEach((s, i) => {
        const w = s.k * W - (i < 2 ? 2 : 0);
        html += `<rect class="hy-seg" data-i="${i}" x="${x}" y="302" width="${w}" height="28" rx="4" fill="${s.col}" style="transform-origin:${x}px 316px"/>`;
        const tx = x;
        html += `<g class="hy-lab" data-i="${i}"><rect x="${tx}" y="352" width="14" height="14" rx="3" fill="${s.col}"/>${svgText(tx + 22, 366, s.name, body(25, T.text, 700))}`;
        html += s.desc.map((d, j) => svgText(tx, 400 + j * 30, d, body(23, T.muted))).join('') + '</g>';
        x += s.k * W;
      });
      html += '</g>';

      /* The veto */
      html += `<g class="hy-veto">`;
      html += svgText(X, 528, 'The veto: too few required technologies, score zero', head(28));
      html += svgText(X, 568, 'A well-written CV without the skills', body(24, T.muted));
      html += `<rect x="${X}" y="584" width="${W}" height="28" rx="4" fill="${T.surface}"/>`;
      html += `<rect class="hy-col" x="${X}" y="584" width="${W * .71}" height="28" rx="4" fill="${T.muted}" style="transform-origin:${X}px 598px"/>`;
      html += `<text class="hy-zero" x="${X + W}" y="568" text-anchor="end" style="${mono(26, T.text, 600)}">score 0</text>`;
      html += svgText(X, 664, 'minimum = max(1, min(3, round(required / 8)))', mono(23, T.teal));
      html += svgText(X, 696, 'and 1 when three or fewer technologies are required', body(23, T.muted));
      html += svgText(X, 758, 'On one real security-management tender:', body(25, T.muted));
      html += svgText(X, 800, '275 profiles refused, 78 ranked.', head(32, T.text));
      html += svgText(X, 862, 'One vector search per requirement, up to 200 hits.', body(24, T.muted));
      html += svgText(X, 894, 'Each requirement counts once per candidate.', body(24, T.muted));
      html += svgText(96, 944, '344 CVs in the cosine measurement, 353 profiles on that tender, 462 CVs in the final corpus.', body(19, T.muted));
      html += '</g>';
      svg.innerHTML = html;
    },
    apply(b, animate, prev) {
      const svg = this.svg;
      const segs = [...svg.querySelectorAll('.hy-seg')];
      const labs = [...svg.querySelectorAll('.hy-lab')];
      const veto = svg.querySelector('.hy-veto');
      const col = svg.querySelector('.hy-col');
      const zero = svg.querySelector('.hy-zero');
      segs.forEach((s, i) => {
        s.style.transition = animate && b >= 1 && prev < 1 ? `transform .6s var(--ease-out) ${i * 420}ms` : 'none';
        s.style.transform = b >= 1 ? 'scaleX(1)' : 'scaleX(0)';
        labs[i].style.transition = animate && b >= 1 && prev < 1 ? `opacity .4s linear ${i * 420}ms` : 'none';
        labs[i].style.opacity = b >= 1 ? 1 : .0;
      });
      veto.style.transition = animate ? 'opacity .45s var(--ease-out)' : 'none';
      veto.style.opacity = b >= 2 ? 1 : 0;
      col.style.transition = 'none';
      zero.style.transition = 'none';
      if (b >= 2 && animate && prev < 2) {
        col.style.transform = 'scaleX(1)'; zero.style.opacity = 0;
        void col.getBoundingClientRect();
        col.style.transition = 'transform .7s cubic-bezier(.7,0,.3,1) .85s';
        zero.style.transition = 'opacity .3s linear 1.45s';
        col.style.transform = 'scaleX(0)'; zero.style.opacity = 1;
      } else { col.style.transform = b >= 2 ? 'scaleX(0)' : 'scaleX(1)'; zero.style.opacity = b >= 2 ? 1 : 0; }
    },
  });

  /* ---------- 13. LLM under guard ---------- */
  Deck.register('guard', {
    builds: 2,
    init(slide) {
      const svg = slide.querySelector('.gd-art');
      this.svg = svg;
      const card = (x, y, w, h, title, sub, prose) => `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="9" fill="${T.surface}"/>${svgText(x + 18, y + 31, title, body(23, T.text, 700))}${sub ? svgText(x + 18, y + 60, sub, prose ? body(20, T.muted, 600) : mono(18, T.muted)) : ''}</g>`;
      let html = '';
      /* Locks */
      html += svgText(96, 238, 'Three locks before the call', head(26));
      html += card(96, 256, 370, 76, 'Scope', 'off · tenders · tenders_and_cvs');
      html += card(96, 340, 370, 76, 'Redaction', '[NOM] [EMAIL], typed markers');
      html += card(96, 424, 370, 76, 'Bounds', '12,000 chars in, 30 s, token cap', true);
      /* LLM */
      const lx = 650, ly = 346;
      html += `<path id="gd-a" d="M466 378 H${lx - 62}" fill="none" stroke="${T.line}" stroke-width="3"/>`;
      html += floorRing(lx, ly + 30, 104, true, T.amber);
      html += block(lx, ly - 11, 104, 30, COLORS.llm) + faceIcon('cloud', lx, ly - 11, 42, '#19294B');
      html += svgText(lx, 450, 'mistral-small-latest', mono(21, T.amber, 600), 'middle');
      html += svgText(lx, 480, 'temperature 0', mono(19, T.muted), 'middle');
      /* Guards */
      const gx = 846;
      html += `<path id="gd-b" d="M${lx + 62} 378 H${gx - 8}" fill="none" stroke="${T.line}" stroke-width="3"/>`;
      html += svgText(gx, 238, 'Four guards after the call', head(26));
      html += card(gx, 256, 262, 76, 'Technologies', '87-term lexicon', true);
      html += card(gx + 274, 256, 262, 76, 'Acronyms', 'absent from source', true);
      html += card(gx, 340, 262, 76, 'Years', 'absent from source', true);
      html += card(gx + 274, 340, 262, 76, 'Semantic support', 'each sentence', true);
      html += `<foreignObject x="${gx}" y="424" width="536" height="80"><div xmlns="http://www.w3.org/1999/xhtml" class="note" style="color:#A9B6CC;font-size:23px;line-height:1.3">If a rewording says <code style="color:#F2F5F9">RGAA</code> and the CV doesn't, it is rejected.</div></foreignObject>`;
      /* Outcomes */
      const ox = 1460;
      html += `<path id="gd-c1" d="M${gx + 536} 330 H${ox - 8}" fill="none" stroke="${T.line}" stroke-width="3"/>`;
      html += `<path id="gd-c2" d="M${gx + 536} 400 H${ox - 8}" fill="none" stroke="${T.line}" stroke-width="3"/>`;
      html += `<g><rect x="${ox}" y="284" width="364" height="86" rx="9" fill="${T.surface}"/>${svgText(ox + 18, 318, 'Accepted', body(24, T.text, 700))}${svgText(ox + 18, 350, 'A person still approves it', body(22, T.muted))}</g>`;
      html += `<g class="gd-rej"><rect x="${ox}" y="378" width="364" height="86" rx="9" fill="${T.surface}"/>${svgText(ox + 18, 412, 'Rejected', body(24, T.text, 700))}${svgText(ox + 18, 444, 'The source text is kept', body(22, T.muted))}</g>`;

      /* Number line */
      const sx = (v) => 96 + ((v - .1) / .4) * 1728;
      const zy = 696;
      const nl = [];
      nl.push(svgText(96, 548, 'Why the semantic guard stays modest: support scores on real pairs', head(26)));
      nl.push(`<rect x="${sx(.1)}" y="${zy}" width="${sx(.22) - sx(.1) - 2}" height="28" rx="4" fill="#4A5D8A"/>`);
      nl.push(`<rect x="${sx(.22)}" y="${zy}" width="${sx(.45) - sx(.22) - 2}" height="28" rx="4" fill="#34497A"/>`);
      nl.push(`<rect x="${sx(.45)}" y="${zy}" width="${sx(.5) - sx(.45)}" height="28" rx="4" fill="#2A3D68"/>`);
      nl.push(svgText(sx(.1) + 12, zy + 21, 'Rejected', body(20, T.text, 700)));
      nl.push(svgText(sx(.27), zy + 21, 'Flagged for the reviewer', body(20, T.text, 700)));
      nl.push(svgText(sx(.45) + 12, zy + 21, 'Passes', body(20, T.text, 700)));
      [.22, .45].forEach((v) => nl.push(svgText(sx(v), zy + 54, v.toFixed(2), mono(19, T.muted), 'middle')));
      const pts = [
        [.176, 'invented claim', 'up', 'end', false],
        [.193, 'unrelated text', 'down', 'middle', false],
        [.257, 'faithful compression', 'up', 'start', true],
        [.342, 'hollowed out', 'down', 'middle', false],
        [.418, 'faithful rewording', 'up', 'middle', true],
      ];
      pts.forEach(([v, label, dir, anchor, good]) => {
        const x = sx(v);
        const ty = dir === 'up' ? zy - 44 : zy + 84;
        nl.push(`<g class="gd-pt"><line x1="${x}" y1="${dir === 'up' ? zy - 36 : zy + 28}" x2="${x}" y2="${dir === 'up' ? zy : zy + 62}" stroke="${T.muted}" stroke-width="1.5"/>
          <circle cx="${x}" cy="${zy + 14}" r="9" fill="${good ? T.teal : '#19294B'}" stroke="${good ? '#19294B' : T.text}" stroke-width="${good ? 2 : 3}"/>
          ${svgText(anchor === 'end' ? x + 10 : anchor === 'start' ? x - 10 : x, ty, `${v.toFixed(3)} ${label}`, body(22, T.text, 600), anchor)}</g>`);
      });
      const b1 = sx(.193), b2 = sx(.257), by = zy - 92;
      nl.push(`<g class="gd-gap"><path d="M${b1} ${by + 14} V${by} H${b2} V${by + 14}" fill="none" stroke="${T.teal}" stroke-width="2"/>
        ${svgText((b1 + b2) / 2, by - 10, '0.064 apart', mono(21, T.teal, 600), 'middle')}</g>`);
      html += `<g class="gd-line">${nl.join('')}</g>`;
      html += `<foreignObject class="gd-foot" x="96" y="812" width="1728" height="190"><div xmlns="http://www.w3.org/1999/xhtml" class="note" style="color:#A9B6CC;font-size:25px"><strong style="color:#F2F5F9">0.064 is too narrow for a strict gate.</strong> So the three language-independent checks do the hard rejection, because CVs are largely English and the output is French.<div style="margin-top:14px"><strong style="color:#F2F5F9">Five call sites, five fallbacks:</strong> keep the OCR text, use the lexicon, keep the source passage, write a deterministic letter, keep the original field.</div></div></foreignObject>`;
      svg.innerHTML = html;
    },
    apply(b, animate, prev) {
      const svg = this.svg;
      const line = svg.querySelector('.gd-line');
      const foot = svg.querySelector('.gd-foot');
      const pts = [...svg.querySelectorAll('.gd-pt')];
      const gap = svg.querySelector('.gd-gap');
      line.style.transition = animate ? 'opacity .45s var(--ease-out)' : 'none';
      line.style.opacity = b >= 1 ? 1 : 0;
      foot.style.transition = animate ? 'opacity .45s var(--ease-out)' : 'none';
      foot.style.opacity = b >= 2 ? 1 : 0;
      pts.forEach((p, i) => {
        p.style.transition = animate ? `opacity .35s linear ${b === 1 ? 250 + i * 150 : 0}ms` : 'none';
        p.style.opacity = b >= 1 ? 1 : 0;
      });
      gap.style.transition = animate ? 'opacity .4s linear 1.1s' : 'none';
      gap.style.opacity = b >= 1 ? 1 : 0;
      if (animate && b === 0 && prev < 0) {
        const path = (id) => svg.querySelector('#' + id);
        Deck.later(300, () => Deck.packet(path('gd-a'), { dur: 500, size: 14, fill: T.teal }).then(() =>
          Deck.packet(path('gd-b'), { dur: 450, size: 14, fill: T.amber })).then(() =>
          Deck.packet(path('gd-c2'), { dur: 900, size: 14, fill: T.amber })));
      }
    },
  });

  /* ---------- 14. Agent ---------- */
  Deck.register('agent', {
    builds: 1,
    init(slide) {
      const svg = slide.querySelector('.ag-art');
      this.svg = svg;
      const L = 640, R = 1280, Y = 396;
      let html = `<defs><marker id="ag-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M1 1 L8 5 L1 9" fill="none" stroke="#A9B6CC" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></marker></defs>`;
      /* Prompt and output */
            html += `<foreignObject x="96" y="290" width="420" height="190"><div xmlns="http://www.w3.org/1999/xhtml" style="font:600 32px/1.25 var(--head);color:#F2F5F9">Research this buyer.</div><div xmlns="http://www.w3.org/1999/xhtml" style="margin-top:12px;font:400 19px/1.5 var(--mono);color:#A9B6CC">recherche_web<br/>ouvrir_page, 6,000 chars kept</div></foreignObject>`;
            html += `<foreignObject x="1400" y="290" width="424" height="190"><div xmlns="http://www.w3.org/1999/xhtml" style="font:600 32px/1.25 var(--head);color:#F2F5F9">A JSON dossier, each fact with its source URL.</div></foreignObject>`;
      /* Loop */
      html += `<path id="ag-top" d="M${L + 60} ${Y - 30} C ${L + 200} ${Y - 150}, ${R - 200} ${Y - 150}, ${R - 60} ${Y - 30}" fill="none" stroke="${T.muted}" stroke-width="2" marker-end="url(#ag-arrow)"/>`;
      html += `<path id="ag-bot" d="M${R - 60} ${Y + 44} C ${R - 200} ${Y + 164}, ${L + 200} ${Y + 164}, ${L + 60} ${Y + 44}" fill="none" stroke="${T.muted}" stroke-width="2" marker-end="url(#ag-arrow)"/>`;
      html += svgText((L + R) / 2, Y - 128, 'The model chooses a tool', body(24, T.text, 700), 'middle');
      html += svgText((L + R) / 2, Y + 158, 'The result comes back', body(24, T.text, 700), 'middle');
      html += floorRing(L, Y + 34, 120, true, T.amber) + block(L, Y - 12, 120, 34, COLORS.llm) + faceIcon('bot', L, Y - 12, 50, '#19294B');
      html += svgText(L, Y + 96, 'Agent LLM', body(23, T.amber, 700), 'middle');
      html += shadow(R, Y, 120, 34) + block(R, Y, 120, 34, COLORS.rule) + faceIcon('globe', R, Y, 50, '#FFFFFF');
      html += svgText(R, Y + 96, 'Web', body(23, T.text, 700), 'middle');
      /* Budget */
      const bx = (L + R) / 2 - 158, by = Y - 56;
      html += svgText((L + R) / 2, by - 12, 'At most 8 iterations', body(22, T.muted, 600), 'middle');
      for (let i = 0; i < 8; i++) html += `<rect class="ag-tick" data-i="${i}" x="${bx + i * 40}" y="${by}" width="30" height="30" rx="4" fill="${T.surface}"/>`;
      html += svgText((L + R) / 2, by + 66, 'and 40,000 tokens, whichever comes first', body(22, T.muted, 600), 'middle');
      /* Bottom */
      html += `<foreignObject x="96" y="640" width="1728" height="330"><div xmlns="http://www.w3.org/1999/xhtml" class="ag-low" style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:48px;color:#F2F5F9">
        <div><h3>Identity check</h3><p class="note" style="margin-top:12px;color:#A9B6CC;font-size:24px">A page must name the buyer as a contiguous phrase. We added this after the agent reported a real consultancy's facts as those of a fictional prospect.</p></div>
        <div><h3>The stop reason is stored</h3><div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:14px">${['complete', 'iterations', 'tokens', 'failed', 'entity_not_found'].map((c) => `<span class="chip" style="color:#F2F5F9;background:#22355E">${c}</span>`).join('')}</div><p class="note" style="margin-top:14px;color:#A9B6CC;font-size:24px">A partial result is never presented as finished.</p></div>
        <div><h3>Portable by design</h3><p class="note" style="margin-top:12px;color:#A9B6CC;font-size:24px">Native tool calling, with a JSON-action fallback. Tavily or Brave with a key, otherwise Wikipedia. Off without an API key.</p></div>
      </div></foreignObject>`;
      svg.innerHTML = html;
    },
    apply(b, animate, prev) {
      const svg = this.svg;
      const ticks = [...svg.querySelectorAll('.ag-tick')];
      const low = svg.querySelector('.ag-low');
      low.style.transition = animate ? 'opacity .5s var(--ease-out)' : 'none';
      low.style.opacity = b >= 1 ? 1 : 0;
      const lit = (n) => ticks.forEach((t, i) => t.setAttribute('fill', i < n ? T.teal : T.surface));
      if (Deck.PRINT || !animate) { lit(0); return; }
      if (b === 0 && prev < 0) {
        lit(0);
        let i = 0;
        const top = svg.querySelector('#ag-top'), bot = svg.querySelector('#ag-bot');
        const cycle = () => {
          if (i >= 3) { Deck.later(600, () => lit(0)); return; }
          Deck.packet(top, { dur: 800, size: 14, fill: T.amber }).then(() => Deck.packet(bot, { dur: 800, size: 14, fill: T.teal })).then(() => { i += 1; lit(i); Deck.later(120, cycle); });
        };
        Deck.later(400, cycle);
      }
    },
  });

  /* ---------- 15. Results ---------- */
  Deck.register('results', {
    builds: 2,
    init(slide) {
      this.slide = slide;
      /* One square per notice, 572 in all. Positions shuffled with a fixed seed so every run matches. */
      const grid = slide.querySelector('.res-grid');
      const cols = 26, cell = 16, order = Array.from({ length: 572 }, (_, i) => i);
      let seed = 42;
      for (let i = order.length - 1; i > 0; i--) { seed = (seed * 9301 + 49297) % 233280; const j = Math.floor(seed / 233280 * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
      grid.innerHTML = order.map((rank, i) => {
        const x = (i % cols) * cell, y = Math.floor(i / cols) * cell;
        const kind = rank < 36 ? 'top' : rank < 88 ? 'rel' : 'out';
        const tx = (rank % 11) * cell - x, ty = Math.floor(rank / 11) * cell - y;
        return `<i class="${kind === 'out' ? 'out' : ''}" data-k="${kind}" data-t="${tx},${ty}" style="left:${x}px;top:${y}px;--d:${seed = (seed * 9301 + 49297) % 233280, Math.floor(seed / 233280 * 380)}ms"></i>`;
      }).join('');
      this.grid = grid; this.cells = [...grid.children];
      const svg = slide.querySelector('.res-art');
      this.svg = svg;
      const sx = (ms) => 1320 + (Math.log10(ms / 100) / Math.log10(20000 / 100)) * 504;
      const items = [['Compliance matrix', 194, '194 ms'], ['Adapted CV, no LLM', 289, '289 ms'], ['Dossier ZIP export', 1000, 'under 1 s'], ['Job-description search', 5000, '≈ 5 s'], ['Adapted CV with LLM', 5000, '≈ 5 s per profile']];
      const TXT = '#19294B', MUT = '#4A5875';
      let html = svgText(1000, 252, 'Time per operation, log scale', `font:600 26px var(--head);fill:${TXT}`);
      const y0 = 300, rh = 52;
      [[100, '0.1 s'], [1000, '1 s'], [10000, '10 s']].forEach(([v, l]) => {
        html += `<line x1="${sx(v)}" y1="${y0 - 12}" x2="${sx(v)}" y2="${y0 + rh * items.length - 8}" stroke="#DDE3EC" stroke-width="1"/>` + svgText(sx(v), y0 + rh * items.length + 18, l, `font:400 19px var(--mono);fill:${MUT}`, 'middle');
      });
      const ox = sx(15000);
      html += `<line x1="${ox}" y1="${y0 - 12}" x2="${ox}" y2="${y0 + rh * items.length - 8}" stroke="${TXT}" stroke-width="2"/>` + svgText(1824, y0 - 22, 'objective 15 s', `font:600 20px var(--body);fill:${TXT}`, 'end');
      items.forEach(([n, v, l], i) => {
        const y = y0 + i * rh + 14;
        html += svgText(1000, y + 7, n, `font:600 24px var(--body);fill:${TXT}`);
        html += `<line x1="${sx(100)}" y1="${y}" x2="${sx(v)}" y2="${y}" stroke="#DDE3EC" stroke-width="2"/>`;
        html += `<circle cx="${sx(v)}" cy="${y}" r="8" fill="var(--ord-2)" stroke="#F6F8FA" stroke-width="2"/>`;
        const after = sx(v) < 1560;
        html += svgText(after ? sx(v) + 18 : sx(v) - 16, y + 7, l, `font:400 20px var(--mono);fill:${TXT}`, after ? 'start' : 'end');
      });
      svg.innerHTML = html;
    },
    apply(b, animate, prev) {
      const gather = b >= 1;
      this.grid.classList.toggle('done', gather);
      this.cells.forEach((c) => {
        const k = c.dataset.k;
        c.style.transition = animate ? '' : 'none';
        c.classList.toggle('rel', gather && k === 'rel');
        c.classList.toggle('top', gather && k === 'top');
        c.style.transform = gather && k !== 'out' ? `translate(${c.dataset.t.split(',')[0]}px, ${c.dataset.t.split(',')[1]}px)` : 'none';
      });
      const nums = [...this.slide.querySelectorAll('[data-count]')];
      if (animate && b === 0 && prev < 0) Deck.countUp(nums[0], 572, { dur: 1000 });
      else if (b >= 0) nums[0].textContent = '572';
      if (animate && b === 1 && prev < 1) { Deck.countUp(nums[1], 88, { dur: 900 }); Deck.countUp(nums[2], 36, { dur: 900 }); }
      else { nums[1].textContent = '88'; nums[2].textContent = '36'; }
    },
  });

  /* ---------- 16. Future ---------- */
  Deck.register('future', {
    builds: 1,
    init(slide) {
      const svg = slide.querySelector('.fu-art');
      this.svg = svg;
      const Y = 520;
      const TXT = '#19294B', MUT = '#4A5875';
      const items = [
        ['Authentication and roles', ['A verified identity on every approval.'], 'rule'],
        ['Full TUNEPS access', ['A certificate unlocks complete notices.'], 'rule'],
        ['Measure ranking quality', ['A labelled set, for precision and recall.'], 'local'],
        ['Learn from bid outcomes', ['Feed real bid results into the score.'], 'local'],
        ['Serve the model separately', ['More than one AI task at a time.'], 'local'],
        ['More portals and forms', ['New connectors and forms.'], 'rule'],
      ];
      const xs = items.map((_, i) => 150 + i * 272);
      const icons = ['key-round', 'file-lock-2', 'scale', 'repeat', 'server', 'workflow'];
      const sq = [[1690, 716, 30, '#00AA9B'], [1736, 688, 40, '#005476'], [1600, 744, 24, '#005476'], [1652, 748, 22, '#00AA9B'], [1770, 738, 34, '#FD4640']];
      let html = sq.map(([x, y, s, c]) => `<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="${c}"/>`).join('');
      html += `<path id="fu-rail" d="M96 ${Y} H1800 Q1824 ${Y} 1824 ${Y + 24} V776" fill="none" stroke="#DDE3EC" stroke-width="4"/>`;
      items.forEach(([name, lines, type], i) => {
        const x = xs[i];
        const up = i % 2 === 0;
        const c = COLORS[type];
        html += `<g class="fu-stop" data-i="${i}">`;
        html += block(x, Y - 26, 66, 20, c) + faceIcon(icons[i], x, Y - 26, 28, c.icon);
        const left = Math.max(96, x - 44);
        const anchor = 'start';
        const y0 = up ? Y - 212 : Y + 76;
        html += `<line x1="${x}" y1="${up ? Y - 66 : Y + 16}" x2="${x}" y2="${up ? Y - 118 : Y + 44}" stroke="#AEB9CA" stroke-width="1.5"/>`;
        html += svgText(left, y0, name, `font:600 27px var(--head);fill:${TXT}`, anchor);
        html += lines.map((l, j) => svgText(left, y0 + 36 + j * 31, l, `font:400 24px var(--body);fill:${MUT}`, anchor)).join('');
        html += '</g>';
      });
      html += `<rect class="fu-end" x="1816" y="768" width="16" height="16" fill="#00AA9B"/>`;
      svg.innerHTML = html;
    },
    apply(b, animate, prev) {
      const stops = [...this.svg.querySelectorAll('.fu-stop')];
      stops.forEach((s, i) => {
        s.style.transition = animate && prev < 0 ? `opacity .45s var(--ease-out) ${i * 240}ms, transform .5s var(--ease-out) ${i * 240}ms` : 'none';
        s.style.opacity = b < 0 ? 0 : 1;
        s.style.transform = b < 0 ? 'translateY(14px)' : 'none';
      });
      const end = this.svg.querySelector('.fu-end');
      end.style.opacity = b >= 1 ? 1 : 0;
      if (animate && prev < 0 && b === 0) Deck.packet(this.svg.querySelector('#fu-rail'), { dur: 1900, size: 15, ease: Deck.ease.inOut, fill: '#00AA9B' });
    },
  });

  /* ---------- Backup ---------- */
  Deck.register('q3', {
    builds: 0,
    init(slide) {
      const svg = slide.querySelector('.q3-art');
      const rows = [['core', 94.9], ['schemas', 94.3], ['main.py', 91.9], ['db', 89.7], ['workers/beat.py', 80.7], ['services', 68.7], ['connectors', 68.6], ['api', 48.1], ['workers/tasks', 35.0], ['cli.py', 0]];
      const X = 1220, W = 500, Y0 = 290, RH = 56;
      const TXT = '#19294B', MUT = '#4A5875';
      let html = svgText(980, 262, 'Statement coverage by area, 65% overall', `font:600 28px var(--head);fill:${TXT}`);
      rows.forEach(([n, v], i) => {
        const y = Y0 + i * RH;
        html += svgText(980, y + 20, n, `font:400 21px var(--mono);fill:${TXT}`);
        if (v > 0) html += `<rect x="${X}" y="${y}" width="${(v / 100) * W}" height="24" rx="4" fill="var(--ord-2)"/>`;
        html += svgText(X + (v / 100) * W + 12, y + 19, `${v.toFixed(1)}%`, `font:400 20px var(--mono);fill:${TXT}`);
      });
      svg.innerHTML = html;
    },
  });

  Deck.register('q5', {
    builds: 0,
    init(slide) {
      const pts = [
        ['eye-off', 'Scope decides what may leave', 'Off, tenders only (the default), or tenders and CVs. Unknown kinds fail closed. Choosing CVs is an RGPD and INPDP decision.'],
        ['file-lock-2', 'Redaction before any call', 'Names, emails, phones, addresses, birth dates and IDs become typed markers. Technologies and amounts stay.'],
        ['cpu', 'Embeddings stay local', 'CV text is vectorised inside the stack. Counts are logged, never values.'],
        ['key-round', 'Tenant isolation in the query', 'Inside SQL and Qdrant, with 404 for another organisation. It still needs real authentication.'],
      ];
      slide.querySelector('#q5-left').innerHTML = pts.map(([ic, h, p]) => `<div class="point">${Deck.icon(ic, 36, 'var(--primary-ink)', 1.8)}<div><b>${h}</b><span>${p}</span></div></div>`).join('');
    },
  });

  /* ---------- PDF appendix: the content of every pop-up ---------- */
  if (Deck.PRINT) {
    const stage = document.getElementById('stage');
    const nodes = ['sources', 'validation', 'dedup', 'storage', 'extraction', 'indexing', 'relevance', 'notify', 'cv', 'criteria', 'embed', 'requirements', 'search', 'hybrid', 'ranked', 'shortlist', 'template', 'recall', 'reword', 'guards', 'render', 'approve', 'export'];
    const by = Object.fromEntries(window.PIPELINE.nodes.map((n) => [n.id, n]));
    nodes.forEach((id, i) => {
      const s = document.createElement('section');
      s.className = 'slide'; s.dataset.id = `step-${id}`; s.dataset.q = `Step ${i + 1}`; s.dataset.theme = 'light';
      s.innerHTML = `<div class="pop static">${Deck.popupHTML(by[id], i, nodes.length)}</div>`;
      stage.appendChild(s);
    });
  }
})();
