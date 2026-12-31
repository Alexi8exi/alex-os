/* Alex OS: die Dokumentenmappe. Pass, Visum, Vertrag: Ein Tipp öffnet das PDF groß, auch ohne Netz, und der Bildschirm bleibt an.
   Sie ist der Block „ablauf“ auf einer Seite. An einer Zeile steht f: die Datei (siehe dateien.js) und nr: die Nummer darin, etwa die vom Pass. Beides fehlt in dem, was Claude von einer Seite liest.
   Papier fotografierst du ab: Was zusammen kommt, wird ein PDF mit einer Seite je Foto. */
'use strict';
(() => {
  const BALD = 45, VOR = 14, STAND = ['fehlt', 'prüfen', 'wartet', 'fertig'], ANFANG = ['Reisepass', 'Visum', 'Zulassung', 'Versicherung', 'Mietvertrag'], TIPP = matchMedia('(any-pointer: coarse)');
  // Woran eine Datei ihre Zeile erkennt, auch wenn ihr Name englisch oder chinesisch ist
  const ART = [/(?<!boarding )\b(reise ?)?pass(port|kopie)?\b|护照/, /visum|\bvisa\b|签证/, /zulassung|admission|acceptance|录取|入学/, /versicherung|insurance|保险/, /miet|\blease|rental|tenancy|wohnheim|dorm|租|宿舍/, /flug|flight|ticket|boarding|机票/, /impf|vaccin|gesundheit|medical|疫苗|体检/];
  const flach = (t) => A.einfach(t).replace(/[^a-z0-9]+/g, ' ').trim(), gehoert = (name, titel) => { const n = flach(name) + ' ' + name, t = flach(titel); return (t.length > 3 && n.includes(t)) || ART.some((r) => r.test(n) && r.test(t)); };
  // Der Name einer Datei als Titel. Was Kamera, Scanner, Browser oder WhatsApp vergeben, sagt nichts und bleibt leer.
  const NICHTS = /\b(?:img|images?|scan(?:ned|ner)?|camscanner|adobe|dscn?|pxl|mp|fotos?|photos?|pictures?|bild(?:er)?|docs?|documents?|dokumente?|files?|datei(?:en)?|downloads?|unnamed|untitled|unbenannt|whatsapp|wa|screenshots?|bildschirmfoto|mmexport|wx|camera|kamera|kopie|copy|at|um|vom|am|pm)\b|微信图片|微信截图|屏幕截图|截图|图片|扫描件?|[\s().,:–-]+/gi;
  const titelAus = (n) => { const t = String(n || '').replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[_+\s]+/g, ' ').trim(); return t.replace(/\d+/g, ' ').replace(NICHTS, '') ? t.slice(0, 80) : ''; };

  /* ---------- Was es gibt ---------- */

  const block = (wid) => { const f = A.findeW(wid); return f && f.w.typ === 'ablauf' ? f.w : null; }, liste = (w) => (w && w.d.l) || [], zeile = (wid, id) => liste(block(wid)).find((e) => e.id === id);
  // Alle Mappen, auch die auf abgeschlossenen Seiten, wenn alle
  A.mappen = (alle) => Object.values(A.z.seiten).filter((s) => alle || A.lebt(s.id)).sort((a, b) => (a.nr || 0) - (b.nr || 0)).flatMap((s) => s.w.filter((w) => w.typ === 'ablauf').map((w) => ({ s: s, w: w, l: liste(w) })));
  // Zu welchen Zeilen eine Datei gehört: {s, w, e, i}
  A.mappeZu = (u) => A.mappen(true).flatMap((m) => m.l.map((e, i) => ({ s: m.s, w: m.w, e: e, i: i })).filter((x) => x.e.f === u));
  const liegt = (e) => !!e.f || e.s === 'fertig';
  A.mappeWort = (l) => { const n = l.filter(liegt).length, m = l.length - n; return A.dataliste([n ? n + ' da' : '', m ? m + (m === 1 ? ' fehlt' : ' fehlen') : '']); };
  const bis = (e) => { const n = e.d ? A.diff(e.d) : null; return n == null ? '' : n < 0 ? 'abgelaufen ' + A.wann(e.d) : n <= BALD ? 'läuft ' + A.wann(e.d) + ' ab' : 'bis ' + A.datJ(e.d); };

  /* ---------- Aus Fotos wird ein PDF ---------- */

  const jpeg = async (datei) => { const b = await createImageBitmap(datei), f = Math.min(1, 2200 / Math.max(b.width, b.height)), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = Math.max(1, Math.round(b.width * f)); c.height = Math.max(1, Math.round(b.height * f)); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height); b.close(); const k = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.82)); return { b: new Uint8Array(await k.arrayBuffer()), w: c.width, h: c.height, r: 0 }; };
  const jpegs = async (l) => { const r = []; for (const f of l) r.push(await jpeg(f)); return r; }; // nacheinander: Zehn große Fotos auf einmal wären zu viel für ein Handy
  // l: je Seite {b: das JPEG, w, h, r: gedreht um}. Die Seite ist so breit wie A4, hoch oder quer.
  const pdfAus = (l, name) => {
    const E = new TextEncoder(), T = [], wo = []; let n = 0; const rein = (x) => { const b = typeof x === 'string' ? E.encode(x) : x; T.push(b); n += b.length; }, stueck = (kopf, inhalt) => { wo.push(n); rein(wo.length + ' 0 obj\n' + kopf); if (inhalt) { rein('\nstream\n'); rein(inhalt); rein('\nendstream'); } rein('\nendobj\n'); };
    rein('%PDF-1.4\n'); rein(Uint8Array.of(37, 226, 227, 207, 211, 10)); stueck('<< /Type /Catalog /Pages 2 0 R >>'); stueck('<< /Type /Pages /Count ' + l.length + ' /Kids [' + l.map((s, i) => 3 + i * 3 + ' 0 R').join(' ') + '] >>');
    l.forEach((s, i) => { const k = 3 + i * 3, w = s.w > s.h ? 842 : 595, m = [w, Math.round((w * s.h) / s.w)], mal = E.encode('q ' + m[0] + ' 0 0 ' + m[1] + ' 0 0 cm /B Do Q');
      stueck('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + m.join(' ') + '] /Resources << /XObject << /B ' + (k + 2) + ' 0 R >> >> /Contents ' + (k + 1) + ' 0 R /Rotate ' + s.r + ' >>'); stueck('<< /Length ' + mal.length + ' >>', mal);
      stueck('<< /Type /XObject /Subtype /Image /Width ' + s.w + ' /Height ' + s.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + s.b.length + ' >>', s.b); });
    const x = n; rein('xref\n0 ' + (wo.length + 1) + '\n0000000000 65535 f \n' + wo.map((p) => String(p).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer\n<< /Size ' + (wo.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + x + '\n%%EOF\n'); return new File(T, name, { type: 'application/pdf' });
  };
  A.fotosPdf = async (fotos, name) => pdfAus(await jpegs(fotos), dateiname(name)); A.fotoName = titelAus; // für die Bibliothek
  // Holt die Fotos aus einem PDF zurück, das die App selbst gebaut hat
  const fotosAus = async (blob) => { const b = new Uint8Array(await blob.arrayBuffer()), t = new TextDecoder('latin1').decode(b), l = [], R = /\/Rotate (\d+) >>[\s\S]{1,300}?\/Width (\d+) \/Height (\d+) \/ColorSpace \/DeviceRGB \/BitsPerComponent 8 \/Filter \/DCTDecode \/Length (\d+) >>\nstream\n/g; let m; while ((m = R.exec(t))) { const a = R.lastIndex, e = a + +m[4]; l.push({ r: +m[1], w: +m[2], h: +m[3], b: b.slice(a, e) }); R.lastIndex = e; } return l; };

  /* ---------- Etwas hineinlegen ---------- */

  const pech = (e) => A.PDFWORT[e && e.message] || A.PDFWORT.nicht, dateiname = (t) => (String(t || '').replace(/[\\/:*?"<>|]+/g, ' ').trim().replace(/\.+$/, '') || 'Dokument') + '.pdf';
  // Eine neue Datei hat ihr eigenes Ablaufdatum. Das alte bliebe sonst rot stehen.
  const lege = (e, u) => { e.f = u; e.s = 'fertig'; if (e.d && A.diff(e.d) <= BALD) { delete e.d; return true; } return false; };
  // zid: die Zeile, zu der es gehört. Ohne sie sucht jede Datei ihre, und was keine findet, bekommt eine neue.
  A.mappeNimm = async (wid, dateien, zid) => {
    const fotos = dateien.filter((f) => /^image\//.test(f.type)), l = dateien.filter((f) => !fotos.includes(f)), fertig = []; let fehler = ''; A.sag('Wird abgelegt …');
    if (fotos.length) try { const von = zid ? (zeile(wid, zid) || {}).t : fotos.length === 1 ? titelAus(fotos[0].name) : ''; l.unshift(Object.assign(pdfAus(await jpegs(fotos), dateiname(von || 'Foto vom ' + A.dat(A.heute(), true))), { foto: 1, von: von })); } catch (e) { fehler = 'Dieses Bild lässt sich nicht lesen. Nimm JPG oder PNG.'; }
    for (const x of l) {
      const von = x.foto ? x.von : titelAus(x.name), r = { foto: x.foto, id: zid }; zid = ''; let u = '';
      try { await A.pdfNimm(x, (nr) => { u = nr; A.tu('Dokument abgelegt', () => { const w = block(wid); if (!w) return; const L = w.d.l = w.d.l || []; let e = r.id ? L.find((y) => y.id === r.id) : von && L.find((y) => !y.f && gehoert(von, y.t)); if (!e) { e = { id: A.neu(), t: von || (x.foto ? 'Foto vom ' : 'Dokument vom ') + A.dat(A.heute(), true) }; L.push(e); r.neu = 1; r.ohne = !von; } r.id = e.id; r.t = e.t; r.alt = lege(e, u); }); }, x.foto ? { foto: 1 } : null); fertig.push(r); }
      catch (e) { fehler = pech(e); if (u) A.tu('Datei entfernt', () => { const w = block(wid), y = zeile(wid, r.id); if (!y) return; if (r.neu) w.d.l.splice(w.d.l.indexOf(y), 1); else { delete y.f; y.s = 'fehlt'; } }); }
    }
    const r = fertig[0]; if (fehler) A.sag(fehler); else if (!r) A.sagAus(); else if (fertig.length > 1) A.sag(fertig.length + ' Dokumente abgelegt'); else if (r.ohne) { A.sagAus(); form(wid, r.id, { neu: true }); } else if (r.alt) A.sag('„' + r.t + '“ abgelegt. Bis wann gilt es?', { knopf: 'Eintragen', tu: () => form(wid, r.id) }); else if (r.foto) A.sag('„' + r.t + '“ abgelegt', { knopf: 'Noch eine Seite', tu: () => seiteDazu(wid, r.id) }); else A.sag('„' + r.t + '“ abgelegt', { knopf: 'Rückgängig', tu: A.zurueck });
    return fertig.length;
  };
  // Ein Foto-PDF neu zusammensetzen. Das alte geht nach 60 Tagen weg, bis dahin holt „Rückgängig“ es zurück.
  const umbau = async (wid, id, was, f) => {
    const e = zeile(wid, id), alt = e && e.f, D = alt && A.istPdf(alt), b = D && (await A.pdfHol(alt)); if (!b) { A.sag('Der Inhalt ist noch nicht auf diesem Gerät.'); return ''; } let u = '';
    try { const l = await f(await fotosAus(b)); await A.pdfNimm(pdfAus(l, D.n), (nr) => { u = nr; A.tu(was, () => { const x = zeile(wid, id); if (!x) return; x.f = nr; A.z.x['bild_' + alt] = Object.assign({}, A.istPdf(alt), { alt: 1 }); }); }, { foto: 1 }); } catch (x) { A.sag(A.PDFWORT[x && x.message] || 'Das hat nicht geklappt. Versuch es noch einmal.'); } return u;
  };
  const seiteDazu = (wid, id) => A.dateiWahl(async (l) => { const n = l.length; if (await umbau(wid, id, 'Seite dazu', async (s) => s.concat(await jpegs(l)))) A.sag(n === 1 ? 'Seite angehängt' : n + ' Seiten angehängt', { knopf: 'Noch eine Seite', tu: () => seiteDazu(wid, id) }); }, TIPP.matches ? 'foto' : 'bild');
  const drehe = (wid, id, nr) => umbau(wid, id, 'Seite gedreht', async (s) => s.map((x, i) => (i === nr - 1 ? Object.assign(x, { r: (x.r + 90) % 360 }) : x)));

  const waehle = (knopf, wid, zid) => {
    const nimm = (l) => A.mappeNimm(wid, l, zid), datei = () => A.dateiWahl(nimm); if (zid && !TIPP.matches) { datei(); return; }
    A.menue(knopf, [TIPP.matches && { icon: 'camera', t: 'Foto machen', tu: () => A.dateiWahl(nimm, 'foto') }, { icon: 'paperclip', t: 'PDF oder Bild wählen', tu: datei }, !zid && { icon: 'pencil', t: 'Ohne Datei eintragen', tu: () => form(wid) }]);
  };
  // neu: gerade fotografiert und noch ohne Namen. Heißt es wie eine Zeile, die noch auf ihre Datei wartet, kommt es dorthin.
  const form = (wid, id, o) => {
    const e = id ? zeile(wid, id) : null, neu = !!o && o.neu, lag = e && e.f; if (!block(wid) || (id && !e)) return;
    A.frage({ titel: neu ? 'Was ist das?' : e ? e.t : 'Neues Dokument', werte: Object.assign({ t: '', d: '', nr: '', s: 'fehlt', i: '' }, e, neu ? { t: '' } : {}), pflicht: 't',
      felder: [{ k: 't', l: 'Was', breit: true, vor: e && !neu ? null : liste(block(wid)).filter((x) => !x.f).map((x) => x.t) }, { k: 'd', l: 'Gültig bis', t: 'datum' }, { k: 'nr', l: 'Nummer', p: 'zum Kopieren' }, (!e || !e.f || e.s !== 'fertig') && { k: 's', l: 'Stand', t: 'wahl', w: STAND }, { k: 'i', l: 'Notiz', breit: true }].filter(Boolean),
      mehr: (zu) => (e && !e.f ? h('button.lnk', { type: 'button', onclick: (x) => (TIPP.matches ? waehle(x.currentTarget, wid, id) : (zu(), waehle(null, wid, id))) }, ic('paperclip'), 'PDF oder Foto') : ''),
      ok: (n) => A.tu(e ? 'Dokument geändert' : 'Neues Dokument', () => {
        const w = block(wid); if (!w) return; const L = w.d.l = w.d.l || [], x = id && L.find((y) => y.id === id), schon = neu && x && L.find((y) => y !== x && !y.f && A.name2(y.t) === A.name2(n.t)), ziel = schon || x || { id: A.neu() }; if (schon) { lege(schon, x.f); L.splice(L.indexOf(x), 1); } else if (!x) L.push(ziel);
        if (!schon) ziel.t = n.t.trim(); ['d', 'nr', 'i'].forEach((k) => { const v = String(n[k] || '').trim(); if (v) ziel[k] = v; else if (!schon) delete ziel[k]; }); if (!schon) ziel.s = x && x.f && x.f !== lag ? 'fertig' : n.s || 'fehlt'; // die Datei kam, während das Fenster offen war
      }),
      weg: e ? () => A.tu('Dokument entfernt', () => { const l = liste(block(wid)), i = l.findIndex((y) => y.id === id); if (i >= 0) l.splice(i, 1); }, { sag: '„' + e.t + '“ entfernt' }) : null });
  };

  /* ---------- Zeigen, teilen, kopieren ---------- */

  const kopier = (e) => e.nr && { icon: 'copy', t: e.nr + ' kopieren', tu: () => A.kopiere(e.nr, 'Nummer') }, teilbar = () => { try { return navigator.canShare({ files: [new File(['x'], 'x.pdf', { type: 'application/pdf' })] }); } catch (e) { return false; } };
  const gib = async (e) => { const b = await A.pdfHol(e.f); if (!b) { A.sag('Der Inhalt ist noch nicht auf diesem Gerät.'); return; } if (teilbar()) navigator.share({ files: [new File([b], dateiname(e.t), { type: 'application/pdf' })], title: e.t }).catch(() => {}); else A.ladeRunter(dateiname(e.t), b, 'application/pdf'); };
  A.mappeZeig = (wid, id) => {
    const e = zeile(wid, id); if (!e) return; if (!e.f) { form(wid, id); return; } const D = A.istPdf(e.f); if (!D) { A.sag('Diese Datei ist noch nicht auf diesem Gerät.'); return; }
    A.dateiAuf(e.f, { name: e.t, wach: true, punkte: (nr, zu) => [kopier(e), D.foto && { icon: 'camera', t: 'Seite dazu', tu: () => { zu(); seiteDazu(wid, id); } }, D.foto && { icon: 'rotate-cw', t: 'Seite drehen', tu: async () => { if (await drehe(wid, id, nr)) { zu(); A.mappeZeig(wid, id); } } }, { icon: 'pencil', t: 'Bearbeiten', tu: () => { zu(); form(wid, id); } }] });
  };
  const punkte = (knopf, wid, e) => A.menue(knopf, [kopier(e), { icon: teilbar() ? 'share-2' : 'download', t: teilbar() ? 'Teilen …' : 'Speichern', tu: () => gib(e) }, (A.istPdf(e.f) || {}).foto && { icon: 'camera', t: 'Seite dazu', tu: () => seiteDazu(wid, e.id) }, { icon: 'paperclip', t: 'Andere Datei …', tu: () => waehle(knopf, wid, e.id) }, { icon: 'pencil', t: 'Bearbeiten', tu: () => form(wid, e.id) }]);

  const reihe = (wid, e, i) => {
    const bild = e.f && A.nBildAdresse(e.f), n = e.d ? A.diff(e.d) : 99, text = () => h('span.ntzt', h('b', e.t), h('small' + (n < 0 || n <= VOR ? '.rot' : ''), A.dataliste([e.f && e.s && e.s !== 'fertig' ? e.s : '', bis(e), e.i])), e.f ? h('small.mpfern', 'Noch nicht auf diesem Gerät') : '');
    const z = h('div.zl.ntz.ntzd.mpz', { 'data-zl': i, 'data-f': e.f || null }, e.f ? h('button.ntzd1', { type: 'button', 'data-fk': 'mp' + e.id, title: 'Öffnen', onclick: () => A.mappeZeig(wid, e.id) }, bild ? h('span.ntzb', h('img', { src: bild, alt: '' })) : h('span.ntzi', ic('file-text')), text()) : [h('button.mpneu', { type: 'button', 'data-fk': 'mpn' + e.id, 'aria-label': 'PDF oder Foto: ' + e.t, title: 'PDF oder Foto', onclick: (x) => waehle(x.currentTarget, wid, e.id) }, ic('plus')), h('button.ntzd1', { type: 'button', 'data-fk': 'mp' + e.id, onclick: () => form(wid, e.id) }, text())],
      e.f ? h('button.ik', { type: 'button', 'aria-label': 'Mehr zu ' + e.t, title: 'Mehr', 'aria-haspopup': 'menu', 'data-fk': 'mpm' + e.id, onclick: (x) => punkte(x.currentTarget, wid, e) }, ic('ellipsis')) : h('span.stand.st-' + ({ fertig: 'gut', wartet: 'mittel', 'prüfen': 'mittel' }[e.s] || 'offen'), e.s || 'fehlt'));
    A.faengtDatei(z, (l) => A.mappeNimm(wid, l, e.id)); return z;
  };
  // Liegt jede Datei ganz auf diesem Gerät? Solange etwas fehlt, wird nachgesehen.
  const pruefe = async (el, sag) => { const l = [...el.querySelectorAll('[data-f]')], da = await Promise.all(l.map((z) => A.pdfDa(z.dataset.f).catch(() => true))); if (!el.isConnected) return; const n = da.filter((x) => !x).length; l.forEach((z, i) => z.classList.toggle('fern', !da[i])); if (sag) sag(l.length, n); if (n) setTimeout(() => pruefe(el, sag), 5000); };

  A.def('ablauf', {
    name: 'Dokumentenmappe', g: 'wissen', icon: 'id-card', info: 'Pass, Visum, Verträge als PDF, ein Tipp öffnet sie', b: 4, h: 5, mb: 3, mh: 3, demo: () => ({ d: { l: [{ t: 'Pass', s: 'fertig', d: A.plus(A.heute(), 900) }, { t: 'Visum', s: 'fehlt', i: 'braucht die Einladung' }, { t: 'Versicherung', s: 'wartet' }] } }),
    zeichne(w) {
      const l = liste(w), el = h('div.rolle.mpl', l.length ? l.map((e, i) => reihe(w.id, e, i)) : A.leer('Noch keine Dokumente. Zieh PDFs hierher.', 'Dokument', (e) => waehle(e.currentTarget, w.id))); A.faengtDatei(el, (x) => A.mappeNimm(w.id, x)); pruefe(el);
      return { r: h('span.reihe', l.length ? A.mappeWort(l) : '', h('button.ik', { type: 'button', 'aria-label': 'Dokument hinzufügen', title: 'Dokument hinzufügen', 'data-fk': 'mpp', onclick: (e) => waehle(e.currentTarget, w.id) }, ic('plus'))), el: el };
    }
  });

  /* ---------- Alle Dokumente in einem Fenster ---------- */

  // p: die Seite, von der du kommst. Ihre Mappe steht oben.
  A.mappeAuf = (p) => {
    const M = () => { const l = A.mappen(), F = new Set(p ? A.familie(p) : []); return l.filter((m) => F.has(m.s.id)).concat(l.filter((m) => !F.has(m.s.id))); }; if (!M().length) { anlegen(p); return; }
    const kiste = h('div.mpl'), satz = h('p.s.mps'), mal = () => { const l = M(); A.prop.mal(kiste, ...l.map((m) => h('section', l.length > 1 ? h('h3.p-' + m.s.farbe, h('i.dot'), A.pname(m.s.id)) : '', m.l.map((e, i) => reihe(m.w.id, e, i))))); pruefe(kiste, (n, fehlt) => { satz.textContent = !n ? '' : fehlt ? (fehlt === 1 ? 'Eine Datei ist' : fehlt + ' Dateien sind') + ' noch nicht auf diesem Gerät. Sie kommen, sobald es Netz hat.' : n === 1 ? 'Liegt auf diesem Gerät, auch ohne Netz.' : 'Alle ' + n + ' Dateien liegen auf diesem Gerät, auch ohne Netz.'; }); };
    A.blatt({ titel: 'Dokumente', klasse: 'mpb', inhalt: [kiste, satz], fuss: [h('span.sp'), h('button.pill.go', { type: 'button', onclick: (e) => { const m = M()[0]; if (m) waehle(e.currentTarget, m.w.id); } }, ic('plus'), 'Dokument')], beimZu: () => A.beiMale.delete(mal) }); A.beiMale.add(mal); mal();
  };
  const neueMappe = (sid) => { const s = A.seite(sid), id = A.neu(); A.tu('Dokumentenmappe angelegt', () => s.w.push(Object.assign({ id: id, typ: 'ablauf', b: 4, h: 6, o: {}, d: { l: ANFANG.map((t) => ({ id: A.neu(), t: t, s: 'fehlt' })) } }, A.freierPlatz(s, 4, 6)))); A.zeigeZeile(s.id, id); };
  // Eine Zeit im Ausland hat ihre eigene Seite mit fremder Uhrzeit. Dort und auf ihren Unterseiten wird die Mappe einmal angeboten.
  const fern = (s) => { for (let x = s; x; x = x.eltern ? A.seite(x.eltern) : null) if (x.zone && x.zone !== A.heimZone()) return true; return false; };
  const anlegen = (p) => { const l = A.aktive().filter(fern), s = p && A.seite(p) ? p : (l.find((x) => x.eltern) || l[0] || {}).id; if (s) { neueMappe(s); return; } A.frage({ titel: 'Dokumentenmappe', text: 'Auf welcher Seite soll sie liegen?', werte: { p: 'home' }, felder: [{ k: 'p', l: 'Seite', t: 'seite' }], okT: 'Anlegen', ok: (n) => neueMappe(n.p) }); };
  A.mappeAngebot = (s) => (A.z.x.einst.mappe || s.status !== 'aktiv' || !fern(s) || A.mappen(true).length ? '' : h('div.band.neu', ic('id-card'), h('p', h('b', 'Dokumentenmappe'), h('span', 'Pass, Visum und Verträge als PDF, auch ohne Netz.')), h('button.mini', { type: 'button', 'data-fk': 'mpan', onclick: () => neueMappe(s.id) }, 'Anlegen'), h('button.ik', { type: 'button', 'aria-label': 'Hinweis schließen', onclick: () => A.tu('Hinweis geschlossen', (z) => { z.x.einst.mappe = 1; }) }, ic('x'))));

  /* ---------- Auf Home und in „Kommt auf dich zu“ ---------- */

  // Was in den nächsten Wochen abläuft, und kurz vor dem Abflug, was noch fehlt
  A.mappeZeilen = (p, hier) => {
    const F = p ? new Set(A.familie(p)) : null, M = A.mappen().filter((m) => !F || F.has(m.s.id)), Z = A.fort(), bald = Z && Z.von > A.heute() && A.diff(Z.von) <= VOR;
    const z = (m, fk, t, s, r, tu) => h('div.td.nah.p-' + m.s.farbe, h('span.kzi', ic('id-card')), h('button.tdt', { type: 'button', 'data-fk': fk, onclick: tu }, h('b', t), h('small', h('span.wo', A.dataliste([m.s.id === hier ? '' : m.s.name, s])))), h('small.in' + (r[1] ? '.rot' : ''), r[0]), ic('chevron-right', 'zr-r'));
    return M.flatMap((m) => { const ab = m.l.filter((e) => e.d && A.diff(e.d) <= BALD && A.diff(e.d) >= -VOR).sort((a, b) => a.d.localeCompare(b.d)).slice(0, 2).map((e) => z(m, 'mpa' + e.id, e.t + (A.diff(e.d) < 0 ? ' ist abgelaufen' : ' läuft ab'), 'Dokument', [A.wann(e.d), A.diff(e.d) <= VOR], () => form(m.w.id, e.id))), leer = bald && fern(m.s) ? m.l.filter((e) => !liegt(e)) : [];
      return ab.concat(leer.length ? [z(m, 'mpf' + m.w.id, leer.length === 1 ? leer[0].t + ' fehlt' : leer.length + ' Dokumente fehlen', leer.length === 1 ? 'Dokument' : leer.map((e) => e.t).join(', '), [A.wann(Z.von)], () => A.mappeAuf(m.s.id))] : []); });
  };
})();
