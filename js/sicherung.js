/* Alex OS: Sicherung, frühere Fassungen, Ausgabe als Tabelle oder Text und die Hilfe. */
'use strict';

/* ---------- Dateien ---------- */

A.ladeRunter = (name, text, art) => { const u = URL.createObjectURL(new Blob([text], { type: art || 'application/json' })), a = h('a', { href: u, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); };
A.sichereDatei = () => { A.ladeRunter('Alex OS ' + A.heute() + '.json', A.sicherung()); A.sag('Sicherung liegt in deinen Downloads'); };

// Liest eine Sicherung ein. Die Startdatei hat dasselbe Format. Ein Nachtrag ergänzt, was da ist, und ersetzt nichts.
A.dateiEin = (dann) => {
  const f = h('input', { type: 'file', accept: '.json,application/json', class: 'versteckt', 'aria-hidden': 'true', tabindex: -1, onchange: async () => {
    const d = f.files[0]; f.remove(); if (!d) return;
    try { const o = JSON.parse(await d.text()), leer = A.speicher.leer, dazu = o.art === 'alexos-dazu'; if (dazu && !leer) { const n = A.trageNach(o); if (dann) dann(); A.geh('home'); A.sag(n ? 'Neue Inhalte sind da, deine Änderungen sind geblieben' : 'Davon ist schon alles da', n ? { knopf: 'Rückgängig', tu: A.zurueck } : null); return; } A.spieleEin(dazu ? { art: 'alexos', am: o.am, daten: o.daten } : o); if (dann) dann(); A.bereit = true; A.geh('home'); A.sag(leer ? 'Alles da' : 'Sicherung vom ' + A.datJ(String(o.am).slice(0, 10)) + ' eingespielt', leer ? null : { knopf: 'Rückgängig', tu: A.zurueck }); } catch (e) { A.sag('Das ist keine Sicherung aus Alex OS.'); }
  } });
  document.body.append(f); f.click();
};

const zelle = (x) => { let t = String(x == null ? '' : x); if (/^[=+\-@\t]/.test(t)) t = "'" + t; return '"' + t.replace(/"/g, '""') + '"'; };
const tabelle = (name, kopf, l) => { A.ladeRunter('Alex OS ' + name + ' ' + A.heute() + '.csv', '\ufeff' + [kopf].concat(l).map((z) => z.map(zelle).join(';')).join('\r\n'), 'text/csv'); A.sag(name + ' gesichert'); };
A.alsTabelle = (was) => {
  const z = A.z, n = (x) => A.nAlsText(x || []);
  if (was === 'todos') tabelle('To-dos', ['To-do', 'Projekt', 'Tag', 'Uhrzeit', 'Minuten', 'Wer', 'Vertretung', 'Erledigt am', 'Notiz'], Object.values(z.todos).map((t) => [t.t, A.pname(t.p), t.d, t.z, t.min, t.wer, A.vertritt(t), t.ok, n(t.notiz)]));
  else if (was === 'termine') tabelle('Termine', ['Termin', 'Projekt', 'Tag', 'Von', 'Bis', 'Ort', 'Vertretung', 'Notiz'], Object.values(z.termine).map((t) => [t.t, A.pname(t.p), t.d, t.z, t.bis, t.ort, A.vertritt(t), n(t.notiz)]));
  else tabelle('Kontakte', ['Name', 'Rolle', 'Projekt', 'Kanäle', 'Link', 'Zuletzt', 'Woher', 'Ansprache', 'Nächster Schritt', 'Notiz'], Object.values(z.leute).map((p) => [p.n, p.r, A.pname(p.p), p.k, p.u, A.zuletzt(p), p.wo, p.as ? A.ansprachSatz(p) : '', p.ns, n(p.notiz)]));
};
A.alsText = () => {
  const z = A.z, l = ['# Alex OS, ' + A.datJ(A.heute()), ''], ein = (t) => t.split('\n').map((x) => '  ' + x).join('\n'), an = A.seitenWahl().map((x) => x[0]), S = an.concat(Object.keys(z.seiten).filter((id) => !an.includes(id))); // was ruht oder fertig ist, steht hinten
  S.forEach((id) => {
    const s = A.seite(id), T = Object.values(z.todos).filter((t) => t.p === id && !t.ablage), D = Object.values(z.termine).filter((t) => t.p === id).sort((a, b) => (a.d || '').localeCompare(b.d || '')), P = Object.values(z.leute).filter((p) => p.p === id), N = (s.w || []).filter((w) => w.typ === 'notiz' && !A.nLeer(A.notizVon(w))), hier = (l) => l.filter((m) => (A.seite(m.p) ? m.p : 'home') === id), M = hier(A.meetingNotizen()).sort((a, b) => a.d.localeCompare(b.d)), O = hier(A.freieNotizen()).sort((a, b) => b.am - a.am);
    if (!T.length && !D.length && !P.length && !N.length && !M.length && !O.length) return;
    l.push('## ' + (id === 'home' ? 'Inbox' : s.name) + (s.status === 'archiv' ? ' (abgeschlossen)' : ''), '');
    if (T.length) { T.sort((a, b) => (a.ok ? 1 : 0) - (b.ok ? 1 : 0)).forEach((t) => { l.push('- [' + (t.ok ? 'x' : ' ') + '] ' + t.t + (t.d ? ' (' + A.datJ(t.d) + (t.z ? ', ' + t.z.replace(/^0/, '') + ' Uhr' : '') + ')' : '')); if (!A.nLeer(t.notiz)) l.push(ein(A.nAlsText(t.notiz))); }); l.push(''); }
    if (D.length) { l.push('### Termine', ''); D.forEach((t) => { l.push('- ' + A.datJ(t.d) + (t.z ? ', ' + t.z.replace(/^0/, '') + ' Uhr' : '') + ': ' + t.t + (t.ort ? ', ' + t.ort : '')); if (!A.nLeer(t.notiz)) l.push(ein(A.nAlsText(t.notiz))); }); l.push(''); }
    if (M.length) { l.push('### Meeting-Notizen', ''); M.forEach((m) => l.push('- ' + A.datJ(m.d) + (m.z ? ', ' + m.z.replace(/^0/, '') + ' Uhr' : '') + ': ' + m.t, ein(A.nAlsText(m.b)))); l.push(''); }
    if (P.length) { l.push('### Kontakte', ''); P.forEach((p) => { l.push('- ' + A.dataliste([p.n, p.r, p.wo])); if (!A.nLeer(p.notiz)) l.push(ein(A.nAlsText(p.notiz))); }); l.push(''); }
    N.forEach((w) => l.push('### ' + A.wname(w), '', A.nAlsText(A.notizVon(w)), '')); O.forEach((m) => l.push('### ' + A.notizTitel(m), '', A.nAlsText(m.b), ''));
  });
  S.forEach((id) => { const W = A.wikiAlle(id).filter((a) => !A.wikiOber(a)).flatMap((a) => [a].concat(A.wikiDazu(a))).map(A.kursAlsArtikel); if (W.length) l.push('## Nachschlagewerk ' + A.pname(id), ''); W.forEach((a) => l.push('### ' + (A.wikiOber(a) ? A.wikiOber(a).t + ': ' : a.zu ? a.k + ': ' : '') + a.t, '', a.kurz || '', '', ...(a.kurs ? a.info.map((x) => '- ' + x[0] + ': ' + x[1]).concat('') : []), A.nAlsText(a.b || []), '')); });
  A.thesis.vorab().concat(A.thesis.alle()).filter((x) => x.k || x.art === 'vorn' || x.art === 'proposal').forEach((x) => { const k = A.thesis.text(x.id); if (k && k.w) l.push('## Thesis: ' + (x.nr ? x.nr + '. ' : '') + x.t, '', A.thesis.klar(k.doc).replace(/\n/g, '\n\n').trim(), ''); });
  A.tafeln().forEach((b) => { const t = b.e.filter((e) => e.t).map((e) => '- ' + e.t.replace(/\s*\n\s*/g, ' ')); if (t.length) l.push('## Whiteboard ' + b.n, '', ...t, ''); });
  A.ladeRunter('Alex OS ' + A.heute() + '.md', l.join('\n'), 'text/markdown'); A.sag('Als Text gesichert');
};

/* ---------- Das Fenster „Sicherung und Daten“ ---------- */

A.standSatz = () => ({ speichert: 'Speichert gerade …', nicht: 'Speichern geht auf diesem Gerät gerade nicht. Lade eine Sicherung herunter.', voll: 'Der Speicher auf diesem Gerät ist voll.' }[A.speicher.stand] || (A.abgleichSatz && A.abgleichSatz()) || 'Alles liegt auf diesem Gerät, sonst nirgends.');
// Der Service Worker hebt die vorige Fassung der App auf, falls eine neue Ärger macht
const fragSw = (was) => new Promise((gut) => { const s = navigator.serviceWorker && navigator.serviceWorker.controller; if (!s) { gut({}); return; } const k = new MessageChannel(); k.port1.onmessage = (e) => gut(e.data || {}); setTimeout(() => gut({}), 1200); s.postMessage({ was: was }, [k.port2]); });
A.fassungen = () => fragSw('fassungen');
A.fassungStart = async (was) => { await A.sichereJetzt(); await fragSw(was); location.reload(); };
A.datenBlatt = async () => {
  const [ordner, am, f] = await Promise.all([A.db.lies('meta', 'ordner').catch(() => null), A.db.lies('meta', 'gesichertAm').catch(() => null), A.fassungen()]), satz = h('p.s', A.standSatz()), um = f.vorige ? new Date(f.vorige) : null;
  A.jede(satz, 700, () => { satz.textContent = A.standSatz(); });
  const akt = (icon, t, i, tu, mehr) => h('button.zl', Object.assign({ type: 'button', onclick: tu }, mehr || {}), ic(icon), h('span', h('b', t), h('small', i)));
  const b = A.blatt({ titel: 'Sicherung und Daten', klasse: 'klein', inhalt: h('div.datenb', satz,
    akt('download', 'Sicherung herunterladen', A.pdfDateien().length ? 'Alles in einer Datei, PDFs nur mit Namen' : 'Alles in einer Datei', () => A.sichereDatei()),
    A.ordnerGeht() ? akt('folder-down', ordner ? 'Tägliche Sicherung läuft' : 'Jeden Tag sichern', ordner ? A.dataliste(['Ordner „' + ordner.name + '“', am ? 'zuletzt ' + A.wann(am) : '']) : 'Du wählst einmal einen Ordner, am besten auf dem Laptop. PDFs kommen mit.', async () => { b.zu(); await A.ordnerWahl(); }) : '',
    akt('upload', 'Datei einspielen', 'Eine Sicherung ersetzt alles, ein Nachtrag ergänzt nur. Rückgängig geht.', () => { b.zu(); A.dateiEin(); }),
    akt('history', 'Frühere Fassungen', 'Der ältere Stand von To-dos, Notizen und Seiten', () => { b.zu(); A.versionen(); }),
    akt('file-down', 'Als PDF sichern', 'Eine Seite oder alles Wichtige, für dich oder zum Weitergeben', () => { b.zu(); A.pdfAuf({ umfang: 'alles' }); }),
    akt('file-text', 'Als Text sichern', 'Eine Markdown-Datei zum Lesen und Weitergeben', () => A.alsText()),
    akt('table-2', 'Als Tabelle sichern', 'To-dos, Termine oder Kontakte für Excel', (e) => A.menue(e.currentTarget, [{ icon: 'list-checks', t: 'To-dos', tu: () => A.alsTabelle('todos') }, { icon: 'calendar-days', t: 'Termine', tu: () => A.alsTabelle('termine') }, { icon: 'contact', t: 'Kontakte', tu: () => A.alsTabelle('leute') }]), { 'aria-haspopup': 'menu' }),
    f.alt ? akt('rotate-ccw', 'Zurück zur neuen Fassung', 'Gerade läuft die vorige Fassung von Alex OS', () => A.fassungStart('neue')) : um ? akt('rotate-ccw', 'Vorige Fassung starten', 'Vom ' + A.dat(A.iso(um)) + ', ' + A.uhr(um.getHours() * 60 + um.getMinutes()) + ' Uhr. Falls die neue Ärger macht, deine Daten bleiben.', () => A.fassungStart('vorige')) : '') });
};

/* ---------- Frühere Fassungen ---------- */

const fassung = (v) => { // [Symbol, Name, Zusatz]
  const o = JSON.parse(v.j), k = v.id.slice(2);
  if (v.id[0] === 't') return ['list-checks', o.t, A.dataliste([A.pname(o.p), A.nKurz(o.notiz)])];
  if (v.id[0] === 'd') return ['calendar-days', o.t, A.dataliste([o.d ? A.datJ(o.d) : '', A.nKurz(o.notiz)])];
  if (v.id[0] === 'l') return ['contact', o.n, A.dataliste([o.r, A.nKurz(o.notiz)])];
  if (v.id[0] === 's') return ['layout-grid', 'Seite ' + o.name, (o.w || []).length + ' Widgets'];
  if (k.startsWith('wiki_')) return ['book-open', o.v.t, A.dataliste(['Artikel', A.pname(o.v.s)])];
  if (k.startsWith('meeting_')) return ['notebook-pen', o.v.t, A.dataliste(o.v.art === 'n' ? ['Notiz', A.nKurz(o.v.b)] : ['Meeting-Notiz', A.datJ(o.v.d), A.nKurz(o.v.b)])];
  if (k.startsWith('quelle_')) return ['library', A.quelleKurz(o.v), o.v.title];
  if (k.startsWith('kapitel_')) { const x = A.thesis.teil(k.slice(8)); return ['pen-line', x ? A.dataliste([A.thesis.name(x), x.k ? x.t : '']) : 'Entferntes Kapitel', A.nz(o.v.w || 0) + ' Wörter']; }
  if (k.startsWith('tafel_')) return ['sticky-notes', 'Whiteboard ' + (o.v || {}).n, (((o.v || {}).e) || []).length + ' Stücke'];
  return null;
};
A.versionen = async (id) => {
  await A.sichereJetzt();
  const l = (id ? await A.frueher(id) : await A.verlauf()).map((v) => [v, fassung(v)]).filter((x) => x[1]).slice(0, 80), ist = (v) => A.speicher.schatten.get(v.id) === v.j, zeit = (at) => { const d = new Date(at), t = A.iso(d); return A.dataliste([A.wann(t), A.uhr(d.getHours() * 60 + d.getMinutes()) + ' Uhr']); };
  const b = A.blatt({ titel: 'Frühere Fassungen', klasse: 'klein', inhalt: h('div', h('p.s', l.length ? 'Antippen holt den Stand zurück, der bis dahin galt. Rückgängig geht.' : 'Noch nichts da. Sobald du etwas änderst, liegt der ältere Stand hier, 60 Tage lang.'),
    l.map(([v, f]) => h('button.zl', { type: 'button', disabled: ist(v), onclick: () => { b.zu(); A.holeFassung(v, f[1]); } }, ic(f[0]), h('span', h('b', f[1] || 'Ohne Titel'), h('small', A.dataliste(['bis ' + zeit(v.at), f[2]])))))) });
};

/* ---------- Hilfe ---------- */

A.hilfe = () => {
  const pc = A.breit(), T = [['Strg K', 'Suchen, rechnen, anlegen'], ['Strg Enter', 'In der Suche: gleich als To-do anlegen'], ['F', 'Fokus starten'], ['G', 'Gedanke notieren'], ['W', 'Whiteboard'], ['E', 'Seite bearbeiten'], ['N', 'Neue Seite'], ['1 bis 9', 'Zum Tab springen'], ['Strg Z', 'Rückgängig'], ['Strg Alt C', 'In der Arbeit: zitieren'], ['Strg Alt F', 'In der Arbeit: Fußnote'], ['Pfeile', 'Beim Bearbeiten: Widget verschieben, mit Umschalt die Größe'], ['Esc', 'Schließen, fertig']]; if (A.extra('standby')) T.splice(5, 0, ['S', 'Standby']);
  const S = [
    ['plus', 'Etwas anlegen', 'Schreib „Bericht abgeben nächste Woche #uni“. Tag, Uhrzeit und Projekt werden erkannt, auch auf Englisch. Eine eingefügte Liste wird zu mehreren To-dos.', () => (pc ? A.zeileAuf() : A.neuAuf({}))],
    ['sticky-note', 'Gedanken', 'Plus, losschreiben, fertig. Auch wenn du das Fenster einfach schließt, bleibt der Text. Die letzten stehen auf Home, bis du sie einsortierst: als To-do, an ein To-do, zum Projekt oder ins Archiv.', () => A.gedankenAuf()],
    ['notebook-pen', 'Notizen', 'Alles Geschriebene an einem Ort. Die Suche findet auch Text in PDFs, „Offen“ und „Beschlüsse“ sammeln die Zeilen aus allen Notizen.', () => A.notizenAuf()],
    ['library-big', 'Bibliothek', 'Jedes Projekt sammelt alle PDFs und Fotos aus seinen Notizen, To-dos und Meetings, bei Kursen je Kurs. Zu welchem Kurs etwas gehört, erkennt die App am Termin, am Namen oder an der ersten Seite. Mit „Gehört zu …“ änderst du es.', null],
    ['calendar-days', 'Im Meeting mitschreiben', 'Termin antippen und losschreiben. Fertige Notizen fügst du unter „Neu“ ein: Deine Aufgaben werden To-dos, alles zusammen liegt als Notiz am Termin.', () => A.notizenAuf({ f: 'meeting' })],
    ['circle-check', 'Kürzel in Notizen', '„/todo“, „/termin“ und „/warten“ legen gleich etwas an. Ein „?“ am Anfang der Zeile ist eine offene Frage, ein „=“ ein Beschluss. „@“ verknüpft Personen, Seiten und Tage, „/“ zeigt alles.', null],
    ['send', 'Der Reihe nach anschreiben', 'Auf einer Projektseite unter „Ansprache“: Liste einfügen oder aus einem Artikel holen, Vorlage wählen, abschicken. Nach fünf Werktagen ohne Antwort kommt der Kontakt von selbst wieder.', null],
    ['user-check', 'Vertretung, solange du weg bist', 'Alles, was in die Zeit fällt und niemand übernimmt. Name eintragen, dann schreibt die App jeder Person eine Nachricht. Mit „Zugesagt“ verschwindet es aus deinem Tag.', () => A.vertretungAuf()],
    ['id-card', 'Dokumentenmappe', 'Pass, Visum, Verträge: PDF hineinziehen oder abfotografieren, ein Tipp zeigt es groß, auch ohne Netz. Trag ein, bis wann etwas gilt, dann meldet sich Home rechtzeitig.', () => A.mappeAuf()],
    ['handshake', 'Gespräch festhalten', 'Auf der Messe unter „Neu“, „…“: Firma, Name, worum es ging. Geht ohne Netz, auch gesprochen oder von Hand. Danach steht es in der Ansprache.', () => A.gespraechAuf()],
    ['mail', 'Notiz weitergeben', 'Im Menü einer Notiz: „Als Mail oder Nachricht“ stellt Beschlüsse, nächste Schritte und offene Fragen zusammen, auf Deutsch oder Englisch. Verschicken musst du selbst.', null],
    ...(A.modellDa() ? [['sparkles', 'Vorschläge', 'Der Knopf mit den Funken teilt ein To-do in Schritte, fasst zusammen, räumt auf oder übersetzt. Du siehst immer erst den Vorschlag.', null]] : []),
    ['paperclip', 'Bilder und PDFs', 'Büroklammer antippen, am Laptop auf die Notiz ziehen, am Handy aus einer anderen App teilen. Markiertes wird zum Zitat oder To-do, mit dem Weg zurück zur Seite.', null],
    ['pencil', 'Von Hand schreiben', 'In jeder Notiz auf den Stift tippen. Mit Finger oder Stift, der Handballen stört nicht.', null],
    ['mic', 'Einsprechen', 'Plus, Mikrofon, losreden. Daraus werden neue To-dos, Termine und Gedanken, oder die Punkte hängen sich an ein To-do, das du nennst. Eingetragen wird erst mit „Passt so“.', () => A.checkinAuf('frei', '', true)],
    ['mic', 'Check-in', 'Morgens und abends kurz erzählen, was war und was kommt. Auch Erledigtes und Verschobenes wird erkannt.', () => A.checkinAuf()],
    ['calendar-check', 'Tagesplan', 'Feste Termine sind gefüllt, Vorschläge gestrichelt. Ziehen verschiebt, „Passt so“ legt alles fest.', null],
    ['route', 'Kommt auf dich zu', 'Fristen melden sich 14 Tage vorher. Aus einem Weg steht auf Home immer nur der eine nächste Schritt, nach dem Abhaken kommt der folgende.', null],
    ['timer', 'Fokus', 'Erst ein To-do wählen, dann läuft die Zeit. Gedanken parkst du unten, sie stehen danach auf Home.', () => A.fokusStart()],
    ['bell', 'Erinnerungen', 'Termine klingeln etwas vorher, To-dos zu ihrer Uhrzeit, Fristen eine Stunde vorher. Einschalten musst du sie auf jedem Gerät einmal.', () => A.erinnerBlatt()],
    ['text-quote', 'Schreiben und zitieren', 'Auf der Seite deiner Arbeit: „@“ tippen, Quelle wählen, Enter. Ein Link, eine DOI oder ein PDF wird von selbst zur Quelle. Im PDF markieren und „Zitat“ tippen: Die Stelle steht mit Seitenzahl bereit.', () => { const s = A.thesis.seite(); if (s) A.geh(s.id, 'schreiben'); else A.sag('Leg zuerst eine Seite mit der Vorlage „Schreiben“ an.'); }],
    ['sticky-notes', 'Whiteboard', 'Zum Kopfleeren: jeden Gedanken eintippen und Enter drücken. Danach aufräumen, To-dos daraus machen, zeichnen.', () => A.tafel()],
    ['layers', 'Aufräumen', 'Alte To-dos ohne Tag liegen als Stapel da. Diese Woche, später oder weg.', () => A.aufraeumen()],
    ['file-down', 'Als PDF sichern', 'Eine Seite oder alles Wichtige in einer Datei, für dich oder ohne Namen zum Weitergeben.', () => A.pdfAuf()]
  ].concat(pc ? [['sliders-horizontal', 'Seite umbauen', 'Auf „Bearbeiten“ klicken, Widgets ziehen, an der Ecke größer oder kleiner machen. Antippen öffnet die Einstellungen, Plus zeigt alle Widgets.', () => A.bearbeite(true)], ['library', 'Eigene Bereiche', 'Manche Seiten haben oben eigene Orte: Schreiben, Literatur, Vergleich, ein Nachschlagewerk oder das Kontaktbuch. Welche, stellst du in den Einstellungen der Seite ein.', null], ['package-check', 'Projekt abschließen', 'Im Menü des Tabs mit der rechten Maustaste. Die Seite wandert mit einem Rückblick ins Archiv und lässt sich wieder öffnen.', () => A.geh('archiv')]] : [], [['cable', 'Verbindungen', 'Laptop und Handy, deine Kalender und Claude. Jedes Gerät hat alles, auch ohne Internet, und gleicht sich ab, sobald eine Verbindung da ist.', () => A.verbindungen()]]);
  const b = A.blatt({ titel: 'So funktioniert Alex OS', klasse: 'mittel', inhalt: h('div.hilfe', S.map((x) => h(x[3] ? 'button.zl' : 'div.zl', x[3] ? { type: 'button', onclick: () => { b.zu(); x[3](); } } : {}, ic(x[0]), h('span', h('b', x[1]), h('small', x[2])))), pc ? [h('h3', 'Tasten'), h('dl', T.map((t) => h('div', h('dt', h('kbd', t[0])), h('dd', t[1]))))] : '') });
};
