/* Alex OS: die Thesis, Teil 1. Was in der Arbeit steht: Gliederung, Texte, Umfang, KI-Erklärung. Dazu zwei Widgets für die Übersicht. */
'use strict';

(() => {
  // x_thesis hält Angaben und Gliederung, siehe js/daten.js: kap [{id, t: Titel, ziel: Seiten, st: Stand, f: Fall}], anh [{id, t}], ki [{id, d, tool, t: wofür, kap: wo, pruef}]
  // Der Text eines Abschnitts liegt in x_kapitel_<id>: {doc: Editor-Dokument, w: Wörter, s: gemessene Seiten, sf: gemessen bei so vielen Wörtern, am}
  // Er wird immer ersetzt und nie an Ort und Stelle geändert. x_schreiben zählt Wörter je Tag.
  const T = A.thesis = {}, D = () => A.z.x.thesis;
  T.LEER = { type: 'doc', content: [{ type: 'paragraph' }] };
  T.VORN = [
    { id: 'front-ack', t: 'Acknowledgements', i: 'Freiwillig. Dank an Betreuung, Interviewte und Familie.' },
    { id: 'front-ai', t: 'Declaration on the Use of AI Tools', i: 'Pflicht. Entsteht von selbst aus deinem KI-Protokoll.' },
    { id: 'front-abstract', t: 'Abstract', i: 'Höchstens zwei Seiten: Frage, Methode, wichtigste Ergebnisse, Empfehlungen.', max: 2 }];
  T.STAND = [['gliederung', 'Gliederung'], ['rohfassung', 'Rohfassung'], ['ueberarbeitet', 'Überarbeitet'], ['final', 'Final']];
  T.seite = () => A.aktive().find((s) => A.bereicheVon(s).includes('schreiben')) || Object.values(A.z.seiten).find((s) => A.bereicheVon(s).includes('schreiben')) || null;

  /* ---------- Einen Text auswerten. Ergebnisse gelten je Dokument, weil Texte nie an Ort und Stelle geändert werden ---------- */

  const je = (f) => { const m = new WeakMap(); return (doc) => { if (!doc) return f(T.LEER); if (!m.has(doc)) m.set(doc, f(doc)); return m.get(doc); }; };
  const geh = (n, f) => { if (n && f(n) !== false && Array.isArray(n.content)) n.content.forEach((x) => geh(x, f)); };
  const WORT = /[\p{L}\p{N}]/u;
  // Gezählt wird wie in Word. Fußnoten und Zitate zählen nicht zum Umfang.
  T.zaehle = (t) => { let n = 0; for (const x of String(t || '').split(/\s+/)) if (x && WORT.test(x)) n += 1; return n; };
  T.klar = je((doc) => { const l = []; (function w(n) { if (n.type === 'text') l.push(n.text || ''); else if (n.type === 'hardBreak') l.push(' '); else if (Array.isArray(n.content)) { n.content.forEach(w); if (n.type !== 'doc') l.push('\n'); } })(doc); return l.join(''); });
  T.koepfe = je((doc) => (doc.content || []).filter((n) => n.type === 'heading').map((n, i) => ({ e: (n.attrs || {}).level || 2, t: T.klar({ type: 'doc', content: n.content || [] }).trim(), i: i })));
  T.zitateIn = je((doc) => { const l = []; geh(doc, (n) => { if (n.type === 'citation') ((n.attrs || {}).items || []).forEach((x) => { if (!l.includes(x.id)) l.push(x.id); }); }); return l; });
  T.titelIn = je((doc) => { const n = { table: 0, figure: 0 }; geh(doc, (x) => { if (x.type === 'caption') { const k = (x.attrs || {}).kind; if (k !== 'note') n[k === 'figure' ? 'figure' : 'table'] += 1; return false; } return true; }); return n; });
  T.buchstabe = (i) => { let s = ''; do { s = String.fromCharCode(65 + (i % 26)) + s; i = Math.floor(i / 26) - 1; } while (i >= 0); return s; };

  /* ---------- Die KI-Erklärung schreibt sich aus dem Protokoll ---------- */

  const absatz = (t) => ({ type: 'paragraph', content: t ? [{ type: 'text', text: t }] : [] });
  const KIKOPF = ['AI tool used', 'Purpose / type of use', 'Sections or tasks concerned', 'Student review and verification'], KIBREIT = [96, 160, 144, 200];
  const KEINE = 'No generative AI tools were used in the preparation of this thesis.', EIGEN = 'I understand and can explain the research, methods, analysis and conclusions presented in this thesis. I have disclosed substantive use of AI tools and remain responsible for the accuracy, originality, sources and conclusions of the work submitted.';
  let kiText = null, kiJson = '';
  T.kiZeilen = () => { // dasselbe Werkzeug für denselben Zweck wird eine Zeile
    const m = new Map();
    D().ki.slice().sort((a, b) => (a.d || '').localeCompare(b.d || '')).forEach((k) => { const n = (k.tool + '\n' + k.t).toLowerCase(), z = m.get(n) || { tool: k.tool, t: k.t, kap: [], pruef: [] }; [['kap', k.kap], ['pruef', k.pruef]].forEach(([w, v]) => { if (v && !z[w].includes(v)) z[w].push(v); }); m.set(n, z); });
    return [...m.values()];
  };
  const kiErklaerung = () => {
    const j = A.json(D().ki); if (kiText && j === kiJson) return kiText;
    const l = T.kiZeilen(), zelle = (art, t, i) => ({ type: art, attrs: { colspan: 1, rowspan: 1, colwidth: [KIBREIT[i]] }, content: [absatz(t)] });
    const doc = { type: 'doc', content: l.length ? [{ type: 'table', content: [{ type: 'tableRow', content: KIKOPF.map((t, i) => zelle('tableHeader', t, i)) }].concat(l.map((z) => ({ type: 'tableRow', content: [z.tool, z.t, z.kap.join('; '), z.pruef.join('; ')].map((t, i) => zelle('tableCell', t, i)) }))) }, absatz(EIGEN)] : [absatz(KEINE), absatz(EIGEN)] };
    kiJson = j; kiText = { doc: doc, w: T.zaehle(T.klar(doc)) }; return kiText;
  };
  // Trägt ein Werkzeug ein, sobald es in der App zum ersten Mal für diesen Zweck genutzt wird
  T.kiMerke = (tool, t, kap, pruef) => { if (D().ki.some((k) => k.tool === tool && k.t === t)) return false; A.tu('KI-Protokoll ergänzt', () => { D().ki.push({ id: A.neu(), d: A.heute(), tool: tool, t: t, kap: kap || '', pruef: pruef || '' }); }, { male: false }); return true; };

  /* ---------- Die Teile der Arbeit ---------- */

  T.text = (id) => (id === 'front-ai' ? kiErklaerung() : A.z.x['kapitel_' + id] || null);
  T.alle = () => [{ id: 'titel', art: 'titel', t: 'Title Page' }].concat(T.VORN.map((f) => ({ id: f.id, art: f.id === 'front-ai' ? 'ki' : 'vorn', t: f.t, i: f.i })), D().kap.map((k, i) => ({ id: k.id, art: 'kapitel', nr: String(i + 1), t: k.t, k: k })), [{ id: 'refs', art: 'refs', t: 'References' }], D().anh.map((k, i) => ({ id: k.id, art: 'anhang', nr: T.buchstabe(i), t: k.t, k: k })));
  // Das Proposal gehört nicht zur Arbeit: Es zählt nicht zum Umfang, und seine Quellen stehen nicht im Verzeichnis der Arbeit
  T.vorab = () => (D().prop ? [{ id: 'proposal', art: 'proposal', t: D().prop.t || 'Research Proposal' }] : []);
  T.muster = () => ({ type: 'doc', content: ((D().prop || {}).teile || []).flatMap((x) => [{ type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: x[0] }] }, absatz('')]) });
  // Wörter je Überschrift, für die erlaubten Längen: [[Überschrift, Wörter, höchstens]]
  T.laengen = (doc) => { const G = ((D().prop || {}).teile || []), l = []; let an = null; ((doc || T.LEER).content || []).forEach((n) => { if (n.type === 'heading' && ((n.attrs || {}).level || 2) === 2) { const t = T.klar({ type: 'doc', content: n.content || [] }).trim(), g = G.find((x) => x[0].toLowerCase() === t.toLowerCase()); an = [t, 0, (g || [])[1] || 0]; l.push(an); } else if (an) an[1] += T.zaehle(T.klar({ type: 'doc', content: [n] })); }); return l; };
  T.teil = (id) => T.vorab().concat(T.alle()).find((x) => x.id === id) || null;
  T.name = (x) => (x.art === 'kapitel' ? 'Kapitel ' + x.nr : x.art === 'anhang' ? 'Anhang ' + x.nr : x.t);
  // Gemessen, solange sich der Umfang seitdem nicht geändert hat, sonst geschätzt
  T.seiten = (id) => { const k = T.text(id); return !k ? 0 : k.s && k.sf === k.w ? k.s : (k.w || 0) / ((D().wps || 400) * (id === 'proposal' ? 1.5 : 1)); }; // das Proposal steht einzeilig
  T.seitenT = (n) => (n >= 10 ? String(Math.round(n)) : A.nz(Math.round(n * 10) / 10, 1));
  T.rumpf = () => D().kap.reduce((n, k) => n + T.seiten(k.id), 0);
  T.woerter = () => D().kap.reduce((n, k) => n + ((T.text(k.id) || {}).w || 0), 0);
  T.heute = () => A.z.x.schreiben[A.heute()] || 0;
  // Wie weit ist ein Kapitel? Der Stand zählt mit, sonst wäre ein langer Rohtext schon fertig.
  T.anteil = (k) => { const v = Math.min(1, T.seiten(k.id) / (k.ziel || 5)); return { gliederung: 0.1 * v, rohfassung: 0.1 + 0.5 * v, ueberarbeitet: 0.85, final: 1 }[k.st || 'gliederung']; };
  T.fuer = ''; // 'proposal', solange das Proposal ausgegeben wird
  T.zitiert = () => { const l = []; (T.fuer ? T.vorab() : T.alle()).forEach((x) => { const k = T.text(x.id); if (k) T.zitateIn(k.doc).forEach((id) => { if (!l.includes(id)) l.push(id); }); }); return l; };
  T.zitiertIn = (q) => T.vorab().concat(T.alle()).filter((x) => { const k = T.text(x.id); return k && T.zitateIn(k.doc).includes(q); });
  // Tabellen und Abbildungen zählen durch die ganze Arbeit
  T.titelVor = (id) => { const n = { table: 0, figure: 0 }; for (const x of T.alle()) { if (x.id === id) break; const k = T.text(x.id); if (k) { const c = T.titelIn(k.doc); n.table += c.table; n.figure += c.figure; } } return n; };

  T.merke = (id, doc) => {
    const alt = A.z.x['kapitel_' + id]; if (alt && A.json(alt.doc) === A.json(doc)) return;
    const w = T.zaehle(T.klar(doc)), n = { doc: doc, w: w, am: new Date().toISOString() }, d = A.heute(), z = A.z.x.schreiben; if (alt && alt.s && alt.sf === w) { n.s = alt.s; n.sf = w; }
    A.z.x['kapitel_' + id] = n; z[d] = Math.max(0, (z[d] || 0) + w - (alt ? alt.w || 0 : 0)); A.sichern();
  };
  T.miss = (id, s) => { const k = A.z.x['kapitel_' + id]; s = Math.round(s * 10) / 10; if (!k || !(s > 0) || (k.s === s && k.sf === k.w)) return; A.z.x['kapitel_' + id] = Object.assign({}, k, { s: s, sf: k.w }); A.sichern(); };
  T.zuletzt = () => T.vorab().concat(D().kap).map((k) => ({ k: k, x: A.z.x['kapitel_' + k.id] })).filter((x) => x.x && x.x.w).sort((a, b) => (b.x.am || '').localeCompare(a.x.am || ''))[0] || null;
  // Interviews stehen im Text nur mit ihrem Code
  T.interviewKarte = (id) => { const i = (A.z.x.faelle.interviews || []).find((x) => x.id === id); return i ? { id: i.id, type: 'interview', title: i.code, fields: {} } : null; };

  /* ---------- Editor, Zitierstile, Word und Druck sind groß. Sie laden erst, wenn jemand schreibt ---------- */

  let laden = null;
  A.ladeThesis = () => laden || (laden = Promise.all(['vendor', 'csl', 'bruecke', 'zitieren', 'editor', 'arbeit', 'word', 'druck'].map((n) => new Promise((ja, nein) => { const s = h('script', { src: 'thesis/' + n + '.js' }); s.async = false; s.onload = ja; s.onerror = () => { s.remove(); nein(new Error('thesis/' + n + '.js fehlt')); }; document.head.append(s); }))).then(() => {
    A.beiMale.add(() => TC.cite.invalidate());
    return TC;
  }, (e) => { laden = null; throw e; }));
  // Erst der Platzhalter, dann der Inhalt
  A.mitThesis = (el, f) => { if (window.TC && TC.print) { f(); return; } el.replaceChildren(h('p.s.tlaedt', 'Einen Moment …')); A.ladeThesis().then(() => { if (el.isConnected) f(); }, (e) => { console.error(e); el.replaceChildren(A.leer('Der Schreibteil ließ sich nicht laden. Öffne die App einmal mit Internet.', 'Noch einmal', () => A.mitThesis(el, f))); }); };

  /* ---------- Widgets für die Übersicht ---------- */

  const ordentlich = (t) => { t = t.replace(/\s+/g, ' ').replace(/ (?=[.,;:!?)])/g, '').trim(); return t.length > 190 ? '… ' + t.slice(t.indexOf(' ', t.length - 185) + 1) : t; };
  A.def('weiterschreiben', {
    name: 'Weiterschreiben', g: 'thesis', icon: 'pen-line', info: 'Zuletzt bearbeitetes Kapitel, letzter Satz und Wörter von heute', b: 6, h: 3, mb: 4, mh: 2, o: { ziel: 300 }, felder: [{ k: 'ziel', l: 'Wörter am Tag', t: 'zahl' }],
    zeichne: (w, c) => {
      const z = T.zuletzt(), ziel = w.o.ziel || 300, n = T.heute(), k = z ? z.k : T.vorab().filter(() => (D().prop.d || '9') >= A.heute())[0] || D().kap[0], i = k ? D().kap.indexOf(k) + 1 : 0, s = T.seite(), auf = () => (s ? A.geh(s.id, 'schreiben', k ? k.id : '') : A.sag('Schalte auf einer Seite den Bereich „Schreiben“ ein.'));
      const tage = []; for (let t = -13; t <= 0; t += 1) { const d = A.plus(A.heute(), t); tage.push([d, A.z.x.schreiben[d] || 0]); } const max = Math.max(ziel, ...tage.map((t) => t[1]));
      return { r: h('span', { title: 'Ziel: ' + A.nz(ziel) + ' am Tag' }, 'heute ' + A.nz(n) + (n === 1 ? ' Wort' : ' Wörter')), el: h('div.tweiter', h('button.tsatz', { type: 'button', onclick: auf }, h('b', k ? (i ? i + '. ' : '') + (k.t || 'Ohne Titel') : 'Noch kein Kapitel'), h('span', z ? ordentlich(T.klar(z.x.doc)) : 'Der erste Satz muss nicht gut sein. Er muss nur dastehen.')),
        h('div.reihe', h('button.pill.go', { type: 'button', onclick: auf }, ic('pen-line'), z ? 'Weiterschreiben' : 'Anfangen'), h('span.sp'), h('div.ttage', { role: 'img', 'aria-label': 'Wörter in den letzten 14 Tagen' }, tage.map((t) => h('i' + (t[1] >= ziel ? '.voll' : ''), { style: { '--x': (t[1] / max).toFixed(3) }, title: A.dat(t[0]) + ': ' + A.nz(t[1]) + ' Wörter' })))) ) };
    }
  });
  A.def('kapitelstand', {
    name: 'Kapitelstand', g: 'thesis', icon: 'list-tree', info: 'Jedes Kapitel mit Seiten und Stand, dazu der Umfang insgesamt', b: 6, h: 5, mb: 3, mh: 3, o: {}, felder: [],
    zeichne: () => {
      const s = T.seite(), n = T.rumpf(), d = D();
      if (!d.kap.length) return A.leer('Die Gliederung ist noch leer.', 'Kapitel anlegen', () => (s ? A.geh(s.id, 'schreiben', '') : null));
      return { r: T.seitenT(n) + ' von ' + d.von + ' bis ' + d.bis + ' Seiten', el: h('div.tstand.rolle', T.skala(n), d.kap.map((k, i) => h('button', { type: 'button', onclick: () => { if (s) A.geh(s.id, 'schreiben', k.id); } }, h('span.n', String(i + 1)), h('span.t', k.t || 'Ohne Titel'), h('span.b', { style: { '--x': T.anteil(k).toFixed(3) }, title: (T.STAND.find((x) => x[0] === (k.st || 'gliederung')) || T.STAND[0])[1] }), h('span.z', T.seitenT(T.seiten(k.id)) + '/' + (k.ziel || 5))))) };
    }
  });
  // Der Balken zeigt den erlaubten Bereich als helle Zone
  T.skala = (n) => { const d = D(), max = Math.max(d.bis * 1.08, n); return h('div.tskala', { role: 'img', 'aria-label': T.seitenT(n) + ' Seiten, erlaubt sind ' + d.von + ' bis ' + d.bis, style: { '--v': (d.von / max * 100).toFixed(2) + '%', '--b': (d.bis / max * 100).toFixed(2) + '%', '--n': Math.min(100, n / max * 100).toFixed(2) + '%' } }, h('i'), h('b')); };
})();
