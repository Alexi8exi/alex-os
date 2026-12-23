/* Alex OS, Schreibteil: Druckansicht, die Arbeit als echte A4-Seiten (Paged.js), zum Drucken oder „Als PDF speichern“. Aus Alex' Thesis-App übernommen.
   Gleiche Grundlage wie der Word-Export (TC.thesis.build), Formatregeln laut Thesis Guide, Appendix 3. */
(function (TC) {
  'use strict';
  const util = TC.util;
  const h = util.h;

  const print = {};
  const FONT = 'Calibri, "TC Carlito", Carlito, "Segoe UI", sans-serif';
  const PAGE_W_PX = 210 / 25.4 * 96; // A4-Breite in CSS-Pixeln
  let current = null;                 // offene Druckansicht
  let loading = null;                 // Laden von paged.js läuft

  // ---------- Inhalt als HTML (nur Textknoten, nie innerHTML) ----------
  function wrap(tag, child, cls) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    el.appendChild(child);
    return el;
  }

  function runs(list, model) {
    const frag = document.createDocumentFragment();
    for (const r of list || []) {
      if (r.br) { frag.appendChild(document.createElement('br')); continue; }
      if (r.fn) { frag.appendChild(h('span', { class: 'th-fn' }, model.footnotes[r.fn - 1] || '')); continue; }
      if (!r.text) continue;
      let node = document.createTextNode(r.text);
      if (r.code) node = wrap('code', node);
      if (r.sc) node = wrap('span', node, 'th-sc');
      if (r.sub) node = wrap('sub', node);
      if (r.sup) node = wrap('sup', node);
      if (r.u) node = wrap('u', node);
      if (r.i) node = wrap('i', node);
      if (r.b) node = wrap('b', node);
      if (r.link) {
        node = wrap('a', node, 'th-link');
        node.setAttribute('href', r.link);
      }
      frag.appendChild(node);
    }
    return frag;
  }

  function para(cls, list, model) {
    const p = h('p', { class: cls });
    const content = runs(list, model);
    if (!content.childNodes.length) p.appendChild(document.createElement('br')); // leere Zeile wie in Word
    else p.appendChild(content);
    return p;
  }

  /** Spaltenbreiten anteilig aus dem Editor (wie im Word-Export), sonst gleich breit */
  function colShares(b) {
    const px = new Array(b.cols).fill(0);
    for (const r of b.rows) {
      let c = 0;
      for (const cell of r.cells) { if (cell.width && cell.colspan === 1 && c < b.cols) px[c] = Math.max(px[c], cell.width); c += cell.colspan; }
    }
    const known = px.filter(Boolean);
    const avg = known.length ? known.reduce(function (s, v) { return s + v; }, 0) / known.length : 1;
    const raw = px.map(function (v) { return v || avg; });
    const sum = raw.reduce(function (s, v) { return s + v; }, 0);
    return raw.map(function (v) { return v / sum; });
  }

  function table(b, model) {
    const t = h('table', { class: 'th-table' });
    t.appendChild(h('colgroup', null, colShares(b).map(function (s) { return h('col', { style: { width: (s * 100).toFixed(2) + '%' } }); })));
    // Kopfzeilen: führende Zeilen, die nur aus Kopfzellen bestehen (wie im Word-Export)
    let headRows = 0;
    while (headRows < b.rows.length && b.rows[headRows].cells.every(function (c) { return c.header; })) headRows++;
    if (headRows === b.rows.length) headRows = 0;
    const thead = headRows ? h('thead') : null;
    const tbody = h('tbody');
    b.rows.forEach(function (r, i) {
      const tr = h('tr');
      for (const c of r.cells) {
        tr.appendChild(h(c.header ? 'th' : 'td', { colspan: c.colspan > 1 ? c.colspan : null, rowspan: c.rowspan > 1 ? c.rowspan : null }, blocks(c.blocks, model)));
      }
      (i < headRows ? thead : tbody).appendChild(tr);
    });
    if (thead) t.appendChild(thead);
    t.appendChild(tbody);
    return t;
  }

  function blocks(list, model) {
    const alles = document.createDocumentFragment();
    let frag = alles;
    let bis = -1; // Titel, Tabelle oder Bild und Quellenangabe bleiben auf einer Seite, solange sie darauf passen
    (list || []).forEach(function (b, i, l) {
      if (i > bis) frag = alles;
      const n = l[i + 1];
      if (b.t === 'caption' && b.kind !== 'note' && n && (n.t === 'bild' || (n.t === 'table' && n.rows.length <= 18))) {
        bis = l[i + 2] && l[i + 2].t === 'caption' && l[i + 2].kind === 'note' ? i + 2 : i + 1;
        frag = alles.appendChild(h('div', { class: 'th-block' }));
      }
      switch (b.t) {
        case 'p':
          frag.appendChild(para('th-p', b.runs, model));
          break;
        case 'h': {
          const el = h(b.level === 3 ? 'h3' : 'h2', { class: b.level === 3 ? 'th-h3' : 'th-h2', id: b.anchor || null });
          if (b.number) el.appendChild(document.createTextNode(b.number + ' '));
          el.appendChild(runs(b.runs, model));
          frag.appendChild(el);
          break;
        }
        case 'list': {
          const el = h(b.ordered ? 'ol' : 'ul', { class: 'th-list', start: b.ordered && b.start > 1 ? b.start : null });
          for (const item of b.items) el.appendChild(h('li', null, blocks(item, model)));
          frag.appendChild(el);
          break;
        }
        case 'quote':
          frag.appendChild(h('blockquote', { class: 'th-quote' }, blocks(b.blocks, model)));
          break;
        case 'code':
          frag.appendChild(h('pre', { class: 'th-code' }, b.text));
          break;
        case 'caption':
          if (b.kind === 'note') frag.appendChild(para('th-note', b.runs, model));
          else {
            const label = (b.kind === 'figure' ? 'Figure ' : 'Table ') + b.number + (b.runs.length ? ': ' : '');
            frag.appendChild(h('p', { class: 'th-cap', id: b.anchor || null }, [label, runs(b.runs, model)]));
          }
          break;
        case 'table':
          frag.appendChild(table(b, model));
          break;
        case 'bild': {
          const src = (model.bilder || {})[b.u] || (TC.bild ? TC.bild(b.u) : '');
          // Höhe fest vorgeben: Paged.js setzt die Seiten, bevor das Bild geladen ist
          if (src) { const w = Math.min(16 * b.b / 100, 21 / b.v); frag.appendChild(h('div', { class: 'th-bild' }, h('img', { src: src, alt: '', style: { width: w.toFixed(2) + 'cm', height: (w * b.v).toFixed(2) + 'cm' } }))); }
          break;
        }
      }
    });
    return alles;
  }

  function tocEntry(cls, href, number, text) {
    return h('a', { class: 'th-toc-e ' + cls, href: '#' + href }, [
      number ? h('span', { class: 'n' }, number) : null,
      h('span', { class: 't' }, text),
      h('span', { class: 'd', 'aria-hidden': 'true' })
    ]);
  }

  function titlePage(meta) {
    const logo = meta.logo ? h('img', {
      class: 'th-logo', src: meta.logo.data, alt: '',
      style: { height: (4 * meta.logo.h / meta.logo.w).toFixed(3) + 'cm' }
    }) : null;
    return h('section', { class: 'th-title' }, [
      logo,
      h('div', { class: 'th-tblock' }, [
        h('h1', { class: 'th-ttl' }, meta.title || 'Title of the Thesis'),
        h('p', { class: 'th-author' }, meta.author || 'Full Legal Name'),
        h('p', { class: 'th-degree' }, meta.degree)
      ])
    ]);
  }

  function part(p, model) {
    switch (p.kind) {
      case 'title':
        return titlePage(model.meta);
      case 'front':
        return h('section', { class: 'th-part th-front' + (p.eng ? ' th-appendix' : '') }, [h('h1', { class: 'th-h1' }, p.title), blocks(p.blocks, model)]);
      case 'toc':
        return h('section', { class: 'th-part th-tocpart' }, [
          h('h1', { class: 'th-h1' }, 'Table of Contents'),
          model.toc.length ? h('nav', { class: 'th-toc' }, model.toc.map(function (e) { return tocEntry('l' + Math.min(3, e.level || 1), e.anchor, e.number, e.text); }))
            : h('p', { class: 'th-p th-empty' }, 'No chapters yet.')
        ]);
      case 'list': {
        const label = p.of === 'figure' ? 'Figure ' : 'Table ';
        const items = p.of === 'figure' ? model.figures : model.tables;
        return h('section', { class: 'th-part th-tocpart' }, [
          h('h1', { class: 'th-h1' }, p.title),
          h('nav', { class: 'th-toc' }, items.map(function (e) { return tocEntry('lt', e.anchor, '', label + e.number + (e.text ? ': ' + e.text : '')); }))
        ]);
      }
      case 'chapter':
        return h('section', { class: 'th-part th-chapter' }, [h('h1', { class: 'th-h1', id: p.anchor }, p.number + ' ' + p.title), blocks(p.blocks, model)]);
      case 'refs':
        return h('section', { class: 'th-part th-refs' + (p.hanging ? ' hang' : '') }, [
          h('h1', { class: 'th-h1', id: p.anchor }, p.title),
          p.entries.map(function (e) { return para('th-ref', e, model); })
        ]);
      case 'appendix':
        return h('section', { class: 'th-part th-appendix' }, [h('h1', { class: 'th-h1', id: p.anchor }, 'Appendix ' + p.letter + ': ' + p.title), blocks(p.blocks, model)]);
    }
    return null;
  }

  /** Die ganze Arbeit als ein Element (Eingang für Paged.js) */
  print.render = function (model) {
    return h('div', { class: 'th-doc', lang: 'en-US' }, model.parts.map(function (p) { return part(p, model); }));
  };

  // ---------- Seitenformat ----------
  const DOTS = new Array(121).join('. ');
  print.css = function () {
    return [
      // Seite: A4, 2,5 cm Rand, Seitenzahl unten mittig ab dem Titelblatt (dort ausgeblendet)
      '@page { size: A4; margin: 2.5cm;',
      '  @bottom-center { content: counter(page); font-family: ' + FONT + '; font-size: 11pt; color: #000; }',
      '  @footnote { margin-top: 12pt; } }',
      '@page title { margin: 1cm 1cm 2.5cm 2.5cm; @bottom-center { content: none; } }',
      '.th-doc { font-family: ' + FONT + '; font-size: 11pt; line-height: 1.83; color: #000; background: #fff; text-align: left; overflow-wrap: break-word; font-kerning: normal; }',
      '.th-doc * { box-sizing: border-box; }',
      '.th-part { break-before: page; }',
      '.th-doc > .th-part:first-child { break-before: auto; }',
      // Titelblatt: Logo 4 cm breit, 1 cm von oben und rechts; Titel Calibri 32, Name 14, Satz 10
      '.th-title { page: title; }',
      '.th-logo { float: right; width: 4cm; margin: 0; }',
      '.th-tblock { padding: 7.6cm 1.5cm 0 0; }',
      '.th-ttl { font-size: 32pt; font-weight: 700; line-height: 1.15; margin: 0 0 36pt; }',
      '.th-author { font-size: 14pt; font-weight: 400; line-height: 1.22; margin: 0 0 24pt; }',
      '.th-degree { font-size: 10pt; line-height: 1.22; margin: 0; padding-right: 3cm; }',
      // Überschriften: fett 16/14/12, einzeilig
      '.th-h1 { font-size: 16pt; font-weight: 700; line-height: 1.22; margin: 0 0 12pt; break-after: avoid; }',
      '.th-h2 { font-size: 14pt; font-weight: 700; line-height: 1.22; margin: 12pt 0 8pt; break-after: avoid; }', // Abstände fallen zusammen wie in Word: Es gilt der größere
      '.th-h3 { font-size: 12pt; font-weight: 700; line-height: 1.22; margin: 10pt 0 6pt; break-after: avoid; }',
      // Text: 1,5 Zeilen, eine Leerzeile zwischen Absätzen
      '.th-p { margin: 0 0 20pt; }',
      '.th-doc a.th-link { color: #0563c1; text-decoration: underline; }',
      '.th-doc sup, .th-doc sub { font-size: 75%; line-height: 0; }',
      '.th-doc code { font-family: Consolas, "Courier New", monospace; font-size: 0.92em; }',
      '.th-sc { font-variant: small-caps; }',
      '.th-list { margin: 0 0 20pt; padding-left: 1.27cm; }',
      '.th-list .th-list { margin: 0; }',
      '.th-list > li > .th-p { margin: 0; }',
      'ul.th-list { list-style-type: disc; }',
      'ul.th-list ul.th-list { list-style-type: "\\2013  "; }',
      'ul.th-list ul.th-list ul.th-list { list-style-type: square; }',
      'ol.th-list { list-style-type: decimal; }',
      'ol.th-list ol.th-list { list-style-type: lower-alpha; }',
      'ol.th-list ol.th-list ol.th-list { list-style-type: lower-roman; }',
      '.th-quote { margin: 0 1.27cm; padding: 0; }',
      '.th-quote > .th-p { line-height: 1.22; margin: 0 0 20pt; }',
      '.th-code { font-family: Consolas, "Courier New", monospace; font-size: 9.5pt; line-height: 1.22; white-space: pre-wrap; margin: 0 0 12pt; }',
      // Tabellen und Abbildungen: Titel 10 pt fett darüber (12 pt davor, 3 pt danach), Inhalt einzeilig
      '.th-cap { font-size: 10pt; font-weight: 700; line-height: 1.22; margin: 12pt 0 3pt; break-after: avoid; }',
      '.th-note { font-size: 10pt; line-height: 1.22; margin: 3pt 0 20pt; }',
      '.th-bild { margin: 0; line-height: 0; break-inside: avoid; break-after: avoid; } .th-bild img { max-width: 100%; }',
      '.th-table { width: 100%; border-collapse: collapse; table-layout: fixed; border-top: 1pt solid #000; border-bottom: 1pt solid #000; margin: 0 0 20pt; font-size: 10pt; line-height: 1.22; }',
      '.th-table + .th-note { margin-top: -14pt; }',
      '.th-block { break-inside: avoid; }',
      '.th-table th, .th-table td { padding: 2pt 4.25pt; vertical-align: top; text-align: left; font-weight: 400; }',
      '.th-table th { font-weight: 700; }',
      '.th-table thead tr:last-child th { border-bottom: 0.75pt solid #000; }',
      '.th-table .th-p { margin: 0; line-height: 1.22; }',
      '.th-table .th-list { margin: 0; padding-left: 0.6cm; }',
      '.th-table tr { break-inside: avoid; }',
      // Fußnoten: Calibri 10, einzeilig, unten auf der Seite, fortlaufend nummeriert
      '.th-fn { float: footnote; font-family: ' + FONT + '; color: #000; font-size: 10pt; line-height: 1.22; font-weight: 400; font-style: normal; text-indent: 0; text-align: left; }',
      '.th-fn::footnote-call { content: counter(footnote); vertical-align: super; font-size: 7pt; line-height: 0; }',
      '.th-fn[data-footnote-marker] { display: block; list-style: none; margin: 0 0 2pt; }',
      '.th-fn[data-footnote-marker]::before { content: counter(footnote-marker); font-size: 6.5pt; vertical-align: super; line-height: 0; margin-right: 3pt; }',
      '.pagedjs_footnote_inner_content::before { content: ""; display: block; width: 5cm; border-top: 0.75pt solid #000; margin: 0 0 4pt; }',
      // Literaturverzeichnis: einzeilig, alphabetisch, hängender Einzug
      '.th-ref { margin: 0 0 12pt; line-height: 1.22; break-inside: avoid; }',
      '.th-refs.hang .th-ref { padding-left: 1.27cm; text-indent: -1.27cm; }',
      // Anhang: einzeilig
      '.th-appendix .th-p, .th-appendix .th-list > li { line-height: 1.22; }',
      '.th-appendix .th-p { margin-bottom: 12pt; }',
      '.th-appendix .th-list > li > .th-p { margin-bottom: 0; }',
      // Verzeichnisse: Punkte bis zur Seitenzahl
      '.th-toc-e { display: flex; align-items: baseline; align-items: last baseline; color: #000; text-decoration: none; line-height: 1.22; margin: 0 0 4pt; break-inside: avoid; }',
      '.th-toc-e.l1 { font-weight: 700; margin-top: 8pt; }',
      '.th-toc-e.l2 { padding-left: 0.5cm; }',
      '.th-toc-e.l3 { padding-left: 1cm; }',
      '.th-toc-e .n { flex: none; margin-right: 0.3em; }',
      '.th-toc-e .t { flex: 0 1 auto; min-width: 0; }',
      '.th-toc-e .d { flex: 1 1 0; min-width: 0.8cm; overflow: hidden; white-space: nowrap; margin: 0 3pt; font-weight: 400; }',
      '.th-toc-e .d::before { content: "' + DOTS + '"; }',
      '.th-toc-e::after { content: target-counter(attr(href), page); flex: none; min-width: 1.4em; text-align: right; }',
      '.th-empty { color: #555; }'
    ].join('\n');
  };

  // ---------- Paged.js laden ----------
  function loadPaged() {
    if (globalThis.TCPaged) return Promise.resolve(globalThis.TCPaged);
    if (loading) return loading;
    loading = new Promise(function (resolve, reject) {
      const s = document.createElement('script');
      s.src = 'thesis/paged.js';
      s.onload = function () {
        if (globalThis.TCPaged) resolve(globalThis.TCPaged);
        else { loading = null; reject(new Error('Die Druckansicht ließ sich nicht starten.')); }
      };
      s.onerror = function () { loading = null; s.remove(); reject(new Error('Die Druckansicht ließ sich nicht laden. Bitte die App einmal mit Internet öffnen.')); };
      document.head.appendChild(s);
    });
    return loading;
  }

  /** Überschriften und Tabellentitel oben auf einer Seite ohne Abstand davor (wie in Word; Guide zu Abbildungen) */
  function registerTopOfPage(P) {
    if (P.tcTopOfPage) return;
    P.tcTopOfPage = true;
    class TopOfPage extends P.Handler {
      renderNode(clone) {
        if (!clone || clone.nodeType !== 1 || !/(^|\s)th-(h2|h3|cap|p|list|quote|table|code|ref)(\s|$)/.test(clone.className)) return;
        let n = clone;
        while (n && !(n.classList && n.classList.contains('pagedjs_page_content'))) {
          let prev = n.previousSibling;
          while (prev && prev.nodeType !== 1 && !String(prev.textContent).trim()) prev = prev.previousSibling;
          if (prev) return;
          n = n.parentNode;
        }
        if (n) clone.style.marginTop = '0';
      }
    }
    P.registerHandlers(TopOfPage);
  }

  // ---------- Ansicht ----------
  print.isOpen = function () { return !!current; };

  /**
   * Druckansicht öffnen. opts: {model} oder {only, skipEmpty, lists}; onWord: Knopf „Word-Datei“.
   * Ergebnis: Promise<{pages}> nach dem Setzen aller Seiten.
   */
  print.open = function (opts) {
    opts = opts || {};
    if (current) print.close();
    const model = opts.model || TC.thesis.build({ only: opts.only || null, skipEmpty: !!opts.skipEmpty, lists: opts.lists === undefined ? 'auto' : opts.lists });
    const cur = { model: model, done: false, closed: false, previewer: null, pages: 0, title: document.title };
    current = cur;

    const status = h('span', { class: 'tc-print-st', 'aria-live': 'polite' }, 'Seiten werden gesetzt …');
    const printBtn = h('button', { class: 'pill go', type: 'button', disabled: true, onclick: function () { doPrint(cur); } }, 'Drucken / PDF');
    const wordBtn = opts.onWord ? h('button', { class: 'pill', type: 'button', onclick: function () { opts.onWord(model); } }, 'Word-Datei') : null;
    const closeBtn = h('button', { class: 'pill', type: 'button', onclick: function () { print.close(); } }, 'Schließen');
    const pagesBox = h('div', { class: 'tc-print-pages' });
    const scroll = h('div', { class: 'tc-print-scroll' }, [h('p', { class: 'tc-print-wait' }, 'Die Seiten werden gesetzt …'), pagesBox]);
    const bar = h('div', { class: 'tc-print-bar' }, [
      h('div', { class: 'tc-print-tt' }, [h('b', null, model.only === 'proposal' ? 'Druckansicht · Proposal' : model.only ? 'Druckansicht · Abschnitt' : 'Druckansicht'), status]),
      h('span', { class: 'grow' }),
      wordBtn, printBtn, closeBtn
    ]);
    const overlay = h('div', { class: 'tc-print ' + (TC.ui.klasse ? TC.ui.klasse() : ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Druckansicht' }, [bar, scroll]);
    cur.overlay = overlay; cur.scroll = scroll; cur.pagesBox = pagesBox; cur.status = status; cur.printBtn = printBtn;

    // Links: Verweise im Dokument springen innerhalb der Ansicht, Webadressen öffnen in einem neuen Tab
    scroll.addEventListener('click', function (ev) {
      const a = ev.target && ev.target.closest ? ev.target.closest('a[href]') : null;
      if (!a) return;
      ev.preventDefault();
      const href = a.getAttribute('href') || '';
      if (href.charAt(0) === '#') {
        const target = document.getElementById(href.slice(1));
        if (target && pagesBox.contains(target)) target.scrollIntoView({ block: 'start', behavior: 'smooth' });
      } else if (/^(https?:|mailto:)/i.test(href)) {
        window.open(href, '_blank', 'noopener,noreferrer');
      }
    });

    document.body.appendChild(overlay);
    document.documentElement.classList.add('tc-printing');
    // Wie ein Dialog: Esc schließt, Tastenkürzel der App ruhen
    cur.onResize = util.debounce(function () { fit(cur); }, 120);
    window.addEventListener('resize', cur.onResize);
    cur.onKey = function (ev) { ev.stopPropagation(); if (ev.key === 'Escape') { ev.preventDefault(); print.close(); } };
    window.addEventListener('keydown', cur.onKey, true);
    closeBtn.focus();

    cur.promise = loadPaged().then(function (P) {
      if (cur.closed) return null;
      registerTopOfPage(P);
      const previewer = new P.Previewer();
      cur.previewer = previewer;
      previewer.on('page', function () {
        cur.pages++;
        if (!cur.closed) status.textContent = 'Seite ' + cur.pages + ' …';
      });
      const content = document.createDocumentFragment();
      content.appendChild(print.render(model));
      const sheet = {};
      sheet[location.href] = print.css();
      return previewer.preview(content, [sheet], pagesBox);
    }).then(function (flow) {
      cur.done = true;
      if (cur.closed) { cleanup(cur); return null; }
      if (!flow) return null;
      const n = flow.total || cur.pages;
      cur.pages = n;
      const wait = scroll.querySelector('.tc-print-wait');
      if (wait) wait.remove();
      status.textContent = n + (n === 1 ? ' Seite' : ' Seiten') + ' · A4 · Im Druckdialog „Als PDF speichern“ wählen';
      printBtn.disabled = false;
      overlay.classList.add('ready');
      fit(cur);
      printBtn.focus();
      return { pages: n };
    }).catch(function (err) {
      cur.done = true;
      console.error(err);
      if (cur.closed) { cleanup(cur); return null; }
      status.textContent = 'Fehler';
      const wait = scroll.querySelector('.tc-print-wait');
      if (wait) wait.textContent = err.message || 'Die Druckansicht ließ sich nicht erstellen.';
      return null;
    });
    return cur.promise;
  };

  /** Auf schmalen Bildschirmen (Handy) die Seiten verkleinert zeigen; drucken immer in Originalgröße */
  function fit(cur) {
    if (!cur || !cur.done || cur.closed) return;
    const pages = cur.pagesBox.querySelector('.pagedjs_pages');
    if (!pages) return;
    const avail = cur.scroll.clientWidth - 24;
    const s = Math.min(1, avail / PAGE_W_PX);
    pages.style.transformOrigin = 'top left';
    if (s < 0.999) {
      pages.style.transform = 'scale(' + s.toFixed(4) + ')';
      cur.pagesBox.style.width = Math.floor(PAGE_W_PX * s) + 'px';
      cur.pagesBox.style.height = Math.ceil(pages.offsetHeight * s) + 'px';
    } else {
      pages.style.transform = '';
      cur.pagesBox.style.width = '';
      cur.pagesBox.style.height = '';
    }
  }

  function doPrint(cur) {
    if (!cur.done || cur.closed) return;
    // Der Fenstertitel wird im Druckdialog zum Dateinamen des PDFs
    document.title = TC.thesis.fileName('pdf', cur.model).replace(/\.pdf$/, '');
    const restore = function () { if (!cur.closed) document.title = cur.title; window.removeEventListener('afterprint', restore); };
    window.addEventListener('afterprint', restore);
    try { window.print(); } catch (err) { restore(); TC.ui.toast('Drucken ist hier nicht möglich: ' + err.message, { error: true }); }
  }

  function cleanup(cur) {
    if (cur.cleaned) return;
    cur.cleaned = true;
    try { if (cur.previewer && cur.previewer.polisher) cur.previewer.polisher.destroy(); } catch (err) { console.error(err); }
    try { if (cur.previewer && cur.previewer.chunker && cur.previewer.chunker.pagesArea) cur.previewer.chunker.destroy(); } catch (err) { console.error(err); }
    if (cur.overlay) cur.overlay.remove();
  }

  print.close = function () {
    const cur = current;
    if (!cur) return;
    current = null;
    cur.closed = true;
    document.documentElement.classList.remove('tc-printing');
    document.title = cur.title;
    window.removeEventListener('resize', cur.onResize);
    window.removeEventListener('keydown', cur.onKey, true);
    if (cur.done) cleanup(cur);
    else {
      // Paged.js setzt noch: unsichtbar weiterlaufen lassen und danach aufräumen
      cur.overlay.classList.add('closing');
    }
  };

  TC.print = print;
})(globalThis.TC = globalThis.TC || {});
