/* Alex OS: Home hat drei Ansichten. „Heute“ ist eine normale Seite aus Widgets, „Jetzt“ und „Projekte“ stehen hier. */
'use strict';

// Der nächste Schritt eines Projekts: erst ein To-do, sonst der nächste Termin
A.naechsterSchritt = (id) => {
  const t = A.offeneTodos(id)[0], e = A.termine(id)[0];
  if (t) return { t: t.t, s: t.d ? A.bisWann(t) : e && A.diff(e.d) < 21 ? e.t + ' ' + A.wann(e.d) : t.st ? 'für heute' : t.min ? A.dauer(t.min) : 'offen', id: t.id };
  if (e) return { t: e.t, s: A.wann(e.d) + (e.z ? ', ' + e.z.replace(/^0/, '') + ' Uhr' : '') };
  return { t: 'Nichts offen', s: '', leer: true };
};
// „bis morgen, 11 Uhr“, „heute“, „seit Mo 21.12.“
A.bisWann = (t) => { if (!t.d) return ''; const n = A.diff(t.d), uhr = t.z ? ', ' + t.z.replace(/^0/, '').replace(':00', '') + ' Uhr' : ''; return n < 0 ? 'seit ' + A.dat(t.d) + ' fällig' : n < 2 ? A.wann(t.d) + uhr : 'bis ' + A.dat(t.d) + uhr; };

// Was jetzt dran ist: der erste Block aus dem Tagesplan, sonst das wichtigste To-do
A.jetztDran = () => {
  const P = A.plan(), l = P.l.filter((b) => b.bis > P.jetzt), i = A.u.anders || 0;
  if (i) { const drei = A.heuteDrei().offen, alle = drei.concat(A.offeneTodos().filter((t) => !drei.includes(t))), t = alle[i % Math.max(1, alle.length)]; if (t) return { b: { von: P.jetzt, bis: P.jetzt + (t.min || 30), t: t.t, art: 'frei', p: t.p, id: t.id }, danach: l.filter((b) => b.id !== t.id), P: P }; }
  return { b: l[0] || null, danach: l.slice(1), P: P };
};
A.blockWann = (b, jetzt) => (b.art === 'frei' ? 'Wenn du magst, jetzt' : b.von <= jetzt ? 'Jetzt, noch ' + A.dauer(b.bis - jetzt) : b.von - jetzt <= 90 ? 'In ' + (b.von - jetzt === 1 ? 'einer Minute' : b.von - jetzt + ' Minuten') : 'Um ' + A.uhr(b.von) + ' Uhr');
A.blockSatz = (b) => { const t = A.z.todos[b.id], e = b.art === 'termin' ? A.termin(b.id) : null; return e ? A.dataliste([e.ort, A.pname(e.p)]) : t ? A.dataliste([A.pname(t.p), A.bisWann(t)]) : b.ids ? b.ids.length + ' kleine Aufgaben, zusammen eine Viertelstunde' : ''; };

// Wenn gerade nichts dran ist: geschafft, zu spät am Abend oder noch nichts vorgenommen
A.ruhe = (P) => {
  if (P.geschafft) return { w: 'Alles geschafft', t: 'Feierabend', s: 'Der Rest des Tages gehört dir.' };
  if (!P.schluss) return { w: 'Nichts geplant', t: 'Was nimmst du dir vor?', s: 'Gib einem To-do einen Stern, dann steht es hier.', los: true };
  const m = A.plus(A.heute(), 1), e = A.termine().filter((t) => t.d === m && t.z).sort((a, b) => A.min(a.z) - A.min(b.z))[0];
  return { w: 'Für heute ist Schluss', t: 'Bis morgen', s: e ? 'Morgen um ' + e.z.replace(/^0/, '') + ' Uhr: ' + e.t : 'Was offen ist, liegt morgen wieder hier.' };
};

