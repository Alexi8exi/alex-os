/* Alex OS: das Handy. Nur das Nötigste: Heute, Plus und Projekte. Lange Seiten schrumpfen auf Zeilen, die sich öffnen. Dazu Aufräumen per Wischen. */
'use strict';

const rund = (icon, text, tu, fk) => h('button.pill.ic', { type: 'button', 'aria-label': text, title: text, 'data-fk': fk || icon, onclick: tu }, ic(icon));
const seiteH = (farbe, kopf, ...innen) => h('main.hs.p-' + farbe, { 'data-nr': 0 }, h('header.phh', kopf), h('div.wo', ...innen));

A.handySeite = (id) => {
  if (id === 'projekte') return seiteH('home', [h('h1', 'Projekte'), A.standZeichen(), rund('ellipsis', 'Mehr', (e) => A.appMenue(e.currentTarget), 'mehr')], projekte());
  if (id === 'archiv') return seiteH('home', [rund('chevron-left', 'Zurück', () => A.geh('projekte'), 'zur'), h('h1', 'Archiv')], A.archiv());
  if (id === 'notizen') return seiteH('home', [rund('chevron-left', 'Zurück', () => { const von = (A.u.nz || {}).von; A.geh(A.seite(von) ? von : 'projekte'); }, 'zur'), h('h1', 'Notizen')], A.notizort());
  const s = A.seite(id) || A.seite('home');
  if (s.id !== 'home') {
    const drin = A.imBereich(s.id), kopf = [rund('chevron-left', A.u.aus ? A.u.aus.wort : 'Zurück', () => (A.u.aus ? A.zurueckAuf() : drin ? (A.bereiche[drin].zurueck && A.bereiche[drin].zurueck(s)) || A.geh(s.id) : A.geh(s.eltern && A.seite(s.eltern) ? s.eltern : 'projekte')), 'zur'), h('h1', s.name), rund('ellipsis', 'Mehr zu dieser Seite', (e) => A.seitenMenue(e.currentTarget, s.id), 'mehr'), A.bereichWahl(s, 0)];
    return drin ? A.baueBereich(s, 0, drin, 'hs p-' + s.farbe, h('header.phh', kopf)) : seiteH(s.farbe, kopf, A.handyGitter(s));
  }
  if (A.stil()) return A.stilHandy(s);
  const j = new Date();
  return seiteH('home', [h('h1', h('span', { 'data-jetzt': 'zeit' }, A.uhr(j.getHours() * 60 + j.getMinutes())), h('small', A.dat(A.heute()))), A.standZeichen(), rund('search', 'Suchen oder eintippen', () => A.zeileAuf(), 'suche'), A.fokusKnopf()], A.handyGitter(s));
};
A.handyDock = () => { const an = A.u.seite === 'home', k = (id, t, da) => h('button', { type: 'button', 'aria-current': da ? 'page' : null, 'data-fk': 'dk' + id, onclick: () => { A.u.anders = 0; A.u.sucht = ''; A.geh(id); } }, t); return [h('i.rand'), h('div', k('home', 'Heute', an), h('button.plus', { type: 'button', 'aria-label': 'Neu', 'data-fk': 'dkplus', onclick: () => A.neuAuf() }, ic('plus')), k('projekte', 'Projekte', !an))]; };

/* ---------- Eine Seite am Handy: nächster Schritt, To-dos, Fristen und Links offen, alles andere eine Zeile, die sich öffnet ---------- */

