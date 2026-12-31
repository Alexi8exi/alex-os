/* Alex OS: die Thesis, Teil 3b. Das PDF liegt bei seiner Quelle. Eine markierte Stelle steht mit der gedruckten Seitenzahl unter den Zitaten, bereit fürs Kapitel, und ein Tipp auf die Seite führt zurück.
   An der Quelle steht nur datei, die Nummer der Datei (js/dateien.js), und versatz, wenn du die Seitenzahl selbst gesetzt hast. Ein Zitat merkt sich mit pdf: '<Nummer>/<Seite der Datei>', wo es steht. */
'use strict';
(() => {
  const T = A.thesis, kern = (t) => A.pdfKern(t), ortVon = (z) => { const m = /^(.+)\/(\d+)$/.exec(z.pdf || ''); return m && A.istPdf(m[1]) ? { id: m[1], n: +m[2] } : null; };
  A.quelleZu = (id) => (id && A.quellen().find((q) => q.datei === id)) || null;

  /* ---------- Welche Zahl auf einer Seite gedruckt steht ---------- */

  // „109–123“ oder „1045–57“ wird zu [von, bis]
  const spanne = (q) => { const m = /^(\d+)\s*[-–—]\s*(\d+)$/.exec(String(q.fields.seiten || '').trim()); if (!m) return null; const a = +m[1], b = m[2].length < m[1].length ? +(m[1].slice(0, m[1].length - m[2].length) + m[2]) : +m[2]; return b >= a ? [a, b] : null; };
  // Um wie viel sie von der Seite der Datei abweicht. Zuerst gilt, was du gesagt hast, dann, was auf den Seiten steht, dann die Angabe im Verzeichnis, wenn die Datei genauso viele Seiten hat, mit oder ohne Deckblatt. Sonst null.
  const versatz = (q) => { const D = A.istPdf(q.datei), s = spanne(q); if (Number.isInteger(q.versatz)) return q.versatz; if (!D) return null; if (Number.isInteger(D.v)) return D.v; const n = s && s[1] - s[0] + 1; return n && D.s === n ? s[0] - 1 : n && D.s === n + 1 ? s[0] - 2 : null; };
  const druck = (q, n) => { const v = versatz(q); return v === null ? null : n + v > 0 ? String(n + v) : ''; };
  // Leer heißt: gehört zu keiner Quelle, oder die Zahl ist nicht bekannt
  A.druckSeite = (id, n) => { const q = A.quelleZu(id); return (q && druck(q, n)) || ''; };
  // Du sagst einmal, welche Zahl auf dieser Seite steht. Danach stimmen alle Zitate aus diesem PDF, auch die, die schon da sind. Was du von Hand geändert hast, bleibt.
  A.quelleSeite = (id, n, danach) => {
    const q = A.quelle(id), v = q && versatz(q); if (!q) return;
    A.frage({ titel: 'Welche Seitenzahl steht auf dieser Seite?', text: 'Einmal reicht, dann stimmen alle Zitate aus diesem PDF. Steht keine da, bleibt es bei ' + n + '.', werte: { s: v === null ? n : n + v }, felder: [{ k: 's', l: 'Gedruckte Seitenzahl', t: 'zahl' }], okT: 'Übernehmen', ok: (w) => {
      const neu = (Math.round(+w.s) || n) - n; A.tu('Seitenzahlen angepasst', () => T.quelleSetz(id, (x) => { (x.zitate || []).forEach((z) => { const o = ortVon(z); if (o && o.id === x.datei && (!z.s || z.s === (druck(q, o.n) || String(o.n)))) z.s = o.n + neu > 0 ? String(o.n + neu) : ''; }); x.versatz = neu; })); if (danach) danach();
    } });
  };

  /* ---------- Eine Stelle wird ein Zitat ---------- */

  // g: {t, s: Seite der Datei, e: Seite, auf der die Stelle endet}, o: {text: gleich in den Text, zu(): schließt das PDF, danach()}
  A.quelleZitat = (id, g, o) => {
    const q = A.quelle(id); if (!q) return; if (druck(q, g.s) === null) { A.quelleSeite(id, g.s, () => { o.danach(); A.quelleZitat(id, g, o); }); return; }
    const t = g.t.replace(/^["“„”»«]+|["“„”»«]+$/g, '').trim(), da = (q.zitate || []).find((z) => kern(z.t) === kern(t)), z = da || { id: A.neu(), t: t, s: [druck(q, g.s), g.e > g.s ? druck(q, g.e) : ''].filter(Boolean).join('–'), pdf: q.datei + '/' + g.s }; if (!t) return;
    if (!da) A.tu('Zitat notiert', () => T.quelleSetz(id, (x) => { x.zitate = (x.zitate || []).concat([z]); }));
    const los = () => { o.zu(); (o.text ? T.textHier : T.textZuletzt)(T.zitatText(A.quelle(id), z)); }; if (o.text) { los(); A.sag('Steht im Text und bei der Quelle'); return; }
    A.sag((da ? 'Steht schon bei der Quelle' : 'Zitat notiert') + (z.s ? ', S. ' + z.s : ''), { knopf: 'In den Text', tu: los });
  };
  // Zitate, die du vorher von Hand notiert hast, finden im PDF ihre Stelle. Fehlt die Seite noch, kommt sie dazu. Nach einem neuen PDF suchen sie dort.
  const verorte = (id) => {
    const q = A.quelle(id), D = q && A.istPdf(q.datei); if (!D || !D.x) return; const S = D.x.split('\f').map(kern), neu = new Map();
    (q.zitate || []).forEach((z) => { const o = ortVon(z), k = kern(z.t); if (k.length < 16 || (o && o.id === q.datei)) return; const l = [k, k.slice(0, 48)].map((x) => S.flatMap((s, i) => (s.includes(x) ? [i + 1] : []))).find((x) => x.length); if (l && l.length === 1) neu.set(z.id, l[0]); });
    if (neu.size) T.quelleStill(id, (x) => { x.zitate.forEach((z) => { const n = neu.get(z.id); if (!n) return; z.pdf = x.datei + '/' + n; if (!z.s) z.s = druck(q, n) || ''; }); });
  };

  /* ---------- Ein PDF dazulegen ---------- */

  const legeDazu = (id, u) => A.tu('PDF dazugelegt', () => T.quelleSetz(id, (x) => { x.datei = u; delete x.versatz; }));
  const ablegen = async (f, da) => { try { await A.pdfNimm(f, da); return ''; } catch (e) { return A.PDFWORT[e.message] ? e.message : 'nicht'; } };
  A.quelleDatei = (id, f) => {
    const q = A.quelle(id); if (!q) return; const los = async () => { A.sag('Legt das PDF dazu …'); const x = await ablegen(f, (u) => legeDazu(id, u)); if (x === 'kaputt') T.quelleStill(id, (y) => { delete y.datei; }); if (x) { A.sag(A.PDFWORT[x]); return; } verorte(id); A.sag('PDF liegt bei der Quelle', { knopf: 'Lesen', tu: () => A.quelleLesen(id) }); };
    if (A.istPdf(q.datei)) A.frage({ titel: 'Das PDF ersetzen?', text: 'Bei dieser Quelle liegt schon „' + A.istPdf(q.datei).n + '“. Deine Zitate bleiben.', okT: 'Ersetzen', ok: () => { los(); } }); else los();
  };
  // Eine Datei wird zur Quelle und bleibt dabei liegen. schon: Nummer eines PDFs, das die App schon hat. Gibt {id, neu, ohne: warum das PDF nicht dabei ist} zurück.
  A.quelleAusPdf = async (f, dazu, schon) => {
    const r = await A.holeQuelle(f), da = T.quelleGleich(r); let id = da ? da.id : ''; if (da && A.istPdf(da.datei)) return { id: id, neu: false, ohne: '' };
    const rein = (u) => { if (id) legeDazu(id, u); else id = A.nimmQuelle(r, dazu, u); }; let x = ''; if (schon) rein(schon); else x = await ablegen(f, rein);
    if (!id) id = A.nimmQuelle(r, dazu); if (x === 'kaputt') T.quelleStill(id, (y) => { delete y.datei; }); verorte(id); return { id: id, neu: !da, ohne: x };
  };
  // Zweimal dieselbe Arbeit, gemerkt erst ohne Netz: PDF, Zitate und Notiz gehen an den alten Eintrag über
  A.quelleVereine = (id, neu) => {
    const offen = location.hash.endsWith('/' + neu.id); T.quelleSetz(id, (x, f) => { const hat = new Set((x.zitate || []).map((z) => kern(z.t))); if (neu.datei && !A.istPdf(x.datei)) { x.datei = neu.datei; delete x.versatz; if (neu.versatz !== undefined) x.versatz = neu.versatz; } x.zitate = (x.zitate || []).concat((neu.zitate || []).filter((z) => !hat.has(kern(z.t)))); if (neu.fields.notiz && neu.fields.notiz !== f.notiz) f.notiz = [f.notiz, neu.fields.notiz].filter(Boolean).join('\n'); });
    delete A.z.x['quelle_' + neu.id]; A.sichern(); verorte(id); if (offen) A.quelleAuf(id); else A.male(); A.sag('Diese Quelle hattest du schon: ' + A.quelleKurz(A.quelle(id)));
  };
  A.istPdfDatei = (f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name || '');

  /* ---------- Lesen ---------- */

  A.quelleLesen = (id, o) => { const q = A.quelle(id); if (q && A.istPdf(q.datei)) A.dateiAuf(q.datei, Object.assign({ vonQuelle: true }, o)); else A.sag('Dieses PDF ist noch nicht auf diesem Gerät.'); };
  // Der Weg vom Zitat zurück zur Stelle
  A.zitatStelle = (z, o) => { const w = ortVon(z); return w ? () => A.dateiAuf(w.id, Object.assign({ seite: w.n, stelle: z.t, vonQuelle: true }, o)) : null; };

  const waehle = (tu) => { const e = h('input', { type: 'file', accept: 'application/pdf,.pdf', onchange: () => { if (e.files[0]) tu(e.files[0]); } }); e.click(); };
  A.quellePdfKnopf = (q) => h('button.mini', { type: 'button', 'data-fk': 'qpdf', onclick: () => waehle((f) => A.quelleDatei(q.id, f)) }, ic('paperclip'), 'PDF dazulegen');
  // Die Karte auf der Seite einer Quelle: ein Tipp, und du liest dort weiter, wo du aufgehört hast
  A.quellePdfStand = (q) => (q.datei ? [q.datei, q.versatz, A.pdfStand(q.datei), q.fields.seiten] : 0);
  A.quellePdfKarte = (q, fest) => {
    const D = A.istPdf(q.datei), s = spanne(q), v = versatz(q), zul = D && (A.hier.lies('lesestelle', {})[q.datei] || [])[0], bild = D && /^data:image\/(webp|jpeg|png);base64,/.test(D.u || '');
    const fremd = D && D.s && s && v !== null && (D.s + v < s[0] || 1 + v > s[1]); // die Zahlen im PDF passen nicht zur Angabe: ein Manuskript statt der gedruckten Fassung
    return h('div.lpdf', h('div.reihe', h('button.npdf', { type: 'button', 'data-fk': 'qlesen', disabled: !D, onclick: () => A.quelleLesen(q.id, { fest: fest }) }, h('span.npb', bild ? h('img', { src: D.u, alt: '' }) : ic('file-text')), h('span.npt', h('b', D ? (zul > 1 ? 'Weiterlesen' : 'PDF lesen') : 'PDF'), h('small', D ? A.dataliste([zul > 1 ? 'S. ' + (druck(q, zul) || zul) : '', A.pdfGroesse(D)]) : 'Noch nicht auf diesem Gerät'))),
      fest ? '' : h('button.ik', { type: 'button', 'aria-label': 'Mehr zu diesem PDF', title: 'Mehr', 'aria-haspopup': 'menu', 'data-fk': 'qpdfm', onclick: (e) => A.menue(e.currentTarget, [
        { icon: 'file-up', t: 'Anderes PDF wählen', tu: () => waehle((f) => A.quelleDatei(q.id, f)) }, D && { icon: 'download', t: 'Speichern', tu: async () => { const b = await A.pdfHol(q.datei); if (b) A.ladeRunter(A.quelleKurz(q) + '.pdf', b, 'application/pdf'); else A.sag('Der Inhalt ist noch nicht auf diesem Gerät.'); } }, '-',
        { icon: 'x', t: 'Von der Quelle lösen', rot: true, tu: () => A.tu('PDF gelöst', () => T.quelleSetz(q.id, (x) => { delete x.datei; delete x.versatz; }), { sag: 'Das PDF liegt noch in „Notizen“ unter „PDFs“' }) }]) }, ic('ellipsis'))),
      fremd ? h('p.s', 'Im PDF steht S. ' + (1 + v) + ' bis ' + (D.s + v) + ', im Verzeichnis ' + s[0] + '–' + s[1] + '. Vielleicht ist es ein Manuskript: Zitier besser aus der gedruckten Fassung.') : '');
  };
})();
