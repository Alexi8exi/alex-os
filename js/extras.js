/* Alex OS: Extras. Spielereien und Zusatzansichten, von Haus aus fast alle aus.
   Ein Schalter legt sie dazu. Ausschalten räumt sie nur weg, die Inhalte bleiben. */
'use strict';

// block: ein Widget auf einer Seite (b, h: Größe auf Home). Sonst ein Schalter, der überall gilt.
A.EXTRAS = [
  { k: 'gewohnheiten', t: 'Gewohnheiten', s: 'Ringe zum Abhaken', icon: 'repeat', block: true, b: 12, h: 1 },
  { k: 'tagesplan', t: 'Tagesplan', s: 'Legt deine drei To-dos zwischen die Termine', icon: 'calendar-clock', block: true, b: 5, h: 6 },
  { k: 'passt', t: 'Was passt gerade?', s: 'Ein Vorschlag nach Zeit und Verfassung', icon: 'zap', block: true, b: 7, h: 2 },
  { k: 'rueckblick', t: 'Tagesrückblick', s: 'Drei Fragen am Abend', icon: 'moon', block: true, b: 5, h: 5 },
  { k: 'wort', t: 'Wort des Tages', s: 'Chinesisch, zum Anhören', icon: 'languages', block: true, b: 4, h: 4 },
  { k: 'perlenglas', t: 'Perlenglas', s: 'Je 25 Minuten Fokus eine Perle', icon: 'gem', block: true, b: 4, h: 5 },
  { k: 'ansichten', t: 'Ansichten auf Home', s: '„Jetzt“, „Projekte“ und der Raum mit den Perlen neben „Heute“', icon: 'layout-grid' },
  { k: 'geteilt', t: 'Zwei Seiten nebeneinander', s: 'Zum Beispiel schreiben und nachlesen, nur am Laptop', icon: 'columns-2' },
  { k: 'sonntag', t: 'Sonntagsrunde', s: 'Sonntags auf Home: aufräumen, nach vorn schauen, drei Dinge für Montag', icon: 'calendar-check', an: true },
  { k: 'standby', t: 'Standby', s: 'Große Uhr, der nächste Block und das Licht des Tages, Taste S', icon: 'moon', auf: () => A.standby(), aufT: 'Starten' },
  { k: 'semester', t: 'Semesterrückblick', s: 'Dein Semester in großen Karten, am Ende ein Poster', icon: 'gem', auf: () => A.rueckblickAuf(), aufT: 'Ansehen' },
  { k: 'paket', t: 'Paket für Nachfolger', s: 'Beim Abschließen: Handbuch, Fristen und Tabellen für die Nächsten', icon: 'package-check' },
  { k: 'look', t: 'Look-Labor', s: 'Material, Schrift, Navigation und Perle mischen', icon: 'palette', auf: () => A.lookAuf(), aufT: 'Öffnen' }
];
const sichtbareBloecke = (typ) => Object.values(A.z.seiten).filter((s) => s.status === 'aktiv').flatMap((s) => s.w.filter((w) => w.typ === typ).map((w) => ({ s: s, w: w })));
A.extra = (k) => { const e = A.EXTRAS.find((x) => x.k === k); return e && e.block ? sichtbareBloecke(k).some((x) => !x.w.lade) : !!((A.z.x.einst.extras || {})[k] == null ? e && e.an : A.z.x.einst.extras[k]); };
// Auf Home teilt sich „Kommt auf dich zu“ seine Spalte mit dem, was dazukommt, und bekommt sie danach zurück
const dazu = (s, w) => {
  const k = s.id === 'home' && w.h > 3 && s.w.find((x) => x.typ === 'kommt' && !x.lade && x.h >= 8);
  if (k) { Object.assign(w, { x: k.x, y: k.y + 4, b: k.b, h: k.h - 4 }); k.h = 4; } else Object.assign(w, A.freierPlatz(s, w.b, w.h));
  delete w.lade; if (!s.w.includes(w)) s.w.push(w);
};
const zurueckweiten = (s) => { const k = s.id === 'home' && s.w.find((x) => x.typ === 'kommt' && !x.lade && x.h === 4); if (k && !s.w.some((x) => x !== k && !x.lade && x.y >= k.y + 4 && x.x < k.x + k.b && k.x < x.x + x.b)) k.h = 8; };
A.extraSetz = (k, an) => {
  const e = A.EXTRAS.find((x) => x.k === k); if (!e) return;
  if (!e.block) { A.tu(e.t + (an ? ' an' : ' aus'), (z) => { const x = Object.assign({}, z.x.einst.extras); if (an === !!e.an) delete x[k]; else x[k] = an ? 1 : 0; z.x.einst.extras = x; if (!an && k === 'ansichten') A.u.ansicht = 'heute'; if (!an && k === 'geteilt') A.u.neben = null; }); return; }
  const l = sichtbareBloecke(k), da = l.find((x) => x.w.lade); let wo = A.seite('home');
  A.tu(e.t + (an ? ' an' : ' aus'), () => {
    if (!an) { l.filter((x) => !x.w.lade).forEach((x) => { if (x.s.id === 'home' && !Object.keys(x.w.d || {}).length) x.s.w.splice(x.s.w.indexOf(x.w), 1); else x.w.lade = true; A.ordneSeite(x.s); zurueckweiten(x.s); }); return; }
    if (da) wo = da.s; // liegt schon in einer Schublade
    dazu(wo, da ? da.w : { id: A.neu(), typ: k, b: e.b, h: e.h, o: {}, d: {} });
  }, { sag: an ? e.t + ' steht jetzt auf ' + wo.name : e.t + ' ist weg, der Inhalt bleibt' });
};
A.extrasBlatt = () => {
  const kiste = h('div.extras'), zeile = (e) => h('label.zl.xt', ic(e.icon), h('span', h('b', e.t), h('small', e.s)), e.auf && A.extra(e.k) ? h('button.mini', { type: 'button', 'aria-label': e.t + ' ' + e.aufT.toLowerCase(), onclick: (ev) => { ev.preventDefault(); A.schliesse(); e.auf(); } }, e.aufT) : '', h('input.kipp', { type: 'checkbox', role: 'switch', checked: A.extra(e.k), 'aria-label': e.t, 'data-fk': 'x' + e.k, onchange: (ev) => A.extraSetz(e.k, ev.target.checked) }));
  const mal = () => { const fk = document.activeElement && kiste.contains(document.activeElement) ? document.activeElement.dataset.fk : ''; kiste.replaceChildren(h('p.s', 'Alles hier ist Kür. Schalte ein, worauf du Lust hast, und wieder aus, was stört.'), h('h4', 'Auf einer Seite'), ...A.EXTRAS.filter((e) => e.block).map(zeile), h('h4', 'Überall'), ...A.EXTRAS.filter((e) => !e.block).map(zeile)); if (fk) kiste.querySelector('[data-fk="' + fk + '"]').focus({ preventScroll: true }); };
  mal(); A.beiMale.add(mal);
  A.blatt({ titel: 'Extras', klasse: 'klein', inhalt: kiste, beimZu: () => A.beiMale.delete(mal) });
};

