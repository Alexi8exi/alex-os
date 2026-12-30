/* Alex OS: Look. Material, Navigation, Schrift und Perle live umschalten. */
'use strict';

const RICHTUNG = [['Klar', 0, 0, 0, 0], ['Papier', 2, 0, 1, 1], ['Studio', 3, 1, 0, 0], ['Perle', 1, 2, 0, 0]];
const SATZ = ['Die Perle scheint durch das Glas.', 'Milchglas mit weniger Schein, ruhiger auf Dauer.', 'Kein Glas, nur Linien. Am schnellsten zu lesen.', 'Seite und Hintergrund drehen sich um.'];
A.lookAuf = () => { id$('look').hidden = false; malLook(); const b = id$('look').querySelector('[aria-pressed=true]'); if (b) b.focus({ preventScroll: true }); };
A.lookZu = () => { id$('look').hidden = true; id$('look').replaceChildren(); };
const malLook = () => {
  const k = id$('look'), l = A.z.x.look, setz = (o, fk) => { A.tu('Look geändert', (z) => Object.assign(z.x.look, o)); malLook(); const e = k.querySelector('[data-lk="' + fk + '"]'); if (e) e.focus({ preventScroll: true }); };
  const seg = (t, feld, w, vier) => h('div.lg', h('p', t), h('div.seg' + (vier ? '.vier' : ''), { role: 'group', 'aria-label': t }, w.map((n, i) => { const v = Array.isArray(n) ? n[0] : i, x = Array.isArray(n) ? n[1] : n; return h('button', { type: 'button', 'data-lk': feld + v, 'aria-pressed': String(l[feld] === v), onclick: () => setz({ [feld]: v }, feld + v) }, x); })));
  const w = (n) => Math.floor(Math.random() * n);
  k.replaceChildren(h('i.rand'), h('header', h('h2', 'Look'), h('span.sp'), h('button.ik', { type: 'button', 'aria-label': 'Schließen', onclick: A.lookZu }, ic('x'))), h('div.look-in',
    h('div.lg', h('p', 'Richtung'), h('div.richt', { role: 'group', 'aria-label': 'Richtung' }, RICHTUNG.map((r, i) => h('button.m' + r[1] + '.v' + r[2], { type: 'button', 'data-lk': 'r' + i, 'aria-pressed': String(l.material === r[1] && l.nav === r[2] && l.schrift === r[3] && l.dichte === r[4]), onclick: () => setz({ material: r[1], nav: r[2], schrift: r[3], dichte: r[4] }, 'r' + i) }, h('span.lbild', A.perle('home'), h('i')), r[0])))),
    h('div.lg', h('p', 'Hell und dunkel'), h('div.seg', { role: 'group', 'aria-label': 'Hell und dunkel' }, [['auto', 'Gerät'], ['hell', 'Hell'], ['dunkel', 'Dunkel']].map((x) => h('button', { type: 'button', 'data-lk': 'thema' + x[0], 'aria-pressed': String((A.hier.lies('thema') || 'auto') === x[0]), onclick: () => { A.hier.merk('thema', x[0]); A.male(); malLook(); k.querySelector('[data-lk="thema' + x[0] + '"]').focus({ preventScroll: true }); } }, x[1])))), seg('Material', 'material', A.LOOK.material, true), h('p.x', SATZ[l.material]), breit() ? seg('Navigation', 'nav', A.LOOK.nav) : '', seg('Schrift', 'schrift', A.LOOK.schrift), seg('Dichte', 'dichte', A.LOOK.dichte),
    h('div.lg', h('p', 'Perle auf Home'), h('div.regal', { role: 'group', 'aria-label': 'Perle auf Home' }, A.PERLEN.map((p) => h('button', { type: 'button', 'data-lk': 'p' + p[0], 'aria-pressed': String((l.perle || '') === p[0]), 'aria-label': p[1], title: p[1], onclick: () => setz({ perle: p[0] }, 'p' + p[0]) }, h('span.perle.l-home.f-' + (p[0] || 'x')))))),
    h('button.pill.go', { type: 'button', onclick: () => setz({ material: w(4), nav: w(3), schrift: w(3), dichte: w(2), perle: A.PERLEN[w(8)][0] }, 'zufall'), 'data-lk': 'zufall' }, ic('dices'), 'Überrasch mich')));
};
// Navigation „Perle“: ein Klick auf die große Perle fächert die Projekte auf
A.faecher = () => {
  const k = id$('fans'); if (!k.hidden) { k.hidden = true; k.replaceChildren(); return; }
  const T = A.tabs().map((s) => [s.icon, s.name, () => A.geh(s.id), s.farbe]), l = [T[0], ['notebook-pen', 'Notizen', () => A.notizenAuf(), 'home']].concat(T.slice(1), [['ellipsis', 'Mehr', () => A.appMenue(id$('hp')), 'home']]), zu = () => { k.hidden = true; k.replaceChildren(); };
  k.replaceChildren(h('button.fzu', { type: 'button', 'aria-label': 'Fächer schließen', onclick: zu }), h('div', { style: { '--fz': l.length } }, l.map((x, i) => h('button.fan', { type: 'button', style: { '--i': i }, onclick: () => { zu(); x[2](); } }, x[3] === 'home' && i ? ic(x[0]) : A.perle(x[3]), x[1])))); k.hidden = false; k.querySelector('.fan').focus({ preventScroll: true });
  k.onkeydown = (e) => { if (e.key === 'Escape') { e.stopPropagation(); zu(); id$('hp').focus(); } };
};
