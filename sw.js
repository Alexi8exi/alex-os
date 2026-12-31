/* Alex OS: hält die App auf dem Gerät bereit, damit sie ohne Internet startet. Die Liste schreibt werkzeug/fassung.mjs. */
'use strict';
const FASSUNG = '90af968fc8';
const DATEIEN = ['./', './manifest.webmanifest', './css/ansichten.css', './css/ansprache.css', './css/bereiche.css', './css/bibliothek.css', './css/checkin.css', './css/grund.css', './css/heute.css', './css/mappe.css', './css/notizen.css', './css/scan.css', './css/schrift.css', './css/stile.css', './css/tafel.css', './css/thesis.css', './css/vertretung.css', './css/widgets.css', './js/abgleich.js', './js/anfang.js', './js/ansprache.js', './js/app.js', './js/bereiche.js', './js/bibliothek.js', './js/checkin.js', './js/dateien.js', './js/daten.js', './js/einsprechen.js', './js/entwuerfe.js', './js/erinnern.js', './js/extras.js', './js/fokus.js', './js/formulare.js', './js/gedanken.js', './js/geraete.js', './js/gespraech.js', './js/hand.js', './js/handy.js', './js/home.js', './js/kalender.js', './js/kern.js', './js/kleid.js', './js/kommt.js', './js/kontaktbuch.js', './js/kurse.js', './js/lesen.js', './js/leuteliste.js', './js/listeholen.js', './js/literatur.js', './js/look.js', './js/mappe.js', './js/meeting.js', './js/mitschrift.js', './js/nachricht.js', './js/neu.js', './js/notfall.js', './js/notizen.js', './js/notizhilfe.js', './js/notizort.js', './js/notiztodo.js', './js/perlenglas.js', './js/plan.js', './js/qr.js', './js/quellenpdf.js', './js/regeln.js', './js/scan.js', './js/schreiben.js', './js/seiten.js', './js/sicherung.js', './js/speicher.js', './js/sprache.js', './js/start.js', './js/stile.js', './js/stilheim.js', './js/suche.js', './js/symbole.js', './js/tafel.js', './js/teile.js', './js/teilen.js', './js/termin.js', './js/thesis.js', './js/umzug.js', './js/unterwegs.js', './js/verbinden.js', './js/vergleich.js', './js/vertretung.js', './js/wecker.js', './js/widgets-aufgaben.js', './js/widgets-wissen.js', './js/widgets-zahlen.js', './js/wiki.js', './js/wohin.js', './js/zeile.js', './js/zeit.js', './stile/alle.css', './stile/bento.css', './stile/future.css', './stile/index.css', './stile/iris.css', './stile/punktjahr.css', './stile/raumglas-fjord-tag.svg', './stile/raumglas-fjord.svg', './stile/raumglas-nebel-tag.svg', './stile/raumglas-nebel.svg', './stile/raumglas-nordlicht-tag.svg', './stile/raumglas-nordlicht.svg', './stile/raumglas-ozean-tag.svg', './stile/raumglas-ozean.svg', './stile/raumglas-tag.svg', './stile/raumglas-wueste-tag.svg', './stile/raumglas-wueste.svg', './stile/raumglas.css', './stile/raumglas.svg', './stile/saeure.css', './stile/stapel.css', './stile/werkbank.css', './teile/paket.js', './teile/pdf.css', './teile/pdf.js', './teile/pdfansicht.css', './teile/pdfansicht.js', './teile/pdfinhalt.js', './teile/pdfschrift.js', './teile/qrlesen.js', './teile/raum.css', './teile/raum.js', './teile/rueckblick.css', './teile/rueckblick.js', './teile/standby.css', './teile/standby.js', './schrift/geist-latin-ext.woff2', './schrift/geist-latin.woff2', './schrift/geist-mono-latin-ext.woff2', './schrift/geist-mono-latin.woff2', './schrift/newsreader-latin-ext.woff2', './schrift/newsreader-latin.woff2', './schrift/noto-sans-sc.woff2', './symbole/app-192.png', './symbole/app-512.png', './symbole/app-voll-512.png', './symbole/marke-96.png'];

