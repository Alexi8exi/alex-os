// Die acht Abläufe aus dem Alltag, je einmal am Laptop und einmal am Handy. Jeder tut nur, was ein Mensch tut: hinsehen, tippen, schreiben. Danach sieht er nach, ob es auch gespeichert ist.
import { welt, MEETING } from './welt.mjs';
import { speicher } from './server.mjs';

const BERLIN = 'Europe/Berlin', um = (zeit, tag = '2026-12-22') => tag + 'T' + zeit + ':00+01:00';
const ist = (satz, gut, war) => { if (!gut) throw new Error(satz + (war === undefined ? '' : ' Da steht: ' + JSON.stringify(war).slice(0, 240))); };
const todo = (g, text) => g.ev((t) => { const x = Object.values(A.z.todos).find((y) => y.t === t); return x ? { t: x.t, p: x.p, d: x.d || '', z: x.z || '', ok: !!x.ok, st: !!x.st, notiz: A.nAlsText(x.notiz || []) } : null; }, text);
const neu = (g) => (g.handy ? g.tipp({ t: 'Neu', genau: true }) : g.taste('Control+k')), weg = (g) => (g.handy ? g.tipp({ t: 'To-do', genau: true }) : g.taste('Enter')); // weg: das Geschriebene als To-do ablegen
const kurz = async (g, zeichen, text) => { await g.schreib(zeichen); await g.taste(' '); await g.schreib(text); }; // „? “ und „/todo “ verwandeln die Zeile, deshalb in zwei Teilen
const seite = async (g, name) => { if (g.handy) await g.tipp('Projekte'); await g.tipp({ t: name }); };

