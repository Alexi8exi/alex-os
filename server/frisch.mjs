// Holt vor dem Hochladen die neueste Fassung des Speichers aus dem öffentlichen Code von Alex OS.
// Braucht die App später eine neuere Fassung, genügt es dadurch, bei Cloudflare den letzten Build zu wiederholen.
// Eigene Angaben wie Name, Datenbank und Adressen bleiben. Klappt das Holen nicht, geht hoch, was schon da ist.
import { readFile, writeFile } from 'node:fs/promises';

const VON = process.env.FRISCH_VON || 'https://raw.githubusercontent.com/Alexi8exi/alex-os/main/server/', hier = new URL('./', import.meta.url);
const hole = async (d) => { const r = await fetch(VON + d, { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(d + ' ' + r.status); return r.text(); };
// JSON mit Kommentaren: Texte bleiben ganz, denn auch in Adressen stehen zwei Schrägstriche
const lies = (t) => JSON.parse(t.replace(/("(?:[^"\\]|\\.)*")|\/\/[^\n]*|\/\*[^]*?\*\//g, (a, b) => b || '').replace(/,(\s*[}\]])/g, '$1'));

try {
  const neu = new Map();
  const dazu = async (d) => { if (neu.has(d)) return; neu.set(d, ''); const t = await hole(d); neu.set(d, t); for (const m of t.matchAll(/from '\.\/([\w-]+\.js)'/g)) await dazu('src/' + m[1]); };
  await dazu('src/index.js');
  if (!/export default \{/.test(neu.get('src/index.js'))) throw new Error('unvollständig');
  // Was die neue Fassung zusätzlich braucht, kommt in die Einstellungen. Was dort schon steht, bleibt.
  const datei = new URL('wrangler.jsonc', hier), alt = lies(await readFile(datei, 'utf8')), vorlage = lies(await hole('wrangler.jsonc')), fehlt = Object.keys(vorlage).filter((k) => !(k in alt));
  if (fehlt.length) await writeFile(datei, JSON.stringify(Object.assign({}, alt, Object.fromEntries(fehlt.map((k) => [k, vorlage[k]]))), null, 2) + '\n');
  for (const [d, t] of neu) await writeFile(new URL(d, hier), t);
  console.log('Neueste Fassung geholt: ' + neu.size + ' Dateien' + (fehlt.length ? ', neu in den Einstellungen: ' + fehlt.join(', ') : ''));
} catch (e) { console.log('Es bleibt bei der vorhandenen Fassung (' + e.message + ')'); }