// Der Schreibteil der Thesis, die Schriften der Stile und der Leser für PDFs sind groß und ändern sich selten. Sie liegen in einer eigenen Kiste, damit nicht jede neue Fassung sie noch einmal lädt.
const SCHREIBEN = 'cd9fac2d9c';
const GROSS = ['./pdf/Adobe-GB1-UCS2.bcmap', './pdf/FoxitDingbats.pfb', './pdf/FoxitSymbol.pfb', './pdf/GB-EUC-H.bcmap', './pdf/GB-EUC-V.bcmap', './pdf/GBK-EUC-H.bcmap', './pdf/GBK-EUC-V.bcmap', './pdf/GBK2K-H.bcmap', './pdf/GBK2K-V.bcmap', './pdf/GBKp-EUC-H.bcmap', './pdf/GBKp-EUC-V.bcmap', './pdf/GBpc-EUC-H.bcmap', './pdf/GBpc-EUC-V.bcmap', './pdf/UniGB-UCS2-H.bcmap', './pdf/UniGB-UCS2-V.bcmap', './pdf/UniGB-UTF16-H.bcmap', './pdf/UniGB-UTF16-V.bcmap', './pdf/jbig2.wasm', './pdf/openjpeg.wasm', './pdf/pdfjs-worker.js', './pdf/pdfjs.js', './pdf/qcms_bg.wasm', './stile/albert-latin-ext.woff2', './stile/albert-latin.woff2', './stile/archivo-latin-ext.woff2', './stile/archivo-latin.woff2', './stile/figtree-latin-ext.woff2', './stile/figtree-latin.woff2', './stile/hanken-latin-ext.woff2', './stile/hanken-latin.woff2', './stile/inter-latin-ext.woff2', './stile/inter-latin.woff2', './stile/onest-latin-ext.woff2', './stile/onest-latin.woff2', './stile/saira-latin-ext.woff2', './stile/saira-latin.woff2', './stile/schanghai.woff2', './thesis/arbeit.js', './thesis/bruecke.js', './thesis/carlito-latin-400-italic.woff2', './thesis/carlito-latin-400-normal.woff2', './thesis/carlito-latin-700-italic.woff2', './thesis/carlito-latin-700-normal.woff2', './thesis/carlito-latin-ext-400-italic.woff2', './thesis/carlito-latin-ext-400-normal.woff2', './thesis/carlito-latin-ext-700-italic.woff2', './thesis/carlito-latin-ext-700-normal.woff2', './thesis/csl.js', './thesis/druck.js', './thesis/editor.js', './thesis/paged.js', './thesis/vendor.js', './thesis/word.js', './thesis/zitieren.js'];

const KISTE = 'alex-os-' + FASSUNG, KISTE2 = 'alex-os-schreiben-' + SCHREIBEN, WAHL = 'alex-os-wahl', ZETTEL = './zettel.json';
let heilt = null;
// cache: 'reload' holt jede Datei frisch vom Server, sonst mischen sich zwei Fassungen.
// Abgelegt wird sie mit no-cache, sonst nimmt der Browser nach einem Wechsel der Fassung noch Dateien aus seinem Gedächtnis.
const lege = async (c, d) => { const r = await fetch(new Request(d, { cache: 'reload' })); if (!r.ok) throw new Error(d + ' ' + r.status); await c.put(d, new Response(r.body, { headers: { 'content-type': r.headers.get('content-type') || '', 'cache-control': 'no-cache' } })); };
const fuelle = (name, l, alles) => caches.open(name).then((c) => Promise.all(l.map(async (d) => { if (alles || !(await c.match(d))) await lege(c, d); })));
const fuellen = () => Promise.all([fuelle(KISTE, DATEIEN, true), fuelle(KISTE2, GROSS)]);

/* ---------- Die vorige Fassung bleibt liegen, falls die neue Ärger macht ---------- */

