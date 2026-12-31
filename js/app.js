/* Alex OS: die Oberfläche. Tabs, Seite, Raster, Ziehen und Einstellungen. */
'use strict';

// Was gerade offen ist. Nichts davon wird gespeichert.
A.u = { seite: 'home', ansicht: 'heute', edit: false, wahl: null, handy: false, neben: null, teil: 0.5 };
A.bereit = false;

const id$ = (id) => document.getElementById(id);
const grenze = (n, a, b) => Math.max(a, Math.min(b, n));
// Darunter gilt die Handy-Ansicht. Beim Zeichnen steht die Breite fest: Sie mittendrin zu erfragen, lässt den Browser jedes Mal die ganze Seite ausrechnen.
let festBreite = 0; const breit = () => (festBreite || innerWidth) >= 760;
A.breit = breit; A.mac = /Mac|iPhone|iPad/.test(navigator.platform || '');
// Was nur zu diesem Gerät gehört und nicht abgeglichen wird: hell oder dunkel, laufender Timer
A.hier = {
  lies: (k, v) => { try { const x = localStorage.getItem('alex-os-' + k); return x == null ? v : JSON.parse(x); } catch (e) { return v; } },
  merk: (k, v) => { try { if (v == null) localStorage.removeItem('alex-os-' + k); else localStorage.setItem('alex-os-' + k, JSON.stringify(v)); } catch (e) { /* dann gilt es bis zum Neuladen */ } }
};

/* ---------- Aussehen ---------- */

A.LOOK = { material: ['Klar', 'Matt', 'Papier', 'Kontrast'], nav: ['Links', 'Dock', 'Perle'], schrift: ['Geist', 'Serife', 'Mono'], dichte: ['Ruhig', 'Kompakt'] };
A.dunkel = () => { const t = A.licht(); return t === 'auto' ? matchMedia('(prefers-color-scheme: dark)').matches : t === 'dunkel'; };
A.kleide = () => {
  A.stilWechsel();
  // Ein Stil aus js/stile.js bringt Farben, Schrift und Navigation selbst mit
  const S = A.stil(), l = S ? { material: 0, nav: 0, schrift: 0, dichte: A.z.x.look.dichte } : A.z.x.look, s = A.seite(A.u.seite), f = s ? s.farbe : 'home', d = A.dunkel(), b = s ? A.imBereich(s.id) : '', stil = S ? ' ' + A.stilKlassen() + (A.daheim() ? ' daheim' : '') : '';
  const licht = 'l-' + f + (l.perle && f === 'home' ? ' f-' + l.perle : '');
  // Bei „Kontrast“ ist der Rahmen das Gegenteil der Seite
  id$('os').className = 'os ' + ((l.material === 3 ? !d : d) ? 'dunkel' : 'hell') + ' ' + licht + ' m' + l.material + ' n' + l.nav + ' s' + l.schrift + ' d' + l.dichte + (A.u.edit ? ' bearbeiten' : '') + (A.u.ruhe && b && A.bereiche[b].bleibt ? ' nurtext' : '') + stil;
  A.wurzel().className = (d ? 'dunkel' : 'hell') + ' ' + licht + stil;
  document.documentElement.style.colorScheme = d ? 'dark' : 'light';
  const rand = S ? A.stilRand(d) : d ? '#0C0E13' : '#EEF1F5'; document.querySelector('meta[name=theme-color]').content = rand; A.merkRand(d, rand);
};
A.wurzel = () => id$('innen');

/* ---------- Ein Widget bauen ---------- */

// Diese Arten stehen von Haus aus auf einer eigenen Glasfläche, die übrigen direkt auf der Seite
const GLAS = new Set(['passt', 'countdown', 'uhren', 'waehrung', 'timer', 'tempo', 'noten', 'wochenlast', 'pitch', 'wort', 'karten', 'wuerfel', 'mutprobe', 'satz', 'zeigen', 'kennzahl', 'fortschritt', 'zaehler', 'eigen', 'energie', 'atem', 'eines', 'person', 'perle', 'uebergabe', 'budget', 'ausgaben', 'notiz', 'entscheidung', 'zeitraum', 'diagramm', 'kette', 'rueckblick']);
let malFarbe = 'home';
A.fw = (w) => w.o.farbe || malFarbe;
A.flaeche = (w) => w.o.flaeche || (GLAS.has(w.typ) ? 'glas' : 'ohne');
A.wname = (w) => w.o.titel || (A.widgets[w.typ] || { name: 'Widget' }).name;

A.baueW = (w, s, opt) => {
  opt = opt || {};
  const def = A.widgets[w.typ], farbe = w.o.farbe || s.farbe;
  if (def && Object.getPrototypeOf(w.o) !== def.o) Object.setPrototypeOf(w.o, def.o); // Vorgaben gelten, solange nichts eingestellt ist, und werden nicht mitgespeichert
  const c = { s: s, vor: !!opt.vor, hy: !!opt.hy, tu: (was, f, o) => (opt.vor ? null : A.tu(was, f, o)) };
  malFarbe = farbe;
  let r;
  try { r = def ? def.zeichne(w, c) : A.leer('Dieses Widget gibt es in dieser Fassung nicht.'); } catch (e) { console.error(w.typ, e); r = A.leer('Hier ist etwas schiefgegangen.'); }
  if (!r || r.nodeType) r = { el: r || '' };
  const kopf = def && (def.ohneKopf || r.flach) ? '' : h('header.h', h('h3', r.t || A.wname(w)), r.r ? h('span.r', r.r) : '');
  const fest = (def && (typeof def.fest === 'function' ? def.fest(w) : def.fest)) || 0; // Höhe am Handy, wo es keine Rasterzeilen gibt
  return h('section.w.p-' + farbe + '.a-' + w.typ + '.f-' + A.flaeche(w) + (w.nh ? '.nurpc' : '') + (fest ? '.fest' : ''),
    { 'data-w': opt.vor ? 'vor' : w.id, 'aria-label': A.wname(w), style: { '--x': w.x || 0, '--y': w.y || 0, '--b': w.b, '--h': w.h, '--fest': fest + 'px' } },
    h('div.w-in', { inert: !!opt.edit }, kopf, h('div.inhalt', r.el)), opt.edit ? griff(w, s) : '');
};
// Ein einzelnes Widget neu zeichnen, überall wo es gerade zu sehen ist
A.maleW = (id) => {
  for (const s of Object.values(A.z.seiten)) {
    const w = s.w.find((x) => x.id === id); if (!w) continue;
    document.querySelectorAll('[data-w="' + id + '"]').forEach((el) => {
      const neu = A.baueW(w, s, { edit: !!el.querySelector('.griff'), hy: !!el.closest('.gitter.hy') });
      if (el.classList.contains('imblatt')) neu.classList.add('imblatt');
      el.replaceWith(neu);
    });
    return;
  }
};
A.findeW = (id) => { for (const s of Object.values(A.z.seiten)) { const w = s.w.find((x) => x.id === id); if (w) return { w: w, s: s }; } return null; };

// Ruft f regelmäßig auf, solange das Element im Dokument steht
A.jede = (el, ms, f) => { let da = false; const t = setInterval(() => { if (el.isConnected) { da = true; f(); } else if (da) clearInterval(t); }, ms); setTimeout(() => { if (!el.isConnected) clearInterval(t); }, 4000); };

/* ---------- Raster: 12 Spalten, acht Zeilen füllen das Fenster ---------- */

const trifft = (a, b) => a.x < b.x + b.b && b.x < a.x + a.b && a.y < b.y + b.h && b.y < a.y + a.h;
// Ordnet alles neu: Das bewegte Widget gewinnt seinen Platz, der Rest rutscht nach und füllt Lücken von unten
A.ordne = (l, wer, zuletzt) => {
  const da = [];
  l.slice().sort((a, b) => a.y - b.y || (a.id === wer ? (zuletzt ? 1 : -1) : b.id === wer ? (zuletzt ? -1 : 1) : 0) || a.x - b.x).forEach((v) => {
    const o = Object.assign({}, v); o.b = Math.min(12, o.b); o.x = grenze(o.x, 0, 12 - o.b);
    while (da.some((d) => trifft(d, o))) o.y += 1;
    while (o.y > 0) { o.y -= 1; if (da.some((d) => trifft(d, o))) { o.y += 1; break; } }
    da.push(o);
  });
  return da;
};
// Auf ein gleich großes Widget geschoben: Plätze tauschen. Seitlich an Nachbarn vorbei: die rücken in die Lücke, statt nach unten zu fallen.
const nachbar = (start, ich, n) => {
  const t = start.find((v) => v.id !== ich.id && v.b === ich.b && v.h === ich.h && Math.min(v.x + v.b, n.x + n.b) - Math.max(v.x, n.x) > v.b / 2 && Math.min(v.y + v.h, n.y + n.h) - Math.max(v.y, n.y) > v.h / 2);
  if (t) return A.ordne(start.map((v) => (v === t ? Object.assign({}, v, { x: ich.x, y: ich.y }) : v.id === ich.id ? Object.assign({}, v, { x: t.x, y: t.y }) : v)));
  if (Math.abs(n.y - ich.y) > 1 || n.x === ich.x) return null;
  const rechts = n.x > ich.x, kante = rechts ? n.x + ich.b : n.x;
  const weg = start.filter((v) => v.id !== ich.id && v.y < ich.y + ich.h && ich.y < v.y + v.h && (rechts ? v.x >= ich.x + ich.b && v.x + v.b / 2 <= kante : v.x + v.b <= ich.x && v.x + v.b / 2 >= kante));
  if (!weg.length) return null;
  const neu = start.map((v) => (weg.includes(v) ? Object.assign({}, v, { x: v.x + (rechts ? -ich.b : ich.b) }) : v.id === ich.id ? Object.assign({}, v, { x: rechts ? Math.max(...weg.map((u) => u.x + u.b)) - ich.b : Math.min(...weg.map((u) => u.x)) }) : v));
  return neu.some((a, i) => neu.some((b, k) => k > i && trifft(a, b))) ? null : A.ordne(neu);
};
const masse = (s) => s.w.filter((w) => !w.lade).map((w) => ({ id: w.id, x: w.x || 0, y: w.y || 0, b: w.b, h: w.h }));
const uebernimm = (s, neu) => neu.forEach((v) => { const w = s.w.find((x) => x.id === v.id); if (w) { w.x = v.x; w.y = v.y; w.b = v.b; w.h = v.h; } });
A.ordneSeite = (s) => uebernimm(s, A.ordne(masse(s)));
A.freierPlatz = (s, b, hoch) => { const l = masse(s); b = Math.min(b, 12); for (let y = 0; y < 200; y += 1) for (let x = 0; x <= 12 - b; x += 1) if (!l.some((d) => trifft(d, { x: x, y: y, b: b, h: hoch }))) return { x: x, y: y }; return { x: 0, y: 0 }; };
const folge = A.folge = (s) => s.w.filter((w) => !w.lade).sort((a, b) => (a.nrh != null && b.nrh != null ? a.nrh - b.nrh : 0) || a.y - b.y || a.x - b.x);

