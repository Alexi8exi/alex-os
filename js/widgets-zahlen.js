/* Alex OS: Widgets für Fokus, Gewohnheiten, Zahlen und Geld. */
'use strict';

/* ---------- Fokus und Gewohnheiten ---------- */

A.def('timer', {
  name: 'Fokus-Timer', g: 'fokus', icon: 'timer', info: '25, 50 oder 90 Minuten, danach eine Pause', b: 3, h: 4, mb: 3, mh: 3,
  zeichne(w, c) {
    const u = A.uhrStand(), offen = A.offeneTodos(c.s.id === 'home' ? undefined : c.s.id);
    if (u) return h('div.mitte.p-' + A.farbe(u.p), h('div.tuhr', { 'data-uhr': 'ring' }, A.ring(0.0001, 6, h('b.big', { 'data-uhr': 'zeit' }, ''))), h('p.s.mitte-t', u.art === 'pause' ? 'Pause' : u.t || 'Fokus'), h('div.reihe', h('button.pill.ic', { type: 'button', 'aria-label': u.rest ? 'Weiter' : 'Anhalten', onclick: A.uhrHalt }, ic(u.rest ? 'play' : 'pause')), h('button.pill.ic', { type: 'button', 'aria-label': 'Beenden', onclick: () => A.uhrEnde(false) }, ic('square'))));
    const min = w.d.min || 25, wahl = offen.find((t) => t.id === w.d.t) || offen[0];
    return h('div.tstart', h('div.seg', [25, 50, 90].map((m) => h('button', { type: 'button', 'aria-pressed': String(m === min), 'data-fk': 'm' + m, onclick: () => c.tu('Dauer', () => { w.d.min = m; }) }, String(m)))),
      offen.length ? h('select.ein', { 'aria-label': 'Woran', onchange: (e) => A.leise(w.id, () => { w.d.t = e.target.value; }) }, offen.map((t) => h('option', { value: t.id, selected: wahl && t.id === wahl.id }, t.t))) : h('p.s', 'Ohne To-do, einfach los'),
      h('button.pill.go', { type: 'button', onclick: (e) => { const s = e.target.closest('.tstart').querySelector('select'), t = s ? A.z.todos[s.value] : null; A.uhrLos({ min: min, id: t && t.id, t: t ? t.t : '', p: t ? t.p : c.s.id }); } }, ic('play'), 'Start'));
  }
});

const wocheZahl = (g, iso) => { const m = A.montag(iso || A.heute()); let n = 0; for (let i = 0; i < 7; i += 1) if (g.tage[A.plus(m, i)]) n += 1; return n; };
A.serie = (g) => { let n = 0, d = A.heute(), joker = 1; if (!g.tage[d]) d = A.plus(d, -1); while (n < 999) { if (g.tage[d]) { n += 1; } else if (joker && n && g.tage[A.plus(d, -1)]) { joker = 0; } else break; d = A.plus(d, -1); if (A.tag(d).getDay() === 0) joker = 1; } return n; };
const hakeGew = (id) => A.tu('Gewohnheit', (z) => { const g = z.x.gewohnheiten[id], d = A.heute(); if (g.tage[d]) delete g.tage[d]; else g.tage[d] = 1; });
A.gewFrage = (id) => { const g = id && A.z.x.gewohnheiten[id]; A.frage({ titel: id ? g.n : 'Neue Gewohnheit', werte: g || { ziel: 7, farbe: 'gruen' }, felder: [{ k: 'n', l: 'Name', breit: true }, { k: 'ziel', l: 'Wie oft', t: 'wahl', w: [[7, 'jeden Tag'], [5, '5-mal die Woche'], [4, '4-mal die Woche'], [3, '3-mal die Woche'], [2, '2-mal die Woche'], [1, 'einmal die Woche']] }, { k: 'farbe', l: 'Farbe', t: 'farbe' }], pflicht: 'n', ok: (n) => A.tu('Gewohnheit', (z) => { n.ziel = +n.ziel; if (id) Object.assign(g, n); else { const i = A.neu(); z.x.gewohnheiten[i] = Object.assign({ id: i, nr: Date.now(), tage: {} }, n); } }), weg: id ? () => A.tu('Gewohnheit entfernt', (z) => { delete z.x.gewohnheiten[id]; }, { sag: 'Gewohnheit entfernt' }) : null }); };
const gewListe = () => Object.values(A.z.x.gewohnheiten).sort((a, b) => a.nr - b.nr);
A.def('gewohnheiten', {
  name: 'Gewohnheiten', g: 'fokus', icon: 'repeat', info: 'Ein Tipp hakt heute ab, der Ring zeigt die Woche', b: 4, h: 4, mb: 2, mh: 1,
  zeichne(w, c) {
    const l = gewListe();
    if (w.h < 2 && !c.vor) return { flach: true, el: A.gewReihe() }; // eine Zeile hoch: nur die Ringe
    return { r: plus(() => A.gewFrage(), 'Gewohnheit'), el: h('div.gew.rolle', l.length ? l.map((g) => { const n = wocheZahl(g), da = !!g.tage[A.heute()]; return h('div.rg.p-' + g.farbe, h('button.rgk', { type: 'button', 'aria-pressed': String(da), 'aria-label': g.n + ' heute', 'data-fk': 'g' + g.id, onclick: () => hakeGew(g.id) }, A.ring(n / g.ziel, 11, ic('check'))), h('button.tdt', { type: 'button', onclick: () => A.gewFrage(g.id) }, h('b', g.n), h('small', gewStand(g, true)))); }) : A.leer('Noch keine Gewohnheit.', 'Anlegen', () => A.gewFrage())) };
  }
});
const gewStand = (g, lang) => { const s = A.serie(g); return g.ziel === 7 ? (s ? A.tageT(s) + (lang ? ' in Folge' : '') : lang ? 'heute anfangen' : 'neu') : wocheZahl(g) + ' von ' + g.ziel + (lang ? ' diese Woche' : ''); };
// Die Ringe nebeneinander, auf Home und am Handy: Tippen hakt heute ab
A.gewReihe = () => {
  const l = gewListe();
  return h('div.rgs', { role: 'group', 'aria-label': 'Gewohnheiten' }, l.map((g) => { const da = !!g.tage[A.heute()]; return h('button.rgq.p-' + g.farbe, { type: 'button', 'aria-pressed': String(da), 'aria-label': g.n + ', ' + gewStand(g, true) + (da ? ', heute erledigt' : ''), 'data-fk': 'g' + g.id, onclick: () => hakeGew(g.id), oncontextmenu: (e) => { e.preventDefault(); A.gewFrage(g.id); } }, A.ring(g.ziel === 7 ? (da ? 1 : 0) : wocheZahl(g) / g.ziel, 9, ic('check')), h('span', g.n, h('small', gewStand(g)))); }), l.length < 4 ? h('button.rgq.neu', { type: 'button', 'aria-label': 'Gewohnheit anlegen', 'data-fk': 'gneu', onclick: () => A.gewFrage() }, h('span.ring', ic('plus')), h('span', l.length ? '' : 'Gewohnheit anlegen')) : '');
};

