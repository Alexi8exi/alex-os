/* Alex OS: unterwegs. Kurse einer Gasthochschule wählen, der Kurs der EZB und die Seite, die vor Ort zuerst aufgeht. */
'use strict';

/* ---------- Kurse wählen: ein Haken trägt alle Termine ein ---------- */

// Die Liste liegt als eigenes Dokument bei den Daten: x.kurse_<Seite> = {l: [{id, n Name, k kurz, wer, e ECTS, f Prüfungsform, i Hinweis, u Adresse, s: [[Tag, von, bis], …]}], i Hinweis für alle}
const kursListe = (seite) => { for (let s = A.seite(seite); s; s = A.seite(s.eltern)) { const k = A.z.x['kurse_' + s.id]; if (k) return { s: s, k: k }; } return null; };
const kursTermine = (p, id) => Object.values(A.z.termine).filter((t) => t.kurs === p + '/' + id);
const kursGewaehlt = (p, id) => kursTermine(p, id).length > 0;
// Zwei Kurse stören sich, wenn sich an einem Tag die Zeiten überschneiden
const kursStoert = (K, x) => { const l = []; K.k.l.forEach((y) => { if (y.id === x.id || !kursGewaehlt(K.s.id, y.id)) return; const t = x.s.find((a) => y.s.some((b) => a[0] === b[0] && A.min(a[1]) < A.min(b[2]) && A.min(b[1]) < A.min(a[2]))); if (t) l.push((y.k || y.n) + ' am ' + A.dat(t[0])); }); return l; };
const kursWann = (x) => {
  if (!x.s.length) return 'Termine offen'; const tage = [...new Set(x.s.map((t) => A.WT[A.tag(t[0]).getDay()]))], zeiten = [...new Set(x.s.map((t) => t[1].replace(/^0/, '')))], a = x.s[0], z = x.s[x.s.length - 1];
  return A.dataliste([tage.join(', ') + (zeiten.length === 1 ? ' ' + zeiten[0] : ''), x.s.length + ' Termine, ' + A.dat(a[0], true) + (z[0] === a[0] ? '' : ' bis ' + A.dat(z[0], true))]);
};
A.kursWahl = (p, id, an) => {
  const K = kursListe(p), x = K && K.k.l.find((y) => y.id === id); if (!x) return;
  A.tu(an ? 'Kurs eingetragen' : 'Kurs ausgetragen', (z) => {
    if (!an) { kursTermine(K.s.id, id).forEach((t) => { if (!A.nLeer(t.notiz)) A.wegwerfen('termin', t.t, t); delete z.termine[t.id]; }); return; }
    // Die Nummern hängen am Kurs, damit zweimal Eintragen auf zwei Geräten nichts verdoppelt
    x.s.forEach((t, i) => { const nr = 'k-' + K.s.id + '-' + id + '-' + i; z.termine[nr] = { id: nr, t: x.k || x.n, p: K.s.id, d: t[0], z: t[1], bis: t[2], ort: '', g: 0.5, notiz: '', kurs: K.s.id + '/' + id, zone: K.s.zone || '' }; if (!z.termine[nr].zone) delete z.termine[nr].zone; });
  }, { sag: an ? x.s.length + ' Termine von „' + (x.k || x.n) + '“ stehen im Kalender' : '„' + (x.k || x.n) + '“ ist ausgetragen' });
};
A.kursBlatt = (p, id) => {
  const K = kursListe(p), x = K && K.k.l.find((y) => y.id === id); if (!x) return;
  const an = kursGewaehlt(K.s.id, id), fakt = (t, w) => (w ? [h('dt', t), h('dd', w)] : ''), st = kursStoert(K, x);
  const b = A.blatt({ titel: x.k || x.n, klasse: 'klein', inhalt: [h('p', x.n), h('dl.winfo', [fakt('Bei', x.wer), fakt('Umfang', x.e ? x.e + ' ECTS' : ''), fakt('Prüfung', x.f), fakt('Hinweis', x.i), fakt('Stört sich mit', st.join(', '))]), h('h4', 'Termine' + (K.s.zone ? ', Uhrzeit in ' + A.zoneName(K.s.zone) : '')), h('div.kterm', x.s.map((t) => h('p', h('b', A.dat(t[0])), h('span', t[1].replace(/^0/, '') + ' bis ' + t[2])))), K.k.i ? h('p.s', K.k.i) : ''],
    fuss: [A.linkOk(x.u) ? h('button.lnk', { type: 'button', onclick: () => A.oeffne(x.u) }, 'Mehr dazu', ic('external-link')) : '', h('span.sp'), h('button.pill' + (an ? '' : '.go'), { type: 'button', onclick: () => { b.zu(); A.kursWahl(p, id, !an); } }, an ? 'Austragen' : 'In den Kalender')] });
};
// Was am Handy klein unter „Kurse“ steht
A.kursStand = (p) => { const K = kursListe(p), an = K ? K.k.l.filter((x) => kursGewaehlt(K.s.id, x.id)) : []; return !K ? '' : an.length ? an.length + (an.length === 1 ? ' Kurs, ' : ' Kurse, ') + A.nz(an.reduce((a, x) => a + (+x.e || 0), 0)) + ' ECTS' : 'noch keiner gewählt'; };
A.def('kurse', {
  name: 'Kurse', g: 'zeit', icon: 'graduation-cap', info: 'Einmal antippen, und alle Termine stehen im Kalender', b: 6, h: 6, mb: 4, mh: 3, nur: (s) => !!kursListe(s.id),
  zeichne(w, c) {
    const K = kursListe(c.s.id); if (!K) return A.leer('Für diese Seite gibt es noch keine Kursliste.');
    const l = K.k.l, an = l.filter((x) => kursGewaehlt(K.s.id, x.id));
    return { r: A.kursStand(c.s.id), el: h('div.rolle', l.map((x) => { const da = an.includes(x), st = kursStoert(K, x); return h('div.td' + (da ? '.da' : ''), { 'data-zl': x.id }, h('input', { type: 'checkbox', checked: da, 'aria-label': (x.k || x.n) + ' im Kalender', 'data-fk': 'ku' + x.id, onchange: () => A.kursWahl(c.s.id, x.id, !da) }), h('button.tdt', { type: 'button', onclick: () => A.kursBlatt(c.s.id, x.id) }, h('b', x.k || x.n), h('small', kursWann(x)), st.length ? h('small.rot', 'überschneidet sich mit ' + st.join(', ')) : ''), h('small', x.e ? x.e + ' ECTS' : '')); })) };
  }
});

