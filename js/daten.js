/* Alex OS: Farben, Vorlagen und der leere Anfang. Persönliche Daten stehen nie im Code. */
'use strict';

A.FARBEN = [['blau', 'Blau'], ['orange', 'Orange'], ['violett', 'Violett'], ['gelb', 'Gold'], ['pink', 'Pink'], ['tuerkis', 'Türkis'], ['gruen', 'Grün'], ['petrol', 'Petrol'], ['rot', 'Rot'], ['indigo', 'Indigo'], ['oliv', 'Oliv'], ['home', 'Graphit']];
A.PERLEN = [['', 'Perlmutt'], ['mond', 'Mond'], ['jade', 'Jade'], ['koralle', 'Koralle'], ['gold', 'Gold'], ['tahiti', 'Tahiti'], ['nacht', 'Nacht'], ['opal', 'Opal']];
A.SYMBOLWAHL = ['house', 'graduation-cap', 'radar', 'pen-line', 'rocket', 'users', 'plane', 'sun', 'contact', 'briefcase', 'calendar-days', 'flag', 'trophy', 'target', 'compass', 'map-pin', 'building-2', 'presentation', 'mic', 'megaphone', 'handshake', 'lightbulb', 'brain', 'book-open', 'languages', 'code', 'camera', 'music', 'dumbbell', 'heart', 'coffee', 'utensils', 'leaf', 'shopping-bag', 'wallet', 'train-front', 'car', 'gem', 'orbit', 'puzzle'];

// Kurzform für ein Widget: Typ, Spalte, Zeile, Breite, Höhe, Einstellungen, Inhalt, Zusatz
const W = (typ, x, y, b, hoch, o, d, mehr) => Object.assign({ id: A.neu(), typ: typ, x: x, y: y, b: b, h: hoch, o: o || {}, d: d || {} }, mehr || {});
const LADE = { lade: true };
const PC = { nh: true }; // am Handy ausgeblendet, dort zählt nur das Nötigste

/* ---------- Vorlagen für neue Seiten ---------- */