A.def('kette', {
  name: 'Perlenkette', g: 'fokus', icon: 'gem', info: 'Eine Gewohnheit als Kette, mit Serie und Joker', b: 4, h: 3, mb: 3, o: { id: '', tage: 28 }, felder: [{ k: 'id', l: 'Gewohnheit', t: 'wahl', w: () => gewListe().map((g) => [g.id, g.n]) }, { k: 'tage', l: 'Zeigt', t: 'seg', w: [[14, '2 Wochen'], [28, '4 Wochen'], [70, '10 Wochen']] }],
  zeichne(w) {
    const g = A.z.x.gewohnheiten[w.o.id] || gewListe()[0]; if (!g) return A.leer('Noch keine Gewohnheit.', 'Anlegen', () => A.gewFrage());
    const n = +w.o.tage || 28, s = A.serie(g), da = !!g.tage[A.heute()];
    return { t: w.o.titel || g.n, r: h('button.mini' + (da ? '.an' : ''), { type: 'button', 'aria-pressed': String(da), 'data-fk': 'k', onclick: () => hakeGew(g.id) }, ic('check'), da ? 'Heute da' : 'Heute'), el: h('div.kette', h('p', h('b.big', String(s)), h('span', s === 1 ? 'Tag in Folge' : 'Tage in Folge')), h('div.perlen', Array.from({ length: n }, (_, i) => { const d = A.plus(A.heute(), i - n + 1); return g.tage[d] ? h('span', { title: A.dat(d) }, A.perle(g.farbe)) : h('span', { title: A.dat(d) }, h('i')); }))) };
  }
});

A.def('perlenglas', {
  name: 'Perlenglas', g: 'fokus', icon: 'amphora', info: '25 Minuten Fokus sind eine Perle, zwei gleiche verschmelzen', b: 4, h: 7, mb: 3, mh: 4, fest: 420, o: { zeit: 'monat' }, felder: [{ k: 'zeit', l: 'Zeigt', t: 'seg', w: [['woche', 'diese Woche'], ['monat', 'diesen Monat'], ['alles', 'alles']] }],
  zeichne(w, c) {
    const von = w.o.zeit === 'alles' ? '' : w.o.zeit === 'woche' ? A.montag(A.heute()) : A.heute().slice(0, 8) + '01', S = {};
    for (const d in A.z.x.fokus) if (d >= von) for (const p in A.z.x.fokus[d]) S[p] = (S[p] || 0) + A.z.x.fokus[d][p];
    const k = Object.entries(S).sort((a, b) => b[1] - a[1]), ges = k.reduce((a, x) => a + x[1], 0);
    const krug = h('div.krug', { role: 'img', 'aria-label': 'Glas mit Perlen: ' + k.map((x) => A.pname(x[0]) + ' ' + A.dauer(x[1])).join(', ') });
    A.glasStart(krug, c.vor ? 'vor' : w.id, k.map((x) => ({ p: x[0], n: Math.floor(x[1] / 25) })), c.vor);
    return { r: h('span.reihe', A.nz(ges / 60, 0) + ' Std.', h('button.ik', { type: 'button', 'aria-label': 'Schütteln', title: 'Schütteln', onclick: () => A.glasSchuettel(w.id) }, ic('shuffle')), h('button.ik', { type: 'button', 'aria-label': 'Fokuszeit nachtragen', title: 'Nachtragen', onclick: () => A.frage({ titel: 'Fokuszeit nachtragen', werte: { p: c.s.id, min: 25 }, felder: [{ k: 'p', l: 'Projekt', t: 'seite' }, { k: 'min', l: 'Minuten', t: 'wahl', w: [[25, '25'], [50, '50'], [75, '75'], [100, '100'], [150, '150']] }], ok: (n) => A.tu('Fokuszeit', () => A.fokusBuche(n.p, +n.min)) }) }, ic('plus'))), el: h('div.glas-w', krug, h('div.gleg', k.slice(0, 7).map((x) => h('div.p-' + A.farbe(x[0]), h('i.dot'), h('b', A.pname(x[0])), h('span', A.nz(x[1] / 60, 0) + ' Std.'))))) };
  }
});