// Zwei gleich breite Blöcke übereinander teilen sich ihre Höhe: Ist im einen etwas angeschnitten, gibt der andere ab, was bei ihm leer bliebe
const luftIn = (e) => { const r = e.querySelector('.inhalt > .rolle'); if (!r) return 0; const zuviel = r.scrollHeight - r.clientHeight, o = r.getBoundingClientRect(); return zuviel > 1 ? -zuviel : Math.max(0, o.bottom - Math.max(o.top, ...[...r.children].map((k) => k.getBoundingClientRect().bottom)) - 24); };
const teileHoehe = (g, l) => {
  const el = new Map([...g.children].map((e) => [e.dataset.w, e])), schon = new Set(), dann = [...g.querySelectorAll('.tagheute > .dann')];
  // Mit „weniger Bewegung“ läuft jede Änderung kurz nach. Zum Messen muss die Zeilenhöhe sofort stimmen.
  const ruhe = () => { if (A.ruhig()) g.getAnimations({ subtree: true }).forEach((x) => { if (x.transitionProperty === 'min-height') x.finish(); }); };
  const paar = (u) => {
    const o = l.find((v) => v.x === u.x && v.b === u.b && v.y + v.h === u.y), a = o && el.get(o.id), b = el.get(u.id); let d = 0;
    if (!a || !b || schon.has(a)) return;
    const reicht = () => {
      const la = luftIn(a), lb = luftIn(b), n = lb < 0 && la > 0 ? -Math.min(la, -lb) : la < 0 && lb > 0 ? Math.min(lb, -la) : 0;
      if (n) { d += n; schon.add(b); a.style.setProperty('--mehr', d + 'px'); b.style.setProperty('--ab', d + 'px'); b.style.setProperty('--mehr', -d + 'px'); }
      return la + lb >= 0;
    };
    if (!reicht()) { a.classList.add('knapp'); ruhe(); reicht(); }
  };
  const teile = () => { schon.clear(); el.forEach((e) => { e.classList.remove('knapp'); ['--ab', '--mehr'].forEach((k) => e.style.removeProperty(k)); }); ruhe(); l.forEach(paar); };
  dann.forEach((e) => { e.hidden = false; }); l.sort((a, b) => a.y - b.y); teile();
  // Der nächste Termin nach heute steht ganz da oder gar nicht
  const weg = l.length ? dann.filter((e) => e.parentElement.scrollHeight > e.parentElement.clientHeight + 1) : [];
  if (weg.length) { weg.forEach((e) => { e.hidden = true; }); teile(); }
};
const lege = (g) => {
  const wo = g.closest('.wo'), s = A.seite(g.dataset.seite), B = g.clientWidth;
  if (!wo || !s || !B) return;
  const flach = wo.clientHeight < 660, dicht = A.z.x.look.dichte, edit = g.classList.contains('edit'), art = g.dataset.art || (B < 560 || (A.stil() && A.stil().liste && !edit) ? 'eng' : B < 820 ? 'mittel' : 'weit');
  ['eng', 'mittel', 'weit'].forEach((k) => g.classList.toggle(k, k === art));
  // Hinweisband, leise Zeile, Schublade und die Ränder des Stils zählen mit, damit alles ohne Rollen ins Fenster passt
  const px = (e, was) => ['Top', 'Bottom'].reduce((n, k) => n + parseFloat(getComputedStyle(e)[was + k]), 0);
  const frei = [...wo.children].reduce((n, e) => n - (e.matches('.band, .lzls') || (e.matches('.schub') && !edit) ? e.offsetHeight + px(e, 'margin') : 0), wo.clientHeight - px(wo, 'padding') - (edit ? 16 : 0));
  const zeilen = masse(s).reduce((m, v) => Math.max(m, v.y + v.h), 0), passt = (n, l) => Math.floor((frei - (n - 1) * l) / n);
  // Von luftig bis eng, [Abstand, niedrigste Zeile]: Es gilt die erste Stufe, bei der die Seite ganz zu sehen ist. Ab elf Zeilen rollt sie und bleibt luftig.
  const stufen = [[20, 58], [14, dicht && !flach ? 52 : 46], [10, 40]].slice(dicht || flach ? 1 : 0), [luft, klein] = (art === 'weit' && zeilen < 11 && stufen.find(([l, k]) => passt(zeilen, l) >= k)) || stufen[0];
  // Acht Zeilen füllen das Fenster, neun oder zehn werden etwas niedriger
  const rh = Math.max(klein, Math.min(96, passt(zeilen > 8 && zeilen < 11 && passt(zeilen, luft) >= klein ? zeilen : 8, luft)));
  const cw = (B - 11 * luft) / 12;
  g.style.setProperty('--g', luft + 'px'); g.style.setProperty('--cw', cw.toFixed(3) + 'px'); g.style.setProperty('--rh', rh + 'px');
  g.style.height = art === 'weit' ? Math.max(0, zeilen * (rh + luft) - luft) + (edit ? 2 * (rh + luft) : 0) + 'px' : '';
  g.mass = { cw: cw, rh: rh, luft: luft, art: art };
  teileHoehe(g, art === 'weit' && !edit ? masse(s) : []);
};
const legeAlle = () => {
  document.querySelectorAll('.gitter').forEach(lege);
  // Blieben vom Untertitel nur ein paar Buchstaben, fällt er ganz weg
  document.querySelectorAll('.top h1 small').forEach((e) => { e.hidden = false; e.hidden = e.clientWidth < 120 && e.scrollWidth > e.clientWidth + 1; });
};

/* ---------- Bearbeiten: greifen, ziehen, Größe ändern ---------- */

const griff = (w, s) => {
  const def = A.widgets[w.typ] || {}, n = A.wname(w), knopf = (icon, text, tu, k) => h('button' + (k || ''), { type: 'button', 'aria-label': text + ': ' + n, title: text, 'data-fk': 'gk' + icon, onclick: (e) => { e.stopPropagation(); tu(); } }, ic(icon));
  const el = h('div.griff' + (A.u.wahl === w.id ? '.an' : ''), {
    tabindex: 0, role: 'button', 'data-fk': 'g', 'aria-label': n + '. Eingabetaste öffnet die Einstellungen, Pfeiltasten verschieben, mit Umschalt ändern sie die Größe, Entfernen löscht.',
    onpointerdown: (e) => { if (!e.target.closest('button')) greif(e, w, s, e.target.closest('.ecke') ? 'mass' : 'zug'); },
    onclick: (e) => { if (e.target.closest('button')) return; if (gezogen) { gezogen = false; return; } waehle(w.id); },
    onkeydown: (e) => { if (e.target === e.currentTarget) taste(e, w, s, def); }
  }, h('span.gname', ic(def.icon || 'puzzle'), n), h('div.gw', knopf('arrow-up', 'Nach oben', () => stufe(s, w, -1), '.nureng'), knopf('arrow-down', 'Nach unten', () => stufe(s, w, 1), '.nureng'),
    A.u.handy ? knopf(w.nh ? 'monitor' : 'smartphone', w.nh ? 'Nur am PC, tippen zeigt es am Handy' : 'Am Handy sichtbar, tippen blendet es aus', () => A.tu('Handy-Ansicht', () => { w.nh = w.nh ? 0 : 1; })) : knopf('settings-2', 'Einstellungen', () => A.oeffneEinst(w.id)), knopf('x', 'Entfernen', () => A.entferne(w.id))), h('span.ecke', { 'aria-hidden': 'true', title: 'Größe ändern' }));
  return el;
};
const waehle = (id) => { A.u.wahl = id; if (innerWidth < 900) { A.male(); A.einstBlatt(id); } else { document.querySelectorAll('.griff').forEach((g) => g.classList.toggle('an', g.closest('.w').dataset.w === id)); maleEinst(true); } };
// Am Handy und im schmalen Fenster ändern Pfeile nur die Reihenfolge dort, nicht das Raster am PC
const stufe = (s, w, r) => A.tu('Reihenfolge geändert', () => { const l = folge(s), i = l.indexOf(w), j = i + r; if (j < 0 || j >= l.length) return; l.splice(j, 0, l.splice(i, 1)[0]); l.forEach((x, k) => { x.nrh = k; }); });

