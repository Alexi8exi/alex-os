/* Alex OS: Start. Lädt die Daten vom Gerät, zeichnet die App und kümmert sich um neue Fassungen. */
'use strict';

(async () => {
  id$('hp').addEventListener('click', () => { if (A.z && A.z.x.look.nav === 2) A.faecher(); });
  await A.ladeDaten();
  A.uhrLade();
  const q = new URLSearchParams(location.search), ziel = decodeURIComponent(location.hash.slice(1)), teil = q.get('geteilt') != null, neu = !teil && (q.get('neu') != null || q.get('text') || q.get('link') || q.get('titel'));
  if (location.search) history.replaceState(null, '', location.pathname + location.hash);
  A.lausche(); A.ruheUhr();
  A.kleide();
  if (A.speicher.leer) A.anfang();
  else {
    A.bereit = true; A.entwurfRetten();
    const ort = A.ortLesen(ziel);
    if (ort && !ort.bereich && A.vorOrt(ort.seite)) ort.seite = A.vorOrt(ort.seite).id;
    if (ort) { A.u.seite = ort.seite; A.setzeBereich(ort.seite, ort.bereich); const B = A.bereiche[ort.bereich]; if (B && B.hin && ort.teil) B.hin(A.seite(ort.seite), ort.teil); } else if (['archiv', 'notizen', 'projekte'].includes(ziel)) A.u.seite = ziel;
    A.male();
    if (ziel === 'whiteboard') A.tafel();
    // Aus dem Teilen-Menü von Android oder über die Kurzbefehle des App-Symbols
    if (neu) A.neuAuf({ text: [q.get('titel'), q.get('text')].filter(Boolean).join('\n'), link: q.get('link') || '', geteilt: q.get('neu') == null });
    else if (teil) A.geteiltAuf({ titel: q.get('titel'), text: q.get('text'), link: q.get('link') });
    else if (q.get('sprich') != null) A.checkinAuf('frei', '', true);
    else if (q.get('fokus') != null) A.fokusStart();
    else if (q.get('scan') != null) A.scanAuf();
    else if (q.get('checkin') != null) A.checkinAuf();
    if (/^auf=/.test(ziel)) { history.replaceState(null, '', location.pathname); A.aufEintrag(ziel.slice(4)); } // aus einer Erinnerung
  }
  await A.abgleichStart(); await A.kalenderStart();
  if (!A.geraeteLink(ziel)) { A.umgezogen(); A.umzugRest(); }
  document.documentElement.dataset.da = '1';
  A.dauerhaft(); A.tagesSicherung(); A.bilderRaeumen();

  // Eine neue Fassung lädt im Hintergrund und wird erst auf Klick aktiv
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    try {
      const r = await navigator.serviceWorker.register('sw.js'), war = !!navigator.serviceWorker.controller; let laedt = false;
      const bereit = () => { if (r.waiting && war) A.sag('Eine neue Fassung ist da', { knopf: 'Laden', tu: () => { laedt = true; r.waiting.postMessage('los'); } }); };
      navigator.serviceWorker.addEventListener('controllerchange', async () => { if (laedt) { await A.sichereJetzt(); location.reload(); } });
      r.addEventListener('updatefound', () => { const n = r.installing; if (n) n.addEventListener('statechange', () => { if (n.state === 'installed') bereit(); }); });
      bereit(); setInterval(() => r.update().catch(() => {}), 6 * 36e5);
      if (!r.waiting && (await A.fassungen()).alt) A.sag('Das ist die vorige Fassung', { knopf: 'Zur neuen', tu: () => A.fassungStart('neue') });
    } catch (e) { /* ohne Service Worker läuft alles, nur nicht ohne Internet */ }
  }
})();
