/* Alex OS: eine Zeile für alles. Suchen, rechnen, umrechnen, anlegen. Läuft ohne Internet.
   Gibt es Treffer, stehen sie oben und Enter öffnet den ersten. Sobald du einen Tag, eine Uhrzeit, ein #Projekt oder * tippst, willst du etwas anlegen. */
'use strict';

A.thesisMit = (b) => { const s = A.thesis.seite(); return !!s && s.status === 'aktiv' && A.bereicheVon(s).includes(b); };
// [Symbol, Name, Wörter für die Suche, was passiert]
A.befehle = () => (A.thesisMit('schreiben') ? [['pen-line', 'Weiterschreiben', 'thesis kapitel masterarbeit text schreiben', () => A.geh(A.thesis.seite().id, 'schreiben', ((A.thesis.zuletzt() || {}).k || A.z.x.thesis.kap[0] || {}).id || '')]] : []).concat([
  ['timer', 'Fokus starten', 'fokus konzentration timer pomodoro', () => A.fokusStart()],
  ['list-todo', 'Alle To-dos', 'aufgaben liste offen todos inbox', () => A.alleTodos()],
  ['signpost', 'Die nächsten vier Wochen', 'fristen vorschau planung deadlines kommt', () => A.vorlaufBlatt()],
  ['qr-code', 'Kontakt scannen', 'qr code linkedin wechat whatsapp visitenkarte kamera', () => A.scanAuf()],
  ['handshake', 'Gespräch festhalten', 'messe networking kontakt firma event getroffen kennengelernt visitenkarte notiz', () => A.gespraechAuf()],
  ['send', 'Der Reihe nach anschreiben', 'ansprache ansprechen kontakte firmen personen liste nachfassen sponsoren speaker', () => A.ansprachWo()],
  ['user-check', 'Vertretung', 'übergabe übernimmt abgeben delegieren abwesend weg reise ausland', () => A.vertretungAuf()],
  ['id-card', 'Dokumente', 'mappe pass reisepass visum ausweis vertrag versicherung papiere unterlagen schalter', () => A.mappeAuf()],
  ['id-card', 'Mein QR-Code', 'qr code eigener visitenkarte zeigen linkedin', () => A.meinCode()],
  ['sticky-note', 'Gedanken', 'einfall idee notieren notiz schnell kopf skribbeln zettel einsortieren', () => A.gedankenAuf()],
  ['notebook-pen', 'Notizen', 'meeting besprechung protokoll mitschrift beschluss beschlüsse offene fragen granola handschrift', () => A.notizenAuf()],
  ['plus', 'Neue Notiz', 'mitschreiben schreiben vorlesung blatt', () => A.notizAuf()],
  ['file-text', 'PDFs', 'bibliothek datei dateien dokument anhang folien skript speicherplatz', () => A.notizenAuf({ f: 'pdf' })],
  ['mail', 'Entwürfe von Claude', 'entwurf mail draft vorbereiten nachfassen antwort wartet verschickt', () => A.entwuerfeAuf()],
  ['mic', 'Einsprechen', 'gedanke sprechen sprache diktieren aufnehmen erzählen to-do notiz', () => A.checkinAuf('frei', '', true)],
  ['sticky-notes', 'Whiteboard', 'braindump zettel miro kopf leeren zeichnen skizze', () => A.tafel()],
  ['mic', 'Check-in', 'sprechen erzählen morgen abend überblick tag', () => A.checkinAuf()],
  ['layers', 'Alte To-dos aufräumen', 'inbox stapel liegen geblieben archiv wischen', () => A.aufraeumen()],
  ['sliders-horizontal', 'Seite bearbeiten', 'widgets ändern baukasten', () => A.bearbeite(true)],
  ['plus', 'Neue Seite', 'projekt anlegen vorlage tab', () => A.neueSeite()],
  ['swatch-book', 'Stil und Farbe wechseln', 'design aussehen look looks farben oberfläche thema hell dunkel perle ' + A.STILE.flatMap((s) => [s.name].concat(s.farben.map((f) => f[1]))).join(' ').toLowerCase(), () => A.stilAuf()],
  ['sparkles', 'Extras', 'spielereien einschalten ausschalten gewohnheiten tagesplan perlenglas wort look labor ansichten jetzt energie', () => A.extrasBlatt()],
  A.extra('standby') && ['moon', 'Standby', 'uhr bildschirmschoner pause ruhe', () => A.standby()],
  A.extra('semester') && ['gem', 'Semesterrückblick', 'wrapped poster statistik jahr zahlen', () => A.rueckblickAuf()],
  A.extra('look') && !A.stil() && ['palette', 'Look ändern', 'design farbe schrift material dunkel hell perle', () => A.lookAuf()],
  ['archive', 'Archiv', 'abgeschlossen papierkorb vorlagen erledigt gelöscht', () => A.geh('archiv')],
  ['cable', 'Verbindungen', 'geräte kalender claude erinnerungen einrichten speicher cloudflare', () => A.verbindungen()],
  ['monitor-smartphone', 'Laptop und Handy verbinden', 'geräte abgleich sync synchronisieren passkey koppeln', () => A.geraete()],
  ['calendar-days', 'Kalender verbinden', 'termine google uni stundenplan abo ical ics abonnieren', () => A.kalenderBlatt()],
  ['bell', 'Erinnerungen', 'benachrichtigung nachricht push wecker klingeln mitteilung', () => A.erinnerBlatt()],
  ['calendar-sync', 'Kalender fürs Handy', 'ics abo icsx china shanghai klingeln exportieren', () => A.feedBlatt()],
  ['bot', 'Claude verbinden', 'ki connector mcp assistent chat', () => A.claudeBlatt()],
  ['file-down', 'Als PDF sichern', 'pdf export drucken weitergeben ausdruck alles wichtige', () => A.pdfAuf()],
  ['download', 'Sicherung und Daten', 'export backup einspielen json csv markdown versionen verlauf früher', () => A.datenBlatt()],
  ['circle-question-mark', 'Hilfe und Tasten', 'kürzel anleitung tastatur', () => A.hilfe()]
].filter(Boolean));
// Was die Zeile kann, steht als Beispiel da. Ein Klick schreibt es hinein.
const beispiele = () => {
  const T = A.tabs().filter((s) => s.id !== 'home'), p = T.length ? ' #' + T[0].name.toLowerCase().replace(/\s+/g, '') : '', wer = A.menschen()[0];
  return [['plus', 'Anlegen, auch auf Englisch', 'Bericht abgeben morgen 11 Uhr' + p], ['search', 'Suchen', wer ? wer.n.split(' ')[0].toLowerCase() : 'whiteboard'], ['banknote', 'Umrechnen', '100 euro'], ['calculator', 'Rechnen', '20 * 500 - 25%'], ['timer', 'Fokus', 'fokus 50'], ['clock', 'Uhrzeit', 'uhrzeit shanghai']];
};
const sofort = (q, s0) => { // was die Zeile selbst beantwortet
  const aus = [], z = /[+*/×:%]|\d\s*-\s*\d|\(/.test(q) && /\d/.test(q) && !/[a-zäöüß]{3}/i.test(q) ? A.rechne(q.replace(/=\s*$/, '')) : null; if (z != null) aus.push({ i: 'calculator', t: '= ' + A.nz(z), s: q, k: 'Kopieren', tu: () => A.kopiere(A.nz(z), 'Ergebnis') });
  const g = /^([\d.,]+)\s*(€|eur|euro|¥|yuan|rmb|cny|kuai)(?:\s+(?:in|zu)\s+\S+)?$/i.exec(q); if (g) { const w = Object.values(A.z.seiten).flatMap((s) => s.w).find((x) => x.typ === 'waehrung'), kurs = (w && +w.o.kurs) || A.ezbKurs().k, eur = /€|eur/i.test(g[2]), b = A.zahl(g[1]), r = Math.round((eur ? b * kurs : b / kurs) * 100) / 100; A.holeKurs(); aus.push({ i: 'banknote', t: A.geld(r, eur ? '¥' : '€'), s: 'Kurs ' + A.nz(kurs, 4) + (eur ? ', auf Chinesisch: ' + A.zh(r).c + '块' : ''), k: 'Kopieren', tu: () => A.kopiere(A.nz(r), 'Betrag') }); }
  const uz = /^(?:uhrzeit|wie spät|wieviel uhr|zeit)(?:\s+(?:ist es\s+)?(?:in\s+)?(.+?))?\??$/i.exec(q); if (uz) A.STAEDTE.filter((s) => !uz[1] || s[1].toLowerCase().includes(uz[1].toLowerCase())).slice(0, uz[1] ? 2 : 3).forEach((s) => { const o = A.ortszeit(s[0]); aus.push({ i: 'clock', t: o.zeit + ' Uhr', s: s[1] + ', ' + o.tag, k: 'Kopieren', tu: () => A.kopiere(o.zeit, 'Uhrzeit') }); });
  const adr = (A.istDoi(q) || /^https?:\/\/\S+$/i.test(q)) && A.thesisMit('literatur'); if (adr) aus.push({ i: 'library', t: 'Quelle zur Thesis', s: q, k: 'Holen', tu: () => { A.sag('Holt die Angaben …'); A.nimmAuf(q).catch((e) => A.sag(e.message)); } });
  const m = /^(?:timer|fokus|focus)\s+(\d{1,3})(?:\s*min\w*\.?)?$/i.exec(q); if (m && +m[1]) aus.push({ i: 'timer', t: m[1] + ' Minuten Fokus', s: 'ohne To-do', k: 'Los', tu: () => A.uhrLos({ min: Math.min(180, +m[1]), p: s0, t: '' }) });
  const ns = /^neue?\s+(?:seite|projekt|tab)\s+(.+)$/i.exec(q); if (ns) aus.push({ i: 'file-text', t: 'Neue Seite: ' + ns[1], k: 'Anlegen', tu: () => A.neueSeite({ name: ns[1] }) });
  return { l: aus, allein: aus.length > 0 && !adr };
};
A.eintragText = (o) => A.dataliste([A.pname(o.p), o.d ? A.wann(o.d) + (A.diff(o.d) > 1 ? ', ' + A.dat(o.d) : '') : '', o.z ? A.uhrText(o) + (/\bin\b/.test(A.uhrText(o)) ? '' : ' Uhr') : '', o.min ? A.dauer(o.min) : '', o.st ? 'heute wichtig' : '', o.wdh ? { tag: 'jeden Tag', woche: 'jede Woche', monat: 'jeden Monat' }[o.wdh] : '']);
const anlegen = (q, s0) => {
  const o = A.lies(q, s0), klar = !!(o.d || o.z || o.min || o.st || o.wdh || o.p !== s0);
  const l = [{ i: 'plus', t: 'To-do: ' + o.t, s: A.eintragText(o), neu: 1, wort: 'Anlegen', tu: () => A.tu('To-do angelegt', () => A.neuesTodo(o), { sag: '„' + o.t + '“ liegt bei ' + A.pname(o.p) }) }];
  if (o.d && o.z) l.push({ i: 'calendar', t: 'Termin: ' + o.t, s: A.eintragText(Object.assign({}, o, { st: false, wdh: '' })), wort: 'Anlegen', tu: () => A.neuerTermin(o) });
  l.push({ i: 'sticky-note', t: 'Gedanke: ' + q, s: 'merken, später einsortieren', wort: 'Merken', tu: () => A.merkGedanke(q, { p: s0 === 'home' ? '' : s0 }) });
  return { l: l, klar: klar };
};
A.zeileAuf = (start) => {
  const ein = h('input', { type: 'text', placeholder: 'Suchen, rechnen, anlegen', 'aria-label': 'Suchen, rechnen oder anlegen', autocomplete: 'off', spellcheck: 'false', role: 'combobox', 'aria-expanded': 'true', 'aria-controls': 'zeile-l', 'aria-autocomplete': 'list', oninput: () => mal(),
    onpaste: (e) => { const t = A.zeilenAus(e, true); if (t) { e.preventDefault(); zu(); A.neuAuf({ text: t }); } },
    onkeydown: (e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); an = (an + (e.key === 'ArrowDown' ? 1 : -1) + L.length) % L.length; malL(); } else if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); const x = (e.ctrlKey || e.metaKey) && L.find((y) => y.neu) || L[an]; if (x) nimm(x); } } });
  const liste = h('div.zliste', { id: 'zeile-l', role: 'listbox', 'aria-label': 'Treffer' }), d = h('dialog.zeileb.glas', { 'aria-label': 'Eine Zeile für alles' }, h('header', ic('search'), ein, h('kbd', 'Esc'), h('button.ik.zuk', { type: 'button', 'aria-label': 'Schließen', onclick: () => zu() }, ic('x'))), liste);
  let L = [], an = 0; const zu = () => d.close(), nimm = (x) => { if (x.bei) { ein.value = x.bei; mal(); ein.focus(); return; } zu(); x.tu(); };
  const suche = (q) => {
    if (!q) return beispiele().map((b) => ({ i: b[0], t: b[2], s: b[1], bei: b[2] }));
    const s0 = A.seite(A.u.seite) && A.seite(A.u.seite).status === 'aktiv' ? A.u.seite : 'home', S = sofort(q, s0), T = A.treffer(q, S.l.length ? 6 : 8);
    if (S.allein) return S.l.concat(T);
    const N = anlegen(q, s0), n = N.l.find((x) => x.neu);
    if (T.length && !N.klar) n.k = A.mac ? '⌘ ↵' : 'Strg ↵';
    return S.l.concat(N.klar ? N.l.slice(0, -1).concat(T, N.l.slice(-1)) : T.concat(N.l));
  };
  const malL = () => { liste.replaceChildren(...L.map((x, i) => h('button.res' + (x.f ? '.p-' + x.f : ''), { type: 'button', role: 'option', id: 'zr' + i, tabindex: -1, 'aria-selected': String(i === an), onpointermove: () => { if (an !== i) { an = i; liste.querySelectorAll('.res').forEach((e, k) => e.setAttribute('aria-selected', String(k === i))); } }, onclick: () => nimm(x) }, x.f ? h('i.dot') : ic(x.i), h('span', h('b', x.t), x.s ? h('small', x.s) : ''), h('kbd' + (x.k ? '' : '.nur'), x.k || (x.bei ? 'Tippen' : x.wort || 'Öffnen'))))); ein.setAttribute('aria-activedescendant', 'zr' + an); const e = liste.children[an]; if (e) e.scrollIntoView({ block: 'nearest' }); };
  const mal = () => { L = suche(ein.value.trim()); an = 0; malL(); };
  d.addEventListener('close', () => d.remove()); A.nebenZu(d, zu);
  if (start) ein.value = start; mal(); A.wurzel().append(d); A.zeige(d); ein.focus();
};
