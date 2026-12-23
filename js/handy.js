/* Alex OS: das Handy. Drei Bereiche: Heute, Plus und Projekte. Dazu Aufräumen per Wischen. */
'use strict';

const rund = (icon, text, tu, fk) => h('button.pill.ic', { type: 'button', 'aria-label': text, title: text, 'data-fk': fk || icon, onclick: tu }, ic(icon));
const seiteH = (farbe, kopf, ...innen) => h('main.hs.p-' + farbe, { 'data-nr': 0 }, h('header.phh', kopf), h('div.wo', ...innen));

A.handySeite = (id) => {
  if (id === 'projekte') return seiteH('home', [h('h1', 'Projekte'), A.standZeichen(), A.themaKnopf(), rund('ellipsis', 'Mehr', (e) => A.appMenue(e.currentTarget), 'mehr')], handyProjekte());
  if (id === 'archiv') return seiteH('home', [rund('chevron-left', 'Zurück', () => A.geh('projekte'), 'zur'), h('h1', 'Archiv')], A.archiv());
  const s = A.seite(id) || A.seite('home');
  if (s.id !== 'home') {
    const drin = A.imBereich(s.id), kopf = [rund('chevron-left', 'Zurück', () => (drin ? (A.bereiche[drin].zurueck && A.bereiche[drin].zurueck(s)) || A.geh(s.id) : A.geh(s.eltern && A.seite(s.eltern) ? s.eltern : 'projekte')), 'zur'), h('h1', s.name), rund('ellipsis', 'Mehr zu dieser Seite', (e) => A.seitenMenue(e.currentTarget, s.id), 'mehr'), A.bereichWahl(s, 0)];
    return drin ? A.baueBereich(s, 0, drin, 'hs p-' + s.farbe, h('header.phh', kopf)) : seiteH(s.farbe, kopf, A.handyGitter(s));
  }
  const J = A.jetztDran();
  return seiteH('home', [h('h1', { 'data-jetzt': 'zeit' }, A.uhr(J.P.jetzt)), A.themaKnopf(), A.fokusKnopf()], A.homeHinweis(), held(J), danach(J.danach.slice(0, 2)), A.gewReihe());
};
A.handyDock = () => { const an = A.u.seite === 'home', k = (id, t, da) => h('button', { type: 'button', 'aria-current': da ? 'page' : null, 'data-fk': 'dk' + id, onclick: () => { A.u.anders = 0; A.geh(id); } }, t); return [h('i.rand'), h('div', k('home', 'Heute', an), h('button.plus', { type: 'button', 'aria-label': 'Neu', 'data-fk': 'dkplus', onclick: () => A.neuAuf() }, ic('plus')), k('projekte', 'Projekte', !an))]; };

/* ---------- Heute: der nächste Block groß, zwei danach klein ---------- */

const held = (J) => {
  const b = J.b;
  if (!b) { const R = A.ruhe(J.P); return h('section.held.p-home', h('p.wann', h('i.dot'), R.w), h('h2', R.t), h('p.s', R.s), h('button.pill' + (R.los ? '.go' : '') + '.voll', { type: 'button', 'data-fk': 'los', onclick: () => A.alleTodos() }, 'To-dos ansehen')); }
  const oeffne = () => (b.art === 'termin' ? A.terminFrage(b.id) : b.id !== 'klein' && A.todoFrage(b.id));
  return h('section.held.p-' + A.farbe(b.p), h('p.wann', h('i.dot'), A.blockWann(b, J.P.jetzt)), b.id === 'klein' ? h('h2', b.t) : h('button.heldt', { type: 'button', 'data-fk': 'heldt', onclick: oeffne }, h('h2', b.t)),
    b.id === 'klein' ? h('div', b.ids.map((id) => A.todoZeile(A.z.todos[id], { projekt: true }))) : [h('p.s', A.blockSatz(b) || A.blockInfo(b)), b.art === 'termin' ? h('button.pill.voll', { type: 'button', 'data-fk': 'los', onclick: oeffne }, 'bis ' + A.uhr(b.bis) + ', ansehen') : h('button.pill.go.voll', { type: 'button', 'data-fk': 'los', onclick: () => A.fokusStart(b.id) }, ic('play'), 'Fokus starten')]);
};
const danach = (l) => (l.length ? h('section', h('h2.zwh', 'Danach', h('button.lnk', { type: 'button', 'data-fk': 'alle', onclick: () => A.alleTodos() }, 'Alle', ic('chevron-right'))), h('div', l.map((b) => { const t = b.art !== 'termin' && A.z.todos[b.id]; return h('div.td.p-' + A.farbe(b.p), t ? h('input', { type: 'checkbox', 'aria-label': t.t + ' erledigt', 'data-fk': 'c' + t.id, onchange: () => A.hake(t.id) }) : h('span.tdi', ic(b.id === 'klein' ? 'zap' : 'calendar')), h('button.tdt', { type: 'button', 'data-fk': 't' + b.id, onclick: () => (t ? A.todoFrage(t.id) : b.id === 'klein' ? A.quickWins(b.ids) : A.terminFrage(b.id)) }, h('b', b.t), h('small', A.uhr(b.von) + (b.art === 'termin' ? ' bis ' + A.uhr(b.bis) : ''))), h('span')); }))) : '');

