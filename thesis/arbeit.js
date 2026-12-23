/* Alex OS, Schreibteil: die ganze Arbeit als ein Dokument: Titelblatt, Vorspann, Verzeichnisse, Kapitel, Literatur, Anhang. Aus Alex' Thesis-App übernommen.
   Daraus entstehen Word-Datei, Druckansicht (PDF) und Vorschau. Formatregeln: Thesis Guide, Appendix 3. */
(function (TC) {
  'use strict';
  const util = TC.util;

  const thesis = {};

  thesis.TITLE_ID = 'title';

  // ---------- Angaben fürs Titelblatt ----------
  /** Abgabejahr: Einstellung, sonst dieses Jahr */
  thesis.year = function () {
    const s = (TC.store && TC.store.settings) || {};
    return Number(s.abgabeJahr) >= 2000 && Number(s.abgabeJahr) <= 2100 ? Number(s.abgabeJahr) : new Date().getFullYear();
  };

  thesis.meta = function () {
    const s = (TC.store && TC.store.settings) || {};
    const year = thesis.year();
    const logo = s.titelLogo && typeof s.titelLogo === 'object' && /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(s.titelLogo.data || '')
      && Number(s.titelLogo.w) > 0 && Number(s.titelLogo.h) > 0 ? { data: s.titelLogo.data, w: Number(s.titelLogo.w), h: Number(s.titelLogo.h) } : null;
    return {
      title: String(s.arbeitTitel || '').trim(),
      author: String(s.autorName || '').trim(),
      year: year,
      degree: String(s.titelSatz || '').trim() ? String(s.titelSatz).trim().replace(/[,\s]+$/, '') + ', ' + year : String(year),
      logo: logo
    };
  };

  /** Was fürs Titelblatt noch fehlt */
  thesis.metaMissing = function (meta) {
    const m = meta || thesis.meta();
    const out = [];
    if (!m.title) out.push('Titel der Arbeit');
    if (!m.author) out.push('vollständiger Name');
    return out;
  };

  // ---------- Text in Blöcke und Textstücke übersetzen ----------
  function runsOfCitation(node) {
    const attrs = node.attrs || {};
    let res;
    try { res = TC.cite && TC.cite.formatCluster ? TC.cite.formatCluster(attrs.items || [], attrs.mode || '') : null; } catch (e) { res = null; }
    if (!res) return [{ text: '(Zitat)' }];
    return res.runs.map(function (r) {
      const o = { text: r.text };
      if (r.italic) o.i = true;
      if (r.bold) o.b = true;
      if (r.smallCaps) o.sc = true;
      if (r.sup) o.sup = true;
      if (r.sub) o.sub = true;
      return o;
    });
  }

  /** Quellendaten eines Zitats wie bei Zotero (citationItems mit itemData); Interviews nur mit ID */
  function citePayload(node) {
    const attrs = node.attrs || {};
    const items = (TC.cite ? TC.cite.cleanItems(attrs.items) : []).map(function (it) {
      const o = Object.assign({}, it);
      const card = TC.store && TC.store.get(it.id);
      if (card && card.type === 'quelle' && TC.cite) {
        try { o.itemData = TC.cite.toCSL(card); } catch (e) { /* ohne Daten */ }
      }
      return o;
    });
    return { schema: 'alex-os/1', mode: attrs.mode === 'narrative' ? 'narrative' : '', citationItems: items };
  }

  function safeHref(href) {
    const h = String(href || '').trim();
    return /^(https?:|mailto:)/i.test(h) ? h : null;
  }

  /** Inline-Inhalt → Textstücke [{text, b, i, u, code, link, sup, sub, sc} | {br} | {fn: n}] */
  function inline(nodes, ctx) {
    const out = [];
    for (const n of nodes || []) {
      if (!n) continue;
      if (n.type === 'text') {
        if (!n.text) continue;
        const r = { text: n.text };
        for (const m of n.marks || []) {
          if (m.type === 'bold') r.b = true;
          else if (m.type === 'italic') r.i = true;
          else if (m.type === 'underline') r.u = true;
          else if (m.type === 'code') r.code = true;
          else if (m.type === 'link') { const h = safeHref(m.attrs && m.attrs.href); if (h) r.link = h; }
        }
        out.push(r);
      } else if (n.type === 'hardBreak') {
        out.push({ br: true });
      } else if (n.type === 'footnote') {
        const text = String((n.attrs && n.attrs.text) || '').trim();
        ctx.footnotes.push(text);
        out.push({ fn: ctx.footnotes.length });
      } else if (n.type === 'citation') {
        // Klammer um das Zitat: Word bekommt ein Feld mit den Quellendaten (für den Import zurück in die App)
        out.push({ citeStart: citePayload(n) });
        for (const r of runsOfCitation(n)) out.push(r);
        out.push({ citeEnd: true });
      } else if (Array.isArray(n.content)) {
        for (const r of inline(n.content, ctx)) out.push(r);
      }
    }
    return out;
  }

  thesis.runsText = function (runs) {
    return (runs || []).map(function (r) { return r.text || (r.br ? ' ' : ''); }).join('');
  };

  // Sprungmarken: in Word versteckte Lesezeichen (_…), in der Druckansicht Element-IDs
  function anchorId(ctx) { ctx.anchors++; return '_TcH' + ctx.anchors; }

  /** Abschnittsinhalt (ProseMirror-JSON) → Blöcke */
  function blocks(nodes, ctx) {
    const out = [];
    for (const n of nodes || []) {
      if (!n) continue;
      switch (n.type) {
        case 'paragraph':
          out.push({ t: 'p', runs: inline(n.content, ctx) });
          break;
        case 'heading': {
          const level = n.attrs && n.attrs.level === 3 ? 3 : 2;
          const runs = inline(n.content, ctx);
          const h = { t: 'h', level: level, runs: runs, number: '' };
          if (ctx.chapterNo) {
            if (level === 2) { ctx.h2++; ctx.h3 = 0; h.number = ctx.chapterNo + '.' + ctx.h2 + '.'; }
            else { if (!ctx.h2) ctx.h2 = 1; ctx.h3++; h.number = ctx.chapterNo + '.' + ctx.h2 + '.' + ctx.h3 + '.'; }
            h.anchor = anchorId(ctx);
            ctx.toc.push({ level: level, number: h.number, text: thesis.runsText(runs), anchor: h.anchor, chapter: ctx.chapterNo });
          }
          out.push(h);
          break;
        }
        case 'bulletList':
        case 'orderedList':
          out.push({
            t: 'list', ordered: n.type === 'orderedList', start: Number(n.attrs && n.attrs.start) > 1 ? Number(n.attrs.start) : 1,
            items: (n.content || []).map(function (li) { return blocks(li.content, ctx); })
          });
          break;
        case 'blockquote':
          out.push({ t: 'quote', blocks: blocks(n.content, ctx) });
          break;
        case 'codeBlock':
          out.push({ t: 'code', text: (n.content || []).map(function (c) { return c.text || ''; }).join('') });
          break;
        case 'caption': {
          const kind = n.attrs && (n.attrs.kind === 'figure' || n.attrs.kind === 'note') ? n.attrs.kind : 'table';
          const runs = inline(n.content, ctx);
          const c = { t: 'caption', kind: kind, runs: runs };
          if (kind !== 'note') {
            ctx.counts[kind]++;
            c.number = ctx.counts[kind];
            c.anchor = anchorId(ctx);
            (kind === 'table' ? ctx.tables : ctx.figures).push({ number: c.number, text: thesis.runsText(runs), anchor: c.anchor });
          }
          out.push(c);
          break;
        }
        case 'table':
          out.push(table(n, ctx));
          break;
        case 'bild':
          out.push({ t: 'bild', u: String((n.attrs && n.attrs.u) || ''), v: Number(n.attrs && n.attrs.v) || 0.6, b: Math.max(10, Math.min(100, Number(n.attrs && n.attrs.b) || 100)) });
          break;
        default:
          if (Array.isArray(n.content)) for (const b of blocks(n.content, ctx)) out.push(b);
      }
    }
    return out;
  }

  function table(n, ctx) {
    const rows = (n.content || []).filter(function (r) { return r && r.type === 'tableRow'; }).map(function (r) {
      return {
        cells: (r.content || []).filter(function (c) { return c && (c.type === 'tableCell' || c.type === 'tableHeader'); }).map(function (c) {
          const a = c.attrs || {};
          return {
            header: c.type === 'tableHeader',
            colspan: Math.max(1, Math.min(50, Number(a.colspan) || 1)),
            rowspan: Math.max(1, Math.min(200, Number(a.rowspan) || 1)),
            width: Array.isArray(a.colwidth) && a.colwidth[0] > 0 ? Number(a.colwidth[0]) : null,
            blocks: blocks(c.content, ctx)
          };
        })
      };
    }).filter(function (r) { return r.cells.length; });
    let cols = 0;
    for (const r of rows) cols = Math.max(cols, r.cells.reduce(function (s, c) { return s + c.colspan; }, 0));
    return { t: 'table', rows: rows, cols: Math.max(1, cols) };
  }

  function hasText(sec) {
    return !!(sec && !sec.deletedAt && sec.doc && TC.ms.plainText(sec.doc).trim());
  }

  /**
   * Das ganze Dokument. opts: {only: Abschnitt-ID (nur dieses Kapitel), skipEmpty: leere Kapitel weglassen, lists: true|false|'auto'}
   * Ergebnis: {meta, parts: [...], toc, tables, figures, footnotes, style}
   */
  thesis.build = function (opts) {
    opts = opts || {};
    const ms = TC.ms;
    const ctx = { footnotes: [], toc: [], tables: [], figures: [], counts: { table: 0, figure: 0 }, anchors: 0, chapterNo: 0, h2: 0, h3: 0 };
    const parts = [];
    const only = opts.only || null;
    const want = function (id) { return !only || only === id; };
    const meta = thesis.meta();
    const section = function (kind, id, title, sec, extra) {
      ctx.chapterNo = kind === 'chapter' ? extra.no : 0;
      ctx.h2 = 0; ctx.h3 = 0;
      const part = Object.assign({ kind: kind, id: id, title: title, blocks: blocks(sec && !sec.deletedAt && sec.doc ? sec.doc.content : [], ctx) }, extra || {});
      return part;
    };

    if (!only) parts.push({ kind: 'title' });
    // Vorspann: Acknowledgements und KI-Erklärung vor dem Inhaltsverzeichnis, Abstract danach (Reihenfolge laut Guide)
    const front = {};
    for (const f of ms.FRONT) {
      const sec = ms.get(f.id);
      if (!want(f.id) || (!only && !hasText(sec))) continue;
      front[f.id] = section('front', f.id, f.title, sec, {});
    }
    if (front['front-ack']) parts.push(front['front-ack']);
    if (front['front-ai']) parts.push(front['front-ai']);
    // Ein Papier außerhalb der Arbeit, das Proposal: Darüber stehen der Titel der Arbeit und der Name
    if (only && opts.titel) {
      const p = section('front', only, opts.titel, ms.get(only), { eng: true });
      if (meta.author) p.blocks.unshift({ t: 'p', runs: [{ text: meta.author }] });
      parts.push(p);
    }
    const tocIndex = parts.length;
    const abstract = front['front-abstract'] || null;

    const chapterParts = [];
    for (const ch of ms.chapters()) {
      if (!want(ch.id)) continue;
      if (opts.skipEmpty && !hasText(ch.section)) continue;
      const p = section('chapter', ch.id, ch.card.title, ch.section, { no: ch.no });
      p.number = ch.no + '.';
      p.anchor = anchorId(ctx);
      chapterParts.push(p);
    }
    // Kapitelüberschriften gehören vor ihre Unterpunkte ins Inhaltsverzeichnis
    const toc = [];
    for (const p of chapterParts) {
      toc.push({ level: 1, number: p.number, text: p.title, anchor: p.anchor });
      for (const e of ctx.toc) if (e.chapter === p.no) toc.push(e);
    }

    const appendixParts = [];
    ms.appendices().forEach(function (a, i) {
      if (!want(a.id)) return;
      const letter = ms.appendixLetter(i);
      const p = section('appendix', a.id, a.title || 'Untitled', a, { letter: letter });
      p.anchor = anchorId(ctx);
      appendixParts.push(p);
    });

    // Literaturverzeichnis: bei einem einzelnen Kapitel nur dessen Quellen
    let refs = null;
    if (TC.cite && TC.cite.available() && (!only || only !== ms.REFS_ID)) {
      let bib = { entries: [], hanging: true };
      try { bib = TC.cite.bibliography(); } catch (e) { bib = { entries: [], hanging: true }; }
      let entries = bib.entries;
      if (only) {
        const sec = ms.get(only);
        const ids = new Set(sec && sec.cites ? sec.cites : []);
        entries = entries.filter(function (e) { return ids.has(e.id); });
      }
      if (entries.length) {
        refs = {
          kind: 'refs', id: ms.REFS_ID, title: 'References', hanging: bib.hanging !== false, anchor: anchorId(ctx),
          entries: entries.map(function (e) {
            return e.runs.map(function (r) {
              const o = { text: r.text };
              if (r.italic) o.i = true;
              if (r.bold) o.b = true;
              if (r.smallCaps) o.sc = true;
              if (r.sup) o.sup = true;
              if (r.sub) o.sub = true;
              return o;
            });
          })
        };
      }
    }

    if (!only || chapterParts.length > 1) {
      if (refs) toc.push({ level: 1, number: '', text: refs.title, anchor: refs.anchor });
      for (const a of appendixParts) toc.push({ level: 1, number: '', text: 'Appendix ' + a.letter + ': ' + a.title, anchor: a.anchor });
    }

    const lists = opts.lists === undefined ? 'auto' : opts.lists;
    const showLists = lists === true || (lists === 'auto' && ctx.tables.length + ctx.figures.length >= 3);
    const middle = [];
    if (!only) middle.push({ kind: 'toc' });
    if (!only && showLists && ctx.tables.length) middle.push({ kind: 'list', of: 'table', title: 'List of Tables' });
    if (!only && showLists && ctx.figures.length) middle.push({ kind: 'list', of: 'figure', title: 'List of Figures' });
    if (abstract) middle.push(abstract);
    parts.splice.apply(parts, [tocIndex, 0].concat(middle));
    for (const p of chapterParts) parts.push(p);
    if (refs) parts.push(refs);
    for (const p of appendixParts) parts.push(p);

    return {
      meta: meta,
      parts: parts,
      toc: toc,
      tables: ctx.tables,
      figures: ctx.figures,
      footnotes: ctx.footnotes,
      style: TC.cite ? TC.cite.style() : null,
      only: only,
      createdAt: util.nowISO()
    };
  };

  /** Dateiname: Thesis_Nachname_2027-07-19.docx */
  thesis.fileName = function (ext, model) {
    const m = (model && model.meta) || thesis.meta();
    const last = (m.author.split(/\s+/).pop() || '').replace(/[^\p{L}\p{N}-]+/gu, '');
    if (model && model.only === 'proposal') return 'Proposal' + (last ? '_' + last : '') + '_' + util.todayISO() + '.' + ext;
    const scope = model && model.only ? '_' + (model.parts[0] && model.parts[0].kind === 'chapter' ? 'Kapitel-' + model.parts[0].no : 'Abschnitt') : '';
    return 'Thesis' + (last ? '_' + last : '') + scope + '_' + util.todayISO() + '.' + ext;
  };

  TC.thesis = thesis;
})(globalThis.TC = globalThis.TC || {});