/* ---------- Euro und Yuan: der Kurs der EZB, einmal am Werktag geholt ---------- */

const KURS0 = { k: 7.1782, d: '2026-12-21' }; // gilt, bis der erste geholt ist
A.ezbKurs = () => { const x = A.hier.lies('kurs', null); return x && x.k > 0 ? x : KURS0; };
let kursAm = 0;
A.holeKurs = async () => {
  const x = A.hier.lies('kurs', null), jetzt = Date.now(); if (jetzt - kursAm < 36e5 || !navigator.onLine || (x && jetzt - x.am < 8 * 36e5)) return; kursAm = jetzt;
  try { const r = await fetch('https://api.frankfurter.dev/v1/latest?base=EUR&symbols=CNY', { credentials: 'omit', referrerPolicy: 'no-referrer' }), o = await r.json(), k = o && o.rates && +o.rates.CNY; if (!(k > 1 && k < 100)) return; A.hier.merk('kurs', { k: k, d: String(o.date), am: jetzt }); if (!x || x.k !== k) document.querySelectorAll('.a-waehrung').forEach((e) => { if (!e.contains(document.activeElement)) A.maleW(e.dataset.w); }); } catch (e) { /* ohne Netz gilt der letzte */ }
};

/* ---------- Vor Ort ---------- */

// Bist du in der Zeitzone einer Seite, geht zuerst ihre Unterseite „vor Ort“ auf. Von dort führt der Name oben zurück zum Weg.
A.vorOrt = (id) => { const s = A.seite(id), z = s && s.zone; return z && z !== A.heimZone() && z === A.hierZone() && !A.familie(id).includes(A.u.seite) ? A.kinder(id).find((k) => k.vorort && k.status === 'aktiv') || null : null; };
