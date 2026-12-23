/* Alex OS, Schreibteil: Quellen als CSL-Daten, Zitierstile (citeproc-js), Literaturverzeichnis, Import. Aus Alex' Thesis-App übernommen. */
(function (TC) {
  'use strict';
  const util = TC.util;
  const SK = TC.schema.SK;

  const cite = { listeners: new Set(), revision: 0 };

  // Stile laut Thesis Guide (Appendix 3): Chicago 16 Author-Date empfohlen, andere Standardstile erlaubt, wenn einheitlich
  cite.STYLES = [
    { id: 'chicago-author-date-16th-edition', label: 'Chicago, 16. Auflage (Author-Date)', short: 'Chicago 16', recommended: true },
    { id: 'apa', label: 'APA, 7. Auflage', short: 'APA 7' },
    { id: 'harvard-cite-them-right', label: 'Harvard (Cite Them Right)', short: 'Harvard' },
    { id: 'modern-language-association', label: 'MLA, 9. Auflage', short: 'MLA 9' }
  ];
  cite.DEFAULT_STYLE = cite.STYLES[0].id;
  // Die Arbeit folgt US-Englisch (Guide, Appendix 3), deshalb für alle Stile die Sprachdatei en-US
  const LOCALE = 'en-US';

  cite.available = function () {
    return !!(globalThis.TCV && globalThis.TCV.CSL && globalThis.TC_CSL && globalThis.TC_CSL.styles);
  };

  cite.styleId = function () {
    const s = TC.store && TC.store.settings ? TC.store.settings.zitierstil : null;
    return cite.STYLES.some(function (x) { return x.id === s; }) ? s : cite.DEFAULT_STYLE;
  };
  cite.style = function (id) {
    const want = id || cite.styleId();
    return cite.STYLES.find(function (x) { return x.id === want; }) || cite.STYLES[0];
  };

  // ---------- Ereignisse ----------
  cite.subscribe = function (fn) { cite.listeners.add(fn); return function () { cite.listeners.delete(fn); }; };
  function emit(evt) {
    for (const fn of Array.from(cite.listeners)) {
      try { fn(evt || {}); } catch (e) { console.error(e); }
    }
  }

  // ---------- Namen ----------
  /** „Nachname, Vorname; Nachname, Vorname“ → CSL-Namen. Ohne Komma = Institution (wörtlich übernommen). */
  cite.parseNames = function (value) {
    const out = [];
    for (const raw of String(value || '').split(/;|\n/)) {
      const s = raw.trim().replace(/\s+/g, ' ');
      if (!s) continue;
      const i = s.indexOf(',');
      if (i > 0) {
        const family = s.slice(0, i).trim();
        const given = s.slice(i + 1).trim();
        out.push(given ? { family: family, given: given } : { family: family });
      } else {
        out.push({ literal: s });
      }
    }
    return out;
  };

  /** CSL-Namen zurück in die Schreibweise der Karte */
  cite.formatNames = function (names) {
    return (names || []).map(function (n) {
      if (!n) return '';
      if (n.literal) return String(n.literal).trim();
      const family = [n['non-dropping-particle'], n.family].filter(Boolean).join(' ').trim();
      const given = [n.given, n['dropping-particle']].filter(Boolean).join(' ').trim();
      if (!family) return given;
      return given ? family + ', ' + given : family;
    }).filter(Boolean).join('; ');
  };

  function familyOf(n) { return n.literal || n.family || n.given || ''; }

  // ---------- Quellenkarte → CSL ----------
  const CSL_TYPE = {};
  CSL_TYPE[SK.ARTIKEL] = 'article-journal';
  CSL_TYPE[SK.BUCH] = 'book';
  CSL_TYPE[SK.KAPITEL] = 'chapter';
  CSL_TYPE[SK.BERICHT] = 'report';
  CSL_TYPE[SK.WP] = 'report';
  CSL_TYPE[SK.WEB] = 'webpage';
  CSL_TYPE[SK.ZEITUNG] = 'article-newspaper';
  CSL_TYPE[SK.KONF] = 'paper-conference';
  CSL_TYPE[SK.THESIS] = 'thesis';
  CSL_TYPE[SK.SONST] = 'document';

  const LANG = { 'Englisch': 'en', 'Deutsch': 'de', 'Schwedisch': 'sv', 'Chinesisch': 'zh', 'Andere': 'und' };
  const has = function (list, kind) { return list.indexOf(kind) >= 0; };
  // Links stehen nur bei diesen Arten im Literaturverzeichnis (bei Artikeln und Büchern zählt die DOI)
  const URL_KINDS = [SK.WEB, SK.ZEITUNG, SK.BERICHT, SK.WP, SK.SONST];

  cite.cleanDoi = function (s) {
    const m = String(s || '').trim().match(/10\.\d{4,9}\/\S+/);
    return m ? m[0].replace(/[.,;)\]]+$/, '') : '';
  };

  function dateParts(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
    return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
  }

  cite.kindOf = function (card) {
    const k = card && card.fields ? card.fields.quellentyp : '';
    return TC.schema.SOURCE_KINDS.indexOf(k) >= 0 ? k : '';
  };

  cite.isSource = function (card) { return !!card && card.type === 'quelle'; };
  cite.isInterview = function (card) { return !!card && card.type === 'interview'; };

  cite.toCSL = function (card) {
    const f = card.fields || {};
    const kind = cite.kindOf(card) || SK.SONST;
    const item = { id: card.id, type: CSL_TYPE[kind], title: String(card.title || '').trim() };
    const set = function (key, value) {
      const v = value === undefined || value === null ? '' : String(value).trim();
      if (v) item[key] = v;
    };
    const authors = cite.parseNames(f.autor);
    if (authors.length) item.author = authors;
    if (has([SK.BUCH, SK.KAPITEL, SK.KONF], kind)) {
      const editors = cite.parseNames(f.herausgeber);
      if (editors.length) item.editor = editors;
    }
    const exact = has([SK.ZEITUNG, SK.WEB], kind) ? dateParts(f.erscheinungsdatum) : null;
    if (exact) item.issued = { 'date-parts': [exact] };
    else if (Number(f.jahr) > 0) item.issued = { 'date-parts': [[Number(f.jahr)]] };
    if (has([SK.ARTIKEL, SK.KAPITEL, SK.ZEITUNG, SK.WEB, SK.KONF], kind)) set('container-title', f.erschienenIn);
    if (kind === SK.ARTIKEL) { set('volume', f.band); set('issue', f.heft); }
    if (has([SK.ARTIKEL, SK.KAPITEL, SK.ZEITUNG, SK.KONF], kind)) set('page', f.seiten);
    if (kind === SK.BUCH) set('edition', f.auflage);
    if (has([SK.BUCH, SK.KAPITEL, SK.BERICHT, SK.WP, SK.KONF, SK.THESIS, SK.SONST], kind)) set('publisher', f.verlag);
    if (has([SK.BUCH, SK.KAPITEL, SK.BERICHT, SK.WP, SK.KONF, SK.THESIS], kind)) set('publisher-place', f.ort);
    if (has([SK.BERICHT, SK.WP, SK.THESIS], kind)) set('genre', f.genre || (kind === SK.WP ? 'Working Paper' : ''));
    if (has([SK.BERICHT, SK.WP], kind)) set('number', f.nummer);
    const linkIsDoi = /doi\.org\//i.test(f.link || '');
    const doi = cite.cleanDoi(f.doi) || (linkIsDoi ? cite.cleanDoi(f.link) : '');
    if (doi && has([SK.ARTIKEL, SK.BUCH, SK.KAPITEL, SK.BERICHT, SK.WP, SK.KONF], kind)) item.DOI = doi;
    if (has(URL_KINDS, kind) && util.isSafeUrl(f.link) && !(linkIsDoi && item.DOI)) item.URL = String(f.link).trim();
    if (has([SK.WEB, SK.ZEITUNG], kind)) {
      const acc = dateParts(f.abgerufen);
      if (acc) item.accessed = { 'date-parts': [acc] };
    }
    if (LANG[f.sprache]) item.language = LANG[f.sprache];
    return item;
  };

  /** Kurzname für Listen: „Muster 2024“, „Muster & Beispiel 2000“, „Muster et al. 2023“ */
  cite.shortLabel = function (card) {
    if (!card) return 'Quelle fehlt';
    if (cite.isInterview(card)) return 'Interview ' + card.title;
    const f = card.fields || {};
    let names = cite.parseNames(f.autor);
    if (!names.length) names = cite.parseNames(f.herausgeber);
    let who;
    if (!names.length) {
      const words = String(card.title || '').split(/\s+/).slice(0, 4).join(' ');
      who = words.length < String(card.title || '').length ? words + ' …' : words;
    } else if (names.length === 1) who = familyOf(names[0]);
    else if (names.length === 2) who = familyOf(names[0]) + ' & ' + familyOf(names[1]);
    else who = familyOf(names[0]) + ' et al.';
    const year = String(f.erscheinungsdatum || '').slice(0, 4) || (f.jahr ? String(f.jahr) : 'o. J.');
    return who + ' ' + year;
  };

  // ---------- Was fehlt fürs Literaturverzeichnis? ----------
  const NEED = {};
  NEED[SK.ARTIKEL] = ['erschienenIn'];
  NEED[SK.BUCH] = ['verlag'];
  NEED[SK.KAPITEL] = ['erschienenIn', 'herausgeber', 'verlag', 'seiten'];
  NEED[SK.BERICHT] = ['verlag'];
  NEED[SK.WP] = ['verlag'];
  NEED[SK.WEB] = ['link'];
  NEED[SK.ZEITUNG] = ['erschienenIn', 'erscheinungsdatum'];
  NEED[SK.KONF] = ['erschienenIn'];
  NEED[SK.THESIS] = ['verlag', 'genre'];
  NEED[SK.SONST] = [];

  cite.fieldLabel = function (key, kind) {
    const fd = TC.schema.type('quelle').field[key];
    if (!fd) return key;
    return (fd.labelFor && fd.labelFor[kind]) || fd.label;
  };

  cite.missingFields = function (card) {
    const f = card.fields || {};
    const kind = cite.kindOf(card);
    const miss = [];
    const empty = function (k) { return f[k] === undefined || f[k] === null || String(f[k]).trim() === ''; };
    if (!kind) miss.push('Art der Quelle');
    if (empty('autor') && !(kind === SK.BUCH && !empty('herausgeber'))) miss.push(cite.fieldLabel('autor', kind));
    const dated = !empty('jahr') || (has([SK.WEB, SK.ZEITUNG], kind) && !empty('erscheinungsdatum'));
    if (!dated) {
      // Webseiten ohne Datum: „n.d.“ ist richtig, dann braucht es aber das Abrufdatum
      if (kind === SK.WEB) { if (empty('abgerufen')) miss.push('Jahr oder Abgerufen am'); }
      else miss.push('Jahr');
    }
    for (const k of NEED[kind] || []) {
      if (k === 'erscheinungsdatum' && !empty('jahr') && kind !== SK.ZEITUNG) continue;
      if (empty(k)) miss.push(cite.fieldLabel(k, kind));
    }
    if (kind === SK.ARTIKEL && empty('seiten') && empty('doi')) miss.push('Seiten oder DOI');
    return miss;
  };

  // ---------- citeproc ----------
  const parsedCache = {};
  function parsed(kind, id) {
    const key = kind + ':' + id;
    if (!parsedCache[key]) {
      const src = kind === 'style' ? globalThis.TC_CSL.styles[id] : globalThis.TC_CSL.locales[id];
      if (!src) throw new Error((kind === 'style' ? 'Zitierstil' : 'Sprachdatei') + ' fehlt: ' + id);
      parsedCache[key] = JSON.stringify(globalThis.TCV.CSL.parseXml(src));
    }
    return JSON.parse(parsedCache[key]); // frische Kopie, die Engine darf sie verändern
  }

  function retrieveItem(id) {
    const card = TC.store ? TC.store.get(id) : null;
    if (cite.isSource(card)) return cite.toCSL(card);
    return { id: id, type: 'document', title: 'Quelle fehlt' };
  }

  function makeEngine(styleId, lookup) {
    const sys = {
      retrieveLocale: function () { return parsed('locale', LOCALE); },
      retrieveItem: lookup || retrieveItem
    };
    return new globalThis.TCV.CSL.Engine(sys, parsed('style', styleId), LOCALE, true);
  }

  const eng = { engine: null, styleId: null, ids: [], sig: null, extras: new Set(), cache: new Map() };
  let dirty = true;

  /** Zitierte Quellen (in der Reihenfolge der Arbeit), auch solche im Papierkorb */
  cite.citedIds = function () {
    const ids = TC.ms && TC.ms.citedIds ? TC.ms.citedIds() : [];
    return ids.filter(function (id) { return cite.isSource(TC.store.get(id)); });
  };

  // Sortiert: die Reihenfolge spielt für Autor-Jahr-Stile keine Rolle, so baut die Engine nicht unnötig neu
  function registeredIds() {
    const ids = cite.citedIds();
    const seen = new Set(ids);
    eng.extras.forEach(function (id) {
      if (seen.has(id) || !cite.isSource(TC.store.get(id))) { eng.extras.delete(id); return; }
      seen.add(id);
      ids.push(id);
    });
    return ids.sort();
  }

  const emitSoon = util.debounce(function () { emit({ kind: 'change', revision: cite.revision }); }, 40);

  function ensure() {
    if (eng.engine && !dirty) return eng.engine;
    const styleId = cite.styleId();
    const ids = registeredIds();
    const sig = styleId + '|' + JSON.stringify(ids.map(retrieveItem));
    dirty = false;
    if (eng.engine && sig === eng.sig) return eng.engine;
    // Neu aufbauen: so übernimmt citeproc auch geänderte Angaben sicher (Aufwand nur bei Änderungen)
    const engine = makeEngine(styleId);
    engine.updateItems(ids);
    eng.engine = engine;
    eng.styleId = styleId;
    eng.ids = ids;
    eng.sig = sig;
    eng.cache.clear();
    cite.revision++;
    // Alle sichtbaren Zitate neu setzen (z. B. „2024a/b“, wenn eine zweite Quelle desselben Jahres dazukommt)
    if (eng.built) emitSoon();
    eng.built = true;
    return engine;
  }

  /** Nach Änderungen an Quellen, Texten oder dem Stil prüfen, ob sich die Ausgabe ändert */
  const check = util.debounce(function () {
    if (!eng.engine) return;
    try { ensure(); } catch (e) { console.error(e); }
  }, 120);

  cite.invalidate = function () { dirty = true; check(); };

  /** Vorgemerkte IDs aus noch nicht gespeicherten Zitaten verwerfen (z. B. vor dem Literaturverzeichnis) */
  cite.resetPending = function () { if (eng.extras.size) { eng.extras.clear(); dirty = true; } };

  function escapeHtml(s) {
    return String(s).replace(/&/g, '&#38;').replace(/</g, '&#60;').replace(/>/g, '&#62;');
  }

  function normSuffix(s) {
    const v = String(s || '').trim();
    if (!v) return '';
    return /^[,;:.)]/.test(v) ? v : ', ' + v;
  }

  /** Zitat-Einträge prüfen und aufräumen (kommen auch aus eingefügtem HTML) */
  cite.cleanItems = function (items) {
    if (!Array.isArray(items)) return [];
    const out = [];
    for (const it of items.slice(0, 30)) {
      if (!it || typeof it.id !== 'string' || !it.id || it.id.length > 100) continue;
      const c = { id: it.id };
      for (const k of ['locator', 'label', 'prefix', 'suffix']) {
        if (typeof it[k] === 'string' && it[k].trim()) c[k] = it[k].trim().slice(0, 200);
      }
      if (c.label && !/^[a-z-]{2,20}$/.test(c.label)) delete c.label;
      out.push(c);
    }
    return out;
  };

  /**
   * Ein Zitat im gewählten Stil. items: [{id, locator, label, prefix, suffix}], mode: '' oder 'narrative' (Autor (Jahr)).
   * Gibt {html, runs, text, warn, missing}
   */
  cite.formatCluster = function (rawItems, mode) {
    const items = cite.cleanItems(rawItems);
    if (!items.length) return finish({ html: '(Zitat ohne Quelle)', warn: 'Dieses Zitat verweist auf keine Quelle.', missing: true });
    if (!cite.available()) return finish({ html: '(' + items.map(function (it) { return cite.shortLabel(TC.store.get(it.id)); }).join('; ') + ')' });
    const sources = [];
    const interviews = [];
    let lost = 0;
    for (const it of items) {
      const card = TC.store.get(it.id);
      if (cite.isSource(card)) sources.push(it);
      else if (cite.isInterview(card)) interviews.push({ it: it, card: card });
      else lost++;
    }
    for (const it of sources) if (eng.ids.indexOf(it.id) < 0 && !eng.extras.has(it.id)) { eng.extras.add(it.id); dirty = true; }
    let engine;
    try { engine = sources.length ? ensure() : null; } catch (e) { return finish({ html: '(Zitierfehler)', warn: e.message, missing: true }); }
    const key = eng.styleId + '|' + mode + '|' + JSON.stringify(items);
    if (eng.cache.has(key)) return eng.cache.get(key);

    let html = '';
    try {
      if (sources.length) {
        const ci = sources.map(function (it) {
          const c = { id: it.id };
          if (it.locator) { c.locator = it.locator; c.label = it.label || 'page'; }
          if (it.prefix) c.prefix = it.prefix + ' ';
          if (it.suffix) c.suffix = normSuffix(it.suffix);
          return c;
        });
        if (mode === 'narrative' && sources.length === 1 && !interviews.length) {
          const a = engine.makeCitationCluster([{ id: ci[0].id, 'author-only': true }]);
          const b = engine.makeCitationCluster([Object.assign({}, ci[0], { prefix: undefined, 'suppress-author': true })]);
          html = a + ' ' + b;
        } else {
          html = engine.makeCitationCluster(ci);
        }
      }
    } catch (e) {
      console.error(e);
      return finish({ html: '(Zitierfehler)', warn: e.message, missing: true });
    }
    if (interviews.length) {
      const parts = interviews.map(function (x) {
        return (x.it.prefix ? x.it.prefix + ' ' : '') + 'Interview ' + x.card.title + (x.it.locator ? ', ' + x.it.locator : '') + normSuffix(x.it.suffix);
      });
      const joined = escapeHtml(parts.join('; '));
      if (html && /\)$/.test(html)) html = html.slice(0, -1) + '; ' + joined + ')';
      else if (html) html = html + ' (' + joined + ')';
      else html = '(' + joined + ')';
    }
    if (!html) html = '(Quelle fehlt)';
    const res = finish({ html: html, warn: lost ? (lost === 1 ? 'Eine zitierte Quelle gibt es nicht mehr.' : lost + ' zitierte Quellen gibt es nicht mehr.') : null, missing: lost > 0 });
    eng.cache.set(key, res);
    return res;
  };

  function finish(r) {
    r.runs = cite.runs(r.html);
    r.text = cite.runsText(r.runs);
    return r;
  }

  /** Literaturverzeichnis im gewählten Stil: {entries: [{id, html, runs, text}], hanging, style} */
  cite.bibliography = function () {
    const out = { entries: [], hanging: true, style: cite.style() };
    if (!cite.available()) return out;
    const ids = cite.citedIds();
    if (!ids.length) return out;
    const engine = ensure();
    const res = engine.makeBibliography();
    if (!res) return out;
    const params = res[0];
    const wanted = new Set(ids);
    out.hanging = !!params.hangingindent || params['second-field-align'] === 'flush';
    params.entry_ids.forEach(function (idList, i) {
      const id = String(Array.isArray(idList) ? idList[0] : idList);
      if (!wanted.has(id)) return; // noch nicht gespeicherte Zitate
      const runs = cite.runs(res[1][i]);
      out.entries.push({ id: id, html: res[1][i], runs: runs, text: cite.runsText(runs) });
    });
    return out;
  };

  /** Vorschau für eine (auch ungespeicherte) Quellenkarte: Zitat im Text und Eintrag im Literaturverzeichnis */
  cite.preview = function (card, styleId) {
    if (!cite.available()) return null;
    const item = cite.toCSL(Object.assign({}, card, { id: 'preview' }));
    const engine = makeEngine(styleId || cite.styleId(), function () { return item; });
    engine.updateItems(['preview']);
    const inText = engine.makeCitationCluster([{ id: 'preview' }]);
    const bib = engine.makeBibliography();
    return { inText: cite.runs(inText), entry: bib && bib[1][0] ? cite.runs(bib[1][0]) : [], missing: cite.missingFields(card) };
  };

  // ---------- citeproc-HTML ohne innerHTML verarbeiten ----------
  const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' };
  function decode(s) {
    return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, function (all, e) {
      if (e[0] === '#') {
        const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
        return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : '';
      }
      return Object.prototype.hasOwnProperty.call(ENT, e.toLowerCase()) ? ENT[e.toLowerCase()] : all;
    });
  }

  /** In Textstücke mit Format zerlegen: [{text, italic, bold, smallCaps, sup, sub}] (für Anzeige und Word-Export) */
  cite.runs = function (html) {
    const runs = [];
    const stack = [{}];
    const re = /<(\/?)([a-zA-Z]+)([^>]*)>|([^<]+)/g;
    let m;
    while ((m = re.exec(String(html || '')))) {
      if (m[4] !== undefined) {
        const text = decode(m[4]);
        if (text) runs.push(Object.assign({ text: text }, stack[stack.length - 1]));
        continue;
      }
      const tag = m[2].toLowerCase();
      if (tag === 'br') { runs.push(Object.assign({ text: ' ' }, stack[stack.length - 1])); continue; }
      if (m[1] === '/') { if (stack.length > 1) stack.pop(); continue; }
      const fmt = Object.assign({}, stack[stack.length - 1]);
      const a = m[3] || '';
      if (tag === 'i' || tag === 'em') fmt.italic = true;
      else if (tag === 'b' || tag === 'strong') fmt.bold = true;
      else if (tag === 'sup') fmt.sup = true;
      else if (tag === 'sub') fmt.sub = true;
      else if (tag === 'span') {
        if (/font-style:\s*normal/i.test(a)) fmt.italic = false;
        if (/font-style:\s*italic/i.test(a)) fmt.italic = true;
        if (/font-variant:\s*small-caps/i.test(a)) fmt.smallCaps = true;
        if (/font-variant:\s*normal/i.test(a)) fmt.smallCaps = false;
        if (/font-weight:\s*bold/i.test(a)) fmt.bold = true;
        if (/font-weight:\s*normal/i.test(a)) fmt.bold = false;
      }
      if (/\/\s*$/.test(a)) continue;
      stack.push(fmt);
    }
    // Ränder säubern, gleiche Formate zusammenlegen
    const merged = [];
    for (const r of runs) {
      for (const k of ['italic', 'bold', 'smallCaps', 'sup', 'sub']) if (!r[k]) delete r[k];
      const last = merged[merged.length - 1];
      if (last && ['italic', 'bold', 'smallCaps', 'sup', 'sub'].every(function (k) { return !!last[k] === !!r[k]; })) last.text += r.text;
      else merged.push(r);
    }
    for (const r of merged) r.text = r.text.replace(/[ \t\r\n]+/g, ' ');
    if (merged.length) {
      merged[0].text = merged[0].text.replace(/^ +/, '');
      merged[merged.length - 1].text = merged[merged.length - 1].text.replace(/ +$/, '');
    }
    return merged.filter(function (r) { return r.text; });
  };

  cite.runsText = function (runs) { return (runs || []).map(function (r) { return r.text; }).join(''); };

  /** Textstücke als DOM (nur Textknoten und feste Elemente, nie HTML aus Daten) */
  cite.runsToDom = function (runs, doc) {
    const d = doc || document;
    const frag = d.createDocumentFragment();
    for (const r of runs || []) {
      let node = d.createTextNode(r.text);
      if (r.smallCaps) { const s = d.createElement('span'); s.className = 'sc'; s.appendChild(node); node = s; }
      if (r.sup) { const s = d.createElement('sup'); s.appendChild(node); node = s; }
      if (r.sub) { const s = d.createElement('sub'); s.appendChild(node); node = s; }
      if (r.bold) { const s = d.createElement('b'); s.appendChild(node); node = s; }
      if (r.italic) { const s = d.createElement('i'); s.appendChild(node); node = s; }
      frag.appendChild(node);
    }
    return frag;
  };

  // ---------- Prüfen: wörtliche Zitate ohne Seitenzahl ----------
  /** Steht direkt vor dem Zitat ein schließendes Anführungszeichen, gehört eine Seitenzahl dazu (Guide: „use page numbers when available“) */
  cite.needsPage = function (items) {
    return (items || []).some(function (it) { return it && !it.locator && cite.isSource(TC.store.get(it.id)); });
  };
  cite.QUOTE_BEFORE = /[”"]\s*$/;

  /** Alle Fundstellen in einem gespeicherten Dokument (JSON) */
  cite.quoteIssuesOf = function (doc) {
    let count = 0;
    (function walk(n) {
      if (!n || !Array.isArray(n.content)) return;
      let before = '';
      for (const c of n.content) {
        if (c.type === 'text') { before = (before + (c.text || '')).slice(-6); continue; }
        if (c.type === 'citation') {
          if (cite.QUOTE_BEFORE.test(before) && cite.needsPage(c.attrs && c.attrs.items)) count++;
          before = '';
          continue;
        }
        before = '';
        walk(c);
      }
    })(doc);
    return count;
  };

  // ---------- Import: BibTeX, RIS, CSL-JSON (z. B. aus Zotero oder Citavi) ----------
  /** Text erkennen und lesen. Gibt {format, items: [CSL], skipped} */
  cite.parseImport = function (text) {
    const s = String(text || '').replace(/^\uFEFF/, '').trim();
    if (!s) return { format: null, items: [], skipped: 0 };
    if (/^[[{]/.test(s)) {
      try { return parseCslJson(JSON.parse(s)); } catch (e) { /* kein JSON */ }
    }
    if (/^TY {2}- /m.test(s)) return parseRis(s);
    if (/@[a-zA-Z]+\s*[{(]/.test(s)) return parseBibtex(s);
    return { format: null, items: [], skipped: 0 };
  };

  function parseCslJson(data) {
    const list = Array.isArray(data) ? data : data && Array.isArray(data.items) ? data.items : [data];
    const items = [];
    let skipped = 0;
    list.forEach(function (it, i) {
      if (!it || typeof it !== 'object' || (!it.title && !it.type)) { skipped++; return; }
      items.push(Object.assign({}, it, { id: String(it.id || 'item' + i) }));
    });
    return { format: 'CSL-JSON', items: items, skipped: skipped };
  }

  // RIS (Endnote, Citavi, Zotero, Mendeley)
  const RIS_TYPES = {
    JOUR: 'article-journal', JFULL: 'article-journal', EJOUR: 'article-journal', MGZN: 'article-magazine', NEWS: 'article-newspaper',
    BOOK: 'book', EBOOK: 'book', EDBOOK: 'book', CHAP: 'chapter', ECHAP: 'chapter', RPRT: 'report', GOVDOC: 'report',
    ELEC: 'webpage', WEB: 'webpage', BLOG: 'webpage', CONF: 'paper-conference', CPAPER: 'paper-conference', THES: 'thesis',
    UNPB: 'manuscript', GEN: 'document'
  };
  function risDate(v) {
    const m = /^(\d{4})(?:[/-](\d{1,2})?(?:[/-](\d{1,2})?)?)?/.exec(String(v || '').trim());
    if (!m) return null;
    const parts = [Number(m[1])];
    if (m[2]) { parts.push(Number(m[2])); if (m[3]) parts.push(Number(m[3])); }
    return { 'date-parts': [parts] };
  }
  function risName(v) {
    const s = String(v || '').trim();
    if (!s) return null;
    const i = s.indexOf(',');
    if (i < 0) return { literal: s };
    const given = s.slice(i + 1).split(',')[0].trim();
    return given ? { family: s.slice(0, i).trim(), given: given } : { family: s.slice(0, i).trim() };
  }
  function parseRis(text) {
    const items = [];
    let cur = null;
    let sp = '', ep = '';
    let n = 0;
    const flush = function () {
      if (cur && (cur.title || cur['container-title'])) {
        if (sp) cur.page = ep ? sp + '-' + ep : sp;
        items.push(cur);
      }
      cur = null; sp = ''; ep = '';
    };
    for (const line of text.split(/\r?\n/)) {
      const m = /^([A-Z][A-Z0-9])  -(?: (.*))?$/.exec(line);
      if (!m) continue;
      const tag = m[1];
      const v = (m[2] || '').trim();
      if (tag === 'TY') { flush(); cur = { id: 'ris' + (n++), type: RIS_TYPES[v] || 'document' }; continue; }
      if (!cur) continue;
      if (tag === 'ER') { flush(); continue; }
      if (!v) continue;
      const push = function (key, val) { if (val) (cur[key] = cur[key] || []).push(val); };
      switch (tag) {
        case 'AU': case 'A1': push('author', risName(v)); break;
        case 'A2': case 'ED': push('editor', risName(v)); break;
        case 'TI': case 'T1': if (!cur.title) cur.title = v; break;
        case 'T2': case 'JO': case 'JF': case 'BT':
          if (cur.type === 'book' && tag === 'BT' && !cur.title) cur.title = v;
          else if (!cur['container-title']) cur['container-title'] = v;
          break;
        case 'JA': case 'J2': if (!cur['container-title']) cur['container-title'] = v; break;
        case 'PY': case 'Y1': case 'DA': { const d = risDate(v); if (d && (!cur.issued || d['date-parts'][0].length > cur.issued['date-parts'][0].length)) cur.issued = d; break; }
        case 'Y2': { const d = risDate(v); if (d) cur.accessed = d; break; }
        case 'VL': cur.volume = v; break;
        case 'IS': cur.issue = v; break;
        case 'SP': sp = v; break;
        case 'EP': ep = v; break;
        case 'PB': cur.publisher = v; break;
        case 'CY': case 'PP': cur['publisher-place'] = v; break;
        case 'DO': cur.DOI = cite.cleanDoi(v) || v; break;
        case 'UR': case 'L2': if (!cur.URL && /^https?:\/\//i.test(v)) cur.URL = v; break;
        case 'ET': cur.edition = v; break;
        case 'M3': cur.genre = v; break;
        case 'LA': cur.language = v; break;
        case 'ID': cur['citation-key'] = v; break;
        default: break;
      }
      // RIS-Sonderfall: bei Berichten steht die Nummer oft in VL bzw. IS
      if (cur && cur.type === 'report' && tag === 'IS' && !cur.number) cur.number = v;
    }
    flush();
    return { format: 'RIS', items: items, skipped: 0 };
  }

  // BibTeX / BibLaTeX
  const BIB_TYPES = {
    article: 'article-journal', book: 'book', booklet: 'book', manual: 'book', proceedings: 'book', collection: 'book', mvbook: 'book',
    inbook: 'chapter', incollection: 'chapter', inproceedings: 'paper-conference', conference: 'paper-conference',
    techreport: 'report', report: 'report', phdthesis: 'thesis', mastersthesis: 'thesis', thesis: 'thesis',
    online: 'webpage', electronic: 'webpage', www: 'webpage', unpublished: 'manuscript', misc: 'document'
  };
  const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
  const ACCENTS = {
    '"': { a: 'ä', o: 'ö', u: 'ü', A: 'Ä', O: 'Ö', U: 'Ü', e: 'ë', i: 'ï', E: 'Ë', I: 'Ï', y: 'ÿ' },
    "'": { a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú', A: 'Á', E: 'É', I: 'Í', O: 'Ó', U: 'Ú', y: 'ý', c: 'ć', n: 'ń', s: 'ś', z: 'ź' },
    '`': { a: 'à', e: 'è', i: 'ì', o: 'ò', u: 'ù', A: 'À', E: 'È', I: 'Ì', O: 'Ò', U: 'Ù' },
    '^': { a: 'â', e: 'ê', i: 'î', o: 'ô', u: 'û', A: 'Â', E: 'Ê', I: 'Î', O: 'Ô', U: 'Û' },
    '~': { a: 'ã', n: 'ñ', o: 'õ', A: 'Ã', N: 'Ñ', O: 'Õ' },
    c: { c: 'ç', C: 'Ç', s: 'ş', S: 'Ş' },
    v: { c: 'č', s: 'š', z: 'ž', r: 'ř', e: 'ě', C: 'Č', S: 'Š', Z: 'Ž', R: 'Ř', E: 'Ě' },
    r: { a: 'å', A: 'Å' },
    '=': { a: 'ā', e: 'ē', i: 'ī', o: 'ō', u: 'ū' },
    '.': { z: 'ż', Z: 'Ż' },
    H: { o: 'ő', u: 'ű', O: 'Ő', U: 'Ű' }
  };
  const SYMBOLS = { ss: 'ß', o: 'ø', O: 'Ø', aa: 'å', AA: 'Å', ae: 'æ', AE: 'Æ', oe: 'œ', OE: 'Œ', l: 'ł', L: 'Ł', i: 'ı', '&': '&', '%': '%', '$': '$', '#': '#', '_': '_', textendash: '–', textemdash: '—', ldots: '…', dots: '…' };

  function latexToText(s) {
    let t = String(s || '');
    t = t.replace(/\\([`'^"~=.])\s*\{?\\?([a-zA-Z])\}?/g, function (all, acc, ch) { return (ACCENTS[acc] && ACCENTS[acc][ch]) || ch; });
    t = t.replace(/\\([cvrH])\s*\{\\?([a-zA-Z])\}/g, function (all, acc, ch) { return (ACCENTS[acc] && ACCENTS[acc][ch]) || ch; });
    t = t.replace(/\\([cvrH]) ([a-zA-Z])/g, function (all, acc, ch) { return (ACCENTS[acc] && ACCENTS[acc][ch]) || ch; });
    t = t.replace(/\\(ss|aa|AA|ae|AE|oe|OE|textendash|textemdash|ldots|dots|[oOlLi])(?![a-zA-Z])\s?/g, function (all, k) { return SYMBOLS[k]; });
    t = t.replace(/\\([&%$#_])/g, '$1');
    t = t.replace(/\\(?:textit|emph|textbf|textsc|textrm|textsf|texttt|mbox|url|href\{[^}]*\})\s*/g, '');
    t = t.replace(/---/g, '—').replace(/--/g, '–').replace(/~/g, '\u00a0').replace(/``/g, '“').replace(/''/g, '”');
    t = t.replace(/\\[a-zA-Z]+\s*/g, '');
    t = t.replace(/[{}]/g, '');
    return t.replace(/\s+/g, ' ').trim();
  }

  function splitTopLevel(s, sepRe) {
    const parts = [];
    let depth = 0, last = 0;
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (c === '{') depth++;
      else if (c === '}') depth--;
      else if (depth === 0) {
        sepRe.lastIndex = i;
        const m = sepRe.exec(s);
        if (m && m.index === i) { parts.push(s.slice(last, i)); i += m[0].length - 1; last = i + 1; }
      }
    }
    parts.push(s.slice(last));
    return parts.map(function (p) { return p.trim(); }).filter(Boolean);
  }

  function bibName(raw) {
    const s = raw.trim();
    if (/^\{[^{}]*\}$/.test(s) || /^\{.*\}$/.test(s) && splitTopLevel(s.slice(1, -1), /,/g).length === 1 && s.indexOf('{', 1) < 0) return { literal: latexToText(s) };
    const commaParts = splitTopLevel(s, /,/g);
    if (commaParts.length >= 2) {
      const family = latexToText(commaParts[0]);
      const given = latexToText(commaParts.length === 3 ? commaParts[2] : commaParts[1]);
      return given ? { family: family, given: given } : { family: family };
    }
    const words = splitTopLevel(s, /\s+/g);
    if (words.length === 1) return /^\{/.test(words[0]) ? { literal: latexToText(words[0]) } : { family: latexToText(words[0]) };
    // „Vorname von Nachname“: Kleingeschriebenes vor dem letzten Wort gehört zum Nachnamen
    let i = words.length - 1;
    while (i > 1 && /^[a-z]/.test(words[i - 1])) i--;
    return { family: latexToText(words.slice(i).join(' ')), given: latexToText(words.slice(0, i).join(' ')) };
  }

  function parseBibtex(text) {
    const strings = {};
    for (const k of Object.keys(MONTHS)) strings[k] = String(MONTHS[k]);
    const items = [];
    let skipped = 0;
    let i = 0;
    const len = text.length;
    const readValue = function () {
      // Wert aus Teilen mit # zusammensetzen: {…}, "…", Zahl oder Makro
      let out = '';
      for (;;) {
        while (i < len && /\s/.test(text[i])) i++;
        const c = text[i];
        if (c === '{') {
          let depth = 0;
          const start = i;
          for (; i < len; i++) {
            if (text[i] === '{') depth++;
            else if (text[i] === '}') { depth--; if (depth === 0) { i++; break; } }
          }
          out += text.slice(start + 1, i - 1);
        } else if (c === '"') {
          let depth = 0;
          const start = ++i;
          for (; i < len; i++) {
            if (text[i] === '{') depth++;
            else if (text[i] === '}') depth--;
            else if (text[i] === '"' && depth === 0) break;
          }
          out += text.slice(start, i);
          i++;
        } else {
          const m = /^[^\s,#}")]+/.exec(text.slice(i, i + 200));
          if (!m) break;
          i += m[0].length;
          const key = m[0].toLowerCase();
          out += Object.prototype.hasOwnProperty.call(strings, key) ? strings[key] : m[0];
        }
        while (i < len && /\s/.test(text[i])) i++;
        if (text[i] === '#') { i++; continue; }
        break;
      }
      return out;
    };
    while (i < len) {
      const at = text.indexOf('@', i);
      if (at < 0) break;
      i = at + 1;
      const tm = /^([a-zA-Z]+)\s*([{(])/.exec(text.slice(i, i + 40));
      if (!tm) continue;
      const type = tm[1].toLowerCase();
      i += tm[0].length;
      const close = tm[2] === '{' ? '}' : ')';
      if (type === 'comment' || type === 'preamble') {
        let depth = 1;
        for (; i < len && depth > 0; i++) { if (text[i] === '{' || text[i] === '(') depth++; else if (text[i] === '}' || text[i] === ')') depth--; }
        continue;
      }
      if (type === 'string') {
        const km = /^\s*([^\s=]+)\s*=\s*/.exec(text.slice(i, i + 200));
        if (km) { i += km[0].length; strings[km[1].toLowerCase()] = readValue(); }
        while (i < len && text[i] !== close) i++;
        i++;
        continue;
      }
      const keyM = /^\s*([^,\s]*)\s*,/.exec(text.slice(i, i + 300));
      if (!keyM) { skipped++; continue; }
      i += keyM[0].length;
      const fields = {};
      for (;;) {
        while (i < len && /[\s,]/.test(text[i])) i++;
        if (i >= len || text[i] === close) { i++; break; }
        const fm = /^([a-zA-Z][\w-]*)\s*=\s*/.exec(text.slice(i, i + 100));
        if (!fm) { while (i < len && text[i] !== close) i++; i++; break; }
        i += fm[0].length;
        fields[fm[1].toLowerCase()] = readValue();
      }
      const item = bibToCsl(type, keyM[1], fields);
      if (item) items.push(item); else skipped++;
    }
    return { format: 'BibTeX', items: items, skipped: skipped };
  }

  function bibToCsl(type, key, f) {
    const title = latexToText(f.title || '');
    if (!title && !f.booktitle) return null;
    let cslType = BIB_TYPES[type] || 'document';
    if (cslType === 'document' && f.url && !f.publisher && !f.institution) cslType = 'webpage';
    const item = { id: key || util.uuid(), type: cslType, title: title || latexToText(f.booktitle) };
    if (key) item['citation-key'] = key;
    const names = function (v) { return splitTopLevel(String(v), /\s+and\s+/g).map(bibName).filter(function (n) { return n.literal || n.family; }); };
    if (f.author) item.author = names(f.author);
    if (f.editor) item.editor = names(f.editor);
    const container = f.journal || f.journaltitle || (cslType === 'chapter' || cslType === 'paper-conference' ? f.booktitle : '');
    if (container) item['container-title'] = latexToText(container);
    if (cslType === 'chapter' && type === 'inbook' && !f.booktitle && f.title && f.chapter) { item['container-title'] = item.title; item.title = latexToText(f.chapter); }
    const dm = /^(\d{4})(?:-(\d{1,2})(?:-(\d{1,2}))?)?/.exec(String(f.date || f.year || '').trim());
    if (dm) {
      const parts = [Number(dm[1])];
      const month = dm[2] ? Number(dm[2]) : f.month ? Number(MONTHS[String(f.month).toLowerCase().slice(0, 3)] || f.month) : 0;
      if (month >= 1 && month <= 12) { parts.push(month); if (dm[3]) parts.push(Number(dm[3])); }
      item.issued = { 'date-parts': [parts] };
    }
    if (f.volume) item.volume = latexToText(f.volume);
    if (f.number || f.issue) {
      if (cslType === 'report') item.number = latexToText(f.number || f.issue);
      else item.issue = latexToText(f.issue || f.number);
    }
    if (f.pages) item.page = latexToText(f.pages).replace(/\s*[–—-]+\s*/g, '-');
    const pub = f.publisher || f.institution || f.school || f.organization;
    if (pub) item.publisher = latexToText(pub);
    if (f.address || f.location) item['publisher-place'] = latexToText(f.address || f.location);
    if (f.edition) item.edition = latexToText(f.edition);
    if (f.type) item.genre = latexToText(f.type);
    else if (type === 'phdthesis') item.genre = 'PhD diss.';
    else if (type === 'mastersthesis') item.genre = "Master's thesis";
    if (f.doi) item.DOI = cite.cleanDoi(f.doi) || latexToText(f.doi);
    if (f.url) item.URL = String(f.url).trim();
    if (f.urldate) { const u = /^(\d{4})-(\d{2})-(\d{2})/.exec(f.urldate); if (u) item.accessed = { 'date-parts': [[Number(u[1]), Number(u[2]), Number(u[3])]] }; }
    if (f.langid || f.language) item.language = latexToText(f.langid || f.language);
    return item;
  }

  // ---------- CSL → Quellenkarte ----------
  const KIND_BY_CSL = {
    'article-journal': SK.ARTIKEL, article: SK.ARTIKEL, review: SK.ARTIKEL, 'article-magazine': SK.ZEITUNG, 'article-newspaper': SK.ZEITUNG,
    book: SK.BUCH, chapter: SK.KAPITEL, 'entry-encyclopedia': SK.KAPITEL, 'entry-dictionary': SK.KAPITEL, report: SK.BERICHT,
    webpage: SK.WEB, 'post-weblog': SK.WEB, post: SK.WEB, 'paper-conference': SK.KONF, thesis: SK.THESIS
  };
  const LANG_BY_CODE = function (v) {
    const s = String(v || '').toLowerCase();
    if (!s || /^en|english|englisch/.test(s)) return '';
    if (/^de|^ger|german|deutsch/.test(s)) return 'Deutsch';
    if (/^sv|^swe|swedish|schwedisch/.test(s)) return 'Schwedisch';
    if (/^zh|^chi|chinese|chinesisch/.test(s)) return 'Chinesisch';
    return 'Andere';
  };
  function isoFrom(d) {
    const p = d && Array.isArray(d['date-parts']) ? d['date-parts'][0] : null;
    if (!p || p.length < 3) return '';
    const pad = function (n) { return String(n).padStart(2, '0'); };
    return p[0] + '-' + pad(p[1]) + '-' + pad(p[2]);
  }
  function yearFrom(d) {
    if (!d) return 0;
    if (Array.isArray(d['date-parts']) && d['date-parts'][0] && Number(d['date-parts'][0][0]) > 0) return Number(d['date-parts'][0][0]);
    const m = /(\d{4})/.exec(String(d.raw || d.literal || ''));
    return m ? Number(m[1]) : 0;
  }

  /** CSL-Eintrag → {title, fields} für eine neue Quellenkarte */
  cite.fromCSL = function (item) {
    const str = function (v) { return v === undefined || v === null ? '' : String(Array.isArray(v) ? v[0] : v).trim(); };
    let kind = KIND_BY_CSL[item.type] || SK.SONST;
    if (kind === SK.BERICHT && /working\s*paper|discussion\s*paper/i.test(str(item.genre) + ' ' + str(item['collection-title']))) kind = SK.WP;
    const f = { quellentyp: kind };
    const put = function (k, v) { const s = str(v); if (s) f[k] = s; };
    put('autor', cite.formatNames(item.author));
    put('herausgeber', cite.formatNames(item.editor));
    const year = yearFrom(item.issued);
    if (year) f.jahr = year;
    if (kind === SK.ZEITUNG || kind === SK.WEB) put('erscheinungsdatum', isoFrom(item.issued));
    if (kind !== SK.BUCH) put('erschienenIn', item['container-title']);
    put('band', item.volume);
    put('heft', item.issue);
    put('seiten', str(item.page).replace(/\s*[–—]\s*|--/g, '–').replace(/(\d)-(\d)/g, '$1–$2'));
    put('auflage', item.edition);
    put('verlag', item.publisher);
    put('ort', item['publisher-place']);
    if (!(kind === SK.WP && /^working paper$/i.test(str(item.genre)))) put('genre', item.genre);
    put('nummer', item.number);
    put('doi', cite.cleanDoi(item.DOI) || str(item.DOI));
    if (util.isSafeUrl(str(item.URL))) put('link', item.URL);
    put('abgerufen', isoFrom(item.accessed));
    const lang = LANG_BY_CODE(item.language);
    if (lang) f.sprache = lang;
    const key = str(item['citation-key'] || item.citationKey);
    if (key) f.zitierschluessel = key;
    // Felder, die es für die Art nicht gibt, weglassen
    const fields = TC.schema.type('quelle').fields;
    for (const k of Object.keys(f)) {
      const fd = fields.find(function (x) { return x.key === k; });
      if (fd && fd.showFor && fd.showFor.indexOf(kind) < 0) delete f[k];
    }
    let title = str(item.title) || str(item['container-title']) || 'Untitled';
    if (title.length > 500) title = title.slice(0, 500);
    return { title: title, fields: f };
  };

  /** Doppelte erkennen: gleiche DOI oder gleicher Titel mit gleichem Jahr */
  cite.findDuplicate = function (entry, cards) {
    // DOIs vergleichen, egal ob mit oder ohne https://doi.org/ eingetragen
    const doi = cite.cleanDoi(entry.fields.doi).toLowerCase();
    const t = util.normalize(entry.title).replace(/[^a-z0-9]+/g, ' ').trim();
    return (cards || TC.store.byType('quelle')).find(function (c) {
      const cd = cite.cleanDoi(c.fields && c.fields.doi).toLowerCase();
      if (doi && cd && doi === cd) return true;
      const ct = util.normalize(c.title).replace(/[^a-z0-9]+/g, ' ').trim();
      return t && ct === t && Number(c.fields.jahr || 0) === Number(entry.fields.jahr || 0);
    }) || null;
  };

  /** Für Zotero & Co.: alle Quellen als CSL-JSON */
  cite.exportCslJson = function () {
    return JSON.stringify(TC.store.byType('quelle').map(function (c) {
      const item = cite.toCSL(c);
      if (c.fields.zitierschluessel) item['citation-key'] = c.fields.zitierschluessel;
      return item;
    }), null, 2);
  };

  TC.cite = cite;
})(globalThis.TC = globalThis.TC || {});
