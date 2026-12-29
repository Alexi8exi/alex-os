/* Alex OS: das Whiteboard. Zettel, Text, Rahmen, Pfeile und Stift auf einer endlosen Fläche.
   Jedes Whiteboard ist ein eigenes Dokument (x_tafel_…): {n: Name, s: Seite, e: [Stücke]}.
   Stücke: z Zettel, t Text, r Rahmen, o Kreis, l Pfeil (von/zu oder p1/p2), s Strich. Farbe heißt Projekt. */
'use strict';

const ZB = 190, ZH = 104, ZL = 16; // Breite, Mindesthöhe und Abstand eines Zettels
const TVOLL = 235000; // ein Dokument fasst höchstens 256 KB
const TEXTG = [17, 26, 44];

const tk = (id) => 'tafel_' + id;
const tafelSicher = (z, id, n, s) => z.x[tk(id)] || (z.x[tk(id)] = Object.assign({ n: n || 'Braindump', e: [] }, s && s !== 'home' ? { s: s } : {}));
const tPasst = (id, mehr, still) => { const t = A.z.x[tk(id)]; if (t && new Blob([JSON.stringify(t), mehr || '']).size > TVOLL) { if (!still) A.sag('Dieses Whiteboard ist voll. Leg ein zweites an.'); return false; } return true; };
A.tafeln = () => Object.keys(A.z.x).filter((k) => k.startsWith('tafel_') && A.z.x[k] && A.z.x[k].e).map((k) => ({ id: k.slice(6), n: A.z.x[k].n, e: A.z.x[k].e })).sort((a, b) => (b.id === 'braindump') - (a.id === 'braindump') || a.n.localeCompare(b.n, 'de'));

const tFarben = () => [{ f: 'home', p: '', n: 'Ohne Projekt' }].concat(A.tabs().filter((s) => s.id !== 'home').map((s) => ({ f: s.farbe, p: s.id, n: s.name })));
const fa = (e) => (e.p && A.seite(e.p) ? A.farbe(e.p) : e.f || 'home');
const faerb = (e, c) => { e.f = c.f; if (c.p) e.p = c.p; else delete e.p; };

/* ---------- Maße ---------- */

const zSchrift = (t) => { const n = String(t || '').length; return n <= 26 ? 21 : n <= 64 ? 18 : n <= 150 ? 16 : 14.5; };
// Geschätzte Höhe, solange ein Stück nicht im Bild steht (Vorschau, freie Plätze)
const zHoehe = (e) => { const f = zSchrift(e.t), je = Math.max(4, ((e.b || ZB) - 32) / (f * 0.54)); return Math.max(ZH, Math.round(String(e.t || '').split('\n').reduce((n, l) => n + Math.max(1, Math.ceil(l.length / je)), 0) * f * 1.32 + 30)); };
const tBreite = (e) => e.b || Math.min(520, Math.max(60, Math.max(...String(e.t || '').split('\n').map((l) => l.length)) * TEXTG[e.g || 0] * 0.55));
const punkte = (e) => String(e.d || '').split(' ').map((p) => p.split(',').map(Number)).filter((p) => p.length === 2 && isFinite(p[0]) && isFinite(p[1]));
const schieb1 = (e, dx, dy) => { if (e.a === 's') e.d = punkte(e).map((q) => [+(q[0] + dx).toFixed(1), +(q[1] + dy).toFixed(1)].join()).join(' '); else if (e.a !== 'l') { e.x = Math.round(e.x + dx); e.y = Math.round(e.y + dy); } };
const huelle = (l) => { if (!l.length) return null; const x = Math.min(...l.map((k) => k.x)), y = Math.min(...l.map((k) => k.y)); return { x: x, y: y, b: Math.max(...l.map((k) => k.x + k.b)) - x, h: Math.max(...l.map((k) => k.y + k.h)) - y }; };
const tKasten = (e, el) => {
  if (e.a === 's') return huelle(punkte(e).map((q) => ({ x: q[0], y: q[1], b: 0, h: 0 }))) || { x: 0, y: 0, b: 0, h: 0 };
  if (el && el.offsetWidth) return { x: e.x, y: e.y, b: el.offsetWidth, h: el.offsetHeight };
  if (e.a === 'z') return { x: e.x, y: e.y, b: e.b || ZB, h: zHoehe(e) };
  if (e.a === 't') return { x: e.x, y: e.y, b: tBreite(e), h: String(e.t || '').split('\n').length * TEXTG[e.g || 0] * 1.25 };
  return { x: e.x, y: e.y, b: e.b, h: e.h };
};
const beruehrt = (a, b, l) => a.x < b.x + b.b + l && b.x < a.x + a.b + l && a.y < b.y + b.h + l && b.y < a.y + a.h + l;
const drinnen = (k, r) => k.x >= r.x - 2 && k.y >= r.y - 2 && k.x + k.b <= r.x + r.b + 2 && k.y + k.h <= r.y + r.h + 2;
// Nächster freier Platz ab x, y: erst nach rechts, dann in die nächste Zeile
const platzAb = (belegt, x, y, links, rechts) => {
  let zx = x, zy = y;
  for (let n = 0; n < 4000; n += 1) {
    if (zx + ZB > rechts && zx > links) { zx = links; zy += ZH + ZL; continue; }
    const hier = { x: zx, y: zy, b: ZB, h: ZH }, st = belegt.find((k) => beruehrt(hier, k, 6));
    if (!st) return [Math.round(zx), Math.round(zy)];
    zx = Math.max(zx + 24, st.x + st.b + ZL);
  }
  return [Math.round(x), Math.round(y)];
};

/* ---------- Striche und Pfeile ---------- */

const strichWeg = (p) => {
  if (!p.length) return '';
  if (p.length < 3) return 'M' + p[0].join(' ') + ' L' + (p[1] || [p[0][0] + 0.1, p[0][1]]).join(' ');
  let d = 'M' + p[0].join(' ');
  for (let i = 1; i < p.length - 1; i += 1) d += ' Q' + p[i].join(' ') + ' ' + ((p[i][0] + p[i + 1][0]) / 2).toFixed(1) + ' ' + ((p[i][1] + p[i + 1][1]) / 2).toFixed(1);
  return d + ' L' + p[p.length - 1].join(' ');
};
// Lässt Punkte weg, die fast auf der Linie zwischen ihren Nachbarn liegen
const ausduennen = (p, tol) => {
  if (p.length < 3) return p;
  const a = p[0], b = p[p.length - 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); let m = 0, k = 0;
  for (let i = 1; i < p.length - 1; i += 1) { const w = L < 0.01 ? Math.hypot(p[i][0] - a[0], p[i][1] - a[1]) : Math.abs((b[0] - a[0]) * (a[1] - p[i][1]) - (a[0] - p[i][0]) * (b[1] - a[1])) / L; if (w > m) { m = w; k = i; } }
  return m > tol ? ausduennen(p.slice(0, k + 1), tol).slice(0, -1).concat(ausduennen(p.slice(k), tol)) : [a, b];
};
// Pfeil zwischen zwei Kästen oder Punkten: dockt an der Seite an, die zum Ziel zeigt
const pfeilWeg = (a, b) => {
  const ma = [a.x + a.b / 2, a.y + a.h / 2], mb = [b.x + b.b / 2, b.y + b.h / 2], dx = mb[0] - ma[0], dy = mb[1] - ma[1];
  const quer = Math.abs(dx) - (a.b + b.b) / 2 >= Math.abs(dy) - (a.h + b.h) / 2, s = (quer ? Math.sign(dx) : Math.sign(dy)) || 1, f = (n) => n.toFixed(1);
  const p = quer ? [ma[0] + s * (a.b / 2 + (a.b ? 5 : 0)), ma[1]] : [ma[0], ma[1] + s * (a.h / 2 + (a.h ? 5 : 0))], q = quer ? [mb[0] - s * (b.b / 2 + (b.b ? 7 : 0)), mb[1]] : [mb[0], mb[1] - s * (b.h / 2 + (b.h ? 7 : 0))];
  const w = Math.max(18, Math.min(120, Math.abs(quer ? q[0] - p[0] : q[1] - p[1]) / 2)) * s, k = (x, y) => f(x) + ' ' + f(y);
  return 'M' + k(...p) + ' C' + (quer ? k(p[0] + w, p[1]) + ' ' + k(q[0] - w, q[1]) : k(p[0], p[1] + w) + ' ' + k(q[0], q[1] - w)) + ' ' + k(...q)
    + (quer ? ' M' + k(q[0] - 10 * s, q[1] - 7) + ' L' + k(...q) + ' L' + k(q[0] - 10 * s, q[1] + 7) : ' M' + k(q[0] - 7, q[1] - 10 * s) + ' L' + k(...q) + ' L' + k(q[0] + 7, q[1] - 10 * s));
};
const pfeilEnden = (e, kasten) => { const an = (id, p) => (id && kasten(id)) || (p ? { x: p[0], y: p[1], b: 0, h: 0 } : null), a = an(e.von, e.p1), b = an(e.zu, e.p2); return a && b ? [a, b] : null; };