// Jede Kiste hat einen Zettel: von wann sie ist und welcher Schreibteil dazugehört
const zettel = async (name) => { const r = await caches.match(ZETTEL, { cacheName: name }); return r ? r.json() : null; };
const beschrifte = async () => { if (!(await zettel(KISTE))) await (await caches.open(KISTE)).put(ZETTEL, new Response(JSON.stringify({ schreiben: KISTE2, am: Date.now() }))); };
let wahl; // aus welcher Kiste die App startet, leer heißt aus der neuesten. undefined: noch nicht nachgesehen
const gewaehlt = async () => { if (wahl === undefined) { const r = await caches.match('./wahl', { cacheName: WAHL }), k = r ? await r.text() : ''; wahl = k && (await zettel(k)) ? k : ''; } return wahl; };
const waehle = async (name) => { wahl = name; if (name) await (await caches.open(WAHL)).put('./wahl', new Response(name)); else await caches.delete(WAHL); };
const vorige = async () => { for (const k of (await caches.keys()).reverse()) { const z = /^alex-os-[0-9a-f]{10}$/.test(k) && k !== KISTE && (await zettel(k)); if (z) return Object.assign({ name: k }, z); } return null; };
const aus = async (datei) => {
  const k = await gewaehlt(), z = k && (await zettel(k)), r = z && ((await caches.match(datei, { cacheName: k })) || (await caches.match(datei, { cacheName: z.schreiben })));
  return r || caches.match(datei, { cacheName: GROSS.includes(datei) ? KISTE2 : KISTE });
};

