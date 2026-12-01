/* The needs slide: functional needs first, non-functional on the next click.
   Each need draws a line to how it was built, and lights up when the packet arrives. */
(function () {
  const FN = [
    { name: 'Detection', rows: [
      ['Collect tenders', 'Playwright and API connectors'],
      ['Drop duplicates', 'URL, hash, then 92% similar text'],
      ['Read scanned files', 'Text layer first, then Tesseract OCR'],
      ['Score and notify', 'Weighted score that explains itself'],
    ] },
    { name: 'Matching', rows: [
      ['Import CVs', 'Same reader as tenders, SHA-256 check'],
      ['Search by meaning', 'MiniLM vectors stored in Qdrant'],
      ['Rank against a tender', 'Hybrid score and a technology lock'],
      ['Justify each result', 'The CV passages that earned it'],
    ] },
    { name: 'Documents', rows: [
      ['Freeze a selection', 'Recomputed on the server, then locked'],
      ['Follow funder formats', 'Uploaded .docx templates, versioned'],
      ['Generate the dossier', 'docxtpl, with an optional LLM'],
      ['Approve, then export', 'Watermark removed, ZIP with a manifest'],
    ] },
  ];
  const NF = [
    ['Available', 'Isolated tasks, circuit breaker'],
    ['Fast', 'Heavy work in background queues'],
    ['Reliable', 'Every wait has a limit'],
    ['Secure', 'File checks, template sandbox'],
    ['Private', 'Names redacted, embeddings local'],
    ['Traceable', 'Who decided, when and why'],
    ['Truthful', 'Guards, then a person approves'],
    ['Observable', 'Prometheus, Grafana, structured logs'],
    ['Maintainable', 'Rules in YAML, templates as data'],
    ['Usable', 'The screen always says why'],
  ];
  const svgPath = (svg, d, cls) => {
    const p = document.createElementNS(Deck.NS, 'path');
    p.setAttribute('d', d); p.setAttribute('class', cls || 'nd-line');
    svg.appendChild(p);
    return p;
  };

  function register(id, fixedBuild) {
    Deck.register(id, {
      builds: fixedBuild === undefined ? 1 : 0,
      init(slide) {
        this.slide = slide;
        const fn = slide.querySelector('.nd-fn');
        fn.innerHTML = FN.map((col) => `<div class="nd-col"><h3>${col.name}</h3>${col.rows.map(([a, b]) => `<div class="nd-row"><i class="nd-stop"></i><b>${a}</b><span>${b}</span></div>`).join('')}</div>`).join('');
        const nf = slide.querySelector('.nd-nf');
        nf.innerHTML = NF.map(([a, b]) => `<div class="nd-item"><b>${a}</b><i class="nd-wire"></i><span>${b}</span></div>`).join('');
        this.cols = [...fn.querySelectorAll('.nd-col')];
        this.items = [...nf.querySelectorAll('.nd-item')];
        this.sq = slide.querySelector('.nd-sq');
        this.tabs = [...slide.querySelectorAll('.nd-tabs span')];
        this.rails = this.cols.map((c, i) => {
          const x = 96 + i * 588 + 7;
          return svgPath(slide.querySelector('.nd-art'), `M${x} 306 V862`, 'nd-rail');
        });
      },
      view(k) {
        const fn = this.slide.querySelector('.nd-fn'), nf = this.slide.querySelector('.nd-nf');
        fn.classList.toggle('off', k !== 0);
        nf.classList.toggle('off', k !== 1);
        this.rails.forEach((r) => { r.style.opacity = k === 0 ? 1 : 0; });
        this.tabs.forEach((t, i) => t.classList.toggle('on', i === k));
        this.sq.style.transform = `translateX(${k === 0 ? 0 : this.tabs[0].offsetWidth + 34}px)`;
      },
      apply(b, animate, prev) {
        const k = fixedBuild === undefined ? Math.max(b, 0) : fixedBuild;
        this.view(k);
        const lit = (el, on) => el.classList.toggle('lit', on);
        if (!animate) {
          this.cols.forEach((c) => c.querySelectorAll('.nd-row').forEach((r) => lit(r, b >= 0 || Deck.PRINT)));
          this.items.forEach((r) => lit(r, b >= 1 || Deck.PRINT));
          return;
        }
        if (k === 0) {
          this.cols.forEach((c, i) => {
            const rows = [...c.querySelectorAll('.nd-row')];
            rows.forEach((r) => lit(r, false));
            Deck.later(120 + i * 180, () => Deck.packet(this.rails[i], { dur: 1700, size: 14, reveal: true, ease: Deck.ease.linear, fill: '#00AA9B' }));
            rows.forEach((r, j) => Deck.later(120 + i * 180 + 90 + j * 420, () => lit(r, true)));
          });
        } else {
          this.items.forEach((r) => lit(r, false));
          this.items.forEach((r, j) => Deck.later(200 + j * 190, () => lit(r, true)));
        }
      },
    });
  }
  register('needs');

  /* The PDF cannot click, so it gets the functional view as its own page. */
  if (Deck.PRINT) {
    const original = document.querySelector('.slide[data-id="needs"]');
    const copy = original.cloneNode(true);
    copy.dataset.id = 'needs-fn';
    copy.dataset.q = 'Functional needs';
    original.parentNode.insertBefore(copy, original);
    register('needs-fn', 0);
  }
})();