/* ---------- Kleines Bild für das Widget ---------- */

A.tafelBild = (liste) => {
  const k = new Map(liste.filter((e) => e.a !== 'l').map((e) => [e.id, tKasten(e)])), H = huelle([...k.values()]), r = 22; if (!H) return null;
  const s = A.svg('svg', { viewBox: [H.x - r, H.y - r, H.b + 2 * r, H.h + 2 * r].map(Math.round).join(' '), 'aria-hidden': 'true', class: 'tbild' });
  const kl = (e) => 'l-' + fa(e) + ' p-' + fa(e), fremd = (e, q, art, stil) => { const f = A.svg('foreignObject', { x: q.x, y: q.y, width: Math.max(1, q.b), height: Math.max(1, q.h) }); f.append(h('div', { class: art + ' ' + kl(e), style: stil }, e.t || '')); return f; };
  const bild = {
    r: (e, q) => A.svg('g', { class: kl(e) }, A.svg('rect', { x: q.x, y: q.y, width: q.b, height: q.h, rx: 24, class: 'tr' }), e.t ? A.svg('text', { x: q.x + 20, y: q.y + 38, class: 'trt' }, e.t) : null),
    o: (e, q) => A.svg('ellipse', { cx: q.x + q.b / 2, cy: q.y + q.h / 2, rx: q.b / 2, ry: q.h / 2, class: 'tr ' + kl(e) }),
    z: (e, q) => fremd(e, q, 'tz', { fontSize: zSchrift(e.t) + 'px', minHeight: q.h + 'px' }), t: (e, q) => fremd(e, Object.assign({}, q, { b: q.b + 30 }), 'tt', { fontSize: TEXTG[e.g || 0] + 'px' }),
    s: (e) => A.svg('path', { d: strichWeg(punkte(e)), class: 'ts ' + kl(e) + (e.m ? ' m' : ''), 'stroke-width': e.w || 3 }), l: (e) => { const p = pfeilEnden(e, (id) => k.get(id)); return p && A.svg('path', { d: pfeilWeg(...p), class: 'tl ' + kl(e) }); }
  };
  ['r', 'o', 'l', 'z', 't', 's'].forEach((a) => liste.filter((e) => e.a === a).forEach((e) => { const el = bild[a](e, k.get(e.id)); if (el) s.append(el); }));
  return s;
};

/* ---------- Gedanken ablegen, auch ohne das Whiteboard zu öffnen ---------- */