const taste = (e, w, s, def) => {
  const R = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (R) {
    e.preventDefault();
    const l = masse(s), ich = l.find((v) => v.id === w.id), alt = JSON.stringify(l);
    if (e.shiftKey) { ich.b = grenze(ich.b + R[0], def.mb || 2, 12 - ich.x); ich.h = grenze(ich.h + R[1], def.mh || 1, 14); }
    else {
      if (R[0]) { // steht nebenan schon etwas, tauschen die beiden
        const l0 = JSON.parse(alt), i0 = l0.find((v) => v.id === w.id), n = Object.assign({}, i0, { x: grenze(i0.x + R[0], 0, 12 - i0.b) });
        if (l0.some((v) => v.id !== w.id && trifft(v, n))) for (let k = 2; k < 12; k += 1) { n.x = grenze(i0.x + R[0] * k, 0, 12 - i0.b); const neu = nachbar(l0, i0, n); if (neu) { A.tu('Widget verschoben', () => uebernimm(s, neu)); return; } }
      }
      ich.x = grenze(ich.x + R[0], 0, 12 - ich.b);
      if (R[1]) { // eine Zeile kann durch das Nachrutschen wirkungslos sein: dann weiter, bis sich etwas tut
        const y0 = ich.y; for (let n = 1; n < 12; n += 1) { ich.y = Math.max(0, y0 + R[1] * n); if (JSON.stringify(A.ordne(l, w.id, R[1] > 0).sort((a, b) => a.id.localeCompare(b.id))) !== JSON.stringify(A.ordne(JSON.parse(alt), w.id).sort((a, b) => a.id.localeCompare(b.id)))) break; }
      }
    }
    if (JSON.stringify(l) !== alt) A.tu(e.shiftKey ? 'Größe geändert' : 'Widget verschoben', () => uebernimm(s, A.ordne(l, w.id, !e.shiftKey && R[1] > 0)));
  } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); waehle(w.id); } else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); A.entferne(w.id); }
};

let gezogen = false;
const greif = (e, w, s, art) => {
  const el = e.target.closest('.w'), g = el.closest('.gitter');
  if (e.button || !g.mass || g.mass.art !== 'weit') return;
  const M = g.mass, wo = g.closest('.wo'), x0 = e.clientX, y0 = e.clientY, s0 = wo.scrollTop, start = masse(s), ich = start.find((v) => v.id === w.id), def = A.widgets[w.typ] || {}, platz = g.querySelector('.platz');
  const B0 = el.offsetWidth, H0 = el.offsetHeight, sx = M.cw + M.luft, sy = M.rh + M.luft;
  let an = false, ziel = null, letzt = '', py = y0, px = x0, rolltT = 0;
  const setz = (t, v) => { t.style.setProperty('--x', v.x); t.style.setProperty('--y', v.y); t.style.setProperty('--b', v.b); t.style.setProperty('--h', v.h); };
  const bewege = () => {
    const dx = px - x0, dy = py - y0 + wo.scrollTop - s0, n = Object.assign({}, ich);
    if (art === 'zug') { el.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; n.x = grenze(Math.round((ich.x * sx + dx) / sx), 0, 12 - ich.b); n.y = Math.max(0, Math.round((ich.y * sy + dy) / sy)); }
    else { const b = Math.max(M.cw * (def.mb || 2), B0 + dx), hh = Math.max(M.rh, H0 + dy); el.style.width = b + 'px'; el.style.height = hh + 'px'; n.b = grenze(Math.round((b + M.luft) / sx), def.mb || 2, 12 - ich.x); n.h = grenze(Math.round((hh + M.luft) / sy), def.mh || 1, 14); }
    const k = [n.x, n.y, n.b, n.h].join(); if (k === letzt) return; letzt = k;
    ziel = (art === 'zug' && nachbar(start, ich, n)) || A.ordne(start.map((v) => (v.id === w.id ? n : v)), w.id, art === 'zug' && n.y > ich.y);
    let zeilen = 0;
    ziel.forEach((v) => { zeilen = Math.max(zeilen, v.y + v.h); setz(v.id === w.id ? platz : g.querySelector('[data-w="' + v.id + '"]'), v); });
    g.style.height = (zeilen + 2) * sy + 'px';
  };
  const zieh = (f) => {
    px = f.clientX; py = f.clientY;
    if (!an) {
      if (Math.hypot(px - x0, py - y0) < 5) return;
      an = true; gezogen = true; A.sperre(true); setz(platz, ich); platz.hidden = false; el.classList.add(art === 'zug' ? 'zieht' : 'masst'); g.classList.add('aktiv');
      // Am Rand rollt die Seite mit, aber erst, wenn du dorthin ziehst: Wer unten nur die Breite ändert, soll nicht scrollen
      rolltT = setInterval(() => { const r = wo.getBoundingClientRect(), u = py - r.bottom + 36, o = r.top + 30 - py, v = u > 0 && py > y0 + 24 ? Math.min(5, 1 + u / 9) : o > 0 && py < y0 - 24 ? -Math.min(5, 1 + o / 9) : 0; if (v) { wo.scrollTop += v; bewege(); } }, 16);
    }
    bewege();
  };
  const ende = (ok) => {
    removeEventListener('pointermove', zieh); removeEventListener('pointerup', los); removeEventListener('pointercancel', weg); removeEventListener('keydown', esc, true); clearInterval(rolltT);
    if (!an) return;
    const von = lagen();
    el.style.transform = el.style.width = el.style.height = ''; el.classList.remove('zieht', 'masst'); g.classList.remove('aktiv'); platz.hidden = true;
    A.u.wahl = w.id; A.sperre(false);
    if (ok && ziel && ziel.some((v) => { const a = start.find((x) => x.id === v.id); return a.x !== v.x || a.y !== v.y || a.b !== v.b || a.h !== v.h; })) A.tu(art === 'zug' ? 'Widget verschoben' : 'Größe geändert', () => uebernimm(s, ziel), { male: false });
    A.male(von); setTimeout(() => { gezogen = false; }, 0);
  };
  const los = () => ende(true), weg = () => ende(false), esc = (f) => { if (f.key === 'Escape') { f.stopPropagation(); f.preventDefault(); ende(false); } };
  addEventListener('pointermove', zieh); addEventListener('pointerup', los); addEventListener('pointercancel', weg); addEventListener('keydown', esc, true);
};

/* ---------- Widgets hinzufügen, entfernen, verschieben ---------- */

A.hinzu = (vor, seite) => { // vor: {typ, o, d, b, h}, dazu von: Nummer des Originals
  const s = A.seite(seite || A.u.seite), def = A.widgets[vor.typ], b = grenze(vor.b || def.b, 1, 12), hoch = vor.h || def.h, id = A.neu();
  A.tu('Widget hinzugefügt', () => { s.w.push(Object.assign({ id: id, typ: vor.typ, b: b, h: hoch, o: Object.assign(A.klon(def.o), A.klon(vor.o || {})), d: A.klon(vor.d || {}) }, A.freierPlatz(s, b, hoch))); if (vor.von) A.tafelKopie(A.z, vor.von, id); A.u.wahl = id; A.u.edit = true; });
  const el = document.querySelector('.gitter [data-w="' + id + '"]');
  if (el) { el.scrollIntoView({ block: 'nearest', behavior: A.ruhig() ? 'auto' : 'smooth' }); el.classList.add('neu'); }
  return id;
};
A.entferne = (id) => {
  const f = A.findeW(id); if (!f) return;
  A.tu('Widget entfernt', () => { A.wegwerfen('widget', A.wname(f.w) + ' (' + f.s.name + ')', { seite: f.s.id, w: f.w }); f.s.w.splice(f.s.w.indexOf(f.w), 1); if (!f.w.lade) uebernimm(f.s, A.ordne(masse(f.s))); if (A.u.wahl === id) A.u.wahl = null; }, { sag: A.wname(f.w) + ' entfernt' });
};
A.verdopple = (id) => { const f = A.findeW(id); if (f) A.hinzu({ typ: f.w.typ, o: f.w.o, d: f.w.d, b: f.w.b, h: f.w.h, von: id }, f.s.id); };
A.inLade = (id, rein) => { const f = A.findeW(id); if (!f) return; A.tu(rein ? 'In die Schublade gelegt' : 'Auf die Seite geholt', () => { if (rein) { f.w.lade = true; uebernimm(f.s, A.ordne(masse(f.s))); if (A.u.wahl === id) A.u.wahl = null; } else { Object.assign(f.w, A.freierPlatz(f.s, f.w.b, f.w.h)); delete f.w.lade; } }, { sag: rein ? A.wname(f.w) + ' liegt jetzt in der Schublade' : null }); };
A.umziehen = (id, nach) => { const f = A.findeW(id), z = A.seite(nach); if (!f || !z || z === f.s) return; A.tu('Widget umgezogen', () => { f.s.w.splice(f.s.w.indexOf(f.w), 1); uebernimm(f.s, A.ordne(masse(f.s))); if (!f.w.lade) Object.assign(f.w, A.freierPlatz(z, f.w.b, f.w.h)); z.w.push(f.w); A.u.wahl = null; }, { sag: A.wname(f.w) + ' liegt jetzt auf ' + z.name }); };

