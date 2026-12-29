// Spielt die acht Abläufe am Laptop und am Handy durch: node werkzeug/probe.mjs, oder nur einzelne: node werkzeug/probe.mjs 3 7
// Braucht nur Node ab 22.13 und Chrome. Alles läuft auf diesem Rechner, mit erfundenen Daten.
import { fileURLToPath } from 'node:url';
import { starteChrome, geraet } from './probe/geraet.mjs';
import { appServer } from './probe/server.mjs';
import { ABLAEUFE } from './probe/ablaeufe.mjs';

const BAHNEN = 4, FRIST = 60000; // so viele laufen nebeneinander, und so lange darf ein Ablauf höchstens dauern
const hoechstens = (p, ms, satz) => { let t; return Promise.race([p, new Promise((ja, nein) => { t = setTimeout(() => nein(new Error(satz)), ms); })]).finally(() => clearTimeout(t)); };

export const probe = async (nur = [], sag = console.log) => {
  const chrome = await starteChrome(), liste = ABLAEUFE.map(([name, spiel], i) => ({ nr: i + 1, name, spiel, aus: ['', ''] })).filter((x) => !nur.length || nur.includes(x.nr)), breit = Math.max(...liste.map((x) => x.name.length)) + 3;
  const spiele = async (x, handy) => { // leer heißt, alles ging. Sonst steht da der Grund
    const t0 = Date.now(), zu = [], geraete = [], fehler = () => geraete.flatMap((n) => n.fehler)[0]; let g = null, grund = '';
    const neuesGeraet = async (alsHandy) => { const s = await appServer(), n = await geraet(chrome, alsHandy, alsHandy ? 'Handy' : 'Laptop'); n.server = s; n.url = s.url; geraete.push(n); zu.push(() => n.zu(), () => s.zu()); return n; };
    try { g = await neuesGeraet(!!handy); await hoechstens(x.spiel(g, neuesGeraet, zu), FRIST, 'Die App hängt.'); if (fehler()) throw new Error('Fehler in der App: ' + fehler()); x.aus[handy] = 'grün, ' + Math.round((Date.now() - t0) / 1000) + ' s'; } catch (e) {
      const bild = g ? await hoechstens(g.bild(x.nr + (handy ? '-handy' : '-laptop')), 5000, '').catch(() => 'keins') : 'keins'; grund = `${x.nr}. ${x.name}, ${handy ? 'Handy' : 'Laptop'}: ${e.message}${g && g.wo ? ' (' + g.wo + ')' : ''}${fehler() && !e.message.includes(fehler()) ? ' Fehler in der App: ' + fehler() : ''} Bild: ${bild}`;
    }
    for (const f of zu) await hoechstens(f(), 5000, '').catch(() => 0);
    return grund;
  };
  let nr = 0; const zeig = () => { for (; liste[nr] && liste[nr].aus.every(Boolean); nr += 1) { const x = liste[nr]; sag(' ' + x.nr + '  ' + x.name.padEnd(breit) + 'Laptop ' + x.aus[0].padEnd(26) + 'Handy ' + x.aus[1]); } };
  const offen = liste.flatMap((x) => [[x, 0], [x, 1]]), nochmal = [], rot = [], mal = [];
  await Promise.all(Array.from({ length: BAHNEN }, async () => { while (offen.length) { const [x, handy] = offen.shift(), grund = await spiele(x, handy); if (grund) nochmal.push([x, handy, grund]); else zeig(); } }));
  // Was rot war, bekommt allein eine zweite Chance. Vielleicht war nur der Rechner gerade langsam. Ist viel auf einmal rot, liegt es nicht daran.
  for (const [x, handy, grund] of nochmal) { const g2 = nochmal.length > 4 ? grund : await spiele(x, handy); if (g2) { x.aus[handy] = 'ROT'; rot.push(g2); } else { x.aus[handy] += ' beim 2. Mal'; mal.push(grund); } zeig(); }
  await chrome.ende();
  if (mal.length) sag('\nErst beim zweiten Mal grün. Beim ersten Mal:\n' + mal.sort().join('\n')); if (rot.length) sag('\nROT:\n' + rot.sort().join('\n')); return rot;
};

if (process.argv[1] === fileURLToPath(import.meta.url)) { const rot = await probe(process.argv.slice(2).map(Number).filter(Boolean)); if (!rot.length) console.log('\nAlles grün.'); process.exit(rot.length ? 1 : 0); }
