// Die erfundene Welt, in der die Proben spielen: Dienstag, 22. Dezember 2026. Hier kommen nie echte Daten hinein.
const seite = (id, name, farbe, icon, nr, dazu = [], notiz = [['a1', 'Notiz zu ' + name]]) => ({ id, name, farbe, icon, nr, frage: 'Was steht an?', status: 'aktiv', seit: '2026-09-01', w: [
  { id: id + '-1', typ: 'todos', x: 0, y: 0, b: 5, h: 6, o: {}, d: {} }, { id: id + '-2', typ: 'termine', x: 5, y: 0, b: 4, h: 6, o: {}, d: {} }, { id: id + '-3', typ: 'notiz', x: 9, y: 0, b: 3, h: 6, o: {}, d: { n: notiz.map(([i, t]) => ({ i, a: 'p', t })) } }, ...dazu.map((w, i) => Object.assign({ x: 0, y: 6 + i * 6, b: 5, h: 6 }, w))] });
const nachId = (l) => Object.fromEntries(l.map((x) => [x.id, x])), notiz = (t) => [{ i: 'n1', a: 'p', t }];

export const welt = () => {
  const seiten = [
    seite('uni', 'Uni', 'blau', 'graduation-cap', 1), seite('arbeit', 'Arbeit', 'violett', 'notebook-tabs', 3),
    seite('firma', 'Firma', 'orange', 'binoculars', 2, [{ id: 'fi-l', typ: 'links', o: { titel: 'Wichtige Links' }, d: { l: [{ id: 'l1', t: 'Preisliste Messestand', u: 'https://example.org/preise' }, { id: 'l2', t: 'Buchungsportal', u: 'https://example.org/buchen' }] } }]),
    seite('event', 'Event', 'gelb', 'rocket', 4, [{ id: 'ev-s', typ: 'schritte', o: { titel: 'Der Weg zum Event' }, d: { l: [{ id: 's1', t: 'Datum aussuchen', ok: '2026-11-20' }, { id: 's2', t: 'Sprecher anfragen', ok: '2026-11-30' }, { id: 's3', t: 'Programm drucken lassen' }, { id: 's4', t: 'Helfer einteilen' }] } }], [['a1', 'Einlass am Nordtor, Farbcode Türkis'], ['a2', 'Caterer meldet sich bis Januar']]),
    seite('vereine', 'Vereine', 'pink', 'users', 5), seite('reise', 'Austausch', 'tuerkis', 'plane', 6), seite('alltag', 'Alltag', 'gruen', 'repeat', 7), seite('kont', 'Kontakte', 'petrol', 'contact', 8)
  ];
  const todos = [
    ['t1', 'Kurse anmelden', 'uni', { d: '2026-12-23', z: '11:00', min: 60, st: 1 }], ['t2', 'Messe-Firmen nachfassen', 'firma', { min: 45, st: 1, notiz: notiz('Entwurf liegt bereit') }], ['t3', 'Mittagessen mit Person A vorschlagen', 'arbeit', { min: 5, st: 1 }],
    ['t4', 'Raum anfragen', 'event', { d: '2026-12-22', min: 15 }], ['t5', 'Bericht für Sponsoren', 'event', { d: '2026-12-23' }], ['t6', 'Protokoll verschicken', 'vereine', { d: '2026-12-21', min: 10 }], ['t7', 'Wohnheim aussuchen', 'reise', { d: '2026-12-22', min: 30 }], ['t8', 'Rechnung bezahlen', 'alltag', { d: '2026-12-22', min: 5 }],
    ['f1', 'Standgebühr überweisen', 'firma', { d: '2026-12-24' }], ['f2', 'Versicherung nachreichen', 'reise', { d: '2026-12-29' }], ['f3', 'Motivationsschreiben abgeben', 'reise', { d: '2027-01-05' }], ['n1', 'Panel vorbereiten', 'event', { notiz: notiz('Idee: Stadtgärten als Aufhänger') }],
    ...Array.from({ length: 20 }, (_, i) => ['a' + i, 'Alte Idee ' + (i + 1), i % 3 ? 'home' : 'vereine', { nr: Date.UTC(2026, 8, 10 + i) }])
  ].map(([id, t, p, o], i) => Object.assign({ id, t, p, nr: 1766000000000 + i }, o));
  const termine = [
    ['d1', 'Gym', 'alltag', '2026-12-22', '18:00', '19:15'], ['d2', 'Tagesrückblick', 'alltag', '2026-12-22', '20:30', '20:45'], ['d3', 'Botanik', 'uni', '2026-12-21', '09:00', '12:00'], ['d4', 'Geografie', 'uni', '2026-12-23', '10:00', '13:00'], ['d5', 'Brunch', 'alltag', '2026-12-27', '12:00', '14:00'],
    ['k1', 'Klausur Botanik', 'uni', '2027-01-05', '09:00', '11:00'], ['k2', 'Teamrunde Event', 'event', '2026-12-22', '16:30', '17:15', { ort: 'Raum 4' }]
  ].map(([id, t, p, d, z, bis, o]) => Object.assign({ id, t, p, d, z, bis }, o));
  const leute = [{ id: 'l1', n: 'Person A', r: 'Ansprechperson', p: 'arbeit', takt: 28, zuletzt: '2026-12-01' }, { id: 'l2', n: 'Person B', r: 'HR, Firma X', p: 'firma', takt: 14, zuletzt: '2026-12-01', ns: 'Demo zeigen' }, { id: 'l3', n: 'Mara Beispiel', r: 'Studiengangsleitung', wo: 'Hochschule Nord', p: 'uni', takt: 0, zuletzt: '2026-11-10', notiz: notiz('Mag kurze Mails, freitags nicht da') }];
  return { seiten: nachId(seiten), todos: nachId(todos), termine: nachId(termine), leute: nachId(leute), x: { look: process.env.STIL ? { stil: process.env.STIL } : {}, fokus: {}, meine: {}, vorlagen: {}, papier: [], einst: { stadt: 'Berlin' }, gewohnheiten: { g1: { id: 'g1', n: 'Sprache üben', nr: 1, ziel: 7, farbe: 'tuerkis', tage: { '2026-12-20': 1, '2026-12-21': 1 } }, g2: { id: 'g2', n: 'Rückblick', nr: 2, ziel: 7, farbe: 'violett', tage: { '2026-12-21': 1 } } } } };
};

// Was nach einer Runde im Team aus der Zwischenablage kommt: zwölf Punkte, dazwischen Beschlüsse und Aufgaben für andere
export const MEETING = `Teamrunde Event 22.12.

Beschlüsse
- Einlass ab 9 Uhr
- Budget bleibt wie geplant

Aufgaben
- Raum 4 bis Freitag bestätigen
- Mara fragt den Caterer nach veganen Optionen
- Plakate drucken lassen bis 8.1.
- Helferliste an alle schicken
- Sponsorenlogos einsammeln (Jonas)
- Technikcheck am 12.1. um 14 Uhr
- Einladung an die Presse vorbereiten
- Namensschilder bestellen
- Feedbackbogen aufsetzen
- Rechnung vom Vorjahr prüfen`;