/* ---------- Einstellungen links: für das Widget oder die Seite ---------- */

const stufen = (l, wert, a, b, setz, key) => h('div.feld.stufe', h('span', l), h('button.ik', { type: 'button', 'aria-label': l + ' kleiner', 'data-fk': key + '-', disabled: wert <= a, onclick: () => setz(wert - 1) }, ic('minus')), h('b', String(wert)), h('button.ik', { type: 'button', 'aria-label': l + ' größer', 'data-fk': key + '+', disabled: wert >= b, onclick: () => setz(wert + 1) }, ic('plus')));

A.einstW = (w, s, neu) => {
  const def = A.widgets[w.typ] || { felder: [] }, sicht = () => def.felder.filter((f) => !f.wenn || f.wenn(w.o)).map((f) => f.k).join();
  const setz = (k, v, ende, karte) => {
    const war = sicht();
    A.leise('o' + w.id + k, () => { if (v != null && (v !== '' || k in (def.o || {}))) w.o[k] = v; else delete w.o[k]; if (karte && def.mitziehen) def.mitziehen(w, karte, s); });
    A.maleW(w.id);
    if (ende && sicht() !== war) setTimeout(neu, 0);
  };
  const groesse = (k) => (n) => { const l = masse(s), ich = l.find((v) => v.id === w.id); ich[k] = n; A.tu('Größe geändert', () => { if (w.lade) w[k] = n; else uebernimm(s, A.ordne(l, w.id)); }); neu(); };
  const verwandt = def.familie ? Object.values(A.widgets).filter((x) => x.familie === def.familie) : [];
  const zeile = (icon, t, tu, k) => h('button.akt' + (k || ''), { type: 'button', onclick: tu }, ic(icon), t);
  return h('div.einst-in',
    h('p.x.einst-info', def.info || ''),
    def.ohneKopf && w.typ !== 'titel' && w.typ !== 'knopf' ? '' : A.feld({ k: 'titel', l: w.typ === 'knopf' ? 'Beschriftung' : 'Titel', p: def.name }, w.o.titel, (v, e) => setz('titel', v, e)),
    verwandt.length > 1 ? A.feld({ k: 'typ', l: 'Darstellung', t: 'wahl', w: verwandt.map((x) => [x.typ, x.name]) }, w.typ, (v) => { A.tu('Darstellung geändert', () => { const alt = def, n = A.widgets[v]; if (w.o.titel === alt.name) delete w.o.titel; w.typ = v; w.o = Object.assign(A.klon(n.o), w.o); w.b = Math.max(w.b, n.mb || 2); w.h = Math.max(w.h, n.mh || 1); uebernimm(s, A.ordne(masse(s), w.id)); }); neu(); }) : '',
    def.felder.filter((f) => !f.wenn || f.wenn(w.o)).map((f) => A.feld(f, w.o[f.k], (v, e, karte) => setz(f.k, v, e, karte))),
    h('details.mehr', { open: !!A.u.mehrAuf, ontoggle: (e) => { A.u.mehrAuf = e.target.open; } }, h('summary', 'Aussehen und Größe', ic('chevron-down')),
      A.feld({ k: 'flaeche', l: 'Fläche', t: 'seg', w: [['ohne', 'ohne'], ['glas', 'Glas'], ['farbe', 'Farbe']] }, A.flaeche(w), (v) => setz('flaeche', v)), A.feld({ k: 'farbe', l: 'Farbe', t: 'farbe', ohne: 'wie die Seite' }, w.o.farbe || '', (v) => setz('farbe', v)),
      stufen('Breite', w.b, def.mb || 2, 12, groesse('b'), 'b'), stufen('Höhe', w.h, def.mh || 1, 14, groesse('h'), 'h'),
      A.feld({ k: 'hy', l: 'Am Handy', t: 'seg', w: [['offen', 'offen'], ['zeile', 'als Zeile'], ['nie', 'gar nicht']] }, A.handyArt(w, s), (v) => { A.leise('nh' + w.id, () => { w.nh = v === 'nie' ? 1 : 0; if (v === 'nie') delete w.hz; else w.hz = v; }); A.maleW(w.id); })),
    h('div.akte', zeile('copy', 'Verdoppeln', () => A.verdopple(w.id)), zeile('folder', 'Auf eine andere Seite', () => A.frage({ titel: 'Auf welche Seite?', werte: { p: s.id }, felder: [{ k: 'p', l: 'Seite', t: 'seite' }], okT: 'Umziehen', ok: (n) => A.umziehen(w.id, n.p) })), zeile(w.lade ? 'panel-right-open' : 'inbox', w.lade ? 'Auf die Seite holen' : 'In die Schublade', () => A.inLade(w.id, !w.lade)), zeile('star', 'In meine Bibliothek', () => A.merkeWidget(w)), zeile('trash-2', 'Entfernen', () => A.entferne(w.id), '.rot')));
};
A.einstS = (s) => {
  const setz = (k, v) => { A.leise('s' + s.id + k, () => { if (v === '' || v == null) delete s[k]; else s[k] = v; }); A.male(); };
  const eltern = [['', 'keiner, eigener Tab']].concat(A.tabs().filter((x) => x.id !== s.id && x.id !== 'home').map((x) => [x.id, x.name])), akt = (icon, t, tu, k) => h('button.akt' + (k || ''), { type: 'button', onclick: tu }, ic(icon), t);
  if (s.id === 'home') return h('div.einst-in', h('p.s', 'Home gehört dir allein: Leg hier nur hin, was du jeden Tag brauchst. Tippe ein Widget an, um es zu ändern.'), h('div.akte', akt('plus', 'Widget hinzufügen', () => A.bibliothek()), akt('sparkles', 'Extras', () => A.extrasBlatt()), akt('rotate-ccw', 'Home wie am Anfang', () => A.homeFrisch())));
  return h('div.einst-in', A.feld({ k: 'name', l: 'Name' }, s.name, (v) => setz('name', v || 'Ohne Namen')), A.feld({ k: 'auch', l: 'Auch genannt', p: 'zum Beispiel Kurzformen', i: 'Mit Komma getrennt. #Kurzform führt beim Tippen auch hierher.' }, (s.auch || []).join(', '), (v) => { const l = v.split(',').map((x) => x.trim()).filter(Boolean); setz('auch', l.length ? l : ''); }), A.feld({ k: 'frage', l: 'Die Frage dieser Seite', p: 'Was bringt mich weiter?' }, s.frage, (v) => setz('frage', v)), A.feld({ k: 'farbe', l: 'Farbe', t: 'farbe' }, s.farbe, (v) => setz('farbe', v)), A.feld({ k: 'icon', l: 'Symbol', t: 'symbol' }, s.icon, (v) => setz('icon', v)),
    A.feld({ k: 'eltern', l: 'Liegt unter', t: 'wahl', w: eltern }, s.eltern || '', (v) => { if (A.kinder(s.id).length && v) { A.sag('Diese Seite hat selbst Unterseiten.'); return; } setz('eltern', v); }), s.eltern ? A.feld({ k: 'gruppe', l: 'Gruppe', p: 'Term 5' }, s.gruppe, (v) => setz('gruppe', v)) : '', A.feld({ k: 'bis', l: 'Endet am', t: 'datum', i: 'Danach fragt Alex OS, ob du die Seite abschließen willst.' }, s.bis, (v) => setz('bis', v)),
    A.bereichFeld(s), A.feld({ k: 'hy', l: 'Auch am Handy', t: 'schalter' }, !s.nh, (v) => setz('nh', v ? 0 : 1)), s.eltern && (A.seite(s.eltern) || {}).zone ? A.feld({ k: 'vorort', l: 'Vor Ort zuerst zeigen', t: 'schalter', i: 'In ' + A.zoneName(A.seite(s.eltern).zone) + ' geht diese Seite auf, wenn du ' + A.seite(s.eltern).name + ' öffnest.' }, !!s.vorort, (v) => setz('vorort', v ? 1 : '')) : '', A.feld({ k: 'zone', l: 'Uhrzeiten gelten in', t: 'wahl', w: [['', A.zoneName(A.heimZone())]].concat(A.STAEDTE.filter((x) => x[0] !== A.heimZone())) }, s.zone || '', (v) => setz('zone', v)),
    h('div.akte', akt('plus', 'Widget hinzufügen', () => A.bibliothek()), akt('copy', 'Seite verdoppeln', () => A.verdoppleSeite(s.id)), akt('star', 'Als Vorlage merken', () => A.alsVorlage(s.id)), akt('pause', 'Pausieren', () => A.pausiere(s.id)), akt('package-check', 'Abschließen', () => A.abschliessen(s.id)), akt('trash-2', 'In den Papierkorb', () => A.loescheSeite(s.id), '.rot')));
};
let einstKey = '';
const maleEinst = (zwang) => {
  const k = id$('einst'); if (!A.u.edit || innerWidth < 900) { k.hidden = true; k.replaceChildren(); einstKey = ''; return; }
  const f = A.u.wahl ? A.findeW(A.u.wahl) : null, s = A.seite(A.u.seite), key = (f ? f.w.id : 's' + s.id);
  if (!zwang && key === einstKey && k.contains(document.activeElement)) return; // nicht unter den Fingern wegziehen
  const oben = key === einstKey ? (k.querySelector('.einst-in') || {}).scrollTop : 0;
  einstKey = key; k.hidden = false; k.className = 'einst glas p-' + (f ? f.w.o.farbe || s.farbe : s.farbe); k.dataset.w = 'einst';
  k.replaceChildren(h('i.rand'), h('header', f ? h('button.ik', { type: 'button', 'aria-label': 'Zurück zur Seite', title: 'Zurück zur Seite', onclick: () => waehle(null) }, ic('chevron-left')) : ic(s.icon), h('h2', f ? (A.widgets[f.w.typ] || { name: 'Widget' }).name : s.name)), f ? A.einstW(f.w, f.s, () => maleEinst(true)) : A.einstS(s));
  if (oben) k.querySelector('.einst-in').scrollTop = oben;
};
A.einstBlatt = (id) => {
  if (!id) return;
  let b; const f = A.findeW(id); if (!f) return;
  const kiste = h('div'), mal = () => { const g = A.findeW(id); if (!g) { b.zu(); return; } kiste.replaceChildren(A.einstW(g.w, g.s, mal)); };
  mal(); b = A.blatt({ titel: (A.widgets[f.w.typ] || { name: 'Widget' }).name, klasse: 'klein', inhalt: kiste, fuss: [h('span.sp'), h('button.pill.go', { type: 'button', onclick: () => b.zu() }, 'Fertig')] });
};
A.oeffneEinst = (id) => {
  const f = A.findeW(id); if (!f) return;
  A.schliesse();
  if (f.w.lade || f.s.id !== A.u.seite || innerWidth < 900) { A.u.wahl = id; A.einstBlatt(id); return; }
  A.u.edit = true; A.u.wahl = id; A.male();
};
A.bearbeite = (an) => { A.u.edit = an; A.u.wahl = null; A.u.handy = false; if (an) { A.u.neben = null; if (A.u.seite === 'home') A.u.ansicht = 'heute'; A.setzeBereich(A.u.seite, ''); } A.schliesse(); A.male(); A.ortMerken(); };
A.fertig = () => A.bearbeite(false);