// Am Ende eines Semesters steht einmal auf Home, dass der Rückblick bereitliegt
A.rueckReif = () => {
  if (!A.extra('semester')) return null;
  const h0 = A.heute(), j = +h0.slice(0, 4), m = h0.slice(5), S = m >= '01-25' && m <= '02-28' ? { k: 'h' + (j - 1), n: 'Herbst ' + (j - 1), von: j - 1 + '-09-01' } : m >= '08-20' && m <= '09-20' ? { k: 'f' + j, n: 'Frühjahr ' + j, von: j + '-02-01' } : null;
  return S && A.z.x.einst.rueck !== S.k && Object.values(A.z.todos).filter((t) => t.ok >= S.von).length >= 15 ? S : null;
};
// Standby kommt nach einer ruhigen Weile von selbst, wenn du das dort so eingestellt hast
A.ruheUhr = () => {
  let zuletzt = Date.now(); ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart'].forEach((k) => addEventListener(k, () => { zuletzt = Date.now(); }, { passive: true, capture: true }));
  setInterval(() => { const m = A.bereit ? +A.z.x.einst.standby || 0 : 0; if (m && breit() && A.extra('standby') && !document.hidden && !A.u.uhr && !A.u.edit && !document.querySelector('dialog[open]') && Date.now() - zuletzt > m * 6e4) A.standby(); }, 10000);
};