/* ---------- Projekte: eine Zeile je Projekt mit dem nächsten Schritt ---------- */

const handyProjekte = () => {
  const mini = (icon, t, tu) => h('button.mini', { type: 'button', onclick: tu }, ic(icon), t);
  return [h('div.plist', A.tabs().filter((s) => s.id !== 'home' && !s.nh).map((s) => { const n = A.naechsterSchritt(s.id); return h('button.zl.p-' + s.farbe, { type: 'button', 'data-fk': 'p' + s.id, onclick: () => A.geh(s.id) }, ic(s.icon), h('span', h('b', s.name), h('small', n.leer ? 'nichts offen' : A.dataliste([n.t, n.s === 'offen' ? '' : n.s]))), ic('chevron-right', 'zr-r')); })),
    h('div.reihe.unten', mini('sticky-notes', 'Whiteboard', () => A.tafel()), mini('list-todo', 'Alle To-dos', () => A.alleTodos()), mini('archive', 'Archiv', () => A.geh('archiv')), mini('plus', 'Neue Seite', () => A.neueSeite()))];
};

/* ---------- Neu: tippen oder diktieren, Tag, Uhrzeit und Projekt werden erkannt ---------- */

A.inbox = () => A.offeneTodos().filter((t) => t.p === 'home' || !A.seite(t.p)).sort((a, b) => (b.nr || 0) - (a.nr || 0));
A.neuAuf = (vor) => {
  vor = vor || {};
  let art = vor.art || 'todo', fest = {};
  const s0 = A.seite(A.u.seite), hier = s0 && s0.id !== 'home' && s0.status === 'aktiv' ? s0.id : 'home';
  const feld = h('textarea.neutext', { rows: 3, 'aria-label': 'Was gibt es Neues?', placeholder: 'Tippen oder diktieren', value: vor.text || '', 'data-erst': '1', oninput: () => mal(), onkeydown: (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && A.breit()) { e.preventDefault(); sichere(); } } });
  const teile = h('div.chips.nteile'), arten = h('div.seg', { role: 'group', 'aria-label': 'Art' }), knopf = h('button.pill.go.voll', { type: 'button', onclick: () => sichere() }, 'Speichern'), unten = h('section.ninbox');
  const lies = () => { const [erst, ...rest] = feld.value.trim().split('\n'), o = Object.assign(A.lies(erst || '', hier), fest); const n = [rest.join('\n').trim(), vor.link || ''].filter(Boolean).join('\n'); if (n) o.notiz = n; return o; };
  const chip = (t, tu, k) => h('button.chip' + (k || ''), { type: 'button', onclick: tu }, t);
  const lit = A.thesis.seite(), adr = () => (lit && lit.status === 'aktiv' && A.bereicheVon(lit).includes('literatur') ? A.quelleIn([vor.link, feld.value].filter(Boolean).join(' ')) : ''); // ein Link oder eine DOI kann eine Quelle werden
  if (!vor.art && A.hatDoi(adr())) art = 'quelle';
  const mal = () => {
    if (art === 'quelle' && !adr()) art = 'todo';
    const o = lies(), nur = { notiz: 'Landet als Zettel auf dem Whiteboard.', kontakt: 'Name genügt, der Rest hat Zeit.', quelle: 'Geht zur Literatur der Thesis. Autor, Jahr und Zeitschrift kommen von selbst.' }[art];
    arten.replaceChildren(...[['todo', 'To-do'], ['termin', 'Termin'], ['notiz', 'Notiz'], ['kontakt', 'Kontakt']].concat(adr() ? [['quelle', 'Quelle']] : []).map((x) => h('button', { type: 'button', 'aria-pressed': String(art === x[0]), onclick: () => { art = x[0]; mal(); } }, x[1])));
    const tage = (e) => A.menue(e.currentTarget, [['Heute', A.heute()], ['Morgen', A.plus(A.heute(), 1)], ['Am Wochenende', A.plus(A.montag(A.heute()), 5) > A.heute() ? A.plus(A.montag(A.heute()), 5) : A.plus(A.montag(A.heute()), 12)], ['Nächsten Montag', A.plus(A.montag(A.heute()), 7)]].map((x) => ({ icon: 'calendar', t: x[0], tu: () => { fest.d = x[1]; mal(); } })).concat(o.d ? [{ icon: 'x', t: 'Ohne Tag', tu: () => { fest.d = ''; fest.z = ''; mal(); } }] : []));
    teile.replaceChildren(...(nur ? [h('span.x', nur)] : [
      chip(A.pname(o.p), (e) => A.menue(e.currentTarget, [{ icon: 'inbox', t: 'Inbox', tu: () => { fest.p = 'home'; mal(); } }].concat(A.tabs().filter((s) => s.id !== 'home').map((s) => ({ icon: s.icon, t: s.name, tu: () => { fest.p = s.id; mal(); } })))), '.p-' + A.farbe(o.p) + (o.p === 'home' ? '.offen' : '')),
      o.d || art === 'termin' ? chip((o.d ? { heute: 'Heute', morgen: 'Morgen' }[A.wann(o.d)] || A.dat(o.d) : 'Heute') + (o.d && A.diff(o.d) === 1 ? ', ' + A.dat(o.d, true) : ''), tage) : chip('Tag', tage, '.offen'),
      o.z ? h('span.chip', o.z.replace(/^0/, '')) : '', o.min ? h('span.chip', A.dauer(o.min)) : '', o.wdh ? h('span.chip', { tag: 'jeden Tag', woche: 'jede Woche', monat: 'jeden Monat' }[o.wdh]) : '',
      art === 'todo' ? chip([ic('star'), 'Heute'], () => { fest.st = !o.st; mal(); }, o.st ? '.an' : '.offen') : ''].filter(Boolean)));
    knopf.disabled = !feld.value.trim() && art !== 'quelle';
    const inbox = A.inbox(), alt = A.alte().length;
    unten.replaceChildren(...(inbox.length || alt ? [h('h2.zwh', 'Inbox', alt ? h('button.lnk', { type: 'button', onclick: () => { b.zu(); A.aufraeumen(); } }, alt + (alt === 1 ? ' altes' : ' alte') + ' aufräumen', ic('chevron-right')) : ''), h('div', inbox.slice(0, 4).map((t) => h('button.zl', { type: 'button', onclick: () => A.todoFrage(t.id) }, ic(/https?:\/\//.test(typeof t.notiz === 'string' ? t.notiz : A.nSuche(t.notiz)) ? 'link' : 'inbox'), h('span', h('b', t.t), h('small', t.nr > 1e12 ? A.wann(A.iso(new Date(t.nr))) : '')), ic('chevron-right', 'zr-r'))))] : []));
  };
  const sichere = () => {
    const o = lies(), roh = feld.value.trim(), q = art === 'quelle' ? adr() : ''; if (!roh && !q) return;
    b.zu();
    if (q) { A.sag('Holt die Angaben …'); A.nimmAuf(q).catch((e) => A.sag(e.message)); return; }
    if (art === 'notiz') { A.tafelZettel('braindump', '', roh.split('\n').map((x) => x.trim()).filter(Boolean)); return; }
    if (art === 'kontakt') { A.personFrage(null, { n: roh.split('\n')[0], notiz: roh.split('\n').slice(1).join('\n') }); return; }
    if (art === 'termin') { A.tu('Termin angelegt', (z) => { const id = A.neu(); z.termine[id] = { id: id, t: o.t, p: o.p, d: o.d || A.heute(), z: o.z || '', bis: o.z && o.min ? A.uhr(A.min(o.z) + o.min).padStart(5, '0') : '', ort: '', g: 0.5, notiz: o.notiz || '' }; }, { sag: '„' + o.t + '“ steht am ' + A.dat(o.d || A.heute()) }); return; }
    A.tu('To-do angelegt', () => A.neuesTodo(o), { sag: '„' + o.t + '“ liegt ' + (o.p === 'home' ? 'in der Inbox' : 'bei ' + A.pname(o.p)) });
  };
  const b = A.blatt({ titel: 'Neu', klasse: 'neub', kopf: (zu) => [h('h2', 'Neu'), h('button.pill.ic.sp-l', { type: 'button', 'aria-label': 'Schließen', onclick: zu }, ic('x'))], inhalt: [h('div.held', feld, teile), arten, knopf, unten], beimZu: () => A.beiMale.delete(mal) });
  A.beiMale.add(mal); mal(); feld.focus();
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