/* ---------- Seite zeichnen ---------- */

const pille = (icon, text, tu, eig, klasse) => h('button.pill' + (klasse || ''), Object.assign({ type: 'button', onclick: tu }, eig || {}), icon ? ic(icon) : '', text ? h('span', text) : '');
// Hell, dunkel oder wie das Gerät: ein Knopf, drei Zustände
const THEMA = { auto: ['sun-moon', 'Darstellung: wie dein Gerät', 'hell'], hell: ['sun', 'Darstellung: hell', 'dunkel'], dunkel: ['moon', 'Darstellung: dunkel', 'auto'] };
A.themaKnopf = (nach) => { if (A.stil()) return ''; const t = THEMA[A.licht()]; return pille(t[0], '', () => { A.setzLicht(t[2]); if (nach) nach(); }, { 'aria-label': t[1], title: t[1], 'data-fk': 'thema' }, '.ic'); };
// Läuft der Timer, zeigt der Fokus-Knopf die Zeit
A.fokusKnopf = () => { const u = A.uhrStand(); return u ? h('button.pill.chip-uhr.p-' + A.farbe(u.p), { type: 'button', 'aria-label': 'Laufenden Fokus öffnen', title: u.art === 'pause' ? 'Pause' : A.dataliste([A.pname(u.p), u.t]), 'data-fk': 'fokus', onclick: () => A.fokusAuf() }, h('i.dot'), h('b', { 'data-uhr': 'zeit' }, '')) : pille('timer', 'Fokus', () => A.fokusStart(), { 'data-fk': 'fokus', title: 'Fokus starten (F)' }); };

// „Weniger ist mehr“: sagt beim Bearbeiten, ab wann eine Seite voll wird
const ruhe = (s) => {
  const n = s.w.filter((w) => !w.lade && !['titel', 'links', 'knopf'].includes(w.typ)).length, st = n <= 5 ? 0 : n <= 7 ? 1 : 2;
  return h('span.ruhe.r' + st, { title: 'Bis fünf Widgets bleibt eine Seite ruhig. Was du selten brauchst, passt in die Schublade.' }, h('i'), h('i'), h('i'), h('span', [n + (n === 1 ? ' Widget' : ' Widgets') + ', ruhig', n + ' Widgets, noch gut', n + ' Widgets, ziemlich voll'][st]));
};
// Heute, Jetzt, Projekte und Raum: gibt es nur, wenn die Ansichten unter Extras an sind
A.sichtWahl = () => (A.extra('ansichten') || A.u.ansicht !== 'heute' ? h('div.seg.sicht', { role: 'group', 'aria-label': 'Ansicht' }, [['heute', 'Heute'], ['jetzt', 'Jetzt'], ['projekte', 'Projekte'], ['raum', 'Raum']].map((x) => h('button', { type: 'button', 'aria-pressed': String(A.u.ansicht === x[0]), 'data-fk': 'an' + x[0], onclick: () => { A.u.ansicht = x[0]; A.male(); } }, x[1]))) : '');
// Suche, Gedanke, Bearbeiten und Fokus: oben rechts auf jeder Seite. Hell und dunkel steht unter „Stil und Farbe“.
A.kopfKnoepfe = (s, nr) => [nr ? '' : [h('button.pill.find', { type: 'button', 'aria-label': 'Suchen oder eintippen', title: 'Suchen oder eintippen (Strg K)', 'data-fk': 'find', onclick: () => A.zeileAuf() }, ic('search'), h('span', 'Suchen oder eintippen'), h('kbd', A.mac ? '⌘ K' : 'Strg K')), pille('sticky-note', '', () => A.neuAuf({ gedanke: true }), { 'aria-label': 'Gedanke notieren', title: 'Gedanke notieren (G)', 'data-fk': 'ged' }, '.ic')],
  s.status === 'archiv' ? '' : pille('settings-2', '', () => { if (nr) A.geh(s.id); A.bearbeite(true); }, { 'aria-label': 'Seite bearbeiten', title: 'Seite bearbeiten (E)', 'data-fk': 'be' }, '.ic.bearb'),
  nr ? pille('x', '', () => { A.u.neben = null; A.male(); }, { 'aria-label': 'Zweite Seite schließen', title: 'Schließen' }, '.ic.zu') : A.fokusKnopf()];
const kopf = (s, nr) => {
  const home = s.id === 'home', jetzt = new Date();
  if (A.u.edit && nr === 0) return h('header.top.edit', h('h1', s.name), ruhe(s), h('span.sp'), pille('undo-2', '', A.zurueck, { 'aria-label': 'Rückgängig', title: 'Rückgängig (Strg Z)', 'data-rueck': '1', 'data-fk': 'rk' }, '.ic'), pille('redo-2', '', A.wieder, { 'aria-label': 'Wiederholen', title: 'Wiederholen (Strg Y)', 'data-vor': '1', 'data-fk': 'vo' }, '.ic'), pille('smartphone', 'Handy', () => { A.u.handy = !A.u.handy; A.male(); }, { 'aria-pressed': String(A.u.handy), title: 'So sieht die Seite am Handy aus', 'data-fk': 'hv' }, '.wegeng'), pille('plus', 'Widget', () => A.bibliothek(), { 'data-fk': 'plus' }), pille('check', 'Fertig', A.fertig, { 'data-fk': 'fertig' }, '.go'));
  const eltern = s.eltern && A.seite(s.eltern), teil = A.u.neben, drin = A.imBereich(s.id);
  return h('header.top', A.u.aus && !nr ? h('button.pill.ic', { type: 'button', 'aria-label': A.u.aus.wort, title: A.u.aus.wort, 'data-fk': 'zurt', onclick: A.zurueckAuf }, ic('chevron-left')) : '', eltern ? h('button.lnk.ueber', { type: 'button', onclick: () => geh2(eltern.id, nr) }, eltern.name, ic('chevron-right')) : '',
    home ? h('h1', h('span.zeit', { 'data-jetzt': 'zeit' }, A.uhr(jetzt.getHours() * 60 + jetzt.getMinutes())), h('small', A.WT[jetzt.getDay()] + ', ' + jetzt.getDate() + '. ' + A.MO[jetzt.getMonth()])) : h('h1', s.name, drin ? '' : h('small', s.frage || '')),
    home ? (teil ? '' : A.sichtWahl()) : A.bereichWahl(s, nr),
    h('span.sp'), A.kopfKnoepfe(s, nr));
};
const geh2 = (id, nr) => { if (nr) { A.u.neben = id; A.male(); } else A.geh(id); };