// Die Abschlussarbeit gibt es nur einmal. Solange keine Seite sie hat, bringt die Vorlage „Schreiben“ sie mit.
const arbeitFrei = () => !Object.values((A.z || {}).seiten || {}).some((s) => (s.bereiche || []).includes('schreiben'));
A.VORLAGEN = [
  { id: 'event', name: 'Event', info: 'Countdown, Fristen, Budget, Entscheidungen', frage: 'Was müssen wir entscheiden?', icon: 'rocket', w: () => [
    W('countdown', 0, 0, 3, 3, { titel: 'Bis zum Event' }), W('entscheidung', 3, 0, 5, 4, {}, { l: [{ f: 'Welches Datum nehmen wir?', o: ['Option A', 'Option B'] }, { f: 'Welche Venue?', o: ['Option A', 'Option B'] }] }), W('todos', 8, 0, 4, 8),
    W('fristen', 0, 4, 8, 4, {}, { l: [{ t: 'Venue', n: 64 }, { t: 'Speaker', n: 36 }, { t: 'Catering', n: 29 }, { t: 'Sponsoren', n: 22 }, { t: 'Druck', n: 15 }, { t: 'Ablaufplan', n: 8 }] }),
    W('budget', 0, 8, 6, 4, {}, {}, LADE), W('checkliste', 0, 8, 4, 4, { titel: 'Eventtag' }, { l: ['Technik testen', 'Schilder', 'Namensschilder', 'Fotos'].map((t) => ({ t: t })) }, LADE), W('uebergabe', 0, 8, 5, 4, {}, {}, LADE)] },
  { id: 'kurs', name: 'Kurs', info: 'To-dos, Schedule, Note, Material', frage: 'Was steht als Nächstes an?', icon: 'graduation-cap', w: () => [
    W('links', 0, 0, 12, 1, { titel: 'Material' }, { l: [{ t: 'Canvas', u: '' }, { t: 'Syllabus', u: '' }] }), W('todos', 0, 1, 5, 7), W('termine', 5, 1, 4, 7, { titel: 'Schedule' }), W('notiz', 9, 1, 3, 4), W('kennzahl', 9, 5, 3, 3, { titel: 'Note' }), W('karten', 0, 8, 4, 4, {}, {}, LADE)] },
  { id: 'club', name: 'Club', info: 'Termine, To-dos, Kontakte, Übergabe', frage: 'Was braucht mich als Nächstes?', icon: 'users', w: () => [
    W('termine', 0, 0, 5, 4), W('todos', 0, 4, 5, 4), W('dran', 5, 0, 4, 8, { titel: 'Kontakte' }), W('notiz', 9, 0, 3, 5), W('countdown', 9, 5, 3, 3), W('uebergabe', 0, 8, 5, 4, {}, {}, LADE)] },
  { id: 'reise', name: 'Reise', info: 'Der Weg dorthin, Packliste, Geld, Uhren', frage: 'Was fehlt bis zum Abflug?', icon: 'plane', w: () => [
    W('schritte', 0, 0, 4, 8, {}, { l: ['Ziel und Datum', 'Flug', 'Unterkunft', 'Packen', 'Ankunft'].map((t) => ({ t: t })) }), W('todos', 4, 0, 4, 5), W('ablauf', 8, 0, 4, 5, { titel: 'Dokumente' }, { l: [{ t: 'Pass', s: 'prüfen' }, { t: 'Versicherung', s: 'fehlt' }] }),
    W('waehrung', 4, 5, 4, 3), W('uhren', 8, 5, 4, 3), W('checkliste', 0, 8, 4, 5, { titel: 'Packliste' }, { l: ['Pass', 'Adapter', 'Ladegerät', 'Medikamente'].map((t) => ({ t: t })) }, LADE), W('ausgaben', 0, 8, 4, 4, {}, {}, LADE)] },
  { id: 'schreiben', name: 'Schreiben', info: 'Text im Format der Hochschule, Literatur, Meilensteine', frage: 'Bin ich auf Kurs?', icon: 'pen-line', bereiche: () => (arbeitFrei() ? ['schreiben', 'literatur'] : []), w: () => (arbeitFrei() ? [
    W('meilen', 0, 0, 12, 2), W('weiterschreiben', 0, 2, 7, 2), W('kapitelstand', 7, 2, 5, 6), W('lesenaechstes', 0, 4, 7, 4), W('todos', 0, 8, 7, 4), W('timer', 7, 8, 5, 4)] : [
    W('meilen', 0, 0, 12, 2), W('todos', 0, 2, 5, 6), W('tempo', 5, 2, 4, 3), W('timer', 9, 2, 3, 3), W('leseliste', 5, 5, 7, 3, { titel: 'Quellen' }), W('notiz', 0, 8, 5, 4, {}, {}, LADE)]) },
  { id: 'bewerbung', name: 'Bewerbungen', info: 'Kanban von interessant bis Angebot', frage: 'Wo hake ich diese Woche nach?', icon: 'briefcase', w: () => [
    W('kanban', 0, 0, 12, 5, { titel: 'Stellen', spalten: ['Interessant', 'Beworben', 'Gespräch', 'Angebot'] }), W('termine', 0, 5, 4, 3, { titel: 'Gespräche' }), W('wartet', 4, 5, 4, 3), W('links', 8, 5, 4, 3, { form: 'liste', titel: 'Unterlagen' }, { l: [{ t: 'Lebenslauf', u: '' }, { t: 'Zeugnisse', u: '' }] }), W('notiz', 0, 8, 5, 4, { titel: 'Fragen und Antworten' }, {}, LADE)] },
  { id: 'lernen', name: 'Lernen', info: 'Karteikarten, Serie, Fokus', frage: 'Übe ich genug?', icon: 'languages', w: () => [
    W('karten', 0, 0, 5, 5), W('kette', 5, 0, 7, 3), W('timer', 5, 3, 3, 5), W('todos', 8, 3, 4, 5), W('links', 0, 5, 5, 3, { form: 'liste' })] },
  { id: 'startup', name: 'Startup', info: 'Kanban, Kennzahl, Reachout, Wiki', frage: 'Was bringt uns diese Woche weiter?', icon: 'radar', w: () => [
    W('kanban', 0, 0, 8, 5), W('dran', 8, 0, 4, 5, { titel: 'Reachout' }), W('notiz', 0, 5, 4, 3, { titel: 'Wiki' }), W('links', 4, 5, 4, 3, { form: 'liste', titel: 'Dateien' }), W('kennzahl', 8, 5, 4, 3)] },
  { id: 'leer', name: 'Leer', info: 'Nur eine To-do-Liste, der Rest kommt von dir', frage: 'Welche Frage soll die Seite beantworten?', icon: 'puzzle', w: () => [W('todos', 0, 0, 5, 6)] }
];
A.vorlage = (id) => A.VORLAGEN.find((v) => v.id === id) || Object.assign({ eigen: true }, A.z.x.vorlagen[id]);
// Neue Widget-Nummern, damit zwei Seiten aus einer Vorlage nichts teilen
A.vorlageWidgets = (id) => { const v = A.vorlage(id); return (typeof v.w === 'function' ? v.w() : A.klon(v.w || [])).map((w) => Object.assign(w, { id: A.neu() })); };