export const ABLAEUFE = [
  ['Check-in morgens und abends', async (g) => {
    await g.oeffne({ uhr: um('07:40'), zone: BERLIN, daten: welt() });
    await g.sieht('Guten Morgen'); await g.tipp('Check-in'); await g.tipp('Oder tippen'); await g.schreib('Morgen Vermieter anrufen'); await g.tipp('Einordnen'); await g.sieht('Vermieter anrufen', 'Dein Tag'); await g.tipp('Passt so');
    await g.zuIst(); await g.siehtNicht('Guten Morgen'); const a = await todo(g, 'Vermieter anrufen'), f = await todo(g, 'Wohnheim aussuchen'); ist('Aus dem Geschriebenen wird kein To-do für morgen.', a && a.d === '2026-12-23', a); ist('Der Fokus für heute ist nicht festgelegt.', f.st, f);
    await g.oeffne({ uhr: um('20:45') }); ist('Nach dem Neustart fehlt das To-do vom Morgen.', await todo(g, 'Vermieter anrufen'));
    await g.sieht('Wie war dein Tag?'); await g.tipp('Check-in'); await g.tipp('Oder tippen'); await g.schreib('Raum anfragen ist erledigt'); await g.tipp('Einordnen'); await g.sieht('Raum anfragen', 'kommen auf morgen'); await g.tipp('Passt so');
    await g.zuIst(); await g.siehtNicht('Wie war dein Tag?'); const b = await todo(g, 'Raum anfragen'), r = await todo(g, 'Wohnheim aussuchen'); ist('Was abends erledigt heißt, ist nicht abgehakt.', b.ok, b); ist('Der Rest von heute kommt nicht auf morgen.', r.d === '2026-12-23' && !r.ok, r);
  }],
  ['Unterwegs ein To-do erfassen', async (g) => {
    await g.oeffne({ uhr: um('15:30'), zone: BERLIN, daten: welt() });
    await neu(g); await g.schreib('Versicherung anrufen morgen 10 Uhr #alltag'); await weg(g);
    await g.zuIst(); const a = await todo(g, 'Versicherung anrufen'); ist('Tag, Uhrzeit oder Projekt stimmen nicht.', a && a.d === '2026-12-23' && a.z === '10:00' && a.p === 'alltag', a);
    if (g.handy) await neu(g); else await g.taste('g'); await g.schreib('Lieber zwei kurze Workshops'); if (g.handy) await g.tipp('Gedanke'); else await g.taste('Enter'); await g.zuIst(); await g.rolltZu('Lieber zwei kurze Workshops');
    await g.oeffne({}); await g.rolltZu('Lieber zwei kurze Workshops'); await seite(g, 'Alltag'); await g.sieht('Versicherung anrufen');
  }],
  ['Zwölf Punkte aus einem Meeting einfügen', async (g) => {
    await g.oeffne({ uhr: um('17:30'), zone: BERLIN, daten: welt() }); const vorher = await g.ev(() => Object.keys(A.z.todos).length);
    await neu(g); await g.fuegEin(MEETING); await g.sieht('8 To-dos und Notiz'); await g.tipp('8 To-dos und Notiz');
    await g.zuIst(); await g.sieht('liegt am Termin'); const n = await g.ev(() => Object.keys(A.z.todos).length) - vorher; ist('Es sind nicht genau die eigenen acht Aufgaben geworden.', n === 8, n);
    const a = await todo(g, 'Technikcheck'); ist('Tag und Uhrzeit aus dem Text fehlen.', a && a.d === '2027-01-12' && a.z === '14:00', a); ist('Eine Aufgabe von jemand anderem steht in der eigenen Liste.', !(await g.ev(() => Object.values(A.z.todos).some((t) => /Sponsorenlogos|Caterer nach/.test(t.t)))));
    await g.oeffne({}); await seite(g, 'Event'); await g.tipp('Notiz: Teamrunde Event'); await g.sieht('Beschlüsse', 'Einlass ab 9 Uhr');
    // Weiterschreiben: „/todo“ legt gleich ein To-do an, und im Ort „Notizen“ ist alles wiederzufinden
    await g.tipp({ t: 'Einlass ab 9 Uhr', ende: true }); await g.taste('Enter'); await kurz(g, '?', 'Wer moderiert den zweiten Block'); await g.taste('Enter'); await g.taste('Enter'); await kurz(g, '/todo', 'Lautsprecher leihen'); await g.taste('Enter');
    const b = await todo(g, 'Lautsprecher leihen'); ist('„/todo“ hat kein To-do angelegt.', b && b.p === 'event', b); await g.tipp('Schließen'); await g.zuIst();
    await seite(g, 'Notizen'); await g.sieht('Teamrunde Event'); await g.tipp('Offen'); await g.sieht('Wer moderiert den zweiten Block');
  }],
  ['Person, Link oder Notiz wiederfinden', async (g) => {
    await g.oeffne({ uhr: um('15:30'), zone: BERLIN, daten: welt() });
    for (const [wort, treffer] of [['preisliste', 'Preisliste Messestand'], ['türkis', 'Einlass am Nordtor'], ['stadtgärten aufhänger', 'Panel vorbereiten'], ['mara', 'Mara Beispiel']]) { if (g.handy) await g.tipp('Suchen'); else await g.taste('Control+k'); await g.schreib(wort); await g.sieht(treffer); if (treffer !== 'Mara Beispiel') await g.taste('Escape'); }
    await g.tipp('Mara Beispiel'); await g.sieht('Studiengangsleitung');
  }],
  ['Fristen rechtzeitig sehen', async (g) => {
    await g.oeffne({ uhr: um('15:30'), zone: BERLIN, daten: welt() });
    for (const t of ['Bericht für Sponsoren', 'Standgebühr überweisen', 'in 2 Tagen']) await (process.env.STIL ? g.rolltZu(t) : g.sieht(t)); // ohne zu rollen, nur in manchen Stilen steht es weiter unten
    await g.tipp('Standgebühr überweisen'); await g.sieht('Do 24.12.'); await g.tipp('Schließen'); await g.zuIst();
    if (!g.handy) await g.tipp('2 weitere'); for (const t of ['Versicherung nachreichen', 'Motivationsschreiben abgeben', 'Klausur Botanik']) await g.rolltZu(t); // was in zwei Wochen kommt, am Handy steht es weiter unten
    if (!g.handy) { await g.tipp('Schließen'); await g.zuIst(); }
  }],
  ['Nach einer Pause in ein Projekt zurückfinden', async (g) => {
    await g.oeffne({ uhr: um('15:30'), zone: BERLIN, daten: welt() });
    await g.tipp('Raum anfragen'); await g.tipp('Event'); await g.sieht('Panel vorbereiten'); await g.rolltZu('Programm drucken lassen');
    if (g.handy) await g.tipp({ t: 'Notiz' }); await g.tipp({ t: 'Caterer meldet sich bis Januar', ende: true }); await g.taste('Enter'); await g.schreib('Treffpunkt ist der Nordeingang');
    await g.oeffne({}); await seite(g, 'Event'); if (g.handy) await g.tipp({ t: 'Notiz' }); await g.rolltZu('Treffpunkt ist der Nordeingang'); await g.sieht('Caterer meldet sich bis Januar');
  }],
  ['Offline arbeiten, dann abgleichen', async (g, geraet, danach) => {
    const s = await speicher(), wann = { uhr: um('15:30'), zone: BERLIN }; danach.push(s.zu); const laptop = g.handy ? await geraet(false) : g, handy = g.handy ? g : await geraet(true), anderes = g.handy ? laptop : handy;
    await laptop.oeffne(Object.assign({ daten: welt() }, wann)); await laptop.oeffne({ dazu: '#server=' + s.url }); await laptop.tipp('Verbinden'); await laptop.tipp('Aufgeschrieben'); await laptop.tipp('Handy verbinden'); await laptop.tipp('Ohne Kamera');
    const code = await laptop.ev(() => document.querySelector('.codeb .rcode').textContent); await handy.oeffne(Object.assign({ dazu: '#verbinden=' + code + '@' + s.url }, wann)); await handy.tipp('Verbinden'); await handy.bis('Das Handy bekommt die Daten vom Laptop nicht.', () => !!A.z.todos.t4);
    await g.bis('Die App liegt nicht vollständig auf dem Gerät.', async () => { const k = await caches.keys(); return k.length > 1 && !!(await caches.match('./zettel.json')); });
    await g.netz(false); await g.oeffne({}); await neu(g); await g.schreib('Fahrkarte kaufen morgen'); await weg(g); await g.zuIst();
    for (const [x, text] of [[g, 'Raum 4 ist frei'], [anderes, 'Raum 5 ist größer']]) { await x.oeffne({}); await x.tipp('Raum anfragen'); await x.tipp({ css: 'dialog [contenteditable=true]', name: 'Notiz' }); await x.schreib(text); await x.tipp('Schließen'); await x.zuIst(); }
    await anderes.tipp({ css: 'input[aria-label="Rechnung bezahlen erledigt"]', name: 'Haken an „Rechnung bezahlen“' });
    await g.netz(true); await g.bis('Wieder im Netz kommt nichts beim Speicher an.', () => A.abgleich.stand === 'gut' && !A.speicher.neu.size);
    for (const x of [anderes, g]) { await x.oeffne({}); await x.bis('Nach dem Abgleich fehlt am ' + x.name + ' etwas.', () => { const l = Object.values(A.z.todos), n = A.nAlsText(l.find((t) => t.t === 'Raum anfragen').notiz || []); return l.some((t) => t.t === 'Fahrkarte kaufen') && l.find((t) => t.t === 'Rechnung bezahlen').ok && n.includes('Raum 4 ist frei') && n.includes('Raum 5 ist größer') ? true : 'In der Notiz steht: ' + n; }); }
  }],
  ['Berliner Termine in Shanghai-Zeit', async (g) => {
    const D = welt(); D.termine.s1 = { id: 's1', t: 'Gespräch mit Berlin', p: 'event', d: '2027-03-10', z: '10:00', bis: '11:00' };
    await g.oeffne({ uhr: '2027-03-10T14:00:00+08:00', zone: 'Asia/Shanghai', daten: D }); await g.rolltZu('Gespräch mit Berlin'); await g.rolltZu('10:00 in Berlin'); await g.sieht('17:00');
    await neu(g); await g.schreib('Vorlesung morgen 16 Uhr'); if (g.handy) { await g.tipp('Etwas anderes daraus machen'); await g.tipp('Termin'); } else await g.tipp('Termin: Vorlesung'); await g.zuIst(); await g.rolltZu('Vorlesung');
    const v = await g.ev(() => { const t = A.oertlich(Object.values(A.z.termine).find((x) => x.t === 'Vorlesung')); return t.d + ' ' + t.z; }); ist('Ein Termin vor Ort bekommt nicht die Uhrzeit von dort.', v === '2027-03-11 16:00', v);
    await g.oeffne({ uhr: '2027-03-11T07:00:00+01:00', zone: BERLIN }); await g.rolltZu('Vorlesung'); await g.sieht('9:00');
  }]
];
