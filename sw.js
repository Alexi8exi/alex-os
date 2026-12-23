/* Alex OS: hält die App auf dem Gerät bereit, damit sie ohne Internet startet. Die Liste schreibt werkzeug/fassung.mjs. */
'use strict';
const FASSUNG = 'dc54916464';
const DATEIEN = ['./', './manifest.webmanifest', './css/ansichten.css', './css/bereiche.css', './css/grund.css', './css/heute.css', './css/notizen.css', './css/scan.css', './css/schrift.css', './css/tafel.css', './css/thesis.css', './css/widgets.css', './js/abgleich.js', './js/anfang.js', './js/app.js', './js/bereiche.js', './js/daten.js', './js/extras.js', './js/fokus.js', './js/formulare.js', './js/geraete.js', './js/handy.js', './js/home.js', './js/kalender.js', './js/kern.js', './js/kommt.js', './js/kontaktbuch.js', './js/lesen.js', './js/literatur.js', './js/look.js', './js/neu.js', './js/notizen.js', './js/perlenglas.js', './js/plan.js', './js/qr.js', './js/regeln.js', './js/scan.js', './js/schreiben.js', './js/seiten.js', './js/sicherung.js', './js/speicher.js', './js/start.js', './js/suche.js', './js/symbole.js', './js/tafel.js', './js/teile.js', './js/thesis.js', './js/unterwegs.js', './js/vergleich.js', './js/wecker.js', './js/widgets-aufgaben.js', './js/widgets-wissen.js', './js/widgets-zahlen.js', './js/wiki.js', './js/zeile.js', './js/zeit.js', './teile/paket.js', './teile/pdf.css', './teile/pdf.js', './teile/pdfinhalt.js', './teile/pdfschrift.js', './teile/qrlesen.js', './teile/raum.css', './teile/raum.js', './teile/rueckblick.css', './teile/rueckblick.js', './teile/standby.css', './teile/standby.js', './schrift/geist-latin-ext.woff2', './schrift/geist-latin.woff2', './schrift/geist-mono-latin-ext.woff2', './schrift/geist-mono-latin.woff2', './schrift/newsreader-latin-ext.woff2', './schrift/newsreader-latin.woff2', './schrift/noto-sans-sc.woff2', './symbole/app-192.png', './symbole/app-512.png', './symbole/app-voll-512.png', './symbole/marke-96.png'];

// Der Schreibteil der Thesis ist groß und ändert sich selten. Er liegt in einer eigenen Kiste, damit nicht jede neue Fassung ihn noch einmal lädt.
const SCHREIBEN = 'bf1663cd93';
const GROSS = ['./thesis/arbeit.js', './thesis/bruecke.js', './thesis/carlito-latin-400-italic.woff2', './thesis/carlito-latin-400-normal.woff2', './thesis/carlito-latin-700-italic.woff2', './thesis/carlito-latin-700-normal.woff2', './thesis/carlito-latin-ext-400-italic.woff2', './thesis/carlito-latin-ext-400-normal.woff2', './thesis/carlito-latin-ext-700-italic.woff2', './thesis/carlito-latin-ext-700-normal.woff2', './thesis/csl.js', './thesis/druck.js', './thesis/editor.js', './thesis/paged.js', './thesis/vendor.js', './thesis/word.js', './thesis/zitieren.js'];

const KISTE = 'alex-os-' + FASSUNG, KISTE2 = 'alex-os-schreiben-' + SCHREIBEN;
let heilt = null;
// cache: 'reload' holt jede Datei frisch vom Server, sonst mischen sich zwei Fassungen
const fuelle = (name, l, alles) => caches.open(name).then((c) => Promise.all(l.map(async (d) => { if (!alles && (await c.match(d))) return; const r = await fetch(new Request(d, { cache: 'reload' })); if (!r.ok) throw new Error(d + ' ' + r.status); await c.put(d, r); })));
const fuellen = () => Promise.all([fuelle(KISTE, DATEIEN, true), fuelle(KISTE2, GROSS)]);
self.addEventListener('install', (e) => e.waitUntil(fuellen()));
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((k) => k.startsWith('alex-os-') && k !== KISTE && k !== KISTE2).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', (e) => { if (e.data === 'los') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url), hier = new URL('./', self.location).href;
  if (e.request.method !== 'GET' || !u.href.startsWith(hier)) return; // der Abgleich läuft am Speicher vorbei
  const datei = e.request.mode === 'navigate' ? './' : './' + u.href.slice(hier.length).split(/[?#]/)[0];
  e.respondWith(caches.open(GROSS.includes(datei) ? KISTE2 : KISTE).then((c) => c.match(datei)).then((r) => {
    if (r) return r;
    // Eine andere App an derselben Adresse kann die Kiste geleert haben, dann wird sie im Hintergrund neu gefüllt
    if (!heilt && (DATEIEN.includes(datei) || GROSS.includes(datei))) { heilt = fuellen().catch(() => { heilt = null; }); try { e.waitUntil(heilt); } catch (x) { /* läuft auch so */ } }
    return fetch(e.request);
  }));
});
// Ein Klick auf eine Nachricht holt die App nach vorn
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then((l) => (l.length ? l[0].focus() : self.clients.openWindow('./'))));
});