/* ---------- Der leere Anfang ---------- */

// Home sagt drei Dinge: was heute dran ist, welche Termine heute noch kommen und was auf dich zukommt. Alles Weitere liegt unter „Extras“.
A.homeSeite = () => ({
  id: 'home', name: 'Home', frage: 'Was mache ich jetzt?', farbe: 'home', icon: 'house', nr: 0, status: 'aktiv',
  w: [
    Object.assign(W('todos', 0, 0, 7, 5, { titel: 'Heute', quelle: 'heute', max: 3 }), { id: 'home-1', nrh: 0 }),
    Object.assign(W('termine', 0, 5, 7, 3, { quelle: 'alle', zeit: 'heute' }), { id: 'home-5', nrh: 1 }),
    Object.assign(W('kommt', 7, 0, 5, 8, {}), { id: 'home-6', nrh: 2 })
  ]
});
// Das Home der ersten Fassung. Wer daran nichts geändert hat, bekommt das neue von selbst.
const HOME1 = [['home-0', 'woche', 0, 0, 12, 1], ['home-1', 'todos', 0, 1, 7, 4], ['home-2', 'tagesplan', 7, 1, 5, 6], ['home-3', 'passt', 0, 5, 7, 2], ['home-4', 'gewohnheiten', 0, 7, 12, 1]];
A.homeAlt = (s) => !!s && s.w.length === HOME1.length && HOME1.every((x) => s.w.some((w) => w.id === x[0] && w.typ === x[1] && w.x === x[2] && w.y === x[3] && w.b === x[4] && w.h === x[5] && !w.lade && !w.nh));
// Die Abschlussarbeit: Titelblatt, Stil, erlaubter Umfang (von, bis), Wörter je Seite (wps) und die Listen aus js/thesis.js und js/vergleich.js
// prop ist das Papier, das vorher abzugeben ist: {t: Name, d: Tag, s: Seiten, teile: [[Überschrift, höchstens so viele Wörter]]}
const THESIS = { titel: '', autor: '', jahr: 0, satz: '', logo: null, stil: 'chicago-author-date-16th-edition', frage: '', von: 30, bis: 60, wps: 400, ziel: 24, kap: [], anh: [], ki: [], faelle: [], dim: [], strang: [], rollen: [], prop: null };
A.startdaten = () => { const z = A.startdaten.leer(); z.seiten.home = A.homeSeite(); return z; };
A.startdaten.leer = () => ({
  seiten: {}, todos: {}, termine: {}, leute: {},
  x: { look: { material: 0, nav: 0, schrift: 0, dichte: 0, perle: '' }, fokus: {}, gewohnheiten: {}, meine: {}, vorlagen: {}, papier: [], einst: { stadt: 'Berlin' }, thesis: A.klon(THESIS), faelle: { befunde: [], interviews: [] }, schreiben: {} }
});

A.WORTE = [
  { z: '合作', p: 'hézuò', d: 'zusammenarbeiten', s: '希望我们有机会合作。', u: 'Ich hoffe, wir arbeiten einmal zusammen.', a: 'Business' }, { z: '太牛了', p: 'tài niú le', d: 'echt krass, mega', s: '你的想法太牛了！', u: 'Deine Idee ist echt krass!', a: 'Slang' }, { z: '名片', p: 'míngpiàn', d: 'Visitenkarte', s: '这是我的名片。', u: 'Das ist meine Visitenkarte.', a: 'Business' }, { z: '加微信', p: 'jiā Wēixìn', d: 'auf WeChat adden', s: '我们加个微信吧。', u: 'Lass uns WeChat austauschen.', a: 'Alltag' },
  { z: '您贵姓', p: 'nín guìxìng', d: 'Wie heißen Sie?', s: '请问您贵姓？', u: 'Darf ich fragen, wie Sie heißen?', a: 'Höflich' }, { z: '创业', p: 'chuàngyè', d: 'ein Startup gründen', s: '我想创业。', u: 'Ich möchte gründen.', a: 'Business' }, { z: '躺平', p: 'tǎngpíng', d: 'nichts mehr müssen', s: '今天我想躺平。', u: 'Heute will ich einfach nur rumliegen.', a: 'Slang' }, { z: '买单', p: 'mǎidān', d: 'die Rechnung, bitte', s: '服务员，买单！', u: 'Bedienung, die Rechnung bitte!', a: 'Alltag' }];
