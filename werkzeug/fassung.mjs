// Schreibt die Dateiliste und eine neue Fassung in sw.js. Vor jedem Hochladen ausführen: node werkzeug/fassung.mjs
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const wurzel = fileURLToPath(new URL('../', import.meta.url)), summe = createHash('sha256');
const ordner = (o, art) => readdirSync(wurzel + o).filter((d) => art.test(d)).sort().map((d) => o + '/' + d);
const dateien = ['index.html', 'manifest.webmanifest', ...ordner('css', /\.css$/), ...ordner('js', /\.js$/), ...ordner('schrift', /\.woff2$/), ...ordner('symbole', /\.png$/)];

const seite = readFileSync(wurzel + 'index.html', 'utf8');
for (const d of dateien) if (/^(css|js)\//.test(d) && !seite.includes('"' + d + '"') && d !== 'js/wecker.js') console.warn('Achtung, fehlt in index.html: ' + d);

for (const d of dateien) summe.update(d).update(readFileSync(wurzel + d));
let sw = readFileSync(wurzel + 'sw.js', 'utf8').replace(/const FASSUNG = '.*';/, "const FASSUNG = '';").replace(/const DATEIEN = \[[^\]]*\];/, 'const DATEIEN = [' + ['./', ...dateien.slice(1).map((d) => './' + d)].map((d) => "'" + d + "'").join(', ') + '];');
const fassung = summe.update(sw).digest('hex').slice(0, 10);
sw = sw.replace("const FASSUNG = '';", "const FASSUNG = '" + fassung + "';");
writeFileSync(wurzel + 'sw.js', sw);
console.log('Fassung ' + fassung + ', ' + dateien.length + ' Dateien');
