// Vor jedem Hochladen ausführen: node werkzeug/fassung.mjs
// Schreibt die Dateilisten und eine neue Fassung in sw.js und spielt damit die acht Abläufe durch (werkzeug/probe.mjs). Ist einer rot, bleibt die alte sw.js stehen, und kein Gerät holt sich die Änderung.
// node werkzeug/fassung.mjs --pruefen sieht nur nach, ob sw.js zu den Dateien passt.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const wurzel = fileURLToPath(new URL('../', import.meta.url)), summe = createHash('sha256');
const ordner = (o, art) => readdirSync(wurzel + o).filter((d) => art.test(d)).sort().map((d) => o + '/' + d);
const dateien = ['index.html', 'manifest.webmanifest', ...ordner('css', /\.css$/), ...ordner('js', /\.js$/), ...ordner('stile', /\.(css|svg)$/), ...ordner('teile', /\.(js|css)$/), ...ordner('schrift', /\.woff2$/), ...ordner('symbole', /\.png$/)];

const schluss = (satz) => { console.error('\n' + satz); process.exit(1); };
const seite = readFileSync(wurzel + 'index.html', 'utf8'), fehlt = dateien.filter((d) => /^(css|js)\//.test(d) && !seite.includes('"' + d + '"') && d !== 'js/wecker.js');
if (fehlt.length) schluss('Fehlt in index.html: ' + fehlt.join(', ') + '. Es gibt keine neue Fassung.');

const liste = (l) => '[' + l.map((d) => "'./" + d + "'").join(', ') + ']', kurz = (x) => x.digest('hex').slice(0, 10);
// Der Schreibteil der Thesis, die Schriften der Stile und der Leser für PDFs haben ihre eigene Kiste. Sie behält ihren Namen, solange sich darin nichts ändert.
const gross = [...ordner('pdf', /\.(js|wasm|pfb|bcmap)$/), ...ordner('stile', /\.woff2$/), ...ordner('thesis', /\.(js|woff2)$/)], summe2 = createHash('sha256');
for (const d of gross) summe2.update(d).update(readFileSync(wurzel + d));
const schreiben = kurz(summe2);

for (const d of dateien) summe.update(d).update(readFileSync(wurzel + d));
const war = readFileSync(wurzel + 'sw.js', 'utf8');
let sw = war.replace(/const FASSUNG = '.*';/, "const FASSUNG = '';").replace(/const DATEIEN = \[[^\]]*\];/, 'const DATEIEN = ' + liste(dateien).replace("'./index.html'", "'./'") + ';')
  .replace(/const SCHREIBEN = '.*';/, "const SCHREIBEN = '" + schreiben + "';").replace(/const GROSS = \[[^\]]*\];/, 'const GROSS = ' + liste(gross) + ';');
const fassung = kurz(summe.update(sw));
sw = sw.replace("const FASSUNG = '';", "const FASSUNG = '" + fassung + "';");
const kopf = 'Fassung ' + fassung + ', ' + dateien.length + ' Dateien, Schreibteil ' + schreiben + ', ' + gross.length + ' Dateien';
if (process.argv.includes('--pruefen')) { if (sw !== war) schluss('sw.js passt nicht zu den Dateien. Führe vor dem Hochladen „node werkzeug/fassung.mjs“ aus.'); console.log(kopf); process.exit(0); }

// Geprobt wird genau das, was hochgeladen würde. Die neue Fassung bleibt nur stehen, wenn alles grün ist, auch bei Strg C.
const zurueck = () => writeFileSync(wurzel + 'sw.js', war);
writeFileSync(wurzel + 'sw.js', sw); console.log(kopf + '\n'); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { zurueck(); process.exit(1); });
let rot; try { const { probe } = await import('./probe.mjs'); rot = (await probe()).length; } catch (e) { rot = e.message; }
if (rot) { zurueck(); schluss((typeof rot === 'string' ? rot : rot === 1 ? 'Eine Probe ist rot.' : rot + ' Proben sind rot.') + ' Es gibt keine neue Fassung, sw.js ist wie vorher.'); }
console.log('\nAlles grün. Die Fassung ' + fassung + ' darf hoch.'); process.exit(0);