// „Tisch für Prototypen #messe“ bekommt Projekt und Farbe
const gedanke = (text, vor) => {
  let p = '';
  const t = text.replace(/(^|\s)#([\wäöüß-]+)/gi, (ganz, v, n) => { const s = Object.values(A.z.seiten).find((x) => x.status !== 'archiv' && (A.name2(x.name).startsWith(A.name2(n)) || x.id === n.toLowerCase())); if (!s) return ganz; p = s.id; return v; }).replace(/[ \t]+/g, ' ').trim();
  const e = { a: 'z', t: t }; faerb(e, p ? { f: A.farbe(p), p: p } : { f: fa(vor), p: vor.p }); return e;
};
// l: Texte oder {t: Text, p: Projekt}, bei Gedanken auch id und am (wann). Ist selbst kein Schritt, damit es sich mit anderem verbinden lässt.
A.zettelRein = (z, id, name, l, seite, still) => {
  if (!l.length || !tPasst(id, JSON.stringify(l), still)) return false;
  const t = tafelSicher(z, id, name, seite), vor = t.s && A.seite(t.s) ? { f: A.farbe(t.s), p: t.s } : { f: 'home' };
  l.forEach((x) => { const k = t.e.filter((e) => e.a !== 'l').map((e) => tKasten(e)), H = huelle(k) || { x: 0, y: 0, b: 0, h: 0 }, [px, py] = platzAb(k, H.x, H.y, H.x, H.x + Math.max(H.b, 4 * (ZB + ZL)) + 2); t.e.push(Object.assign({ id: x.id || A.neu(), x: px, y: py }, x.am ? { am: x.am } : {}, gedanke(x.t || x, x.p && A.seite(x.p) && x.p !== 'home' ? { f: A.farbe(x.p), p: x.p } : vor))); });
  return true;
};
A.tafelZettel = (id, name, texte, seite) => {
  const l = texte.map((t) => t.trim()).filter(Boolean); if (!l.length || !tPasst(id, l.join())) return;
  A.tu(l.length === 1 ? 'Gedanke notiert' : l.length + ' Gedanken notiert', (z) => A.zettelRein(z, id, name, l, seite), { sag: l.length === 1 ? 'Liegt auf dem Whiteboard' : l.length + ' Zettel liegen auf dem Whiteboard' });
};

/* ---------- Das offene Whiteboard ---------- */

let T = null;
const sichten = {}; // Ausschnitt je Whiteboard, solange die App offen ist
A.tafelMale = () => { if (T) T.male(); };
A.tafelOffen = () => (T ? T.id : null);
const TWERK = [['v', 'mouse-pointer-2', 'Auswählen', 'V'], ['z', 'sticky-note', 'Zettel', 'Z'], ['t', 'type', 'Text', 'T'], ['r', 'square', 'Rahmen', 'R'], ['o', 'circle', 'Kreis', 'K'], ['l', 'move-up-right', 'Pfeil', 'L'], ['p', 'pencil', 'Stift', 'P'], ['m', 'highlighter', 'Marker', 'M'], ['x', 'eraser', 'Radierer für Striche und Pfeile', 'X']];
const TWORT = { z: 'Zettel', t: 'Text', r: 'Rahmen', o: 'Kreis' };

A.tafel = (id, o) => {
  if (T) return;
  id = id || 'braindump'; o = o || {}; A.schliesse();

  const leer = { n: o.name || 'Braindump', e: [] }, B = () => A.z.x[tk(id)] || leer, hol = (i) => B().e.find((e) => e.id === i), grob = matchMedia('(pointer: coarse)').matches, heim = B().s || o.seite || '';
  let werkzeug = 'v', stift = A.seite(heim) && heim !== 'home' ? { f: A.farbe(heim), p: heim } : { f: 'home', p: '' }, V = sichten[id] || null; // V: Verschiebung und Zoom des Ausschnitts
  let wahl = new Set(), schreibt = null, geste = null, uhr = null, leertaste = false, tipp0 = null, gleitNr = 0;
  const finger = new Map(), el = new Map(); // el: Nummer des Stücks → Element im Bild

  /* --- Gerüst --- */
  const linien = A.svg('svg', { class: 'tlinien', 'aria-hidden': 'true' }), striche = A.svg('svg', { class: 'tlinien', 'aria-hidden': 'true' }), welt = h('div.twelt'), lasso = h('div.tlasso', { hidden: true });
  const f = h('div.tf', { tabindex: 0, role: 'application', 'aria-label': 'Whiteboard. Doppelklick legt einen Zettel an, Ziehen verschiebt den Ausschnitt.' }, welt, lasso);
  const wl = h('div.twahl.glas', { hidden: true, role: 'toolbar', 'aria-label': 'Auswahl' });
  const titel = h('button.pill.tname', { type: 'button', 'aria-haspopup': 'menu', title: 'Whiteboard wechseln, umbenennen, kopieren', onclick: (e) => tafelMenue(e.currentTarget) }), zahl = h('span.s.tzahl');
  const kn = (icon, text, tuDas, eig, wort) => h('button.pill' + (wort ? '.nurpc2' : '.ic'), Object.assign({ type: 'button', title: text, 'aria-label': wort || text, onclick: tuDas }, eig || {}), ic(icon), wort ? h('span', wort) : '');
  const kopf = h('header.tkopf', titel, zahl, h('span.sp'), kn('undo-2', 'Rückgängig (Strg Z)', () => { fertig(); A.zurueck(); }, { 'data-rueck': '1' }), kn('redo-2', 'Wiederholen (Strg Y)', () => { fertig(); A.wieder(); }, { 'data-vor': '1' }), kn('brush-cleaning', 'Legt die Zettel nach Farbe geordnet nebeneinander', () => ordnen(), null, 'Aufräumen'), kn('x', 'Schließen (Esc)', () => zu()));
  const knoepfe = new Map(TWERK.map((w) => [w[0], h('button.twz', { type: 'button', 'data-n': w[0], title: w[2] + ' (' + w[3] + ')', 'aria-label': w[2], 'aria-pressed': 'false', onclick: () => nimm(w[0]) }, ic(w[1]))]));
  const farbK = h('button.twz.tfk', { type: 'button', 'aria-haspopup': 'menu', onclick: () => farbMenue(farbK, (c) => { nimmFarbe(c); if (wahl.size) faerbeWahl(c); }, (c) => c.p === (stift.p || '') && c.f === stift.f) });
  const leiste = h('div.twerk.glas', { role: 'toolbar', 'aria-label': 'Werkzeuge' }, h('i.rand'), h('div', [...knoepfe.values()], h('hr'), farbK));
  const ein = h('input', { type: 'text', placeholder: grob ? 'Gedanke eintippen' : 'Schreib, was dir einfällt, und drück Enter', 'aria-label': 'Neuer Gedanke', autocomplete: 'off', enterkeyhint: 'send', onkeydown: (e) => { if (e.key === 'Escape' && ein.value) { e.stopPropagation(); e.preventDefault(); ein.value = ''; } }, onpaste: (e) => { const t = (e.clipboardData || { getData: () => '' }).getData('text'); if (/\n/.test(t.trim())) { e.preventDefault(); ablegen(t.split('\n')); } } });
  const uhrK = h('button.mini.tuhr', { type: 'button', title: 'Fünf Minuten nur schreiben, nichts bewerten', onclick: () => (uhr ? uhrAus(false) : uhrAn()) }, ic('timer'), h('span', '5 Min.'));
  const dump = h('form.tdump.glas', { onsubmit: (e) => { e.preventDefault(); if (ein.value.trim()) ablegen([ein.value]); ein.value = ''; ein.focus(); } }, h('i.rand'), h('div', ein, uhrK, h('button.pill.ic.go', { type: 'submit', 'aria-label': 'Zettel anlegen', title: 'Zettel anlegen (Enter)' }, ic('corner-down-left'))));
  const zoomT = h('button.tzt', { type: 'button', title: 'Auf 100 Prozent', onclick: () => zoome(1 / V.k) }), zoom = h('div.tzoom.glas', h('i.rand'), h('div', h('button.ik', { type: 'button', 'aria-label': 'Kleiner', onclick: () => zoome(0.8) }, ic('minus')), zoomT, h('button.ik', { type: 'button', 'aria-label': 'Größer', onclick: () => zoome(1.25) }, ic('plus')), h('button.ik', { type: 'button', 'aria-label': 'Alles zeigen', title: 'Alles zeigen (0)', onclick: () => alles(true) }, ic('scan'))));
  const hinweis = h('div.tleer', { hidden: true }, h('b', 'Kopf leeren'), h('p', 'Schreib unten los, jeder Gedanke wird ein Zettel. Geordnet wird später.'), h('p', (grob ? 'Doppelt tippen legt einen Zettel genau dort ab.' : 'Doppelklick legt einen Zettel genau dort ab.') + (A.tabs()[1] ? ' Mit „#' + A.tabs()[1].name.toLowerCase().split(' ')[0] + '“ bekommt er Projekt und Farbe.' : '')));
  const d = h('dialog.tafel', { 'aria-label': 'Whiteboard' }, f, hinweis, kopf, leiste, zoom, dump, wl);

  /* --- Ausschnitt --- */
  const rand = () => (innerWidth >= 760 ? { l: 104, r: 40, o: 96, u: 122 } : { l: 18, r: 18, o: 80, u: 168 });
  const ort = (x, y) => { const r = f.getBoundingClientRect(); return [(x - r.left - V.x) / V.k, (y - r.top - V.y) / V.k]; };
  const links = () => (rand().l - V.x) / V.k, rechts = () => (f.clientWidth - rand().r - V.x) / V.k;
  const schieb = () => { const ras = 28 * V.k * (V.k < 0.35 ? 4 : V.k < 0.7 ? 2 : 1), g = f.style; welt.style.transform = 'translate(' + V.x + 'px,' + V.y + 'px) scale(' + V.k + ')'; g.setProperty('--ras', ras + 'px'); g.setProperty('--tx', V.x % ras + 'px'); g.setProperty('--ty', V.y % ras + 'px'); zoomT.textContent = Math.round(V.k * 100) + ' %'; sichten[id] = V; legeWahl(); };
  const zoome = (m, x, y) => { gleitNr += 1; const r = f.getBoundingClientRect(), cx = x == null ? r.width / 2 : x - r.left, cy = y == null ? r.height / 2 : y - r.top, k = Math.max(0.15, Math.min(3, V.k * m)), q = k / V.k; V = { x: cx - (cx - V.x) * q, y: cy - (cy - V.y) * q, k: k }; schieb(); };
  const gleite = (z) => { gleitNr += 1; const nr = gleitNr, a = V, t0 = performance.now(); if (A.ruhig()) { V = z; schieb(); return; } const n = (t) => { if (nr !== gleitNr || !T) return; const p = Math.max(0, Math.min(1, (t - t0) / 260)), q = 1 - Math.pow(1 - p, 3); V = { x: a.x + (z.x - a.x) * q, y: a.y + (z.y - a.y) * q, k: a.k + (z.k - a.k) * q }; schieb(); if (p < 1) requestAnimationFrame(n); }; requestAnimationFrame(n); };
  const kasten = (i) => { const e = hol(i); return e ? tKasten(e, el.get(i)) : null; }, alleK = () => B().e.filter((e) => e.a !== 'l').map((e) => tKasten(e, el.get(e.id)));
  const alles = (sanft) => {
    const H = huelle(alleK()), R = rand(), br = f.clientWidth - R.l - R.r, ho = f.clientHeight - R.o - R.u, k = H ? Math.max(0.15, Math.min(1, br / Math.max(1, H.b), ho / Math.max(1, H.h))) : 1;
    const z = H ? { x: R.l + (br - H.b * k) / 2 - H.x * k, y: R.o + (ho - H.h * k) / 2 - H.y * k, k: k } : { x: R.l + 12, y: R.o + 12, k: 1 };
    if (sanft) gleite(z); else { V = z; schieb(); }
  };
  const insBild = (k) => { const R = rand(), x = k.x * V.k + V.x, y = k.y * V.k + V.y, r = x + k.b * V.k, u = y + k.h * V.k, dx = x < R.l ? R.l - x : r > f.clientWidth - R.r ? f.clientWidth - R.r - r : 0, dy = y < R.o ? R.o - y : u > f.clientHeight - R.u ? f.clientHeight - R.u - u : 0; if (dx || dy) gleite({ x: V.x + dx, y: V.y + dy, k: V.k }); };

  /* --- Zeichnen --- */
  const klasse = (e) => 'l-' + fa(e) + ' p-' + fa(e) + (wahl.has(e.id) ? ' an' : '');
  const zeichen = (e) => { const t = e.td && A.z.todos[e.td]; return t ? h('span.ttd', { title: (t.ok ? 'Erledigt' : 'To-do') + ' in ' + A.pname(t.p) }, ic(t.ok ? 'circle-check' : 'list-todo')) : ''; };
  const bau = (e) => {
    const an = !!schreibt && schreibt.e.id === e.id, stil = { left: e.x + 'px', top: e.y + 'px' };
    if (e.a === 'z') { stil.width = (e.b || ZB) + 'px'; stil.fontSize = zSchrift(e.t) + 'px'; } else if (e.a === 't') { stil.fontSize = TEXTG[e.g || 0] + 'px'; if (e.b) stil.width = e.b + 'px'; } else { stil.width = e.b + 'px'; stil.height = e.h + 'px'; }
    return h('div.' + { z: 'tz', t: 'tt', r: 'trr', o: 'too' }[e.a] + (an ? '.schreibt' : ''), { class: klasse(e), 'data-id': e.id, tabindex: an ? null : 0, role: 'group', 'aria-label': TWORT[e.a] + (e.t ? ': ' + e.t : ''), style: stil },
      an ? feld(e) : e.t || e.a === 'z' ? h('span.tx', e.t || '') : '', e.a === 'z' ? zeichen(e) : '', wahl.has(e.id) && wahl.size === 1 && !an ? h('i.tecke', { 'aria-hidden': 'true' }) : '');
  };
  const weg2 = (e, w, mehr, eig) => [A.svg('path', { d: w.replace(/ M.*/, ''), class: 'tgriff', 'data-id': e.id }), A.svg('path', Object.assign({ d: w, class: mehr + ' ' + klasse(e) }, eig || {}))];
  const maleLinien = () => linien.replaceChildren(...B().e.filter((e) => e.a === 'l').flatMap((e) => { const p = pfeilEnden(e, kasten); return p ? weg2(e, pfeilWeg(...p), 'tl') : []; }));
  const male = () => {
    if (!T) return;
    const l = B().e.slice(), hier = welt.contains(document.activeElement) ? document.activeElement.dataset.id : null; if (schreibt && !hol(schreibt.e.id)) l.push(schreibt.e);
    for (const i of [...wahl]) if (!l.some((e) => e.id === i)) wahl.delete(i);
    el.clear(); const st = ['r', 'o', 'z', 't'].flatMap((a) => l.filter((e) => e.a === a)).map((e) => { const x = bau(e); el.set(e.id, x); return [e.a, x]; }), flaeche = (x) => x[0] === 'r' || x[0] === 'o';
    welt.replaceChildren(...st.filter(flaeche).map((x) => x[1]), linien, ...st.filter((x) => !flaeche(x)).map((x) => x[1]), striche);
    maleLinien(); striche.replaceChildren(...l.filter((e) => e.a === 's').flatMap((e) => weg2(e, strichWeg(punkte(e)), 'ts' + (e.m ? ' m' : ''), { 'stroke-width': e.w || 3 })));
    const n = l.filter((e) => e.a === 'z').length; titel.replaceChildren(ic('sticky-notes'), h('span', B().n), ic('chevron-down')); zahl.textContent = n > 1 ? n + ' Zettel' : ''; hinweis.hidden = !!l.length;
    A.zeigeRueck(); maleWahl();
    if (schreibt) { const t = welt.querySelector('textarea'); if (t && document.activeElement !== t) { t.focus({ preventScroll: true }); t.setSelectionRange(t.value.length, t.value.length); } if (t) passe(t); }
    else if (document.activeElement === document.body) (wahl.has(hier) ? el.get(hier) : f).focus({ preventScroll: true }); // sonst gingen Tasten ins Leere
  };
  const tu = (was, g, opt) => { A.tu(was, (z) => g(tafelSicher(z, id, B().n, heim), z), Object.assign({ male: false }, opt)); male(); };

  /* --- Auswahl und ihre kleine Leiste --- */
  const farbMenue = (knopf, nimmt, an) => A.menue(knopf, tFarben().map((c) => ({ el: A.perle(c.f), t: c.n, an: an(c), tu: () => nimmt(c) })));
  const nimmFarbe = (c) => { stift = { f: c.f, p: c.p || '' }; const n = (tFarben().find((x) => x.p === stift.p && x.f === stift.f) || {}).n || 'Farbe'; farbK.replaceChildren(A.perle(c.f)); farbK.title = 'Farbe: ' + n; farbK.setAttribute('aria-label', 'Farbe: ' + n); };
  const faerbeWahl = (c) => tu('Farbe geändert', (t) => t.e.forEach((e) => { if (wahl.has(e.id)) faerb(e, c); }));
  const gewaehlt = () => [...wahl].map(hol).filter(Boolean);
  const maleWahl = () => {
    const l = gewaehlt(); if (!l.length || schreibt) { wl.hidden = true; return; }
    const worte = l.filter((e) => (e.a === 'z' || e.a === 't') && e.t && !(e.td && A.z.todos[e.td])), eines = l.length === 1 ? l[0] : null, F = tFarben(), hat = (c) => l.every((e) => fa(e) === c.f && (e.p || '') === c.p);
    const kl = (icon, t, tuDas, wort) => h('button.' + (wort ? 'mini' : 'ik'), { type: 'button', title: t, 'aria-label': t, onclick: tuDas }, ic(icon), wort || '');
    wl.replaceChildren(h('i.rand'), h('div', innerWidth >= 760 && F.length <= 11 ? F.map((c) => h('button.tfarb', { type: 'button', title: c.n, 'aria-label': 'Farbe: ' + c.n, 'aria-pressed': String(hat(c)), onclick: () => faerbeWahl(c) }, A.perle(c.f))) : h('button.tfarb', { type: 'button', title: 'Farbe', 'aria-label': 'Farbe', 'aria-haspopup': 'menu', onclick: (e) => farbMenue(e.currentTarget, faerbeWahl, hat) }, A.perle(fa(l[0]))), h('hr'),
      eines && eines.a !== 'l' && eines.a !== 's' ? kl('pen-line', 'Text ändern (Enter)', () => schreib(eines)) : '', eines && eines.a === 't' ? kl('type', 'Schriftgröße', () => tu('Schriftgröße geändert', (t) => { const e = t.e.find((x) => x.id === eines.id); e.g = ((e.g || 0) + 1) % 3; delete e.b; })) : '',
      worte.length ? kl('list-todo', worte.length === 1 ? 'Als To-do anlegen' : worte.length + ' To-dos anlegen', () => zuTodo(worte.map((e) => e.id)), worte.length === 1 ? 'To-do' : worte.length + ' To-dos') : '', l.some((e) => e.a !== 'l') ? kl('copy', 'Verdoppeln (Strg D)', () => doppelt()) : '', kl('trash-2', 'Löschen (Entf)', () => weg())));
    legeWahl();
  };
  const legeWahl = () => {
    if (!wahl.size || schreibt || !wl.children.length || (geste && geste.art !== 'warte')) { wl.hidden = true; return; }
    const H = huelle(gewaehlt().map((e) => { if (e.a !== 'l') return tKasten(e, el.get(e.id)); const p = pfeilEnden(e, kasten); return p ? { x: (p[0].x + p[0].b / 2 + p[1].x + p[1].b / 2) / 2, y: (p[0].y + p[0].h / 2 + p[1].y + p[1].h / 2) / 2, b: 0, h: 0 } : null; }).filter(Boolean)); if (!H) { wl.hidden = true; return; }
    wl.hidden = false; const b = wl.offsetWidth, ho = wl.offsetHeight, R = rand(), x = (H.x + H.b / 2) * V.k + V.x - b / 2, oben = H.y * V.k + V.y - ho - 12, unten = (H.y + H.h) * V.k + V.y + 14;
    wl.style.left = Math.round(Math.max(10, Math.min(f.clientWidth - b - 10, x))) + 'px'; wl.style.top = Math.round(oben >= R.o - 22 ? Math.min(oben, f.clientHeight - R.u - ho) : Math.min(f.clientHeight - R.u - ho, Math.max(R.o - 22, unten))) + 'px';
  };
  const waehle = (l) => { wahl = new Set(l); male(); };
  const weg = () => { if (!wahl.size) return; const w = new Set(wahl), n = w.size, t0 = n === 1 ? 'Gelöscht' : n + ' Stücke gelöscht'; wahl.clear(); tu(t0, (t) => { t.e = t.e.filter((e) => !w.has(e.id) && !(e.a === 'l' && (w.has(e.von) || w.has(e.zu)))); }, { sag: t0 }); };
  const doppelt = () => { const l = gewaehlt().filter((e) => e.a !== 'l'); if (!l.length || !tPasst(id, JSON.stringify(l))) return; const neu = l.map((e) => { const k = Object.assign(A.klon(e), { id: A.neu() }); delete k.td; schieb1(k, 28, 28); return k; }); wahl = new Set(neu.map((e) => e.id)); tu('Verdoppelt', (t) => t.e.push(...neu)); };
  const zuTodo = (ids) => { const n = ids.length; tu(n === 1 ? 'To-do angelegt' : n + ' To-dos angelegt', (t) => ids.forEach((i) => { const e = t.e.find((x) => x.id === i), s = e.p && A.seite(e.p) ? e.p : A.seite(heim) ? heim : 'home'; e.td = A.neuesTodo(A.lies(e.t.replace(/\s*\n\s*/g, ' '), s)); }), { sag: n === 1 ? 'Liegt jetzt bei deinen To-dos' : n + ' To-dos angelegt' }); };

  /* --- Schreiben --- */
  const passe = (t) => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; };
  const feld = (e) => h('textarea.tx', { rows: 1, value: schreibt.t, 'aria-label': 'Text', placeholder: e.a === 'r' ? 'Überschrift' : e.a === 't' ? 'Text' : 'Gedanke',
    oninput: (ev) => { schreibt.t = ev.target.value; if (e.a === 'z') el.get(e.id).style.fontSize = zSchrift(schreibt.t) + 'px'; passe(ev.target); if (hol(e.id)) maleLinien(); }, onblur: () => { if (schreibt && schreibt.e.id === e.id && document.hasFocus()) fertig(); },
    onkeydown: (ev) => { ev.stopPropagation(); if (ev.key === 'Escape') { ev.preventDefault(); fertig(); f.focus(); } else if ((ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing) || ev.key === 'Tab') { ev.preventDefault(); const k = tKasten(e, el.get(e.id)), voll = schreibt.t.trim(); fertig(); if (e.a === 'z' && voll) naechster(k); else f.focus(); } } });
  const schreib = (e) => { fertig(); wahl.clear(); schreibt = { e: e, t: e.t || '' }; male(); };
  const fertig = () => {
    if (!schreibt) return; const s = schreibt, text = s.t.trim(), alt = hol(s.e.id); schreibt = null;
    if (text === (alt ? alt.t || '' : '') && (alt || s.e.a === 'z' || s.e.a === 't') || !tPasst(id, text)) { male(); return; }
    if (alt && !text && (alt.a === 'z' || alt.a === 't')) { wahl = new Set([alt.id]); weg(); return; }
    const neu = Object.assign({}, s.e, s.e.a === 'z' ? gedanke(text, s.e) : { t: text });
    tu(alt ? 'Text geändert' : TWORT[s.e.a], (t) => { const i = t.e.findIndex((x) => x.id === neu.id); if (i < 0) t.e.push(neu); else t.e[i] = neu; });
  };
  const neuerZettel = (x, y) => schreib({ id: A.neu(), a: 'z', x: Math.round(x), y: Math.round(y), t: '', f: stift.f, p: stift.p });
  const naechster = (k) => { const [x, y] = platzAb(alleK(), k.x + k.b + ZL, k.y, Math.max(links(), Math.min(k.x, links() + 40)), rechts()); neuerZettel(x, y); insBild({ x: x, y: y, b: ZB, h: ZH }); };
  const ablegen = (texte) => {
    const l = texte.map((t) => t.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, '').trim()).filter(Boolean).slice(0, 120); if (!l.length || !tPasst(id, l.join())) return;
    fertig(); let letzt = null; if (uhr) uhr.n += l.length;
    tu(l.length === 1 ? 'Gedanke' : l.length + ' Gedanken', (t) => { const k = alleK(); l.forEach((x) => { const [px, py] = platzAb(k, links(), (rand().o - V.y) / V.k, links(), rechts()); letzt = Object.assign({ id: A.neu(), x: px, y: py }, gedanke(x, stift)); t.e.push(letzt); k.push(tKasten(letzt)); }); });
    insBild(kasten(letzt.id)); if (!A.ruhig()) el.get(letzt.id).classList.add('neu');
  };

  /* --- Fünf Minuten nur schreiben --- */
  const uhrMal = () => { const r = Math.max(0, Math.round((uhr.bis - Date.now()) / 1000)); uhrK.classList.add('an'); uhrK.lastChild.textContent = Math.floor(r / 60) + ':' + String(r % 60).padStart(2, '0') + (uhr.n ? ' · ' + uhr.n : ''); if (!r) uhrAus(true); };
  const uhrAn = () => { uhr = { bis: Date.now() + 3e5, n: 0 }; uhr.t = setInterval(uhrMal, 250); uhrMal(); ein.focus(); };
  const uhrAus = (um) => { const n = uhr.n, w = n === 1 ? 'ein Gedanke' : n + ' Gedanken'; clearInterval(uhr.t); uhr = null; uhrK.classList.remove('an'); uhrK.lastChild.textContent = '5 Min.'; if (um || n) A.sag((um ? 'Fünf Minuten um: ' : 'Geschafft: ') + w, n > 3 ? { knopf: 'Aufräumen', tu: () => ordnen() } : null); };

  /* --- Aufräumen: nach Farbe in Spalten. Was in einem Rahmen liegt, bleibt dort. --- */
  const legeUm = (was, g, sag) => { const alt = new Map([...el].map(([i, x]) => [i, x.getBoundingClientRect()])); wahl.clear(); tu(was, g, { sag: sag }); alles(false); if (!A.ruhig()) el.forEach((x, i) => { const a = alt.get(i), n = x.getBoundingClientRect(); if (a && x.animate) x.animate([{ translate: (a.left - n.left) / V.k + 'px ' + (a.top - n.top) / V.k + 'px' }, { translate: '0 0' }], { duration: 380, easing: 'cubic-bezier(.2,.8,.3,1)' }); }); };
  const ordnen = () => {
    fertig(); const R = B().e.filter((e) => e.a === 'r').map((e) => tKasten(e)), aus = wahl.size > 1, l = B().e.filter((e) => e.a === 'z' && (aus ? wahl.has(e.id) : !R.some((r) => drinnen(kasten(e.id), r))));
    if (l.length < 2) { A.sag(l.length ? 'Ein Zettel allein ist schon aufgeräumt.' : 'Hier gibt es nichts aufzuräumen.'); return; }
    const rang = tFarben().map((c) => c.f), H = huelle(l.map((e) => kasten(e.id))), hoch = Math.max(4, Math.ceil(Math.sqrt(l.length * 0.8))), platz = new Map(); let x = H.x;
    [...new Set(l.map(fa))].sort((a, b) => (rang.indexOf(a) + 99) % 99 - (rang.indexOf(b) + 99) % 99).forEach((c) => { let y = H.y, br = 0; l.filter((e) => fa(e) === c).sort((a, b) => a.y - b.y || a.x - b.x).forEach((e, n) => { const k = kasten(e.id); if (n && n % hoch === 0) { x += br + ZL; y = H.y; br = 0; } platz.set(e.id, [Math.round(x), Math.round(y)]); y += k.h + ZL; br = Math.max(br, k.b); }); x += br + 44; });
    // Liegt dort schon etwas anderes, kommt der Block darunter
    const rest = B().e.filter((e) => e.a !== 'l' && !platz.has(e.id)).map((e) => kasten(e.id)), unten = huelle(rest); if (l.some((e) => { const o = platz.get(e.id), k = kasten(e.id); return rest.some((r) => beruehrt({ x: o[0], y: o[1], b: k.b, h: k.h }, r, 4)); })) platz.forEach((o) => { o[0] = Math.round(o[0] - H.x + unten.x); o[1] = Math.round(o[1] - H.y + unten.y + unten.h + 48); });
    legeUm('Aufgeräumt', (t) => t.e.forEach((e) => { const o = platz.get(e.id); if (o) { e.x = o[0]; e.y = o[1]; } }), 'Nach Farbe geordnet');
  };

  /* --- Zeigen, ziehen, zeichnen --- */
  const nimm = (w) => { fertig(); werkzeug = w; f.dataset.w = w; knoepfe.forEach((k, n) => k.setAttribute('aria-pressed', String(n === w))); if (w !== 'v' && wahl.size) waehle([]); };
  const unter = (x, y, art) => { const t = document.elementsFromPoint(x, y).map((e) => e.closest && e.closest(art || '[data-id]')).find((e) => e && f.contains(e)); return t ? hol(t.dataset.id) || null : null; }, KASTEN = '.tz,.tt,.trr,.too';
  const loese = () => { if (geste && geste.weg) geste.weg.remove(); geste = null; lasso.hidden = true; f.classList.remove('greift'); };
  const radiere = (x, y) => [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5]].forEach(([a, b]) => { const e = document.elementsFromPoint(x + a, y + b).map((q) => q.closest && q.closest('.tgriff')).find((q) => q && f.contains(q)); if (e && !geste.l.has(e.dataset.id)) { geste.l.add(e.dataset.id); e.nextSibling.classList.add('weg'); } });
  f.addEventListener('pointerdown', (ev) => {
    if (ev.target.closest('textarea')) return;
    const ecke = ev.target.closest('.tecke'), schrieb = !!schreibt; fertig(); gleitNr += 1;
    finger.set(ev.pointerId, [ev.clientX, ev.clientY]); try { f.setPointerCapture(ev.pointerId); } catch (x) { /* künstliche Zeiger können das nicht */ }
    if (finger.size === 2) { loese(); const p = [...finger.values()]; geste = { art: 'zwei', a: Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]), m: [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2] }; male(); return; }
    if (finger.size > 2) return;
    if (document.activeElement !== f) f.focus({ preventScroll: true });
    const x = ev.clientX, y = ev.clientY, p = ort(x, y), g = { x0: x, y0: y, p0: p, V0: V };
    if (ev.button > 0 || leertaste) { geste = Object.assign(g, { art: 'schieb' }); f.classList.add('greift'); return; }
    if (werkzeug === 'v') {
      const auf = unter(x, y);
      if (ecke && wahl.size === 1) { const e = gewaehlt()[0], k = tKasten(e, el.get(e.id)); geste = Object.assign(g, { art: 'mass', id: e.id, b: k.b, h: k.h }); return; }
      if (auf && ev.shiftKey) { if (wahl.has(auf.id)) wahl.delete(auf.id); else wahl.add(auf.id); male(); return; }
      if (auf) { geste = Object.assign(g, { art: 'warte', auf: auf.id, neu: !wahl.has(auf.id) }); if (geste.neu) waehle([auf.id]); return; }
      geste = Object.assign(g, { art: ev.shiftKey ? 'lasso' : 'schieb', leer: !schrieb }); if (!ev.shiftKey) f.classList.add('greift'); return;
    }
    if (werkzeug === 'z' || werkzeug === 't') { geste = Object.assign(g, { art: 'setz' }); return; }
    if (werkzeug === 'r' || werkzeug === 'o') { geste = Object.assign(g, { art: 'form' }); return; }
    if (werkzeug === 'x') { geste = Object.assign(g, { art: 'radier', l: new Set() }); radiere(x, y); return; }
    const kl = 'l-' + stift.f + ' p-' + stift.f;
    if (werkzeug === 'l') { const w = A.svg('path', { class: 'tl ' + kl }), v = unter(x, y, KASTEN); linien.append(w); geste = Object.assign(g, { art: 'pfeil', von: v && v.id, weg: w }); return; }
    const m = werkzeug === 'm', w = A.svg('path', { class: 'ts ' + kl + (m ? ' m' : ''), 'stroke-width': m ? 16 : 3.5 }); striche.append(w); geste = Object.assign(g, { art: 'strich', pkt: [p.map((n) => +n.toFixed(1))], weg: w, m: m });
  });
  // Ein Rahmen nimmt mit, was in ihm liegt
  const mitzieher = () => { const mit = new Set(gewaehlt().filter((e) => e.a !== 'l').map((e) => e.id)); [...mit].map(hol).filter((e) => e.a === 'r').forEach((r) => B().e.forEach((q) => { if (q.a !== 'l' && !mit.has(q.id) && drinnen(kasten(q.id), kasten(r.id))) mit.add(q.id); })); return mit; };
  f.addEventListener('pointermove', (ev) => {
    if (!finger.has(ev.pointerId)) return; finger.set(ev.pointerId, [ev.clientX, ev.clientY]); const g = geste; if (!g) return; const x = ev.clientX, y = ev.clientY, dx = x - g.x0, dy = y - g.y0;
    if (g.art === 'zwei') { const p = [...finger.values()]; if (p.length < 2) return; const a = Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]), m = [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2]; V = { x: V.x + m[0] - g.m[0], y: V.y + m[1] - g.m[1], k: V.k }; zoome(a / (g.a || 1), m[0], m[1]); g.a = a; g.m = m; return; }
    g.weit = g.weit || Math.hypot(dx, dy) > (ev.pointerType === 'mouse' ? 3 : 8);
    if (g.art === 'schieb') { if (g.weit) { V = { x: g.V0.x + dx, y: g.V0.y + dy, k: V.k }; schieb(); } return; }
    if (g.art === 'warte') { if (!g.weit) return; g.mit = mitzieher(); if (!g.mit.size) { g.art = 'schieb'; return; } g.art = 'zug'; wl.hidden = true; g.mit.forEach((i) => { const e = el.get(i); if (e) e.classList.add('zieht'); }); }
    if (g.art === 'zug') {
      g.dx = dx / V.k; g.dy = dy / V.k; g.mit.forEach((i) => { const e = el.get(i); if (e) e.style.translate = g.dx + 'px ' + g.dy + 'px'; });
      striche.querySelectorAll('[data-id]').forEach((s) => { if (g.mit.has(s.dataset.id)) [s, s.nextSibling].forEach((q) => q.setAttribute('transform', 'translate(' + g.dx + ' ' + g.dy + ')')); });
      const jetzt = (i) => { const k = kasten(i); return k && g.mit.has(i) ? Object.assign({}, k, { x: k.x + g.dx, y: k.y + g.dy }) : k; };
      linien.querySelectorAll('[data-id]').forEach((s) => { const e = hol(s.dataset.id); if (e && (g.mit.has(e.von) || g.mit.has(e.zu))) s.nextSibling.setAttribute('d', pfeilWeg(...pfeilEnden(e, jetzt))); }); return;
    }
    if (g.art === 'mass') { const e = hol(g.id), n = el.get(g.id); if (!e) return; wl.hidden = true; g.nb = Math.max(e.a === 'z' ? 130 : 60, Math.round(g.b + dx / V.k)); g.nh = Math.max(50, Math.round(g.h + dy / V.k)); n.style.width = g.nb + 'px'; if (e.a === 'r' || e.a === 'o') n.style.height = g.nh + 'px'; maleLinien(); return; }
    const p = ort(x, y);
    if (g.art === 'lasso' || g.art === 'form') { const r = f.getBoundingClientRect(); lasso.hidden = false; lasso.className = 'tlasso' + (g.art === 'form' ? (werkzeug === 'o' ? ' rund' : '') + ' p-' + stift.f : ''); Object.assign(lasso.style, { left: Math.min(g.x0, x) - r.left + 'px', top: Math.min(g.y0, y) - r.top + 'px', width: Math.abs(dx) + 'px', height: Math.abs(dy) + 'px' }); g.k = { x: Math.min(g.p0[0], p[0]), y: Math.min(g.p0[1], p[1]), b: Math.abs(p[0] - g.p0[0]), h: Math.abs(p[1] - g.p0[1]) }; return; }
    if (g.art === 'pfeil') { const z = unter(x, y, KASTEN), pkt = (q) => ({ x: q[0], y: q[1], b: 0, h: 0 }); g.zu = z && z.id !== g.von ? z.id : null; g.p = p; g.weg.setAttribute('d', pfeilWeg((g.von && kasten(g.von)) || pkt(g.p0), g.zu ? kasten(g.zu) : pkt(p))); return; }
    if (g.art === 'radier') { radiere(x, y); return; }
    if (g.art === 'strich') { (ev.getCoalescedEvents ? ev.getCoalescedEvents() : []).concat(ev).forEach((q) => { const w = ort(q.clientX, q.clientY), l = g.pkt[g.pkt.length - 1]; if (Math.hypot(w[0] - l[0], w[1] - l[1]) * V.k > 1.5) g.pkt.push(w.map((n) => +n.toFixed(1))); }); g.weg.setAttribute('d', strichWeg(g.pkt)); }
  });
  const ende = (ev, ab) => {
    if (!finger.delete(ev.pointerId)) return; const g = geste, x = ev.clientX, y = ev.clientY; if (!g) return; if (g.art === 'zwei') { if (!finger.size) { geste = null; legeWahl(); } return; }
    loese(); if (ab) { male(); return; }
    // Zweimal kurz an dieselbe Stelle: schreiben
    if (!g.weit && ev.button <= 0 && (g.art === 'schieb' || g.art === 'warte')) { const t = Date.now(), zwei = tipp0 && t - tipp0.t < 420 && Math.hypot(x - tipp0.x, y - tipp0.y) < 16; tipp0 = zwei ? null : { t: t, x: x, y: y }; if (zwei) { const e = unter(x, y), p = ort(x, y); if (!e) neuerZettel(p[0] - ZB / 2, p[1] - 30); else if (TWORT[e.a]) schreib(e); return; } }
    if (g.art === 'schieb') { if (!g.weit && g.leer && wahl.size) waehle([]); else legeWahl(); return; }
    if (g.art === 'warte') { if (!g.neu && wahl.size > 1) waehle([g.auf]); else legeWahl(); return; }
    if (g.art === 'zug') { tu('Verschoben', (t) => { const da = t.e.filter((e) => g.mit.has(e.id)); da.forEach((e) => schieb1(e, g.dx, g.dy)); t.e = t.e.filter((e) => !g.mit.has(e.id)).concat(da); }); return; } // zuletzt bewegt liegt oben
    if (g.art === 'mass') { if (g.nb) tu('Größe geändert', (t) => { const e = t.e.find((q) => q.id === g.id); if (!e) return; e.b = g.nb; if (e.a === 'r' || e.a === 'o') e.h = g.nh; }); return; }
    if (g.art === 'lasso') { if (g.k) waehle(B().e.filter((e) => { const k = e.a !== 'l' && kasten(e.id); return k && (e.a === 'r' ? drinnen(k, g.k) : beruehrt(k, g.k, 0)); }).map((e) => e.id)); return; }
    if (g.art === 'setz') { const w = werkzeug; nimm('v'); if (w === 'z') neuerZettel(g.p0[0] - ZB / 2, g.p0[1] - 30); else schreib({ id: A.neu(), a: 't', x: Math.round(g.p0[0]), y: Math.round(g.p0[1] - 16), t: '', g: 1, f: stift.f, p: stift.p }); return; }
    if (g.art === 'form') { const a = werkzeug, k = g.k && g.k.b > 24 && g.k.h > 24 ? g.k : { x: g.p0[0] - 150, y: g.p0[1] - 100, b: 300, h: 200 }, e = { id: A.neu(), a: a, x: Math.round(k.x), y: Math.round(k.y), b: Math.round(k.b), h: Math.round(k.h), t: '', f: stift.f, p: stift.p }; nimm('v'); if (a === 'r') schreib(e); else { wahl = new Set([e.id]); tu('Kreis', (t) => t.e.push(e)); } return; }
    if (g.art === 'pfeil') { if (!g.weit) { male(); return; } const e = { id: A.neu(), a: 'l', f: stift.f, p: stift.p }; if (g.von) e.von = g.von; else e.p1 = g.p0.map(Math.round); if (g.zu) e.zu = g.zu; else e.p2 = g.p.map(Math.round); tu('Pfeil', (t) => t.e.push(e)); return; }
    if (g.art === 'radier') { if (g.l.size) tu('Radiert', (t) => { t.e = t.e.filter((e) => !g.l.has(e.id)); }); return; }
    if (g.art === 'strich') { const w = ausduennen(g.pkt, 0.7 / V.k).map((q) => q.join()).join(' '); if (!tPasst(id, w)) { male(); return; } tu(g.m ? 'Marker' : 'Strich', (t) => t.e.push(Object.assign({ id: A.neu(), a: 's', d: w, f: stift.f, p: stift.p, w: g.m ? 16 : 3.5 }, g.m ? { m: 1 } : {}))); }
  };
  f.addEventListener('pointerup', (e) => ende(e)); f.addEventListener('pointercancel', (e) => ende(e, true)); f.addEventListener('contextmenu', (e) => e.preventDefault());
  f.addEventListener('wheel', (e) => { e.preventDefault(); if (geste) return; const m = e.deltaMode === 1 ? 20 : 1, quer = e.shiftKey && !e.deltaX; if (e.ctrlKey || e.metaKey) { zoome(Math.exp(-e.deltaY * m * (Math.abs(e.deltaY) < 40 ? 0.012 : 0.0022)), e.clientX, e.clientY); return; } gleitNr += 1; V = { x: V.x - (quer ? e.deltaY : e.deltaX) * m, y: V.y - (quer ? 0 : e.deltaY) * m, k: V.k }; schieb(); }, { passive: false });
  f.addEventListener('focusin', (e) => { const k = e.target.closest('[data-id]'); if (!k || schreibt || geste || wahl.has(k.dataset.id) || !k.matches(':focus-visible')) return; wahl = new Set([k.dataset.id]); welt.querySelectorAll('.an').forEach((x) => x.classList.remove('an')); k.classList.add('an'); maleWahl(); insBild(kasten(k.dataset.id)); });

  /* --- Tasten: gelten, solange kein anderer Dialog darüber liegt --- */
  const ab = [], hoere = (art, g) => { const r = (e) => { if ([...document.querySelectorAll('dialog[open]')].pop() === d) g(e); }; document.addEventListener(art, r); ab.push(() => document.removeEventListener(art, r)); };
  hoere('keydown', (e) => {
    const s = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(), hier = (g) => { e.preventDefault(); g(); };
    if (k === 'escape') { hier(() => { if (geste) { loese(); finger.clear(); male(); } else if (werkzeug !== 'v') nimm('v'); else if (wahl.size) waehle([]); else zu(); }); return; }
    if (e.target.closest('input,textarea')) return;
    if (s) { const g = { z: () => (e.shiftKey ? A.wieder() : A.zurueck()), y: () => A.wieder(), d: () => doppelt(), a: () => waehle(B().e.map((x) => x.id)), '+': () => zoome(1.25), '=': () => zoome(1.25), '-': () => zoome(0.8), 0: () => zoome(1 / V.k) }[k]; if (g) hier(g); return; }
    if (e.altKey || (e.target.closest('button') && (k === ' ' || k === 'enter'))) return;
    const R = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k], eines = wahl.size === 1 ? gewaehlt()[0] : null, w = TWERK.find((x) => x[3].toLowerCase() === k);
    if (k === ' ') hier(() => { leertaste = true; f.classList.add('hand'); });
    else if (k === 'delete' || k === 'backspace') hier(weg);
    else if (k === 'enter' && eines && TWORT[eines.a]) hier(() => schreib(eines));
    else if (R && !wahl.size) hier(() => { V = { x: V.x - R[0] * 60, y: V.y - R[1] * 60, k: V.k }; schieb(); });
    else if (R) hier(() => { const n = e.shiftKey ? 40 : 8, mit = mitzieher(), fk = e.target.dataset.id; tu('Verschoben', (t) => t.e.forEach((x) => { if (mit.has(x.id)) schieb1(x, R[0] * n, R[1] * n); })); if (fk && el.get(fk)) el.get(fk).focus({ preventScroll: true }); });
    else if (k === '0') hier(() => alles(true));
    else if (k === 'n') hier(() => ein.focus());
    else if (w) hier(() => nimm(w[0]));
  });
  hoere('keyup', (e) => { if (e.key === ' ') { leertaste = false; f.classList.remove('hand'); } });
  hoere('paste', (e) => { if (e.target.closest('input,textarea')) return; const t = (e.clipboardData || { getData: () => '' }).getData('text'); if (t.trim()) { e.preventDefault(); ablegen(t.split('\n')); } });
  hoere('copy', (e) => { const l = gewaehlt().filter((x) => x.t); if (e.target.closest('input,textarea') || !l.length || !e.clipboardData) return; e.preventDefault(); e.clipboardData.setData('text/plain', l.sort((a, b) => a.y - b.y || a.x - b.x).map((x) => x.t).join('\n')); A.sag(l.length === 1 ? 'Text kopiert' : l.length + ' Texte kopiert'); });
  d.addEventListener('cancel', (e) => { e.preventDefault(); zu(); });

  /* --- Mehrere Whiteboards --- */
  const wechsle = (n) => { zu(); A.tafel(n); };
  const alsListe = () => {
    const w = B().e.filter((e) => (e.a === 'z' || e.a === 't') && e.t).sort((a, b) => a.y - b.y || a.x - b.x), da = new Set(), z = (e) => '- ' + e.t.replace(/\n+/g, ', '), aus = ['# ' + B().n];
    B().e.filter((e) => e.a === 'r').forEach((r) => { const i = w.filter((e) => !da.has(e.id) && drinnen(kasten(e.id), kasten(r.id))); i.forEach((e) => da.add(e.id)); if (i.length) aus.push('', '## ' + (r.t || 'Rahmen'), ...i.map(z)); });
    const i = w.filter((e) => !da.has(e.id)); if (i.length) aus.push('', ...(da.size ? ['## Außerhalb'] : []), ...i.map(z)); return aus.join('\n');
  };
  const tafelMenue = (knopf) => A.menue(knopf, A.tafeln().filter((t) => t.id !== id).slice(0, 10).map((t) => ({ icon: 'sticky-notes', t: t.n, tu: () => wechsle(t.id) })).concat([
    { icon: 'plus', t: 'Neues Whiteboard', tu: () => A.frage({ titel: 'Neues Whiteboard', felder: [{ k: 'n', l: 'Name', p: 'Ideen für den Sommer' }], pflicht: 'n', okT: 'Anlegen', ok: (n) => { const neu = A.neu(); A.tu('Whiteboard angelegt', (z) => { tafelSicher(z, neu, n.n); }, { male: false }); wechsle(neu); } }) }, '-',
    innerWidth < 760 && { icon: 'brush-cleaning', t: 'Aufräumen', tu: ordnen }, innerWidth < 760 && { icon: 'scan', t: 'Alles zeigen', tu: () => alles(true) },
    { icon: 'pen-line', t: 'Umbenennen', tu: () => A.frage({ titel: 'Whiteboard umbenennen', werte: { n: B().n }, felder: [{ k: 'n', l: 'Name' }], pflicht: 'n', ok: (n) => tu('Umbenannt', (t) => { t.n = n.n; }) }) }, { icon: 'copy', t: 'Als Liste kopieren', tu: () => A.kopiere(alsListe(), 'Liste') },
    A.z.x[tk(id)] && B().e.length && { icon: 'trash-2', t: 'In den Papierkorb', rot: true, tu: () => { const n = B().n; A.tu('Whiteboard gelöscht', (z) => { A.wegwerfen('tafel', n, { id: id, v: z.x[tk(id)] }); delete z.x[tk(id)]; }, { male: false }); zu(); A.sag('„' + n + '“ liegt im Papierkorb', { knopf: 'Rückgängig', tu: A.zurueck }); } }].filter(Boolean)));

  /* --- Auf und zu --- */
  const groesse = () => maleWahl();
  const zu = () => { fertig(); d.close(); aus(); };
  const aus = () => { if (!T || T.d !== d) return; T = null; if (uhr) clearInterval(uhr.t); removeEventListener('resize', groesse); ab.forEach((g) => g()); d.remove(); A.male(); };
  d.addEventListener('close', aus); addEventListener('resize', groesse);
  T = { d: d, id: id, male: () => { if (!geste && !schreibt) male(); } };
  A.wurzel().append(d); A.zeige(d); nimmFarbe(stift); nimm('v');
  const da = !!V; V = V || { x: 0, y: 0, k: 1 }; male(); if (da) schieb(); else alles(false);
  if (o.zeige && hol(o.zeige)) { waehle([o.zeige]); insBild(kasten(o.zeige)); f.focus(); } else (grob ? f : ein).focus();
};

