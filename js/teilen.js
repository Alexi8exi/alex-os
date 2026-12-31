/* Alex OS: Was andere Apps am Handy über „Teilen“ schicken. PDFs und Bilder nimmt der Service Worker entgegen und legt sie auf dem Gerät ab (sw.js).
   Hier werden sie abgeholt, und ein Tipp hängt sie an den Termin, das To-do oder die Notiz, in die sie gehören. Text und Links gehen weiter an „Neu“. */
'use strict';
(() => {
  const KISTE = 'geteilt-alex-os', kurz = (t, n) => (t.length > n ? t.slice(0, n - 1).trim() + ' …' : t);

  // Holt alles ab, was wartet, und räumt es weg. In der Reihenfolge, in der es geschickt wurde.
  const holen = async () => {
    const l = []; if (!('caches' in window) || !(await caches.has(KISTE))) return l; const c = await caches.open(KISTE);
    for (const r of await c.keys()) { const x = await c.match(r); if (x) l.push({ wo: r.url, f: new File([await x.blob()], decodeURIComponent(x.headers.get('x-name') || '') || 'Datei', { type: x.headers.get('content-type') || '' }) }); }
    await caches.delete(KISTE); return l.sort((a, b) => a.wo.localeCompare(b.wo, 'de', { numeric: true })).map((x) => x.f);
  };
  // Die Seite geht auf, die Dateien hängen unten dran. Dort steht dann auch, wenn eine zu groß ist oder ein Passwort hat.
  const haenge = (Z, dateien, text) => {
    const zeilen = text ? A.nAusText(text) : [], id = Z.dok.slice(2); if (Z.frei) { A.notizAuf(null, { p: Z.frei.p, b: zeilen, dateien: dateien }); return; }
    const b = Z.kal ? A.kalTermin(Z.kal.id) : Z.dok[0] === 't' ? A.todoFrage(id) : Z.dok[0] === 'd' ? A.terminFrage(id) : A.meetingAuf(id.slice(8)); if (!b) { A.sag('Das hat nicht geklappt. Teile die Datei noch einmal.'); return; }
    if (zeilen.length) b.ed.nz.dazu(zeilen); b.ed.nz.dateien(dateien, null);
  };

  // vor: {titel, text, link}, was zusammen mit den Dateien kam
  A.geteiltAuf = async (vor) => {
    const l = await holen().catch(() => []); if (!l.length) { A.sag('Die Datei ist nicht angekommen. Teile sie noch einmal.'); return; }
    const name = l[0].name.replace(/\.[a-z0-9]{2,5}$/i, ''), text = [...new Set([vor.titel, vor.text, vor.link].map((x) => String(x || '').trim()).filter((x) => x && x !== l[0].name && x !== name))].join('\n'), bild = l.every((f) => /^image\//.test(f.type));
    const was = l.length > 1 ? l.length + (bild ? ' Bildern' : ' Dateien') : bild ? 'dem Bild' : '„' + kurz(name, 26) + '“', neu = () => haenge({ dok: 'x_meeting_', frei: { p: 'home' } }, l, text), sonst = () => A.sag('Nichts angehängt.', { knopf: 'Als Notiz ablegen', tu: neu });
    A.wohin({ titel: 'Wohin mit ' + was + '?', text: name.replace(/[_-]+/g, ' ') + ' ' + text, neu: true, bib: true, lit: A.thesisMit('literatur') && l.every(A.istPdfDatei), mappe: true, nimm: (Z) => { if (Z.art === 'b') A.bibWahl({ titel: 'Zu welchem Kurs oder Projekt?', text: name, nimm: (x) => A.bibNimm(l, x.p, x.ku === '-' ? '' : x.ku), sonst: sonst }); else if (Z.art === 'q') A.quellenAus(l); else if (Z.art === 'm') A.mappeNimm(Z.w, l); else haenge(Z, l, text); }, sonst: sonst }); if (matchMedia('(pointer:coarse)').matches && document.activeElement) document.activeElement.blur();
  };
})();
