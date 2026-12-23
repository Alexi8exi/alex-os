/* Alex OS: eine Zeile für alles. Suchen, rechnen, umrechnen, anlegen. Läuft ohne Internet. */
'use strict';

// [Symbol, Name, Wörter für die Suche, was passiert]
const befehle = () => (thesisMit('schreiben') ? [['pen-line', 'Weiterschreiben', 'thesis kapitel masterarbeit text schreiben', () => A.geh(A.thesis.seite().id, 'schreiben', ((A.thesis.zuletzt() || {}).k || A.z.x.thesis.kap[0] || {}).id || '')]] : []).concat(thesisMit('literatur') ? [['library', 'Literatur', 'quelle paper doi zitieren artikel buch hinzufügen lesen', () => A.geh(A.thesis.seite().id, 'literatur', '')]] : [], [
  ['timer', 'Fokus starten', 'fokus konzentration timer pomodoro', () => A.fokusStart()],
  ['sticky-notes', 'Whiteboard', 'braindump zettel miro kopf leeren zeichnen skizze', () => A.tafel()],
  ['layers', 'Alte To-dos aufräumen', 'inbox stapel liegen geblieben archiv wischen', () => A.aufraeumen()],
  ['sliders-horizontal', 'Seite bearbeiten', 'widgets ändern baukasten', () => A.bearbeite(true)],
  ['plus', 'Neue Seite', 'projekt anlegen vorlage tab', () => A.neueSeite()],
  ['palette', 'Look ändern', 'design farbe schrift material dunkel hell perle', () => A.lookAuf()],
  ['archive', 'Archiv', 'abgeschlossen papierkorb vorlagen erledigt gelöscht', () => A.geh('archiv')],
  ['monitor-smartphone', 'Geräte verbinden', 'handy laptop abgleich sync synchronisieren passkey koppeln', () => A.geraete()],
  ['calendar-days', 'Kalender verbinden', 'termine google uni stundenplan abo ical ics abonnieren', () => A.kalenderBlatt()],
  ['download', 'Sicherung und Daten', 'export backup einspielen json csv markdown versionen verlauf früher', () => A.datenBlatt()],
  ['circle-question-mark', 'Hilfe und Tasten', 'kürzel anleitung tastatur', () => A.hilfe()]
]);
const thesisMit = (b) => { const s = A.thesis.seite(); return !!s && s.status === 'aktiv' && A.bereicheVon(s).includes(b); };
// Was die Zeile kann, steht als Beispiel da. Ein Klick schreibt es hinein.
const beispiele = () => {
  const T = A.tabs().filter((s) => s.id !== 'home'), p = T.length ? ' #' + T[0].name.toLowerCase().replace(/\s+/g, '') : '', wer = Object.values(A.z.leute)[0];
  return [['plus', 'Anlegen', 'Bericht abgeben morgen 11 Uhr' + p], ['banknote', 'Umrechnen', '100 euro'], ['calculator', 'Rechnen', '20 * 500 - 25%'], ['timer', 'Fokus', 'fokus 50'], ['search', 'Suchen', wer ? wer.n.split(' ')[0].toLowerCase() : 'whiteboard'], ['clock', 'Uhrzeit', 'uhrzeit shanghai']];
};
A.zeileAuf = (start) => {
  const ein = h('input', { type: 'text', placeholder: 'Suchen, rechnen, anlegen', 'aria-label': 'Suchen, rechnen oder anlegen', autocomplete: 'off', spellcheck: 'false', role: 'combobox', 'aria-expanded': 'true', 'aria-controls': 'zeile-l', 'aria-autocomplete': 'list', oninput: () => mal(), onkeydown: (e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); an = (an + (e.key === 'ArrowDown' ? 1 : -1) + L.length) % L.length; malL(); } else if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); if (L[an]) nimm(L[an]); } } });
  const liste = h('div.zliste', { id: 'zeile-l', role: 'listbox', 'aria-label': 'Treffer' }), d = h('dialog.zeileb.glas', { 'aria-label': 'Eine Zeile für alles' }, h('header', ic('search'), ein, h('kbd', 'Esc')), liste);
  let L = [], an = 0; const zu = () => d.close(), nimm = (x) => { if (x.bei) { ein.value = x.bei; mal(); ein.focus(); return; } zu(); x.tu(); };
  const treffer = (q) => {
    const aus = [], n = q.toLowerCase(), hat = (t) => String(t || '').toLowerCase().includes(n), s0 = A.seite(A.u.seite) && A.seite(A.u.seite).status === 'aktiv' ? A.u.seite : 'home';
    if (!n) return beispiele().map((b) => ({ i: b[0], t: b[2], s: b[1], bei: b[2] }));
    const z = /[+*/×:%]|\d\s*-\s*\d|\(/.test(q) && /\d/.test(q) ? A.rechne(q.replace(/=\s*$/, '')) : null; if (z != null) aus.push({ i: 'calculator', t: '= ' + A.nz(z), s: q, k: 'Kopieren', tu: () => A.kopiere(A.nz(z), 'Ergebnis') });
    const g = /^([\d.,]+)\s*(€|eur|euro|¥|yuan|rmb|cny|kuai)(?:\s+(?:in|zu)\s+\S+)?$/i.exec(q); if (g) { const w = Object.values(A.z.seiten).flatMap((s) => s.w).find((x) => x.typ === 'waehrung'), kurs = (w && +w.o.kurs) || 7.18, eur = /€|eur/i.test(g[2]), b = A.zahl(g[1]), r = Math.round((eur ? b * kurs : b / kurs) * 100) / 100; aus.push({ i: 'banknote', t: A.geld(r, eur ? '¥' : '€'), s: 'Kurs ' + A.nz(kurs, 4) + (eur ? ', auf Chinesisch: ' + A.zh(r).c + '块' : ''), k: 'Kopieren', tu: () => A.kopiere(A.nz(r), 'Betrag') }); }
    const uz = /^(?:uhrzeit|wie spät|wieviel uhr|zeit)(?:\s+(?:ist es\s+)?(?:in\s+)?(.+?))?\??$/i.exec(q); if (uz) A.STAEDTE.filter((s) => !uz[1] || s[1].toLowerCase().includes(uz[1].toLowerCase())).slice(0, uz[1] ? 2 : 3).forEach((s) => { const o = A.ortszeit(s[0]); aus.push({ i: 'clock', t: o.zeit + ' Uhr', s: s[1] + ', ' + o.tag, k: 'Kopieren', tu: () => A.kopiere(o.zeit, 'Uhrzeit') }); });
    const adr = (A.istDoi(q) || /^https?:\/\/\S+$/i.test(q)) && thesisMit('literatur'); if (adr) aus.push({ i: 'library', t: 'Quelle zur Thesis', s: q, k: 'Holen', tu: () => { A.sag('Holt die Angaben …'); A.nimmAuf(q).catch((e) => A.sag(e.message)); } });
    const m = /^(?:timer|fokus)\s+(\d{1,3})(?:\s*min\w*\.?)?$/i.exec(q); if (m && +m[1]) aus.push({ i: 'timer', t: m[1] + ' Minuten Fokus', s: 'ohne To-do', k: 'Los', tu: () => A.uhrLos({ min: Math.min(180, +m[1]), p: s0, t: '' }) });
    const ns = /^neue?\s+(?:seite|projekt|tab)\s+(.+)$/i.exec(q); if (ns) aus.push({ i: 'file-text', t: 'Neue Seite: ' + ns[1], k: 'Anlegen', tu: () => A.neueSeite({ name: ns[1] }) });
    Object.values(A.z.seiten).filter((s) => hat(s.name) || hat(s.frage)).sort((a, b) => (a.status === 'archiv' ? 1 : 0) - (b.status === 'archiv' ? 1 : 0) || (hat(a.name) ? 0 : 1) - (hat(b.name) ? 0 : 1)).slice(0, 5).forEach((s) => aus.push({ f: s.farbe, t: s.name, s: A.dataliste([s.status === 'archiv' ? 'Archiv' : s.eltern ? A.pname(s.eltern) : 'Seite', s.frage]), k: 'Öffnen', tu: () => A.geh(s.id) }));
    befehle().filter((b) => hat(b[1]) || b[2].split(' ').some((x) => x.startsWith(n))).slice(0, 3).forEach((b) => aus.push({ i: b[0], t: b[1], tu: b[3] }));
    A.offeneTodos().filter((t) => hat(t.t) || (n.length > 1 && hat(A.nSuche(t.notiz)))).slice(0, 4).forEach((t) => aus.push({ f: A.farbe(t.p), t: t.t, s: A.dataliste(['To-do', A.pname(t.p), t.d ? A.dat(t.d) : '', !hat(t.t) ? 'steht in der Notiz' : '']), k: 'Öffnen', tu: () => A.todoFrage(t.id) }));
    A.termine().filter((t) => hat(t.t) || hat(t.ort) || (n.length > 1 && hat(A.nSuche(t.notiz)))).slice(0, 3).forEach((t) => aus.push({ f: A.farbe(t.p), t: t.t, s: A.dataliste(['Termin', A.dat(t.d), A.wann(t.d)]), k: 'Öffnen', tu: () => A.terminFrage(t.id) }));
    Object.values(A.z.leute).filter((p) => hat(p.n) || hat(p.r) || hat(p.wo) || (n.length > 1 && hat(A.nSuche(p.notiz)))).slice(0, 3).forEach((p) => aus.push({ f: A.farbe(p.p), t: p.n, s: p.r, k: 'Öffnen', tu: () => A.personFrage(p.id) }));
    if (n.length > 1 && !adr) {
      A.wikiSuche(q).slice(0, 3).forEach((a) => aus.push({ f: A.farbe(a.s), t: a.t, s: A.dataliste([A.pname(a.s), a.kurz]), k: 'Öffnen', tu: () => A.wikiAuf(a.id) }));
      A.quellenSuche(q).slice(0, 3).forEach((x) => aus.push({ i: 'library', t: A.quelleKurz(x), s: x.title, k: 'Öffnen', tu: () => A.quelleAuf(x.id) }));
      A.dokuSuche(q).slice(0, 2).forEach((x) => aus.push({ i: 'external-link', t: x.t, s: A.dataliste(['Dokument', x.w]), k: 'Öffnen', tu: () => A.oeffne(x.u) }));
      if (thesisMit('schreiben')) A.thesis.vorab().concat(A.thesis.alle()).filter((x) => (x.k || x.art === 'proposal') && (hat(x.t) || (n.length > 3 && hat(A.thesis.klar((A.thesis.text(x.id) || {}).doc))))).slice(0, 2).forEach((x) => aus.push({ i: 'pen-line', t: (x.nr ? x.nr + '. ' : '') + x.t, s: hat(x.t) ? A.thesis.name(x) : 'steht im Text', k: 'Öffnen', tu: () => A.geh(A.thesis.seite().id, 'schreiben', x.id) }));
    }
    if (n.length > 2) A.tafeln().forEach((b) => { if (hat(b.n)) aus.push({ i: 'sticky-notes', t: b.n, s: 'Whiteboard', k: 'Öffnen', tu: () => A.tafel(b.id) }); b.e.filter((e) => e.t && hat(e.t)).slice(0, 3).forEach((e) => aus.push({ i: 'sticky-note', t: e.t, s: 'Whiteboard ' + b.n, k: 'Öffnen', tu: () => A.tafel(b.id, { zeige: e.id }) })); });
    if (n.length > 2) Object.values(A.z.seiten).forEach((s) => s.w.forEach((w) => { if (aus.length < 14 && (hat(w.o.titel) || (w.typ === 'notiz' ? hat(A.nSuche(A.notizVon(w))) : w.d && hat(JSON.stringify(w.d).replace(/"[a-z]\w*":/g, ''))))) aus.push({ f: w.o.farbe || s.farbe, t: A.wname(w), s: 'Widget auf ' + s.name, k: 'Öffnen', tu: () => { A.geh(s.id); if (w.lade) A.ladeAuf(w.id); else { const e = document.querySelector('.gitter [data-w="' + w.id + '"]'); if (e) { e.scrollIntoView({ block: 'center' }); e.classList.add('neu'); } } } }); }));
    if (!ns && !uz && !m && !(z != null && !/[a-zäöü]{3}/i.test(q)) && !g) { const o = A.lies(q, s0); aus.splice(adr ? 1 : Math.min(aus.length, aus.some((x) => x.t.toLowerCase().startsWith(n)) ? aus.length : 0), 0, { i: 'plus', t: 'To-do: ' + o.t, s: A.dataliste([A.pname(o.p), o.d ? A.wann(o.d) : '', o.z ? o.z.replace(/^0/, '') + ' Uhr' : '', o.min ? A.dauer(o.min) : '', o.st ? 'heute wichtig' : '', o.wdh ? { tag: 'jeden Tag', woche: 'jede Woche', monat: 'jeden Monat' }[o.wdh] : '']), k: 'Anlegen', tu: () => A.tu('To-do angelegt', () => A.neuesTodo(o), { sag: '„' + o.t + '“ liegt bei ' + A.pname(o.p) }) }, { i: 'sticky-note', t: 'Zettel: ' + q, s: 'aufs Whiteboard', k: 'Notieren', tu: () => A.tafelZettel('braindump', '', [q]) }); }
    if (n.length > 1 && aus.length < 12) Object.values(A.z.todos).filter((t) => (t.ok || t.ablage) && (hat(t.t) || hat(A.nSuche(t.notiz)))).slice(0, 3).forEach((t) => aus.push({ i: t.ok ? 'check' : 'archive', t: t.t, s: A.dataliste([t.ok ? 'erledigt ' + A.wann(t.ok) : 'im Archiv', A.pname(t.p)]), k: 'Öffnen', tu: () => A.todoFrage(t.id) }));
    return aus.slice(0, 12);
  };
  const malL = () => { liste.replaceChildren(...L.map((x, i) => h('button.res' + (x.f ? '.p-' + x.f : ''), { type: 'button', role: 'option', id: 'zr' + i, tabindex: -1, 'aria-selected': String(i === an), onpointermove: () => { if (an !== i) { an = i; liste.querySelectorAll('.res').forEach((e, k) => e.setAttribute('aria-selected', String(k === i))); } }, onclick: () => nimm(x) }, x.f ? h('i.dot') : ic(x.i), h('span', h('b', x.t), x.s ? h('small', x.s) : ''), x.k ? h('kbd', x.k) : ''))); ein.setAttribute('aria-activedescendant', 'zr' + an); const e = liste.children[an]; if (e) e.scrollIntoView({ block: 'nearest' }); };
  const mal = () => { L = treffer(ein.value.trim()); an = 0; malL(); };
  d.addEventListener('close', () => d.remove()); d.addEventListener('pointerdown', (e) => { if (e.target === d) { const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) zu(); } });
  if (start) ein.value = start; mal(); A.wurzel().append(d); A.zeige(d); ein.focus();
};