/* ---------- Als Widget: kleines Bild und eine Zeile zum Notieren ---------- */

A.tafelKopie = (z, alt, neu) => { const v = 'tafel_w', q = z.x[v + alt.replace(/\W/g, '')]; if (q) z.x[v + neu.replace(/\W/g, '')] = A.klon(q); };
A.tafelVon = (w) => (w.o.zeigt && (w.o.zeigt === 'braindump' || A.z.x[tk(w.o.zeigt)]) ? w.o.zeigt : 'w' + w.id.replace(/\W/g, ''));
A.def('tafel', {
  name: 'Whiteboard', g: 'wissen', icon: 'sticky-notes', info: 'Kopf leeren: Zettel, Pfeile und Stift auf einer endlosen Fläche', b: 5, h: 4, mb: 3, mh: 3, fest: 270,
  felder: [{ k: 'zeigt', l: 'Zeigt', t: 'wahl', w: () => [['', 'ein eigenes Whiteboard'], ['braindump', 'Braindump']].concat(A.tafeln().filter((t) => t.id !== 'braindump' && !/^w/.test(t.id)).map((t) => [t.id, t.n])) }],
  zeichne(w, c) {
    const id = c.vor ? '' : A.tafelVon(w), t = c.vor ? { e: A.tafelBeispiel() } : A.z.x[tk(id)] || { e: [] }, n = t.e.filter((e) => e.a === 'z').length, name = w.o.titel || (id === 'braindump' ? 'Braindump' : 'Whiteboard ' + c.s.name), auf = () => { if (!c.vor) A.tafel(id, { name: name, seite: c.s.id }); }, bild = A.tafelBild(t.e);
    return { r: h('span.reihe', n > 1 ? n + ' Zettel' : '', h('button.ik.leise', { type: 'button', 'aria-label': 'Whiteboard öffnen', title: 'Öffnen', 'data-fk': 'auf', onclick: auf }, ic('maximize-2'))), el: h('div.tklein', h('button.tvor', { type: 'button', 'aria-label': 'Whiteboard öffnen', 'data-fk': 'bild', onclick: auf }, bild || h('span', ic('sticky-notes'), 'Noch leer. Tippen öffnet die ganze Fläche.')), A.neuZeile('Gedanke notieren', (v) => { if (!c.vor) A.tafelZettel(id, name, [v], c.s.id); }, 'tn')) };
  }
});