const ATEM = { ruhe: ['Ruhig, 4-7-8', [['einatmen', 4], ['halten', 7], ['ausatmen', 8]]], box: ['Klar, 4-4-4-4', [['einatmen', 4], ['halten', 4], ['ausatmen', 4], ['halten', 4]]], gleich: ['Gleichmäßig, 5-5', [['einatmen', 5], ['ausatmen', 5]]] };
A.def('atem', {
  name: 'Atem', g: 'fokus', icon: 'wind', info: 'Die Perle atmet vor, zum Runterkommen oder vor dem Pitch', b: 3, h: 4, mb: 3, mh: 3, fest: 260, o: { art: 'ruhe' }, felder: [{ k: 'art', l: 'Rhythmus', t: 'wahl', w: Object.keys(ATEM).map((k) => [k, ATEM[k][0]]) }],
  zeichne(w) {
    const T = ATEM[w.o.art] || ATEM.ruhe, wort = h('span', 'Start'), p = A.perle(A.fw(w)), k = h('button.atem', { type: 'button', 'aria-label': 'Atemübung starten oder beenden' }, p, wort); let an = false, t = 0;
    const zu = () => { an = false; clearTimeout(t); wort.textContent = 'Start'; p.style.transition = 'transform .8s'; p.style.transform = 'scale(.62)'; };
    const los = (i, runde) => { if (!an || !k.isConnected) return; if (runde >= 6) { zu(); wort.textContent = 'Gut gemacht'; return; } const s = T[1][i]; wort.textContent = s[0]; p.style.transition = 'transform ' + s[1] + 's ease-in-out'; if (s[0] === 'einatmen') p.style.transform = 'scale(1)'; if (s[0] === 'ausatmen') p.style.transform = 'scale(.62)'; t = setTimeout(() => los((i + 1) % T[1].length, runde + (i + 1 === T[1].length ? 1 : 0)), s[1] * 1000); };
    k.addEventListener('click', () => { if (an) zu(); else { an = true; los(0, 0); } }); return h('div.mitte', k, h('small', T[0]));
  }
});

A.def('rueckblick', {
  name: 'Tagesrückblick', g: 'fokus', icon: 'moon-star', info: 'Drei kurze Fragen, die letzte wird das To-do für morgen', b: 4, h: 5, mb: 3, mh: 4, o: { fragen: ['Was lief gut?', 'Was habe ich gelernt?', 'Was ist morgen das Wichtigste?'], morgen: true }, felder: [{ k: 'fragen', l: 'Fragen', t: 'liste', neu: 'Frage' }, { k: 'morgen', l: 'Letzte Antwort wird To-do für morgen', t: 'schalter' }],
  zeichne(w, c) {
    const F = (w.o.fragen || []).filter(Boolean), d = A.heute(), E = w.d.e || {}, e = E[d] || {}, alt = Object.keys(E).filter((k) => k !== d && E[k].zu).sort().reverse();
    const nach = () => A.blatt({ titel: 'Rückblicke', inhalt: h('div', alt.map((k) => h('div.gruppen', h('h4', A.datJ(k)), F.map((f, i) => (E[k].a && E[k].a[i] ? h('p', h('small', f), ' ' + E[k].a[i]) : ''))))) });
    if (e.zu) return { r: alt.length ? h('button.lnk', { type: 'button', onclick: nach }, 'frühere') : '', el: h('div.mitte', ic('moon-star', 'gross'), h('p.s', 'Tag abgeschlossen.'), h('button.lnk', { type: 'button', onclick: () => c.tu('Rückblick wieder offen', () => { e.zu = 0; }) }, 'Noch etwas ändern')) };
    return { r: alt.length ? h('button.lnk', { type: 'button', onclick: nach }, 'frühere') : '', el: h('div.rueck.rolle', F.map((f, i) => h('label', f, h('textarea.ein', { rows: 1, value: (e.a || [])[i] || '', 'data-fk': 'r' + i, oninput: (x) => A.leise(w.id + i, () => { w.d.e = w.d.e || {}; const g = w.d.e[d] = w.d.e[d] || { a: [] }; g.a = g.a || []; g.a[i] = x.target.value; }) }))), h('button.pill.go', { type: 'button', onclick: () => c.tu('Tag abgeschlossen', (z) => { w.d.e = w.d.e || {}; const g = w.d.e[d] = w.d.e[d] || { a: [] }; g.zu = 1; const l = (g.a || [])[F.length - 1]; if (w.o.morgen && l) A.neuesTodo(Object.assign(A.lies(l, 'home'), { d: A.plus(d, 1), st: true })); const r = Object.values(A.z.x.gewohnheiten).find((x) => /rückblick/i.test(x.n)); if (r) r.tage[d] = 1; }) }, 'Tag abschließen')) };
  }
});

A.def('energie', {
  name: 'Energie', g: 'fokus', icon: 'battery-medium', info: 'Einmal tippen, nach zwei Wochen siehst du dein Muster', b: 4, h: 3, mb: 3, fest: 160, demo: () => ({ d: { l: Object.fromEntries([3, 4, 2, 5, 4, 3, 1, 4, 4, 5, 3, 2, 4].map((v, i) => [A.plus(A.heute(), i - 13), v])) } }),
  zeichne(w, c) {
    const l = w.d.l || {}, v = l[A.heute()] || 0;
    return { r: v ? ['', 'leer', 'müde', 'okay', 'gut', 'voll da'][v] : 'Wie geht es dir?', el: h('div.energie', h('div.balk', Array.from({ length: 14 }, (_, i) => { const d = A.plus(A.heute(), i - 13); return h('span', { title: A.dat(d) }, h('u', { style: { height: (l[d] || 0) * 20 + '%' } })); })), h('div.stufen', { role: 'group', 'aria-label': 'Energie heute' }, [1, 2, 3, 4, 5].map((k) => h('button', { type: 'button', 'aria-pressed': String(k === v), 'data-fk': 'e' + k, onclick: () => c.tu('Energie', () => { w.d.l = w.d.l || {}; w.d.l[A.heute()] = k; }) }, String(k))))) };
  }
});

/* ---------- Zahlen und Geld ---------- */

