// Baut die fremden Bausteine des Schreibteils nach thesis/: vendor.js, csl.js, paged.js, die Schrift und die Lizenzen.
// Nur nötig, wenn sich ein Baustein ändert:  cd werkzeug/thesis && npm install --ignore-scripts && node bauen.mjs
import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const hier = fileURLToPath(new URL('./', import.meta.url)), ziel = fileURLToPath(new URL('../../thesis/', import.meta.url));
const lies = (p) => readFileSync(p, 'utf8');
mkdirSync(ziel, { recursive: true });

const buendle = (datei) => {
  const r = esbuild.buildSync({ entryPoints: [hier + datei], bundle: true, minify: true, format: 'iife', write: false, metafile: true, absWorkingDir: hier, target: ['chrome100', 'edge100', 'firefox100', 'safari15'], legalComments: 'none', logLevel: 'error' });
  const js = r.outputFiles[0].text, pakete = Object.keys(r.metafile.inputs).map((f) => /node_modules\/((?:@[^/]+\/)?[^/]+)/.exec(f)).filter(Boolean).map((m) => m[1]);
  if (/\beval\(|new Function\(/.test(js)) throw new Error(datei + ' nutzt eval, das verbieten die Regeln der Seite');
  return { js: js, pakete: pakete };
};
const kopf = '/*! Fremde Bausteine, gebaut mit werkzeug/thesis/bauen.mjs. Lizenzen: thesis/LIZENZEN.txt */\n';
const V = buendle('bausteine.mjs'), P = buendle('seiten.mjs');
writeFileSync(ziel + 'vendor.js', kopf + V.js);
writeFileSync(ziel + 'paged.js', kopf + P.js);

// Zitierstile und Sprachdatei (Citation Style Language, CC BY-SA 3.0), unverändert als Daten
const stile = {}, sprachen = {};
for (const f of readdirSync(hier + 'csl').sort()) {
  if (f.endsWith('.csl')) stile[f.slice(0, -4)] = lies(hier + 'csl/' + f);
  else if (/^locales-.+\.xml$/.test(f)) sprachen[f.slice(8, -4)] = lies(hier + 'csl/' + f);
}
writeFileSync(ziel + 'csl.js', kopf + 'globalThis.TC_CSL = ' + JSON.stringify({ styles: stile, locales: sprachen }) + ';\n');

// Carlito hat dieselben Maße wie Calibri und springt ein, wo Calibri fehlt
const schriften = [];
for (const satz of ['latin-ext', 'latin']) for (const [dicke, art] of [['400', 'normal'], ['700', 'normal'], ['400', 'italic'], ['700', 'italic']]) schriften.push('carlito-' + satz + '-' + dicke + '-' + art + '.woff2');
for (const f of schriften) copyFileSync(hier + 'node_modules/@fontsource/carlito/files/' + f, ziel + f);

const lizenz = (name) => {
  const o = hier + 'node_modules/' + name + '/', d = readdirSync(o).find((f) => /^(licen[cs]e|copying)(\.md|\.txt)?$/i.test(f)), p = JSON.parse(lies(o + 'package.json'));
  return '== ' + name + ' ' + p.version + ' (' + (p.license || 'siehe Text') + ') ==\n' + (d ? lies(o + d).trim() : '(kein Lizenztext im Paket)')
    + (name === 'citeproc' ? '\n\nHier verwendet unter der Common Public Attribution License (CPAL) 1.0. Original: citeproc-js, Copyright (c) 2009-2019 Frank Bennett, https://github.com/Juris-M/citeproc-js' : '');
};
const leute = (xml) => [...new Set(['author', 'contributor', 'translator'].flatMap((n) => [...xml.matchAll(new RegExp('<' + n + '>\\s*<name>([^<]*)</name>', 'g'))].map((m) => m[1].trim())))];
const zeilen = ['== Zitierstile und Sprachdatei: Citation Style Language (CC BY-SA 3.0) ==', 'Quelle: https://github.com/citation-style-language/styles und https://github.com/citation-style-language/locales', 'Lizenz: Creative Commons Attribution-ShareAlike 3.0, http://creativecommons.org/licenses/by-sa/3.0/ (unverändert eingebunden)'];
for (const [id, xml] of [...Object.entries(stile), ...Object.entries(sprachen).map((x) => ['locales-' + x[0], x[1]])]) zeilen.push('- ' + ((/<title>([^<]*)<\/title>/.exec(xml) || [])[1] || id).trim() + ' (' + id + ')' + (leute(xml).length ? ': ' + leute(xml).join(', ') : ''));
writeFileSync(ziel + 'LIZENZEN.txt', ['Der Schreibteil von Alex OS enthält diese freien Bausteine. Vielen Dank an ihre Autorinnen und Autoren.', ...[...new Set([...V.pakete, ...P.pakete])].sort().map(lizenz), lizenz('@fontsource/carlito'), zeilen.join('\n')].join('\n\n') + '\n');

const kb = (n) => Math.round(n / 1024) + ' KB';
console.log('thesis/ gebaut: vendor.js ' + kb(V.js.length) + ', csl.js ' + kb(JSON.stringify(stile).length) + ', paged.js ' + kb(P.js.length) + ', ' + schriften.length + ' Schriftdateien');
