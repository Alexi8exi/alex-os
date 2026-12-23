/* Alex OS: hält die App auf dem Gerät bereit, damit sie ohne Internet startet. Die Liste schreibt werkzeug/fassung.mjs. */
'use strict';
const FASSUNG = 'aafc7e7293';
const DATEIEN = ['./', './manifest.webmanifest', './css/ansichten.css', './css/grund.css', './css/heute.css', './css/notizen.css', './css/schrift.css', './css/tafel.css', './css/widgets.css', './js/abgleich.js', './js/anfang.js', './js/app.js', './js/daten.js', './js/fokus.js', './js/formulare.js', './js/geraete.js', './js/handy.js', './js/home.js', './js/kalender.js', './js/kern.js', './js/look.js', './js/notizen.js', './js/perlenglas.js', './js/plan.js', './js/qr.js', './js/seiten.js', './js/sicherung.js', './js/speicher.js', './js/start.js', './js/symbole.js', './js/tafel.js', './js/wecker.js', './js/widgets-aufgaben.js', './js/widgets-wissen.js', './js/widgets-zahlen.js', './js/zeile.js', './schrift/geist-latin-ext.woff2', './schrift/geist-latin.woff2', './schrift/geist-mono-latin-ext.woff2', './schrift/geist-mono-latin.woff2', './schrift/newsreader-latin-ext.woff2', './schrift/newsreader-latin.woff2', './schrift/noto-sans-sc.woff2', './symbole/app-192.png', './symbole/app-512.png', './symbole/app-voll-512.png', './symbole/marke-96.png'];

const KISTE = 'alex-os-' + FASSUNG;
let heilt = null;
// cache: 'reload' holt jede Datei frisch vom Server, sonst mischen sich zwei Fassungen
const fuellen = () => caches.open(KISTE).then((c) => Promise.all(DATEIEN.map((d) => fetch(new Request(d, { cache: 'reload' })).then((r) => { if (!r.ok) throw new Error(d + ' ' + r.status); return c.put(d, r); }))));
self.addEventListener('install', (e) => e.waitUntil(fuellen()));
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((k) => k.startsWith('alex-os-') && k !== KISTE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', (e) => { if (e.data === 'los') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url), hier = new URL('./', self.location).href;
  if (e.request.method !== 'GET' || !u.href.startsWith(hier)) return; // der Abgleich läuft am Speicher vorbei
  const datei = e.request.mode === 'navigate' ? './' : './' + u.href.slice(hier.length).split(/[?#]/)[0];
  e.respondWith(caches.open(KISTE).then((c) => c.match(datei)).then((r) => {
    if (r) return r;
    // Eine andere App an derselben Adresse kann die Kiste geleert haben, dann wird sie im Hintergrund neu gefüllt
    if (!heilt && DATEIEN.includes(datei)) { heilt = fuellen().catch(() => { heilt = null; }); try { e.waitUntil(heilt); } catch (x) { /* läuft auch so */ } }
    return fetch(e.request);
  }));
});
// Ein Klick auf eine Nachricht holt die App nach vorn
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then((l) => (l.length ? l[0].focus() : self.clients.openWindow('./'))));
});