// Eine Reihe, mehr nicht. Was nicht hineinpasst, steht hinter „weitere“, beim Bearbeiten ist alles da.
// Ein Block für Unterseiten führt ins Leere, solange es keine gibt. Dann steht er nur beim Bearbeiten da.
A.ausLade = (s, edit) => s.w.filter((w) => w.lade && (edit || w.typ !== 'unterseiten' || A.kinder(s.id).length));
const schublade = (s, edit) => {
  const l = A.ausLade(s, edit); if (!l.length) return '';
  const vorn = edit || l.length < 7 ? l : l.slice(0, 5), rest = l.slice(vorn.length), icon = (w) => (A.widgets[w.typ] || { icon: 'puzzle' }).icon;
  return h('div.schub', h('span.x', 'Schublade'), vorn.map((w) => h('button.mini.p-' + (w.o.farbe || s.farbe), { type: 'button', 'data-fk': 'l' + w.id, onclick: () => (edit ? waehle(w.id) : A.ladeAuf(w.id)) }, ic(icon(w)), A.wname(w))),
    rest.length ? h('button.mini', { type: 'button', 'aria-haspopup': 'menu', 'data-fk': 'lmehr', onclick: (e) => A.menue(e.currentTarget, rest.map((w) => ({ icon: icon(w), t: A.wname(w), tu: () => A.ladeAuf(w.id) }))) }, rest.length + ' weitere') : '');
};
A.ladeAuf = (id) => { const f = A.findeW(id); if (!f) return; if (f.w.typ === 'notiz') { A.notizGross(f.w, { s: f.s }); return; } const w = A.baueW(f.w, f.s); w.classList.add('imblatt'); A.blatt({ titel: A.wname(f.w), klasse: 'schubblatt', inhalt: w, fuss: [h('span.sp'), h('button.lnk', { type: 'button', onclick: () => { A.schliesse(); A.inLade(id, false); } }, ic('panel-right-open'), 'Auf die Seite holen'), h('button.lnk', { type: 'button', onclick: () => A.oeffneEinst(id) }, ic('settings-2'), 'Einstellungen')] }); };

// Oben auf einer Seite steht höchstens ein Hinweis und, wenn es sie gibt, die Merkzeile und der letzte Gedanke
const hinweis = A.hinweis = (s, nr) => (A.u.edit ? '' : [nr ? '' : seitenHinweis(s), A.hierZeile(s), A.leiseZeilen(s)]);
const seitenHinweis = (s) => {
  if (s.status === 'archiv') return h('div.band.zust', ic('archive'), h('p', h('b', 'Abgeschlossen am ' + A.datJ(s.fertig && s.fertig.am)), [s.fertig && s.fertig.bleibt ? h('span', 'Was bleibt: ' + s.fertig.bleibt) : '', s.fertig && s.fertig.anders ? h('span', 'Nächstes Mal anders: ' + s.fertig.anders) : '']), A.extra('paket') ? h('button.mini', { type: 'button', onclick: () => A.paketAuf(s.id) }, ic('package-check'), 'Paket für Nachfolger') : '', h('button.mini', { type: 'button', onclick: () => A.wiederOeffnen(s.id) }, 'Wieder öffnen'));
  if (s.status === 'pause') return h('div.band.zust', ic('pause'), h('p', h('b', 'Pausiert' + (s.pauseBis ? ' bis ' + A.datJ(s.pauseBis) : '')), h('span', 'To-dos und Termine dieser Seite tauchen auf Home nicht auf.')), h('button.mini', { type: 'button', onclick: () => A.weiter(s.id) }, 'Weitermachen'));
  if (s.bis && A.diff(s.bis) < 0) return h('div.band.zust', ic('flag'), h('p', h('b', s.name + ' ist seit ' + A.dat(s.bis) + ' vorbei.'), h('span', 'Abschließen räumt die Seite ins Archiv.')), h('button.mini', { type: 'button', onclick: () => A.abschliessen(s.id) }, 'Abschließen'));
  if (s.id === 'home' && A.homeHinweis) return A.homeHinweis();
  return A.mappeAngebot(s);
};
const gitter = A.gitter = (s, l, edit, hy) => { const g = h('div.gitter' + (edit ? '.edit' : '') + (hy ? '.hy' : ''), { 'data-seite': s.id }, l.map((w) => A.baueW(w, s, { edit: edit, hy: hy })), h('div.platz', { hidden: true })); if (hy && s.status === 'archiv') nurLesen(g, s.id); return g; };
// Orte, die kein Projekt sind und trotzdem eine eigene Seite haben
const ORTE = { archiv: () => [A.archivKopf(), h('div.wo', A.archiv())], notizen: () => [A.notizortKopf(), h('div.wo.b-notizen', A.notizort())] };
// Am Handy stehen die Widgets einer Projektseite untereinander
const baueSeite = (id, nr) => {
  if (!breit()) return A.handySeite(id);
  const ort = ORTE[id], s = ort ? null : A.seite(id) || A.seite('home'), edit = A.u.edit && nr === 0, drin = s && !edit ? A.imBereich(s.id) : '';
  if (!s) return h('main.page.glas.p-home', { 'data-nr': nr }, h('i.rand'), ort());
  if (drin) return A.baueBereich(s, nr, drin, 'page glas p-' + s.farbe + (nr ? ' ohne' : '') + ' voll', kopf(s, nr));
  // Jeder Stil baut Home auf seine Art. Bearbeitet wird immer im Raster.
  if (s.id === 'home' && nr === 0 && A.daheim()) return A.stilHeim(s);
  let innen, voll = false;
  if (s.id === 'home' && A.u.ansicht !== 'heute' && !edit && nr === 0 && !A.u.neben) { innen = A.ansicht(A.u.ansicht); voll = true; }
  else {
    const l = folge(s), g = gitter(s, l, edit);
    if (s.status === 'archiv' && !edit) nurLesen(g, s.id);
    innen = [hinweis(s, nr), !l.length ? h('div.leerseite', A.perle(s.farbe), h('p', 'Diese Seite ist noch leer.'), pille('plus', 'Widget hinzufügen', () => A.bibliothek(), {}, '.go')) : '', edit && A.u.handy ? h('div.tel', h('div.tel-in', h('b', s.name), g)) : g, schublade(s, edit)];
  }
  return h('main.page.glas.p-' + s.farbe + (nr ? '.ohne' : '') + (voll ? '.voll' : ''), { 'data-nr': nr }, h('i.rand'), kopf(s, nr), edit ? '' : A.stilZeile(s, nr), h('div.wo', innen));
};
// Abgeschlossene Seiten sind zum Nachlesen da: Links gehen, ändern geht erst nach dem Wiederöffnen
const nurLesen = (g, id) => {
  g.querySelectorAll('input, textarea, select').forEach((e) => { e.disabled = true; });
  g.addEventListener('pointerdown', (e) => { if (!e.target.closest('a')) e.stopPropagation(); }, true);
  g.addEventListener('click', (e) => { const k = e.target.closest('a, button'); if (!k || k.matches('a')) return; e.stopPropagation(); e.preventDefault(); A.sag('Diese Seite ist abgeschlossen.', { knopf: 'Wieder öffnen', tu: () => A.wiederOeffnen(id) }); }, true);
};

/* ---------- Tabs ---------- */

const tab = (s, k) => {
  const n = s.id === 'home' ? 0 : A.offeneTodos(s.id).filter((t) => t.st || (t.d && A.diff(t.d) <= 0)).length, an = A.u.seite === s.id || (k === '.nurbild' && (A.seite(A.u.seite) || {}).eltern === s.id);
  return h('a.tab.p-' + s.farbe + (k || ''), { href: '#' + s.id, 'aria-current': an ? 'page' : null, title: s.name, 'data-fk': 'tab' + s.id, onclick: (e) => { if (e.ctrlKey || e.metaKey) return; e.preventDefault(); A.geh(s.id, A.u.seite === s.id ? '' : A.letzterBereich(s.id)); }, oncontextmenu: (e) => { e.preventDefault(); A.seitenMenue(e.currentTarget, s.id); } }, ic(s.icon), h('span', s.name), n ? h('b', { title: n + ' für heute' }, String(n)) : '');
};
// Ein offener Ordner zeigt links, was in ihm liegt
const offen = (s) => A.u.seite === s.id || (A.seite(A.u.seite) || {}).eltern === s.id, darin = (s) => A.kinder(s.id).filter((k) => k.status === 'aktiv').map((k) => tab(k, '.unter'));
const ordner = (s) => [tab(s)].concat(offen(s) ? darin(s) : []);
// „Notizen“ steht gleich hinter Home, beides gehört zu keinem Projekt
const tabNotizen = (k) => h('a.tab.p-home' + (k || ''), { href: '#notizen', 'aria-current': A.u.seite === 'notizen' ? 'page' : null, title: 'Notizen', 'data-fk': 'tabnotizen', onclick: (e) => { if (e.ctrlKey || e.metaKey) return; e.preventDefault(); A.notizenAuf(); } }, ic('notebook-pen'), h('span', 'Notizen')), mitNotizen = (l, k) => [l[0], tabNotizen(k), ...l.slice(1)];
const maleNav = () => {
  // Stehen die Projekte in einem Stil unten oder oben, bekommt der offene Ordner dort eine eigene Zeile
  const T = A.stil(), l = A.tabs(), auf = T && T.reihe && l.find(offen), reihe = auf ? darin(auf) : [];
  const mehr = (k) => h('button.tab' + (k || ''), { type: 'button', title: 'Mehr', 'aria-label': 'Mehr', 'aria-haspopup': 'menu', 'aria-current': A.u.seite === 'archiv' ? 'page' : null, 'data-fk': 'tabmehr', onclick: (e) => A.appMenue(e.currentTarget) }, ic('ellipsis'), h('span', 'Mehr')); // Whiteboard, Archiv und alles, was kein Projekt ist
  id$('side').replaceChildren(h('button.brand', { type: 'button', 'aria-haspopup': 'menu', title: 'Alex OS', 'data-fk': 'marke', onclick: (e) => A.appMenue(e.currentTarget) }, A.perle('home', null, 'f-' + (A.z.x.look.perle || 'x')), h('span', 'Alex OS'), A.standZeichen()),
    h('div.tabs', mitNotizen(T && T.reihe ? l.map((s) => tab(s, offen(s) ? '.offen' : '')) : l.map(ordner))), mehr(), reihe.length ? h('div.unterreihe.p-' + auf.farbe, h('b', auf.name), h('div', reihe)) : '', A.stilNav());
  id$('side').querySelectorAll('.tab:not(.unterreihe .tab)').forEach((e, i, a) => { e.style.setProperty('--i', i); if (!i) id$('os').style.setProperty('--n', a.length); });
  id$('os').classList.toggle('mitreihe', !!reihe.length);
  const S = T ? 0 : A.z.x.look.nav;
  id$('dock').replaceChildren(...(breit() ? [h('i.rand'), h('div', mitNotizen(l.map((s) => tab(s, '.nurbild')), '.nurbild'), mehr('.nurbild'))]
    : A.handyDock()));
  id$('hp').classList.toggle('knopf', S === 2 && breit());
  id$('hp').tabIndex = S === 2 && breit() ? 0 : -1;
};