self.addEventListener('install', (e) => e.waitUntil(fuellen().then(beschrifte)));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  const w = await gewaehlt(), v = w && w !== KISTE ? Object.assign({ name: w }, await zettel(w)) : await vorige(), da = [KISTE, KISTE2].concat(v ? [v.name, v.schreiben] : []);
  await Promise.all((await caches.keys()).filter((k) => k.startsWith('alex-os-') && !da.includes(k)).map((k) => caches.delete(k)));
  wahl = ''; await self.clients.claim(); // eine neue Fassung beginnt immer mit sich selbst
})()));
self.addEventListener('message', (e) => {
  if (e.data === 'los') { self.skipWaiting(); return; }
  const was = (e.data || {}).was; if (!was) return;
  e.waitUntil((async () => {
    const v = await vorige(); if (was === 'vorige' && v) await waehle(v.name); if (was === 'neue') await waehle('');
    if (e.ports[0]) e.ports[0].postMessage({ alt: !!(await gewaehlt()), vorige: v ? v.am : 0 });
  })());
});
// Aus dem Teilen-Menü von Android: Dateien warten auf dem Gerät, bis die App sie abholt (js/teilen.js). Text und Links gehen in der Adresse mit.
const geteilt = async (r, hier) => {
  const q = new URLSearchParams();
  try {
    const d = await r.formData(), l = d.getAll('dateien').filter((f) => f && f.size); for (const k of ['titel', 'text', 'link']) if (d.get(k)) q.set(k, d.get(k));
    if (l.length) { q.set('geteilt', l.length); const c = await caches.open('geteilt-alex-os'), am = Date.now(); for (let i = 0; i < l.length; i += 1) await c.put('./geteilt/' + am + '/' + (i + 1), new Response(l[i], { headers: { 'content-type': l[i].type || 'application/octet-stream', 'x-name': encodeURIComponent(l[i].name || '') } })); }
  } catch (x) { q.set('geteilt', '0'); }
  return Response.redirect(hier + (String(q) ? '?' + q : '?neu'), 303);
};
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url), hier = new URL('./', self.location).href;
  if (e.request.method === 'POST' && e.request.mode === 'navigate' && u.href === hier + '?geteilt') { e.respondWith(geteilt(e.request, hier)); return; }
  if (e.request.method !== 'GET' || !u.href.startsWith(hier)) return; // der Abgleich läuft am Speicher vorbei
  const pfad = u.href.slice(hier.length).split(/[?#]/)[0], start = e.request.mode === 'navigate';
  // Unter einer eigenen Adresse antwortet hier auch der eigene Speicher. Alles, was nicht zur App gehört, geht an ihn.
  if (!(start ? /^(index\.html)?$/ : /^$|^manifest\.webmanifest$|^(css|js|pdf|stile|teile|schrift|symbole|thesis)\//).test(pfad)) return;
  // …/?vorige startet die vorige Fassung, …/?neue wieder die neue. Geht auch, wenn die App selbst nicht mehr startet.
  if (start && /^\?(vorige|neue)$/.test(u.search)) { e.respondWith((async () => { const v = u.search === '?vorige' && (await vorige()); await waehle(v ? v.name : ''); return Response.redirect(hier); })()); return; }
  const datei = start ? './' : './' + pfad;
  e.respondWith(aus(datei).then((r) => {
    if (r) return r;
    // Eine andere App an derselben Adresse kann die Kiste geleert haben, dann wird sie im Hintergrund neu gefüllt
    if (!heilt && (DATEIEN.includes(datei) || GROSS.includes(datei))) { heilt = fuellen().then(beschrifte).catch(() => { heilt = null; }); try { e.waitUntil(heilt); } catch (x) { /* läuft auch so */ } }
    return fetch(e.request);
  }));
});

/* ---------- Erinnerungen, auch wenn die App zu ist. Der Weckruf ist leer, den Text holt das Gerät selbst. ---------- */

// Liest und schreibt „meta“ in der Datenbank der App. Gibt es sie noch nicht, legt der Service Worker keine an.
const meta = (k, v) => new Promise((gut, weg) => {
  const q = indexedDB.open('alex-os'); q.onupgradeneeded = () => q.transaction.abort(); q.onerror = () => weg(q.error);
  q.onsuccess = () => { const d = q.result, t = d.transaction('meta', v === undefined ? 'readonly' : 'readwrite'), s = t.objectStore('meta'), r = v === undefined ? s.get(k) : s.put(v, k); t.oncomplete = () => { d.close(); gut(r.result); }; t.onabort = () => { d.close(); weg(t.error); }; };
});
const frag = (k, weg, mehr) => fetch(k.server + weg, Object.assign({ headers: { authorization: 'Bearer ' + k.schluessel }, cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(9000) }, mehr));
const zeige = (t, x, o) => self.registration.showNotification(t, Object.assign({ body: x, icon: './symbole/app-192.png', badge: './symbole/marke-96.png', lang: 'de' }, o));
const klingelt = async () => {
  const jetzt = Date.now(), k = await meta('konto').catch(() => null), offen = (await self.clients.matchAll({ type: 'window' })).some((c) => c.visibilityState === 'visible');
  let l = null; if (k) { try { const r = await frag(k, '/faellig'); if (r.ok) l = (await r.json()).l; } catch (e) { /* dann von hier */ } }
  const da = l || ((await meta('weckliste').catch(() => null)) || []).filter((e) => e.w <= jetzt + 6e4 && e.w > jetzt - 12e5);
  // Ist die App gerade zu sehen, meldet sie sich selbst. Was schon einmal da war, kommt nicht wieder.
  const war = (await meta('gezeigt').catch(() => null)) || {}, neu = da.filter((e) => e.id === 'probe' || (!offen && !war[e.id + '|' + e.w]));
  for (const e of neu) { war[e.id + '|' + e.w] = e.w; await zeige(e.t, e.x, { tag: e.id, renotify: true, data: { auf: e.u } }); }
  for (const x in war) if (war[x] < jetzt - 864e5) delete war[x];
  if (neu.length) await meta('gezeigt', war).catch(() => {});
  if (!l && !da.length && !offen) await zeige('Alex OS', 'Gerade ist etwas dran. Tippe, um es zu sehen.', { tag: 'alex-os', data: { auf: 'home' } });
};
self.addEventListener('push', (e) => e.waitUntil(klingelt()));
// Der Browser hat dem Gerät eine neue Adresse für Weckrufe gegeben
self.addEventListener('pushsubscriptionchange', (e) => e.waitUntil((async () => {
  const k = await meta('konto'), alt = e.oldSubscription; if (!k || !(e.newSubscription || alt)) return;
  const n = e.newSubscription || (await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: alt.options.applicationServerKey }));
  await frag(k, '/wecker', { method: 'POST', body: JSON.stringify({ ziel: n.endpoint }) });
})().catch(() => {})));
// Ein Klick auf eine Nachricht holt die App nach vorn und öffnet, worum es geht
self.addEventListener('notificationclick', (e) => {
  e.notification.close(); const auf = (e.notification.data || {}).auf || '';
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then((l) => { if (!l.length) return self.clients.openWindow('./' + (auf ? '#auf=' + encodeURIComponent(auf) : '')); if (auf) l[0].postMessage({ auf: auf }); return l[0].focus(); }));
});