// Beispiel für die Vorschau in der Bibliothek
A.tafelBeispiel = () => {
  const z = (id, x, y, t, f) => ({ id: id, a: 'z', x: x, y: y, t: t, f: f || 'home' }), r = (id, x, y, b, ho, t) => ({ id: id, a: 'r', x: x, y: y, b: b, h: ho, t: t, f: 'home' });
  return [r('r1', 0, 0, 440, 330, 'Programm'), r('r2', 472, 0, 440, 330, 'Drumherum'),
    z('z1', 22, 66, 'Vorstellung in 60 Sekunden', 'gelb'), z('z2', 228, 66, 'Publikum stimmt ab', 'gelb'), z('z3', 22, 196, 'Wer eröffnet den Abend?', 'gelb'), z('z4', 228, 196, 'Musik oder keine Musik', 'pink'),
    z('z5', 494, 66, 'Namensschild mit „Ich suche …“'), z('z6', 700, 66, 'Tisch für Studierende', 'orange'), z('z7', 494, 196, 'Wer macht Fotos?'), z('z8', 700, 196, 'Danach alle anschreiben', 'petrol'),
    { id: 'l1', a: 'l', von: 'z1', zu: 'z2', f: 'home' }, { id: 't1', a: 't', x: 24, y: 356, t: 'Nächster Schritt: zu zweit aussuchen', g: 1, f: 'home' }, { id: 's1', a: 's', d: '26,398 120,404 230,396 338,403 448,397', f: 'gelb', w: 3.5 }];
};
