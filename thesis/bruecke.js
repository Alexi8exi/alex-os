/* Alex OS, Schreibteil: die Brücke. Editor, Zitierstile, Word und Druck stammen aus Alex' Thesis-App und fragen bei TC nach.
   Hier bekommen sie, was sie brauchen, aus den Daten von Alex OS (siehe js/thesis.js und js/literatur.js). */
(function (TC) {
  'use strict';
  const T = A.thesis;

  /* ---------- Helfer ---------- */
  const util = TC.util = {
    uuid: A.neu,
    nowISO: function () { return new Date().toISOString(); },
    todayISO: function () { return A.heute(); },
    isSafeUrl: function (s) { return typeof s === 'string' && /^https?:\/\//i.test(s.trim()); },
    normalize: function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); },
    debounce: function (fn, ms) {
      let t = null;
      const w = function () { const a = arguments; clearTimeout(t); t = setTimeout(function () { t = null; fn.apply(null, a); }, ms); };
      w.flush = function () { if (t) { clearTimeout(t); t = null; fn(); } };
      return w;
    }
  };
  // Baut Elemente für die Druckansicht. Text landet immer als Text im Dokument, nie als HTML.
  util.append = function (el, k) {
    if (k === null || k === undefined || k === false) return el;
    if (Array.isArray(k)) k.forEach(function (x) { util.append(el, x); });
    else el.appendChild(k.nodeType ? k : document.createTextNode(String(k)));
    return el;
  };
  util.h = function (tag, eig, kinder) {
    const el = document.createElement(tag);
    for (const k of Object.keys(eig || {})) {
      const v = eig[k];
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'style') Object.assign(el.style, v);
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : String(v));
    }
    return util.append(el, kinder);
  };

  /* ---------- Daten ---------- */
  const quelle = { fields: A.QFELDER, field: {} };
  A.QFELDER.forEach(function (f) { quelle.field[f.key] = f; });
  TC.schema = { SK: A.SK, SOURCE_KINDS: Object.values(A.SK), type: function () { return quelle; } };

  TC.store = {
    get settings() {
      const d = A.z.x.thesis;
      return { zitierstil: d.stil, arbeitTitel: d.titel, autorName: d.autor, abgabeJahr: d.jahr, titelSatz: d.satz, titelLogo: d.logo, woerterProSeite: d.wps, zielSeitenMin: d.von, zielSeitenMax: d.bis };
    },
    get: function (id) { return A.quelle(id) || T.interviewKarte(id); },
    byType: function (art) { return art === 'quelle' ? A.quellen() : []; },
    all: function () { return []; }
  };

  const abschnitt = function (id, titel) {
    const k = T.text(id);
    return k ? { id: id, title: titel || '', doc: k.doc, words: k.w || 0, cites: T.zitateIn(k.doc), deletedAt: null } : null;
  };
  TC.ms = {
    REFS_ID: 'refs',
    TITLE_ID: 'titel',
    FRONT: T.VORN.map(function (f) { return { id: f.id, title: f.t }; }),
    get: abschnitt,
    chapters: function () { return A.z.x.thesis.kap.map(function (k, i) { return { no: i + 1, id: k.id, card: { title: k.t, status: k.st, fields: {} }, section: abschnitt(k.id, k.t) }; }); },
    appendices: function () { return A.z.x.thesis.anh.map(function (k) { return Object.assign({ id: k.id, doc: T.LEER, cites: [], words: 0 }, abschnitt(k.id, k.t), { title: k.t }); }); },
    appendixLetter: T.buchstabe,
    plainText: T.klar,
    citedIds: T.zitiert,
    subscribe: function () { return function () {}; }
  };

  TC.bild = function (u) { return A.nBildAdresse(u); };
  TC.ui = { toast: function (t) { A.sag(t); }, klasse: function () { return id$('innen').className; } };
})(globalThis.TC = globalThis.TC || {});
