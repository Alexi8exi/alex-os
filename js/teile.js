/* Alex OS: Teile, die erst beim ersten Öffnen geladen werden. Sie liegen auf dem Gerät bereit, also auch ohne Internet. */
'use strict';

const geladen = {};
A.ladeTeil = (...l) => Promise.all(l.map((d) => geladen[d] || (geladen[d] = new Promise((ja, nein) => {
  const css = d.endsWith('.css'), e = css ? h('link', { rel: 'stylesheet', href: 'teile/' + d }) : h('script', { src: 'teile/' + d }); if (!css) e.async = false; // in der Reihenfolge, in der sie dastehen
  e.onload = ja; e.onerror = () => { delete geladen[d]; e.remove(); nein(new Error('Dieser Teil lässt sich gerade nicht laden. Lade die Seite einmal neu.')); };
  document.head.append(e);
}))));
// A.xyz lädt beim ersten Aufruf die Dateien, die es wirklich mitbringen, und ruft es dann auf
A.spaeter = (namen, ...dateien) => namen.forEach((n) => { const f = A[n] = (...a) => A.ladeTeil(...dateien).then(() => (A[n] === f ? null : A[n](...a))).catch((e) => { A.sag(e.message); }); });

const PDFTEIL = ['pdf.css', 'pdf.js', 'pdfinhalt.js'];
A.spaeter(['pdfAuf', 'pdfTodo', 'pdfNotiz', 'pdfArtikel', 'pdfBlatt'], ...PDFTEIL);
A.spaeter(['dateiAuf', 'pdfLesen', 'pdfKopf'], 'pdfansicht.css', 'pdfansicht.js');
A.spaeter(['paketAuf'], ...PDFTEIL, 'paket.js');
A.spaeter(['rueckblickAuf'], ...PDFTEIL, 'rueckblick.css', 'rueckblick.js');
A.spaeter(['standby'], 'standby.css', 'standby.js');
