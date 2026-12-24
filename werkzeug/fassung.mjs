// Schreibt die Dateilisten und eine neue Fassung in sw.js. Vor jedem Hochladen ausführen: node werkzeug/fassung.mjs
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const wurzel = fileURLToPath(new URL('../', import.meta.url)), summe = createHash('sha256');
const ordner = (o, art) => readdirSync(wurzel + o).filter((d) => art.test(d)).sort().map((d) => o + '/' + d);
const dateien = ['index.html', 'manifest.webmanifest', ...ordner('css', /\.css$/), ...ordner('js', /\.js$/), ...ordner('stile', /\.(css|svg)$/), ...ordner('teile', /\.(js|css)$/), ...ordner('schrift', /\.woff2$/), ...ordner('symbole', /\.png$/)];

const seite = readFileSync(wurzel + 'index.html', 'utf8');
for (const d of dateien) if (/^(css|js)\//.test(d) && !seite.includes('"' + d + '"') && d !== 'js/wecker.js') console.warn('Achtung, fehlt in index.html: ' + d);

const liste = (l) => '[' + l.map((d) => "'./" + d + "'").join(', ') + ']', kurz = (x) => x.digest('hex').slice(0, 10);
// Der Schreibteil der Thesis und die Schriften der Stile haben ihre eigene Kiste. Sie behält ihren Namen, solange sich darin nichts ändert.
const gross = [...ordner('stile', /\.woff2$/), ...ordner('thesis', /\.(js|woff2)$/)], summe2 = createHash('sha256');
for (const d of gross) summe2.update(d).update(readFileSync(wurzel + d));
const schreiben = kurz(summe2);

for (const d of dateien) summe.update(d).update(readFileSync(wurzel + d));
let sw = readFileSync(wurzel + 'sw.js', 'utf8').replace(/const FASSUNG = '.*';/, "const FASSUNG = '';").replace(/const DATEIEN = \[[^\]]*\];/, 'const DATEIEN = ' + liste(dateien).replace("'./index.html'", "'./'") + ';')
  .replace(/const SCHREIBEN = '.*';/, "const SCHREIBEN = '" + schreiben + "';").replace(/const GROSS = \[[^\]]*\];/, 'const GROSS = ' + liste(gross) + ';');
const fassung = kurz(summe.update(sw));
sw = sw.replace("const FASSUNG = '';", "const FASSUNG = '" + fassung + "';");
writeFileSync(wurzel + 'sw.js', sw);
console.log('Fassung ' + fassung + ', ' + dateien.length + ' Dateien, Schreibteil ' + schreiben + ', ' + gross.length + ' Dateien');