const wochenband = () => A.baueW({ id: 'band-woche', typ: 'woche', x: 0, y: 0, b: 12, h: 1, o: {}, d: {} }, A.seite('home'));
A.ansicht = (art) => {
  if (art === 'raum') { // kommt beim ersten Mal erst vom Speicher des Geräts
    if (A.raumGross && A.tabs().length > 1) return A.raumGross();
    const k = h('div.rolle', A.tabs().length > 1 ? '' : A.leer('Leg ein Projekt an, dann steht hier seine Perle.', 'Neue Seite', () => A.neueSeite())); if (!A.raumGross) A.ladeTeil('raum.css', 'raum.js').then(() => { if (k.isConnected) A.male(); }, (e) => A.sag(e.message)); return k;
  }
  if (art === 'projekte') {
    const e = A.termine().filter((t) => t.d === A.heute() && t.z && A.min(t.z) > new Date().getHours() * 60)[0];
    return h('div.hproj', wochenband(), h('h2.zwh', 'Ein nächster Schritt je Projekt', e ? h('span', 'um ' + e.z.replace(/^0/, '') + ' ' + e.t) : ''),
      h('div.kacheln.gross', A.tabs().filter((s) => s.id !== 'home').map((s) => { const n = A.naechsterSchritt(s.id); return h('button.tile.p-' + s.farbe + (n.leer ? '.leer' : ''), { type: 'button', 'data-fk': 'k' + s.id, onclick: () => A.geh(s.id) }, h('span.tl', ic(s.icon), s.name), h('b', n.t), h('small', n.s)); })));
  }
  const J = A.jetztDran(), b = J.b, R = b ? null : A.ruhe(J.P);
  return h('div.hjetzt.l-' + (b ? A.farbe(b.p) : 'home'), A.perle(b ? A.farbe(b.p) : 'home', null, 'gp.weich'),
    h('section.dran.p-' + (b ? A.farbe(b.p) : 'home'), b ? [
      h('p.wann', h('i.dot'), A.blockWann(b, J.P.jetzt)), h('h2', b.t), h('p.dsatz', A.dataliste([b.art === 'frei' ? '' : A.uhr(b.von) + ' bis ' + A.uhr(b.bis), A.blockSatz(b)])),
      h('div.reihe', b.art === 'termin' ? h('button.pill.go', { type: 'button', 'data-fk': 'los', onclick: () => A.terminFrage(b.id) }, 'Ansehen') : b.id === 'klein' ? h('button.pill.go', { type: 'button', 'data-fk': 'los', onclick: () => A.quickWins(b.ids) }, ic('zap'), 'Abhaken') : h('button.pill.go', { type: 'button', 'data-fk': 'los', onclick: () => A.fokusStart(b.id) }, ic('play'), 'Fokus starten'),
        A.offeneTodos().length > 1 ? h('button.pill', { type: 'button', 'data-fk': 'anders', onclick: () => { A.u.anders = (A.u.anders || 0) + 1; A.male(); } }, 'Etwas anderes') : '')
    ] : [h('p.wann', h('i.dot'), R.w), h('h2', R.t), h('p.dsatz', R.s), h('div.reihe', h('button.pill' + (R.los ? '.go' : ''), { type: 'button', onclick: () => A.alleTodos() }, 'To-dos ansehen'))]),
    J.danach.length ? h('section.danach', h('h2.zwh', 'Danach'), h('div', J.danach.slice(0, 4).map((x) => h('button.nx.p-' + A.farbe(x.p), { type: 'button', 'data-fk': 'nx' + x.id, onclick: () => (x.art === 'termin' ? A.terminFrage(x.id) : x.id === 'klein' ? A.quickWins(x.ids) : A.todoFrage(x.id)) }, h('span', h('i.dot'), A.uhr(x.von)), h('b', x.t), h('small', A.blockInfo(x)))))) : '',
    wochenband());
};

A.homeFrisch = () => A.tu('Home wie am Anfang', (z) => { const n = A.homeSeite(), weg = z.seiten.home.w.filter((w) => !n.w.some((x) => x.typ === w.typ) && Object.keys(w.d || {}).length); z.seiten.home.w = n.w.concat(weg.map((w) => Object.assign(w, { lade: true }))); A.u.wahl = null; }, { sag: 'Heute, Termine und was auf dich zukommt' });
// Wer Home selbst umgebaut hat, behält es und bekommt das neue nur angeboten
const homeAngebot = () => { const s = A.seite('home'); return s.w.some((w) => w.typ === 'kommt') || A.z.x.einst.homeGesehen ? null : { t: 'Home gibt es jetzt ruhiger.', s: 'Drei Blöcke: Heute, Termine und was auf dich zukommt.' }; };
// Ein Hinweis oben auf Home, den man einmal liest und schließt, zum Beispiel nach dem Umzug aus Notion
A.homeHinweis = () => {
  const n = A.z.x.einst.hinweis, a = !n && homeAngebot(), r = !n && !a && A.u.ansicht === 'heute' && A.rueckReif(), c = [A.checkinBand(), A.umzugBand() || A.chinaBand()].filter(Boolean); if (c.length) return c; // erst, was heute dran ist
  if (r) return h('div.band.neu', ic('gem'), h('p', h('b', 'Dein ' + r.n + ' ist fast geschafft.'), h('span', 'Der Rückblick liegt bereit.')), h('button.mini', { type: 'button', onclick: () => A.rueckblickAuf(r.k) }, 'Ansehen'), h('button.ik', { type: 'button', 'aria-label': 'Hinweis schließen', onclick: () => A.tu('Hinweis geschlossen', (z) => { z.x.einst.rueck = r.k; }) }, ic('x')));
  if (!n && !a && A.sonntag() && A.u.ansicht === 'heute') return A.sonntagsBand();
  if (a && A.u.ansicht === 'heute') return h('div.band.neu', ic('house'), h('p', h('b', a.t), h('span', a.s)), h('button.mini', { type: 'button', onclick: A.homeFrisch }, 'Übernehmen'), h('button.ik', { type: 'button', 'aria-label': 'Hinweis schließen', onclick: () => A.tu('Hinweis geschlossen', (z) => { z.x.einst.homeGesehen = 1; }) }, ic('x')));
  return n && A.u.ansicht === 'heute' ? h('div.band.neu', ic('sparkles'), h('p', h('b', n.t), n.s ? h('span', n.s) : ''), h('button.mini', { type: 'button', onclick: () => (n.auf ? A.aufraeumen() : A.alleTodos()) }, n.auf ? 'Aufräumen' : 'Ansehen'), h('button.ik', { type: 'button', 'aria-label': 'Hinweis schließen', onclick: () => A.tu('Hinweis geschlossen', (z) => { delete z.x.einst.hinweis; }) }, ic('x'))) : '';
};