const OFFEN = ['todos', 'eines', 'termine', 'kommt', 'ablauf', 'links', 'unterseiten', 'weiterschreiben', 'gewohnheiten', 'passt', 'knopf'];
A.handyArt = (w, s) => (w.nh ? 'nie' : w.hz ? w.hz : s.id === 'home' || (OFFEN.includes(w.typ) && !w.lade) ? 'offen' : 'zeile');
// Was in der Zeile klein darunter steht, damit man nicht erst öffnen muss
const kurz = (w, s) => {
  const l = Array.isArray(w.d.l) ? w.d.l : [];
  if (w.typ === 'schritte' || w.typ === 'checkliste') { const n = l.find((e) => !e.ok); return !l.length ? '' : n ? l.filter((e) => e.ok).length + ' von ' + l.length + ', als Nächstes: ' + n.t : 'alles erledigt'; }
  if (w.typ === 'meilen') { const n = l.filter((e) => e.d && e.d >= A.heute()).sort((a, b) => a.d.localeCompare(b.d))[0]; return n ? n.t + ' ' + A.wann(n.d) : ''; }
  if (w.typ === 'countdown' && w.o.datum) return A.wann(w.o.datum);
  if (w.typ === 'notiz') return A.nKurz(A.notizVon(w)) || '';
  if (w.typ === 'dran') { const n = A.faelligeLeute(w.o.alle ? null : s.id).length + A.ansprachSeiten(w.o.alle ? null : s.id).reduce((x, z) => x + z.dran, 0); return n ? n + (n === 1 ? ' wartet auf dich' : ' warten auf dich') : ''; }
  if ((w.typ === 'uebergabe' && w.o.art !== 'stand' && w.o.art !== 'abgabe') || w.typ === 'zeitstrahl') return A.vertretungWort(A.vertretungStand(s.id));
  if (w.typ === 'zeigen') return w.o.klein || w.o.gross || '';
  if (w.typ === 'ablauf') return A.mappeWort(l);
  if (w.typ === 'kurse') return A.kursStand(s.id);
  return l.length && l[0] && l[0].t ? l.length + (l.length === 1 ? ' Eintrag' : ' Einträge') : '';
};
const oeffner = (w, s) => { const k = kurz(w, s); return h('button.zl.p-' + (w.o.farbe || s.farbe), { type: 'button', 'data-fk': 'z' + w.id, onclick: () => A.ladeAuf(w.id) }, ic((A.widgets[w.typ] || { icon: 'puzzle' }).icon), h('span', h('b', A.wname(w)), k ? h('small', k) : ''), ic('chevron-right', 'zr-r')); };
// Unterseiten stehen am Laptop als Reiter, hier als Zeilen, wenn sie nicht schon als Kacheln auf der Seite liegen
const unterZeile = (k) => { const n = A.naechsterSchritt(k.id); return h('button.zl.p-' + k.farbe, { type: 'button', 'data-fk': 'us' + k.id, onclick: () => A.geh(k.id) }, ic(k.icon), h('span', h('b', k.name), h('small', n.leer ? k.frage || 'nichts offen' : n.t)), ic('chevron-right', 'zr-r')); };
A.handyGitter = (s) => {
  const unter = s.id === 'home' || s.w.some((w) => w.typ === 'unterseiten' && !w.nh) ? [] : A.kinder(s.id).filter((k) => k.status === 'aktiv' && !k.nh);
  const alle = A.folge(s), auf = alle.filter((w) => A.handyArt(w, s) === 'offen'), zu = alle.concat(A.ausLade(s)).filter((w) => A.handyArt(w, s) === 'zeile'), P = s.id === 'home' || auf.some((w) => w.typ === 'kommt') ? [] : A.naechstePunkte(s.id);
  // Liegen die To-dos dieser Seite in einem Brett oder in der Schublade, stehen hier trotzdem die nächsten drei
  if (s.id !== 'home' && !s.w.some((w) => w.typ === 'todos' && !w.lade) && A.offeneTodos(s.id).length) auf.push({ id: 'hy-todos', typ: 'todos', x: 0, y: 0, b: 5, h: 5, o: {}, d: {} });
  // Lägen hier nur Zeilen zum Antippen, geht die erste gleich auf
  const erst = auf.length || s.id === 'home' ? -1 : zu.findIndex((w) => !w.lade && !w.hz); if (erst >= 0) auf.push(...zu.splice(erst, 1));
  return [A.hinweis(s, 0), A.kommtOben(s), P.length ? h('section.naechst', h('h2.zwh', 'Nächster Schritt'), P.map(A.punktZeile)) : '', auf.length ? A.gitter(s, auf, false, true) : zu.length || unter.length ? '' : h('div.leerseite', A.perle(s.farbe), h('p', 'Diese Seite ist noch leer.')), zu.length || unter.length ? h('section.mehrl', auf.length ? h('h2.zwh', 'Mehr auf dieser Seite') : '', h('div', unter.map(unterZeile), zu.map((w) => oeffner(w, s)))) : ''];
};

/* ---------- Projekte: oben die Suche, darunter eine Zeile je Projekt mit dem nächsten Schritt ---------- */