/* ---------- Alles zeichnen, Fokus und Rollstand behalten ---------- */

let gesperrt = 0, spaeter = false;
A.sperre = (an) => { gesperrt = Math.max(0, gesperrt + (an ? 1 : -1)); if (!gesperrt && spaeter) { spaeter = false; A.male(); } };
const lagen = () => { const m = new Map(); document.querySelectorAll('.gitter [data-w]').forEach((e) => m.set(e.dataset.w, e.getBoundingClientRect())); return m; };
const merke = () => {
  const a = document.activeElement, m = { rolle: new Map(), wo: [] };
  document.querySelectorAll('#flaeche .wo').forEach((w) => m.wo.push(w.scrollTop));
  document.querySelectorAll('#flaeche [data-w]').forEach((w) => w.querySelectorAll('.rolle').forEach((r, i) => { if (r.scrollTop) m.rolle.set(w.dataset.w + i, r.scrollTop); }));
  if (a && a.dataset && a.dataset.fk && !a.closest('dialog')) {
    const k = a.closest('[data-w]'); m.w = k ? k.dataset.w : ''; m.fk = a.dataset.fk;
    m.nr = [...(k || document).querySelectorAll('[data-fk]')].filter((x) => x.dataset.fk === m.fk && (k || !x.closest('[data-w]'))).indexOf(a);
    try { m.a = a.selectionStart; m.b = a.selectionEnd; } catch (e) { /* kein Textfeld */ }
  }
  const n = a && a.closest && a.closest('[data-w] .nedit'); if (n && !a.closest('dialog')) m.nz = { w: n.closest('[data-w]').dataset.w, wo: n.nz.wo() }; // mitten in einer Notiz
  return m;
};
const stelle = (m) => {
  document.querySelectorAll('#flaeche .wo').forEach((w, i) => { if (m.wo[i]) w.scrollTop = m.wo[i]; });
  document.querySelectorAll('#flaeche [data-w]').forEach((w) => w.querySelectorAll('.rolle').forEach((r, i) => { const t = m.rolle.get(w.dataset.w + i); if (t) r.scrollTop = t; }));
  if (document.querySelector('dialog[open]')) return;
  if (m.nz) { const e = document.querySelector('#flaeche [data-w="' + m.nz.w + '"] .nedit'); if (e) e.nz.hin(m.nz.wo); return; }
  if (!m.fk) return;
  const k = m.w ? document.querySelector('[data-w="' + m.w + '"]') : document; if (!k) return;
  const l = [...k.querySelectorAll('[data-fk]')].filter((x) => x.dataset.fk === m.fk && (m.w || !x.closest('[data-w]'))), e = l[m.nr] || l[0];
  if (e) { e.focus({ preventScroll: true }); if (m.a != null && e.setSelectionRange) { try { e.setSelectionRange(m.a, m.b); } catch (x) { /* Datum und Zahl können das nicht */ } } }
};
// Tauscht nur aus, was neu ist. Was stehen bleibt, verlässt das Dokument nie, sonst verlöre der Schreibbereich Cursor und Rollstand.
const stelleHin = (f, l) => { [...f.children].forEach((e) => { if (!l.includes(e)) e.remove(); }); l.forEach((e, i) => { if (f.children[i] !== e) f.insertBefore(e, f.children[i] || null); }); };
let gemalt = '';
A.male = (von) => { festBreite = innerWidth; try { maleAlles(von); } finally { festBreite = 0; } };
const maleAlles = (von) => {
  if (!A.bereit) return;
  A.fortNeu();
  if (gesperrt) { spaeter = true; return; }
  if (breit() && A.u.seite === 'projekte') { A.u.seite = 'home'; A.u.ansicht = 'projekte'; }
  if (!ORTE[A.u.seite] && A.u.seite !== 'projekte' && !A.seite(A.u.seite)) { A.u.seite = 'home'; A.u.edit = false; }
  if (!breit()) A.u.edit = false; // gebaut wird am großen Bildschirm
  if (A.u.neben && (!A.seite(A.u.neben) || !breit())) A.u.neben = null;
  if (ORTE[A.u.seite]) A.u.edit = false;
  const ort = A.u.seite + A.u.edit + A.u.handy + A.u.ansicht + '/' + A.u.bereich, gleich = ort === gemalt, m = merke(), alt = von instanceof Map ? von : gleich && A.u.edit ? lagen() : null;
  if (!gleich) m.wo = [];
  gemalt = ort;
  A.kleide(); maleNav();
  const f = id$('flaeche'), seiten = [baueSeite(A.u.seite, 0)];
  if (A.u.neben) seiten.push(teiler(), baueSeite(A.u.neben, 1));
  stelleHin(f, seiten);
  f.style.setProperty('--teil', (A.u.neben ? A.u.teil * 100 : 100) + '%');
  document.querySelectorAll('.wo').forEach((w) => waechter.observe(w));
  legeAlle(); maleEinst();
  document.querySelectorAll('dialog .imblatt').forEach((e) => { const g = A.findeW(e.dataset.w); if (g) { const n = A.baueW(g.w, g.s); n.classList.add('imblatt'); e.replaceWith(n); } });
  A.zeigeRueck(); stelle(m); A.beiMale.forEach((f) => f());
  if (A.uhrTick) A.uhrTick();
  A.tafelMale();
  // Beim Bearbeiten gleiten Widgets an ihren neuen Platz
  if (alt && !A.ruhig()) document.querySelectorAll('.gitter.weit [data-w]').forEach((e) => { const a = alt.get(e.dataset.w); if (!a) return; const b = e.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top; if (Math.abs(dx) + Math.abs(dy) > 2 && e.animate) e.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'none' }], { duration: 200, easing: 'cubic-bezier(.2,.8,.3,1)' }); });
};
const waechter = new ResizeObserver(() => { cancelAnimationFrame(waechter.t); waechter.t = requestAnimationFrame(legeAlle); });
A.zeigeRueck = () => { document.querySelectorAll('[data-rueck]').forEach((b) => { b.disabled = !A.rueck.length; }); document.querySelectorAll('[data-vor]').forEach((b) => { b.disabled = !A.vor.length; }); };
A.schliesse = () => { document.querySelectorAll('dialog[open]').forEach((d) => d.close()); const m = document.querySelector('.menue'); if (m) m.remove(); };

// Zwei Seiten nebeneinander: die Linie dazwischen lässt sich ziehen
const teiler = () => {
  const setz = (t) => { A.u.teil = grenze(t, 0.28, 0.72); id$('flaeche').style.setProperty('--teil', A.u.teil * 100 + '%'); };
  return h('div.teiler', { role: 'separator', tabindex: 0, 'aria-orientation': 'vertical', 'aria-label': 'Breite der beiden Seiten', 'aria-valuenow': Math.round(A.u.teil * 100), 'aria-valuemin': 28, 'aria-valuemax': 72, 'data-fk': 'teiler',
    onkeydown: (e) => { const r = { ArrowLeft: -0.03, ArrowRight: 0.03 }[e.key]; if (r) { e.preventDefault(); setz(A.u.teil + r); e.currentTarget.setAttribute('aria-valuenow', Math.round(A.u.teil * 100)); } }, ondblclick: () => setz(0.5),
    onpointerdown: (e) => { const t = e.currentTarget, r = id$('flaeche').getBoundingClientRect(); t.setPointerCapture(e.pointerId); const z = (f) => setz((f.clientX - r.left) / r.width), los = () => { t.removeEventListener('pointermove', z); t.removeEventListener('pointerup', los); t.removeEventListener('pointercancel', los); }; t.addEventListener('pointermove', z); t.addEventListener('pointerup', los); t.addEventListener('pointercancel', los); } }, h('i'));
};
A.daneben = (id) => { if (!breit()) { A.sag('Zwei Seiten nebeneinander gehen am großen Bildschirm.'); return; } A.u.edit = false; A.u.neben = id; A.u.teil = 0.5; A.male(); };