const kurve = (l) => { if (l.length < 2) return ''; const a = Math.min(...l), b = Math.max(...l), s = b - a || 1; return A.svg('svg', { viewBox: '0 0 100 30', class: 'kurve', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, A.svg('polyline', { points: l.map((v, i) => (i / (l.length - 1) * 100).toFixed(1) + ',' + (27 - ((v - a) / s) * 24).toFixed(1)).join(' ') })); };
A.def('kennzahl', {
  name: 'Kennzahl', g: 'zahlen', icon: 'trending-up', info: 'Eine Zahl mit Verlauf und Ziel, etwa Nutzer oder Gewicht', b: 3, h: 3, fest: 160, o: { einheit: '', ziel: '' }, felder: [{ k: 'einheit', l: 'Einheit', p: 'Nutzer, €, kg' }, { k: 'ziel', l: 'Ziel', t: 'zahl' }], demo: () => ({ o: { titel: 'Gespräche', ziel: 20 }, d: { l: [{ d: A.plus(A.heute(), -21), w: 4 }, { d: A.plus(A.heute(), -14), w: 7 }, { d: A.plus(A.heute(), -7), w: 12 }] } }),
  zeichne(w, c) {
    const l = w.d.l || [], z = l[l.length - 1], v = l[l.length - 2], los = () => A.frage({ titel: 'Neuer Wert', werte: { d: A.heute(), w: z ? z.w : '' }, felder: [{ k: 'w', l: 'Wert', t: 'zahl' }, { k: 'd', l: 'Tag', t: 'datum' }], ok: (n) => c.tu('Neuer Wert', () => { w.d.l = l.filter((x) => x.d !== n.d).concat([{ d: n.d, w: A.zahl(n.w) }]).sort((a, b) => a.d.localeCompare(b.d)); }), weg: z ? () => c.tu('Wert entfernt', () => l.pop()) : null, wegT: 'Letzten Wert entfernen' });
    return { r: plus(los, 'Neuer Wert'), el: !z ? A.leer('Noch kein Wert.', 'Eintragen', los) : h('div.kz', h('div', h('b.big', A.nz(z.w)), h('span', w.o.einheit || ''), v ? h('small', (z.w >= v.w ? '+' : '−') + A.nz(Math.abs(z.w - v.w)) + ' seit ' + A.dat(v.d, true)) : ''), kurve(l.slice(-24).map((x) => x.w)), w.o.ziel ? h('div.balken', { title: 'Ziel ' + A.nz(+w.o.ziel) }, h('u', { style: { width: Math.max(0, Math.min(100, z.w / w.o.ziel * 100)) + '%' } })) : '', w.o.ziel ? h('small', 'Ziel ' + A.nz(+w.o.ziel)) : '') };
  }
});

A.def('fortschritt', {
  name: 'Fortschritt', g: 'zahlen', icon: 'gauge', info: 'Ring oder Balken, mit Plus und Minus', b: 3, h: 3, mb: 3, fest: 170, o: { ziel: 10, einheit: '', schritt: 1, form: 'ring' }, felder: [{ k: 'ziel', l: 'Ziel', t: 'zahl' }, { k: 'einheit', l: 'Einheit', p: 'Kapitel, Seiten' }, { k: 'schritt', l: 'Schritt', t: 'zahl' }, { k: 'form', l: 'Form', t: 'seg', w: [['ring', 'Ring'], ['balken', 'Balken']] }], demo: () => ({ o: { titel: 'Kapitel', ziel: 9, einheit: 'Kapitel' }, d: { w: 2 } }),
  zeichne(w, c) {
    const v = +w.d.w || 0, z = +w.o.ziel || 1, s = +w.o.schritt || 1, k = (n) => h('button.pill.ic', { type: 'button', 'aria-label': n < 0 ? 'Weniger' : 'Mehr', 'data-fk': 'n' + n, onclick: () => c.tu('Fortschritt', () => { w.d.w = Math.max(0, Math.round((v + n * s) * 100) / 100); }) }, ic(n < 0 ? 'minus' : 'plus'));
    if (w.o.form === 'balken') return h('div.fbalken', h('p', h('b.big', A.nz(v)), h('span', 'von ' + A.nz(z) + ' ' + (w.o.einheit || ''))), h('div.balken', h('u', { style: { width: Math.min(100, v / z * 100) + '%' } })), h('div.reihe', k(-1), k(1)));
    return h('div.mitte.quer', k(-1), A.ring(v / z, 8, [h('b.big', A.nz(v)), h('span', 'von ' + A.nz(z))]), k(1));
  }
});

A.def('zaehler', {
  name: 'Zähler', g: 'zahlen', icon: 'hash', info: 'Tippen zählt, auf Wunsch jeden Tag von vorn', b: 2, h: 3, fest: 170, o: { neu: 'tag', ziel: '' }, felder: [{ k: 'neu', l: 'Von vorn', t: 'seg', w: [['nie', 'nie'], ['tag', 'täglich'], ['woche', 'wöchentlich']] }, { k: 'ziel', l: 'Ziel', t: 'zahl' }], demo: () => ({ o: { titel: 'Kaffee' }, d: { w: 2, am: A.heute() } }),
  zeichne(w, c) {
    const per = w.o.neu === 'woche' ? A.montag(A.heute()) : w.o.neu === 'nie' ? 'immer' : A.heute(), v = w.d.am === per || w.o.neu === 'nie' ? +w.d.w || 0 : 0, setz = (n) => c.tu('Zähler', () => { if (w.d.am && w.d.am !== per) w.d.alt = [w.d.w || 0].concat(w.d.alt || []).slice(0, 30); w.d.am = per; w.d.w = Math.max(0, n); });
    return { r: v ? h('button.ik', { type: 'button', 'aria-label': 'Eins weniger', onclick: () => setz(v - 1) }, ic('minus')) : '', el: h('button.zaehl', { type: 'button', 'aria-label': 'Eins mehr, jetzt ' + v, 'data-fk': 'z', onclick: () => setz(v + 1) }, h('b.big', String(v)), h('small', w.o.ziel ? 'von ' + A.nz(+w.o.ziel) : { tag: 'heute', woche: 'diese Woche', nie: 'insgesamt' }[w.o.neu || 'tag'])) };
  }
});

A.def('waehrung', {
  name: 'Euro und Yuan', g: 'zahlen', icon: 'banknote', info: 'Beide Richtungen, mit dem Betrag auf Chinesisch', b: 4, h: 3, mb: 3, o: { kurs: '', a: '€', b: '¥', zh: true }, felder: [{ k: 'kurs', l: 'Eigener Kurs', t: 'zahl', i: 'Leer heißt: Für Euro und Yuan gilt der Kurs der EZB, er kommt werktags von selbst.' }, { k: 'a', l: 'Von' }, { k: 'b', l: 'Nach' }, { k: 'zh', l: 'Auf Chinesisch zeigen', t: 'schalter' }],
  zeichne(w) {
    const ezb = !+w.o.kurs && w.o.a === '€' && /^[¥元]$/.test(w.o.b) ? A.ezbKurs() : null, K = ezb ? ezb.k : +w.o.kurs || 1, a = h('input.ein.zg', { inputmode: 'decimal', 'aria-label': w.o.a, 'data-fk': 'a' }), b = h('input.ein.zg', { inputmode: 'decimal', 'aria-label': w.o.b, 'data-fk': 'b' }), zh = h('p.zhz'), st = (x) => A.nz(Math.round(x * 100) / 100);
    let yu = 0; const sag = () => { if (!w.o.zh) return; const x = A.zh(yu); zh.replaceChildren(...(x.c ? [h('span.cn', { lang: 'zh' }, x.c + '块'), h('small', x.p + ' kuài'), A.kannReden() ? h('button.ik', { type: 'button', 'aria-label': 'Anhören', onclick: () => A.sprich(x.c + '块') }, ic('volume-2')) : ''] : [h('small', '')])); };
    const setA = (v) => { yu = v * K; b.value = st(yu); sag(); };
    a.value = st(w.d.v == null ? 25 : w.d.v); setA(A.zahl(a.value));
    a.addEventListener('input', () => { setA(A.zahl(a.value)); A.leise(w.id, () => { w.d.v = A.zahl(a.value); }); });
    b.addEventListener('input', () => { yu = A.zahl(b.value); a.value = st(yu / K); sag(); A.leise(w.id, () => { w.d.v = yu / K; }); });
    if (ezb) A.holeKurs();
    return { r: '1 ' + w.o.a + ' = ' + A.nz(K, 4) + ' ' + w.o.b + (ezb ? ', ' + A.dat(ezb.d, true) : ''), el: h('div.wae', h('div.wae2', h('label', h('span', w.o.a), a), ic('repeat'), h('label', h('span', w.o.b), b)), zh) };
  }
});

const postenFrage = (w, c, i, felder, vor) => { const l = w.d.l || []; A.frage({ titel: i == null ? 'Neuer Posten' : 'Posten', werte: i == null ? vor || {} : l[i], felder: felder, pflicht: 't', ok: (n) => c.tu('Posten', () => { w.d.l = l; if (i == null) l.push(n); else l[i] = n; }), weg: i == null ? null : () => c.tu('Posten entfernt', () => l.splice(i, 1)) }); };
A.def('budget', {
  name: 'Budget', g: 'zahlen', icon: 'wallet', info: 'Einnahmen und Ausgaben, geplant und echt', b: 6, h: 4, mb: 3, mh: 3, o: { zeichen: '€' }, felder: [{ k: 'zeichen', l: 'Währung' }], demo: () => ({ d: { l: [{ t: 'Tickets', art: 'ein', plan: 4000 }, { t: 'Partner', art: 'ein', plan: 6000, ist: 2500 }, { t: 'Essen', art: 'aus', plan: 4500 }, { t: 'Technik', art: 'aus', plan: 1500, ist: 1420 }] } }),
  zeichne(w, c) {
    const l = w.d.l || [], F = [{ k: 't', l: 'Was', breit: true }, { k: 'art', l: 'Art', t: 'seg', w: [['aus', 'Ausgabe'], ['ein', 'Einnahme']] }, { k: 'plan', l: 'Geplant', t: 'zahl' }, { k: 'ist', l: 'Echt', t: 'zahl', i: 'leer, solange es offen ist' }], wert = (e) => (e.ist !== '' && e.ist != null ? +e.ist : +e.plan || 0), sum = (a) => l.filter((e) => (e.art || 'aus') === a).reduce((s, e) => s + wert(e), 0), ein = sum('ein'), aus = sum('aus'), z = w.o.zeichen || '€';
    return { r: h('span.reihe', w.d.bsp ? 'Beispielzahlen' : '', plus(() => postenFrage(w, c, null, F, { art: 'aus' }), 'Posten')), el: !l.length ? A.leer('Noch keine Posten.', 'Posten', () => postenFrage(w, c, null, F, { art: 'aus' })) : h('div.bud', h('p', h('b.big' + (ein - aus < 0 ? '.rot' : ''), A.geld(Math.abs(ein - aus), z)), h('span', ein - aus < 0 ? 'fehlen' : 'bleiben')), h('div.balken.zwei', h('u', { style: { width: Math.min(100, aus / Math.max(ein, aus, 1) * 100) + '%' } })), h('div.rolle', ['ein', 'aus'].map((a) => l.map((e, i) => ((e.art || 'aus') === a ? A.zeile({ class: 'po', onclick: () => postenFrage(w, c, i, F) }, h('b', e.t), h('small', e.ist !== '' && e.ist != null ? 'geplant ' + A.geld(+e.plan || 0, z) : 'geplant'), h('span', (a === 'ein' ? '+' : '−') + A.geld(wert(e), z))) : ''))))) };
  }
});

A.def('ausgaben', {
  name: 'Ausgaben', g: 'zahlen', icon: 'receipt', info: '„12,50 Essen“ tippen, der Monat rechnet mit', b: 4, h: 4, mb: 3, mh: 3, o: { zeichen: '€', budget: 800 }, felder: [{ k: 'zeichen', l: 'Währung' }, { k: 'budget', l: 'Budget im Monat', t: 'zahl' }], demo: () => ({ d: { l: [{ d: A.heute(), b: 12.5, k: 'Essen' }, { d: A.heute(), b: 49, k: 'Transport' }, { d: A.heute(), b: 86, k: 'Essen' }] } }),
  zeichne(w, c) {
    const l = w.d.l || [], m = A.heute().slice(0, 7), M = l.filter((e) => e.d.startsWith(m)), s = M.reduce((a, e) => a + e.b, 0), z = w.o.zeichen || '€', b = +w.o.budget || 0, tage = new Date(+m.slice(0, 4), +m.slice(5), 0).getDate() - new Date().getDate() + 1, K = {};
    M.forEach((e) => { K[e.k] = (K[e.k] || 0) + e.b; });
    return { r: b ? A.geld(Math.round((b - s) / tage), z) + ' am Tag übrig' : '', el: h('div.bud', h('p', h('b.big' + (b && s > b ? '.rot' : ''), A.geld(Math.round(s * 100) / 100, z)), h('span', b ? 'von ' + A.geld(b, z) : 'diesen Monat')), b ? h('div.balken', h('u', { style: { width: Math.min(100, s / b * 100) + '%' } })) : '', h('div.rolle', Object.entries(K).sort((x, y) => y[1] - x[1]).map((x) => A.zeile({ class: 'po', onclick: () => A.blatt({ titel: x[0], klasse: 'klein', inhalt: h('div', M.filter((e) => e.k === x[0]).map((e) => h('div.zr', h('span.tdt', h('b', A.geld(e.b, z)), h('small', A.dat(e.d))), h('button.ik', { type: 'button', 'aria-label': 'Entfernen', onclick: (ev) => { ev.target.closest('dialog').close(); c.tu('Ausgabe entfernt', () => l.splice(l.indexOf(e), 1)); } }, ic('x'))))) }) }, h('b', x[0]), h('span', A.geld(Math.round(x[1] * 100) / 100, z)))), A.neuZeile('12,50 Essen', (v) => { const n = A.zahl((/[\d.,]+/.exec(v) || [''])[0]); if (!n) { A.sag('Bitte mit einem Betrag beginnen.'); return; } c.tu('Ausgabe', () => { w.d.l = l; l.push({ d: A.heute(), b: n, k: v.replace(/[\d.,]+\s*[€¥$]?/, '').trim() || 'Sonstiges' }); }); }))) };
  }
});

A.def('noten', {
  name: 'Notenrechner', g: 'zahlen', icon: 'graduation-cap', info: 'Welchen Schnitt du ab jetzt für dein Ziel brauchst', b: 4, h: 4, mb: 3, mh: 3, o: { ziel: 1.7 }, felder: [{ k: 'ziel', l: 'Zielschnitt', t: 'zahl' }], demo: () => ({ d: { l: [{ t: 'Term 1', e: 20, n: 2.1 }, { t: 'Term 2', e: 20, n: 1.8 }, { t: 'Rest', e: 30, n: '' }] } }),
  zeichne(w, c) {
    const l = w.d.l || [], F = [{ k: 't', l: 'Kurs', breit: true }, { k: 'e', l: 'ECTS', t: 'zahl' }, { k: 'n', l: 'Note', t: 'zahl', i: 'leer, solange sie offen ist' }], da = l.filter((x) => x.n !== '' && x.n != null), auf = l.filter((x) => x.n === '' || x.n == null), S = (a, f) => a.reduce((s, x) => s + f(x), 0), eD = S(da, (x) => +x.e || 0), eO = S(auf, (x) => +x.e || 0), sch = eD ? S(da, (x) => x.n * x.e) / eD : 0, ziel = A.zahl(w.o.ziel), br = eO ? (ziel * (eD + eO) - sch * eD) / eO : 0;
    return { r: h('span.reihe', w.d.bsp ? 'Beispielnoten' : '', plus(() => postenFrage(w, c, null, F, { e: 5 }), 'Kurs')), el: !l.length ? A.leer('Noch keine Kurse.', 'Kurs', () => postenFrage(w, c, null, F, { e: 5 })) : h('div.bud', h('p', h('b.big', A.nz(sch, 1)), h('span', eO ? (br < 1 ? 'bisher, ' + A.nz(ziel, 1) + ' ist nicht mehr drin' : br > 4 ? 'bisher, ' + A.nz(ziel, 1) + ' ist sicher' : 'bisher, für ' + A.nz(ziel, 1) + ' brauchst du ab jetzt ' + A.nz(br, 1)) : 'Endschnitt')), h('div.rolle', l.map((x, i) => A.zeile({ class: 'po', onclick: () => postenFrage(w, c, i, F) }, h('b', x.t), h('small', A.nz(+x.e || 0) + ' ECTS'), h('span', x.n === '' || x.n == null ? 'offen' : A.nz(+x.n, 1)))))) };
  }
});

A.def('diagramm', {
  name: 'Diagramm', g: 'zahlen', icon: 'chart-line', info: 'Eigene Werte als Linie oder Balken', b: 5, h: 4, mb: 3, mh: 3, fest: 230, o: { form: 'balken', einheit: '' }, felder: [{ k: 'form', l: 'Form', t: 'seg', w: [['balken', 'Balken'], ['linie', 'Linie']] }, { k: 'einheit', l: 'Einheit' }, { k: 'werte', l: 'Werte', t: 'liste', neu: 'Wert', felder: [{ k: 'x', l: 'Name' }, { k: 'y', l: 'Wert', t: 'zahl' }] }], demo: () => ({ o: { titel: 'Gespräche je Woche', werte: [['KW 48', 3], ['KW 49', 5], ['KW 50', 4], ['KW 51', 8]].map((x) => ({ x: x[0], y: x[1] })) } }),
  zeichne(w) {
    const l = (w.o.werte || []).filter((x) => x.y !== ''); if (!l.length) return A.leer('Noch keine Werte.', 'Eintragen', () => A.oeffneEinst(w.id));
    const m = Math.max(...l.map((x) => +x.y || 0), 1), Y = (v) => 100 - (v / m) * 88;
    if (w.o.form === 'linie') return h('div.dia', h('div.dial', A.svg('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, A.svg('polyline', { points: l.map((x, i) => (l.length > 1 ? (i + 0.5) / l.length * 100 : 50).toFixed(1) + ',' + Y(+x.y || 0).toFixed(1)).join(' ') })), l.map((x, i) => h('span', { style: { left: (i + 0.5) / l.length * 100 + '%', top: Y(+x.y || 0) + '%' } }, h('b', A.nz(+x.y || 0))))), h('div.diax', l.map((x) => h('small', x.x))));
    return h('div.dia', h('div.diab', l.map((x) => h('div', h('b', A.nz(+x.y || 0)), h('u', { style: { height: (+x.y || 0) / m * 82 + '%' } })))), h('div.diax', l.map((x) => h('small', x.x))));
  }
});

A.def('tempo', {
  name: 'Schreibtempo', g: 'zahlen', icon: 'pen-line', info: 'Wie viele Wörter je Schreibtag bis zur Abgabe', b: 4, h: 3, mb: 3, o: { ziel: 15750, frist: '', tage: 3 }, felder: [{ k: 'ziel', l: 'Wörter insgesamt', t: 'zahl', i: '45 Seiten sind etwa 15.750 Wörter.' }, { k: 'frist', l: 'Bis', t: 'datum' }, { k: 'tage', l: 'Schreibtage pro Woche', t: 'wahl', w: [[1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5'], [6, '6']] }], demo: () => ({ o: { frist: A.plus(A.heute(), 160) }, d: { w: 1200 } }),
  zeichne(w, c) {
    if (!w.o.frist) return h('div.mitte', A.leer('Abgabe fehlt noch.', 'Eintragen', () => A.oeffneEinst(w.id)));
    const z = +w.o.ziel || 1, v = +w.d.w || 0, n = Math.max(1, Math.floor(Math.max(0, A.diff(w.o.frist)) / 7 * (+w.o.tage || 3))), t = Math.max(0, Math.ceil((z - v) / n / 10) * 10);
    return { r: 'bis ' + A.dat(w.o.frist), el: h('div.bud', h('p', h('b.big', A.nz(t)), h('span', 'Wörter je Schreibtag')), h('div.balken', h('u', { style: { width: Math.min(100, v / z * 100) + '%' } })), h('label.inline', 'Geschrieben', h('input.ein', { inputmode: 'numeric', value: A.nz(v), 'data-fk': 'w', onchange: (e) => c.tu('Wörter', () => { w.d.w = A.zahl(e.target.value); }) }), h('span.s', 'von ' + A.nz(z)))) };
  }
});

/* ---------- Eigenes Widget: Teile zusammenstecken ---------- */

const ART = (l) => (e) => l.includes(e.art);
A.def('eigen', {
  name: 'Eigenes Widget', g: 'bau', icon: 'puzzle', info: 'Aus Zahlen, Reglern, Formeln, Listen und Knöpfen selbst gebaut', b: 4, h: 4, mb: 2, o: { teile: [] },
  mitziehen(w, karte) { const V = w.d.v || {}; w.d.v = {}; karte.forEach((k, i) => { if (V[k] !== undefined) w.d.v[i] = V[k]; }); },
  felder: [{ k: 'teile', l: 'Teile', t: 'liste', neu: 'Teil', i: 'Formeln rechnen mit den Namen der Teile, etwa „menge * preis - 25%“.', felder: [
    { k: 'art', l: 'Art', t: 'wahl', neu: true, v: 'zahl', w: [['zahl', 'Zahl'], ['regler', 'Regler'], ['zaehler', 'Zähler'], ['formel', 'Ergebnis (Formel)'], ['balken', 'Balken (Formel)'], ['haken', 'Haken'], ['wahl', 'Auswahl'], ['text', 'Textfeld'], ['notiz', 'Notiz'], ['liste', 'Liste zum Abhaken'], ['satz', 'Fester Text'], ['link', 'Link-Knopf']] },
    { k: 'n', l: 'Name' }, { k: 'f', l: 'Formel', p: 'menge * preis', wenn: ART(['formel', 'balken']) }, { k: 'e', l: 'Einheit', wenn: ART(['zahl', 'regler', 'formel', 'zaehler']) }, { k: 'ziel', l: 'Ziel', t: 'zahl', wenn: ART(['balken']) }, { k: 'von', l: 'Von', t: 'zahl', wenn: ART(['regler']) }, { k: 'bis', l: 'Bis', t: 'zahl', wenn: ART(['regler']) }, { k: 'o', l: 'Möglichkeiten, mit Komma', wenn: ART(['wahl']) }, { k: 'u', l: 'Adresse', t: 'link', wenn: ART(['link']) }] }],
  demo: () => ({ o: { titel: 'Stände', teile: [{ art: 'regler', n: 'Stände', von: 0, bis: 20 }, { art: 'zahl', n: 'Preis', e: '€' }, { art: 'formel', n: 'Einnahmen', f: 'stände * preis', e: '€' }] }, d: { v: { 0: 10, 1: 500 } } }),
  zeichne(w, c) {
    const T = (w.o.teile || []).filter((t) => t && t.art), V = w.d.v || {}, raus = [];
    if (!T.length) return h('div.mitte', A.leer('Noch leer. Steck dir dein Widget zusammen.', 'Teile hinzufügen', () => A.oeffneEinst(w.id)));
    const zahlVon = (t, i) => (t.art === 'haken' ? (V[i] ? 1 : 0) : t.art === 'liste' ? (V[i] || []).filter((x) => x.ok).length : A.zahl(V[i] != null ? V[i] : t.art === 'regler' ? t.von || 0 : 0));
    const rechne = () => { const W = {}; T.forEach((t, i) => { const k = A.name2(t.n); if (t.art === 'formel' || t.art === 'balken') { const r = A.rechne(String(t.f || '').toLowerCase(), W); W[k] = r == null ? 0 : r; } else W[k] = zahlVon(t, i); }); raus.forEach((f) => f(W)); };
    const merk = (i, v) => { A.leise(w.id + i, () => { w.d.v = w.d.v || V; V[i] = v; w.d.v[i] = v; }); rechne(); }, eh = (t) => (t.e ? ' ' + t.e : ''), zeig = (n, t) => (/^[€$¥£]$/.test(t.e || '') ? A.geld(Math.round(n * 100) / 100, t.e) : A.nz(n) + eh(t));
    const el = h('div.eigen.rolle', T.map((t, i) => {
      const k = 'x' + i, name = t.n || '';
      if (t.art === 'zahl') return h('label.et', h('span', name), h('input.ein', { inputmode: 'decimal', value: V[i] == null ? '' : A.nz(A.zahl(V[i])), 'data-fk': k, oninput: (e) => merk(i, A.zahl(e.target.value)) }), h('i', t.e || ''));
      if (t.art === 'regler') { const a = h('b', ''); const e = h('label.et.breit', h('span', name, a), h('input', { type: 'range', min: +t.von || 0, max: t.bis === '' || t.bis == null ? 10 : +t.bis, step: 1, value: V[i] == null ? +t.von || 0 : V[i], 'data-fk': k, oninput: (x) => { a.textContent = A.nz(+x.target.value) + eh(t); merk(i, +x.target.value); } })); a.textContent = A.nz(zahlVon(t, i)) + eh(t); return e; }
      if (t.art === 'zaehler') { const a = h('b', A.nz(zahlVon(t, i)) + eh(t)), s = (n) => h('button.ik', { type: 'button', 'aria-label': name + (n < 0 ? ' weniger' : ' mehr'), onclick: () => { merk(i, zahlVon(t, i) + n); a.textContent = A.nz(zahlVon(t, i)) + eh(t); } }, ic(n < 0 ? 'minus' : 'plus')); return h('div.et', h('span', name), s(-1), a, s(1)); }
      if (t.art === 'formel') { const a = h('b.erg', ''); raus.push((W) => { const r = A.rechne(String(t.f || '').toLowerCase(), W); a.textContent = r == null ? 'Formel prüfen' : zeig(r, t); }); return h('div.et.ergz', h('span', name), a); }
      if (t.art === 'balken') { const u = h('u'), a = h('b', ''); raus.push((W) => { const r = A.rechne(String(t.f || '').toLowerCase(), W) || 0; u.style.width = Math.max(0, Math.min(100, r / (+t.ziel || 1) * 100)) + '%'; a.textContent = A.nz(r) + ' von ' + A.nz(+t.ziel || 0); }); return h('div.et.breit', h('span', name, a), h('div.balken', u)); }
      if (t.art === 'haken') return h('label.et', h('span', name), h('input.kipp', { type: 'checkbox', role: 'switch', checked: !!V[i], 'data-fk': k, onchange: (e) => merk(i, e.target.checked) }));
      if (t.art === 'wahl') { const O = String(t.o || '').split(',').map((x) => x.trim()).filter(Boolean); return h('div.et.breit', h('span', name), h('div.opts', O.map((o) => h('button.mini' + (V[i] === o ? '.an' : ''), { type: 'button', 'aria-pressed': String(V[i] === o), onclick: () => { c.tu(name || 'Auswahl', () => { w.d.v = Object.assign({}, V); w.d.v[i] = V[i] === o ? '' : o; }); } }, o)))); }
      if (t.art === 'text') return h('label.et.breit', h('span', name), h('input.ein', { value: V[i] || '', 'data-fk': k, oninput: (e) => merk(i, e.target.value) }));
      if (t.art === 'notiz') return h('label.et.breit', h('span', name), h('textarea.ein.lang', { rows: 3, value: V[i] || '', 'data-fk': k, oninput: (e) => merk(i, e.target.value) }));
      if (t.art === 'liste') { const l = Array.isArray(V[i]) ? V[i] : []; const setz = (n) => c.tu(name || 'Liste', () => { w.d.v = Object.assign({}, V); w.d.v[i] = n; }); return h('div.et.breit', h('span', name), h('div', l.map((e, j) => h('div.td.s1' + (e.ok ? '.ok' : ''), h('input', { type: 'checkbox', checked: !!e.ok, 'aria-label': e.t, onchange: () => setz(l.map((x, m) => (m === j ? { t: x.t, ok: x.ok ? 0 : 1 } : x))) }), h('span.tdt', h('b', e.t)), h('button.ik', { type: 'button', 'aria-label': 'Entfernen', onclick: () => setz(l.filter((_, m) => m !== j)) }, ic('x')))), A.neuZeile('Eintrag', (v) => setz(l.concat([{ t: v }])), 'l' + i))); }
      if (t.art === 'link') return A.linkOk(t.u) ? h('a.pill', { href: t.u, target: '_blank', rel: 'noopener noreferrer' }, name || t.u, ic('external-link')) : h('p.s', (name || 'Link') + ': Adresse fehlt noch');
      return h('p.et-satz', name);
    }));
    rechne(); return el;
  }
});