const projekte = () => {
  const liste = h('div.plist'), leeren = h('button.ik', { type: 'button', 'aria-label': 'Suche leeren', onclick: () => { feld.value = ''; A.u.sucht = ''; mal(); feld.focus(); } }, ic('x'));
  const feld = h('input', { type: 'text', inputmode: 'search', enterkeyhint: 'search', value: A.u.sucht || '', placeholder: 'Alles durchsuchen', 'aria-label': 'Alles durchsuchen', autocomplete: 'off', 'data-fk': 'psuche', oninput: () => { A.u.sucht = feld.value; mal(); }, onkeydown: (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); feld.blur(); } } });
  const mal = () => {
    const q = feld.value.trim(), T = q ? A.treffer(q, 20) : []; leeren.hidden = !q;
    liste.replaceChildren(...(q ? T.map((x) => h('button.zl' + (x.f ? '.p-' + x.f : ''), { type: 'button', onclick: x.tu }, x.f ? h('i.dot') : ic(x.i), h('span', h('b', x.t), x.s ? h('small', x.s) : ''), ic('chevron-right', 'zr-r'))).concat(h('button.zl.neu', { type: 'button', onclick: () => A.neuAuf({ text: q }) }, ic('plus'), h('span', h('b', '„' + q + '“ neu anlegen'), T.length ? '' : h('small', 'Nichts gefunden'))))
      : [notizen(), mappe()].filter(Boolean).concat(A.tabs().filter((s) => s.id !== 'home' && !s.nh).map((s) => { const n = A.naechsterSchritt(s.id); return h('button.zl.p-' + s.farbe, { type: 'button', 'data-fk': 'p' + s.id, onclick: () => A.geh(s.id) }, ic(s.icon), h('span', h('b', s.name), h('small', s.hier ? 'Weiter: ' + s.hier.t : n.leer ? 'nichts offen' : A.dataliste([n.t, n.s === 'offen' ? '' : n.s]))), ic('chevron-right', 'zr-r')); }))));
  };
  const notizen = () => { const n = A.notizen().find((x) => x.am && !x.kommt); return h('button.zl.p-home', { type: 'button', 'data-fk': 'pnotizen', onclick: () => A.notizenAuf() }, ic('notebook-pen'), h('span', h('b', 'Notizen'), h('small', n ? 'Zuletzt: ' + n.t : 'Meetings, Gedanken, PDFs und Handschrift')), ic('chevron-right', 'zr-r')); };
  const mappe = () => { const l = A.mappen().flatMap((m) => m.l); return l.some((e) => e.f) ? h('button.zl.p-home', { type: 'button', 'data-fk': 'pmappe', onclick: () => A.mappeAuf() }, ic('id-card'), h('span', h('b', 'Dokumente'), h('small', l.filter((e) => e.f).map((e) => e.t).join(', '))), ic('chevron-right', 'zr-r')) : ''; };
  mal();
  return [h('label.such', ic('search'), feld, leeren), liste];
};

/* ---------- Aufräumen: alte To-dos ohne Tag, eine Karte nach der anderen ---------- */