// bereich: ein Ort auf der Seite, siehe bereiche.js. teil: die Stelle darin, etwa ein Artikel.
// aus: woher man kommt, {wort, auf}, und der Ort dahinter. Solange man auf der Seite bleibt, führt Zurück wieder hinein.
A.geh = (id, bereich, teil, aus) => {
  if (!bereich && A.vorOrt(id)) id = A.vorOrt(id).id;
  if (!ORTE[id] && !(id === 'projekte' && !breit()) && !A.seite(id)) id = 'home';
  if (aus) A.u.aus = Object.assign(aus, { seite: id }); else if (A.u.aus && A.u.aus.seite !== id) A.u.aus = null;
  A.u.edit = false; A.u.handy = false; A.u.wahl = null; A.u.seite = id; if (A.u.neben === id) A.u.neben = null;
  A.setzeBereich(id, bereich || '');
  const B = A.bereiche[A.u.bereich]; if (B && B.hin && teil != null) B.hin(A.seite(id), teil);
  A.schliesse(); A.male(); A.ortMerken();
};
A.zumProjekt = (p, aus) => A.geh(p, '', null, Object.assign(aus, { ort: A.ortSchreiben() }));
A.zurueckAuf = () => { const x = A.u.aus, o = x && A.ortLesen(x.ort); if (!x) return; if (o) A.geh(o.seite, o.bereich, o.teil); else A.geh(x.ort); A.u.aus = null; x.auf(); };

/* ---------- Menüs ---------- */

A.seitenMenue = (knopf, id) => {
  const s = A.seite(id); if (!s) { A.appMenue(knopf); return; }
  const l = A.tabs(), i = l.indexOf(s), schieb = (r) => A.tu('Tabs sortiert', () => { const n = l.slice(); n.splice(i + r, 0, n.splice(i, 1)[0]); n.forEach((x, k) => { x.nr = k; }); }), da = s.status !== 'archiv', punkte = [];
  if (da && breit()) punkte.push({ icon: 'settings-2', t: 'Bearbeiten', k: 'E', tu: () => { if (A.u.seite !== id) A.geh(id); A.bearbeite(true); } });
  if (breit() && A.extra('geteilt')) punkte.push({ icon: 'columns-2', t: A.u.seite === id ? 'Zweite Seite daneben' : 'Daneben öffnen', tu: () => { if (A.u.seite !== id) { A.daneben(id); return; } const z = A.tabs().filter((x) => x.id !== id); A.frage({ titel: 'Was soll daneben stehen?', werte: { p: z[0].id }, felder: [{ k: 'p', l: 'Seite', t: 'seite' }], okT: 'Öffnen', ok: (n) => A.daneben(n.p) }); } });
  if (id !== 'home' && da) {
    punkte.push({ icon: 'bookmark', t: s.hier ? 'Merkzeile ändern' : 'Hier weitermachen …', tu: () => A.hierFrage(id) });
    punkte.push({ icon: 'copy', t: 'Verdoppeln', tu: () => A.verdoppleSeite(id) }, { icon: 'star', t: 'Als Vorlage merken', tu: () => A.alsVorlage(id) });
    if (i > 1) punkte.push({ icon: 'arrow-up', t: 'Tab nach oben', tu: () => schieb(-1) });
    if (i > 0 && i < l.length - 1) punkte.push({ icon: 'arrow-down', t: 'Tab nach unten', tu: () => schieb(1) });
    punkte.push('-', s.status === 'pause' ? { icon: 'play', t: 'Weitermachen', tu: () => A.weiter(id) } : { icon: 'pause', t: 'Pausieren', tu: () => A.pausiere(id) }, { icon: 'package-check', t: 'Abschließen', tu: () => A.abschliessen(id) });
  }
  const pdf = { icon: 'file-down', t: 'Als PDF sichern', tu: () => A.pdfAuf(id === 'home' ? { umfang: 'alles' } : { seite: id }) };
  if (da) { const n = punkte.findIndex((x) => x.icon === 'copy'); punkte.splice(n < 0 ? punkte.length : n, 0, pdf); }
  if (!da && A.extra('paket')) punkte.push({ icon: 'package-check', t: 'Paket für Nachfolger', tu: () => A.paketAuf(id) });
  if (!da) punkte.push({ icon: 'package-open', t: 'Wieder öffnen', tu: () => A.wiederOeffnen(id) }, pdf, { icon: 'star', t: 'Als Vorlage merken', tu: () => A.alsVorlage(id) }, '-', { icon: 'trash-2', t: 'In den Papierkorb', rot: true, tu: () => A.loescheSeite(id) });
  A.menue(knopf, punkte);
};
const appPunkte = () => [{ icon: 'mic', t: 'Check-in', tu: () => A.checkinAuf() }, { icon: 'sticky-note', t: 'Gedanken', tu: () => A.gedankenAuf() }, { icon: 'sticky-notes', t: 'Whiteboard', k: breit() ? 'W' : '', tu: () => A.tafel() }, { icon: 'plus', t: 'Neue Seite', k: breit() ? 'N' : '', tu: () => A.neueSeite() }, { icon: 'layers', t: 'Aufräumen', tu: () => A.aufraeumen() }, { icon: 'archive', t: 'Archiv', tu: () => A.geh('archiv') }, '-', { icon: 'swatch-book', t: 'Stil und Farbe', tu: () => A.stilAuf() }, { icon: 'sparkles', t: 'Extras', tu: () => A.extrasBlatt() }, A.extra('look') && !A.stil() && { icon: 'palette', t: 'Look', tu: () => A.lookAuf() }, { icon: 'cable', t: 'Verbindungen', tu: () => A.verbindungen() }, { icon: 'folder-down', t: 'Sicherung und Daten', tu: () => A.datenBlatt() }, A.installierbar() && { icon: 'download', t: 'Als App installieren', tu: () => A.installiere() }, { icon: 'circle-question-mark', t: 'Hilfe und Tasten', k: breit() ? '?' : '', tu: () => A.hilfe() }];
A.appMenue = (knopf) => A.menue(knopf, appPunkte());

/* ---------- Tasten und Start ---------- */

const imFeld = (e) => e.target.closest && e.target.closest('input:not([type=checkbox]):not([type=range]),textarea,select,[contenteditable]');
const tasten = (e) => {
  const strg = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(), dialog = document.querySelector('dialog[open]');
  if (strg && k === 'k') { e.preventDefault(); if (!dialog && A.bereit) A.zeileAuf(); return; }
  if (dialog || !A.bereit) return;
  if (strg && k === 'z' && !imFeld(e)) { e.preventDefault(); if (e.shiftKey) A.wieder(); else A.zurueck(); return; }
  if (strg && k === 'y' && !imFeld(e)) { e.preventDefault(); A.wieder(); return; }
  if (strg || e.altKey || imFeld(e)) return;
  if (e.key === 'Escape') { if (id$('look').hidden === false) { A.lookZu(); return; } if (A.u.edit) { if (A.u.wahl) waehle(null); else A.fertig(); } else if (A.u.ruhe) { A.u.ruhe = false; A.male(); } else if (A.u.neben) { A.u.neben = null; A.male(); } return; }
  if (k === 'e' && !ORTE[A.u.seite] && A.seite(A.u.seite).status !== 'archiv') { e.preventDefault(); A.bearbeite(!A.u.edit); } else if (k === 'f') { e.preventDefault(); A.fokusStart(); } else if (k === 'g') { e.preventDefault(); A.neuAuf({ gedanke: true }); } else if (k === 'w') { e.preventDefault(); A.tafel(); } else if (k === 'n') { e.preventDefault(); A.neueSeite(); } else if (k === 's' && A.extra('standby')) { e.preventDefault(); A.standby(); } else if (k === '+' && A.u.edit) { e.preventDefault(); A.bibliothek(); } else if (e.key === '?') { e.preventDefault(); A.hilfe(); } else if (/^[1-9]$/.test(k)) { const s = A.tabs()[+k - 1]; if (s) { e.preventDefault(); A.geh(s.id); } }
};

// Hört auf Tasten, Größe, hell und dunkel und die Uhr. Läuft einmal beim Start.
A.lausche = () => {
  document.addEventListener('keydown', tasten);
  addEventListener('hashchange', () => { const n = decodeURIComponent(location.hash.slice(1)); if (A.geraeteLink(n)) return; if (/^auf=/.test(n)) { history.replaceState(null, '', '#' + A.ortSchreiben()); if (A.bereit) A.aufEintrag(n.slice(4)); return; } if (n === 'whiteboard') { A.tafel(); return; } if (!A.bereit || n === A.ortSchreiben()) return; if (A.u.aus && A.u.aus.ort === n) { A.zurueckAuf(); return; } const o = A.ortLesen(n); if (o) A.geh(o.seite, o.bereich, o.teil); else if (ORTE[n] || n === 'projekte') A.geh(n); });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => A.kleide());
  let b0 = innerWidth; addEventListener('resize', () => { const a = [760, 900, 1180].some((g) => (b0 < g) !== (innerWidth < g)); b0 = innerWidth; if (a) A.male(); });
  // Der Glanzpunkt der Perlen folgt der Maus
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || A.ruhig()) return; const os = id$('os'); os.style.setProperty('--hx', (25 + e.clientX / innerWidth * 24).toFixed(1) + '%'); os.style.setProperty('--hy', (14 + e.clientY / innerHeight * 16).toFixed(1) + '%'); }, { passive: true });
  // Jede Minute rückt die Uhr weiter, um Mitternacht beginnt ein neuer Tag
  let min = -1; setInterval(() => { const d = new Date(), m = d.getHours() * 60 + d.getMinutes(); if (m === min) return; document.querySelectorAll('[data-jetzt]').forEach((x) => { x.textContent = A.uhr(m); }); if (min >= 0 && m < min) { A.pruefe(); A.male(); } else if (min >= 0) A.neueMinute(m); if (min >= 0) A.weckTick(); min = m; }, 1000);
};