const alter = (t) => (t.nr > 1e12 ? Math.max(0, Math.round((Date.now() - t.nr) / 864e5)) : 0);
// Was vier Wochen ohne Tag liegt. Was aus Notion kam (auf), gleich am Anfang.
A.alte = () => A.offeneTodos().filter((t) => !t.d && !t.st && (t.auf || alter(t) >= 28) && !(t.ruht && t.ruht > A.heute())).sort((a, b) => a.nr - b.nr);
A.aufraeumen = () => {
  const n = { woche: 0, spaeter: 0, archiv: 0 }, gesamt = A.alte().length, kiste = h('div.auf'), wohin = { woche: ['Diese Woche', 'calendar-check'], spaeter: ['Später', 'clock'], archiv: ['Archiv', 'archive'] };
  let zu = false;
  const tu = (t, w, karte) => {
    if (zu) return; zu = true;
    const fertig = () => {
      zu = false; n[w] += 1;
      const so = A.plus(A.montag(A.heute()), 6), ziel = so === A.heute() ? A.plus(so, 7) : so;
      A.tu('Aufgeräumt: ' + t.t, () => { if (w === 'woche') t.d = ziel; else if (w === 'spaeter') t.ruht = A.plus(A.heute(), 28); else t.ablage = A.heute(); }, { sag: '„' + t.t + '“ ' + { woche: 'steht bis ' + A.dat(ziel), spaeter: 'kommt in vier Wochen wieder', archiv: 'liegt im Archiv' }[w] });
    };
    if (!karte || A.ruhig()) { fertig(); return; }
    karte.style.transition = 'transform .22s ease-in, opacity .22s'; karte.style.transform = { woche: 'translate(120%, 20px) rotate(14deg)', spaeter: 'translate(-120%, 20px) rotate(-14deg)', archiv: 'translate(0, -120%)' }[w]; karte.style.opacity = '0'; setTimeout(fertig, 200);
  };
  const mal = () => {
    const l = A.alte(), t = l[0], summe = n.woche + n.spaeter + n.archiv;
    if (!t) { kiste.replaceChildren(h('div.aufl', A.perle('home', { '--gr': '96px' }), h('h2', 'Aufgeräumt'), h('p.s', summe ? A.dataliste([n.woche ? n.woche + ' diese Woche' : '', n.spaeter ? n.spaeter + ' später' : '', n.archiv ? n.archiv + ' im Archiv' : '']) : 'Nichts Altes ohne Tag.'))); return; }
    const stempel = h('b.stempel'), karte = h('article.stk.p-' + A.farbe(t.p), { tabindex: 0, 'aria-label': t.t }, h('p.wann', h('i.dot'), A.pname(t.p)), h('h3', t.t), A.nLeer(t.notiz) ? '' : h('p.s', A.nKurz(t.notiz)), h('p.s', 'seit ' + alter(t) + ' Tagen ohne Tag'), stempel);
    let x0 = 0, y0 = 0, x = 0, y = 0, an = false;
    const wo = () => (y < -80 && Math.abs(y) > Math.abs(x) ? 'archiv' : x > 80 ? 'woche' : x < -80 ? 'spaeter' : '');
    karte.addEventListener('pointerdown', (e) => { if (e.button) return; an = true; x0 = e.clientX; y0 = e.clientY; x = y = 0; karte.style.transition = 'none'; karte.setPointerCapture(e.pointerId); });
    karte.addEventListener('pointermove', (e) => { if (!an) return; x = e.clientX - x0; y = e.clientY - y0; karte.style.transform = 'translate(' + x + 'px,' + Math.min(20, y) + 'px) rotate(' + (x / 22).toFixed(1) + 'deg)'; const w = wo(); stempel.textContent = w ? wohin[w][0] : ''; stempel.className = 'stempel ' + w; });
    const los = (e) => { if (!an) return; an = false; const w = e.type === 'pointerup' ? wo() : ''; if (w) tu(t, w, karte); else { if (Math.hypot(x, y) < 6 && e.type === 'pointerup') A.todoFrage(t.id); karte.style.transition = 'transform .2s'; karte.style.transform = ''; stempel.textContent = ''; } };
    karte.addEventListener('pointerup', los); karte.addEventListener('pointercancel', los);
    kiste.replaceChildren(h('p.s.aufs', summe + ' von ' + (summe + l.length) + ' sortiert'), h('div.stapel', l.length > 2 ? h('i.hinten2') : '', l.length > 1 ? h('i.hinten1') : '', karte),
      h('div.wahl', [['spaeter', 'ArrowLeft'], ['archiv', 'ArrowUp'], ['woche', 'ArrowRight']].map((w) => h('button' + (w[0] === 'woche' ? '.ja' : ''), { type: 'button', 'data-fk': 'w' + w[0], 'aria-keyshortcuts': w[1], onclick: () => tu(t, w[0], karte) }, h('i', ic(wohin[w[0]][1])), wohin[w[0]][0]))));
  };
  const b = A.blatt({ titel: 'Aufräumen', klasse: 'aufb', inhalt: kiste, beimZu: () => A.beiMale.delete(mal) });
  b.el.addEventListener('keydown', (e) => { const w = { ArrowLeft: 'spaeter', ArrowRight: 'woche', ArrowUp: 'archiv' }[e.key], t = A.alte()[0]; if (w && t) { e.preventDefault(); tu(t, w, kiste.querySelector('.stk')); } });
  A.beiMale.add(mal); mal();
};
