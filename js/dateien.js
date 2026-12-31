/* Alex OS: PDF-Dateien an Notizen. Im Block steht die Nummer, im Dokument bild_<Nummer> das Kleine: {pdf, n: Name, g: Bytes, s: Seiten, k: Stücke, u: Bild der ersten Seite, x: Text zum Suchen, am, p, ku und nicht: selbst einsortiert, siehe bibliothek.js}.
   Der Inhalt liegt in Stücken x_datei_<Nummer>_<Stück> in derselben Datenbank und geht durch denselben Abgleich, wird aber nie mit den Notizen in den Speicher geladen.
   Ein Stück ändert sich nie, es kommt und geht nur mit seiner Datei. Deshalb steht in „basis“ statt des Inhalts nur eine 1. */
'use strict';
(() => {
  const S = A.speicher, STUECK = 3e5, EINE = 20e6, ALLE = 250e6, MB = (n) => A.nz(+(n / 1e6).toFixed(n < 95e5 ? 1 : 0)) + ' MB', stueck = (id, i) => 'x_datei_' + id + '_' + String(i).padStart(3, '0');
  A.einfach = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss');
  A.pdfKern = (t) => A.einfach(t).replace(/[^\p{L}\p{N}]+/gu, ''); // nur Buchstaben und Ziffern: So findet sich eine Stelle wieder, egal wie sie umbricht
  A.istStueck = (id) => id.startsWith('x_datei_');
  A.istPdf = (u) => { const D = A.z.x['bild_' + u]; return D && D.pdf ? D : null; };
  A.dateiName = (b) => (A.istPdf(b.u) || {}).n || A.nKlar(b.t) || 'Datei'; // umbenannt wird nur das Dokument
  // alt: ein PDF aus Fotos, das inzwischen neu zusammengesetzt ist (siehe mappe.js). Es wartet nur noch darauf, weggeräumt zu werden.
  A.pdfDateien = (alle) => Object.keys(A.z.x).filter((k) => k.startsWith('bild_') && A.z.x[k].pdf && (alle || !A.z.x[k].alt)).map((k) => Object.assign({ id: k.slice(5) }, A.z.x[k])).sort((a, b) => (a.am < b.am ? 1 : -1));
  A.pdfPlatz = () => { const n = A.pdfDateien(true).reduce((s, d) => s + d.g, 0); return { voll: n, satz: MB(n) + ' von ' + MB(ALLE) }; };
  A.pdfGroesse = (D) => A.dataliste([D.s ? (D.s === 1 ? '1 Seite' : D.s + ' Seiten') : D.zu ? 'mit Passwort' : '', D.g < 995e3 ? Math.max(1, Math.round(D.g / 1e3)) + ' KB' : MB(D.g)]);

  /* ---------- Ablegen, holen, wegräumen ---------- */

  const alsText = (blob) => new Promise((ja, nein) => { const r = new FileReader(); r.onload = () => ja(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = () => nein(r.error); r.readAsDataURL(blob); });
  const alsBytes = (t) => { if (Uint8Array.fromBase64) return Uint8Array.fromBase64(t); const s = atob(t), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i += 1) u[i] = s.charCodeAt(i); return u; };
  const bereich = (id) => IDBKeyRange.bound('x_datei_' + (id ? id + '_' : ''), 'x_datei_' + (id ? id + '_' : '') + '\uffff');
  const dateiVon = (id) => id.slice(8, -4);
  // Welche Stücke der eigene Speicher noch nicht kennt oder noch loswerden muss. Eine ältere Fassung hat den ganzen Inhalt auch in „basis“ gelegt, das wird hier wieder klein.
  A.stueckeNeu = async () => {
    const [l, b] = await Promise.all([A.db.nummern('docs', bereich()), A.db.alle('basis', bereich())]), da = new Set(b.map((x) => x.id)), lang = b.filter((x) => (x.j || '').length > 1);
    l.forEach((id) => { if (!da.has(id)) S.neu.add(id); }); b.forEach((x) => { if (x.weg) S.neu.add(x.id); }); if (lang.length) A.db.tu('basis', (k) => lang.forEach((x) => k.put(Object.assign(x, { j: '1' })))).catch(() => {});
  };
  const stueckeWeg = async (id) => {
    const l = await A.db.nummern('docs', bereich(id)), b = new Map((await A.db.alle('basis', bereich(id))).map((x) => [x.id, x])); if (!l.length && !b.size) return;
    await A.db.tu(['docs', 'basis'], (docs, bk) => new Set(l.concat([...b.keys()])).forEach((k) => { const x = b.get(k); if (!x) { docs.delete(k); S.neu.delete(k); return; } docs.put({ id: k, j: null, at: A.jetzt(), neu: 1 }); bk.put(Object.assign(x, { weg: 1 })); S.neu.add(k); }));
    if (A.abgleichBald) A.abgleichBald();
  };
  // Stücke ohne ihre Datei: Die Datei ist gelöscht (dann steht sie leer in der Datenbank), oder das Ablegen brach ab. Fehlt sie nur noch, weil der Abgleich gerade läuft, bleiben die Stücke.
  const waisen = async () => {
    const l = await A.db.nummern('docs', bereich()), ids = new Set(l.map(dateiVon)); if (!ids.size) return; const kennt = new Set((await A.db.alle('basis', bereich())).map((x) => dateiVon(x.id)));
    for (const id of ids) { if (A.z.x['bild_' + id]) continue; const d = await A.db.lies('docs', 'x_bild_' + id), e = d ? null : await A.db.lies('docs', stueck(id, 0)); if (d ? d.j === null : !kennt.has(id) && (!e || A.jetzt() - e.at > 864e5)) await stueckeWeg(id); }
  };
  A.pdfWeg = (id) => { delete A.z.x['bild_' + id]; A.sichern(); return stueckeWeg(id); };
  // Die ganze Datei, oder nichts, solange Teile noch unterwegs sind
  A.pdfHol = async (id) => {
    const D = A.istPdf(id), l = []; if (!D) return null;
    for (let i = 0; i < D.k; i += 1) { const d = await A.db.lies('docs', stueck(id, i)); if (!d || d.j == null) return null; l.push(alsBytes(JSON.parse(d.j).v.t)); }
    return new Blob(l, { type: 'application/pdf' });
  };
  A.PDFWORT = { gross: 'Diese Datei ist größer als ' + MB(EINE) + '. Mach sie kleiner oder häng nur die Seiten an, die du brauchst.', voll: 'Für PDFs sind zusammen ' + MB(ALLE) + ' da, und die sind voll. Lösch in „Notizen“ unter „PDFs“ eines, das du nicht mehr brauchst.', art: 'Anhängen lassen sich Bilder und PDFs. Word oder PowerPoint speicherst du vorher als PDF.', kaputt: 'Diese PDF-Datei ist beschädigt und lässt sich nicht lesen.', nicht: 'Die Datei ließ sich auf diesem Gerät nicht ablegen. Vielleicht ist der Speicher voll.' };
  // da(Nummer) meldet sich, sobald die Datei sicher auf dem Gerät liegt. Seitenzahl, Bild und Text kommen danach.
  A.pdfNimm = async (datei, da, mehr) => {
    const id = A.neu();
    if (datei.size > EINE) throw new Error('gross'); if (A.pdfPlatz().voll + datei.size > ALLE) throw new Error('voll'); if (!S.db) throw new Error('nicht');
    if (!new TextDecoder('latin1').decode(await datei.slice(0, 1024).arrayBuffer()).includes('%PDF-')) throw new Error('art');
    let k = 0; try { k = await stueckeRein(id, datei); } catch (e) { await stueckeWeg(id).catch(() => {}); throw new Error('nicht'); }
    A.z.x['bild_' + id] = Object.assign({ pdf: 1, n: String(datei.name || 'Dokument.pdf').slice(0, 160), g: datei.size, s: 0, k: k, am: A.heute() }, mehr); await A.sichereJetzt(); for (let i = 0; i < k; i += 1) S.neu.add(stueck(id, i)); if (A.abgleichBald) A.abgleichBald();
    da(id); if (await lies(id, datei)) { await A.pdfWeg(id); throw new Error('kaputt'); }
  };
  const stueckeRein = async (id, datei) => { const k = Math.ceil(datei.size / STUECK), at = A.jetzt(); for (let i = 0; i < k; i += 1) { const t = await alsText(datei.slice(i * STUECK, (i + 1) * STUECK)); await A.db.tu('docs', (d) => d.put({ id: stueck(id, i), j: '{"v":{"t":"' + t + '"}}', at: at, neu: 1 })); } return k; };
  // Der Inhalt fehlt hier, etwa nach dem Einspielen einer Sicherung: dieselbe Datei noch einmal ausgewählt
  A.pdfWieder = async (id, datei) => { const D = A.istPdf(id); if (!D || datei.size !== D.g) return false; const k = await stueckeRein(id, datei); for (let i = 0; i < k; i += 1) S.neu.add(stueck(id, i)); if (A.abgleichBald) A.abgleichBald(); return true; };
  // Liegt der ganze Inhalt auf diesem Gerät? Und wie viele Dateien hier noch keinen oder nicht ihren ganzen Inhalt haben
  A.pdfDa = async (id) => { const D = A.istPdf(id); return !!D && (await A.db.nummern('docs', bereich(id))).length >= D.k; };
  A.pdfFehlt = async () => { if (!S.db) return 0; let n = 0; for (const d of A.pdfDateien()) if (!(await A.pdfDa(d.id))) n += 1; return n; };
  A.dateiUm = (id, danach) => { const D = () => A.istPdf(id) || {}; A.frage({ titel: 'Name der Datei', werte: { n: (D().n || '').replace(/\.pdf$/i, '') }, felder: [{ k: 'n', l: 'Name', breit: true }], pflicht: 'n', ok: (w) => { A.tu('Datei umbenannt', () => { A.z.x['bild_' + id] = Object.assign({}, D(), { n: w.n.trim().replace(/\.pdf$/i, '').slice(0, 150) + '.pdf' }); }); if (danach) danach(); } }); };
  // Mehrere auf einmal, etwa alle aus dem Ordner „Dateien“ der täglichen Sicherung. Gibt zurück, wie viele gepasst haben.
  A.pdfWiederAlle = async (dateien) => { let n = 0; for (const f of dateien) { const l = A.pdfDateien().filter((d) => d.g === f.size), g = l.find((d) => f.name.includes(d.id)) || l.find((d) => d.n === f.name) || l[0]; if (g && (await A.pdfWieder(g.id, f))) n += 1; } return n; };
  // Seitenzahl, Bild der ersten Seite und Text. Fehlt dafür gerade etwas, wird es beim ersten Öffnen nachgeholt.
  const lies = async (id, blob) => { const r = await A.pdfLesen(blob), D = A.istPdf(id); if (r && r.kaputt) return true; if (!D || !r) return false; A.z.x['bild_' + id] = Object.assign({}, D, r); A.sichern(); if (A.bereit) A.male(); return false; };
  A.pdfNachlesen = async (id) => { const D = A.istPdf(id); if (D && !D.zu && (!D.s || (D.v === undefined && A.quelleZu(id)))) { const b = await A.pdfHol(id); if (b) await lies(id, b); } };

  // Was in keiner Notiz mehr steht, auch in keiner im Papierkorb, geht nach 60 Tagen weg: Bilder, Blätter von Hand und PDFs. Was du selbst in eine Bibliothek gelegt hast (p), bleibt. Dabei wird nachgelesen, was beim Anhängen nicht ging.
  A.bilderRaeumen = async () => {
    await waisen(); for (const d of A.pdfDateien()) if (!d.s && !d.zu) await A.pdfNachlesen(d.id); const x = A.z.x, l = Object.keys(x).filter((k) => k.startsWith('bild_')); if (!l.length) return; let n = 0;
    const rest = JSON.stringify([A.z.seiten, A.z.todos, A.z.termine, A.z.leute, x.papier].concat(Object.keys(x).filter((k) => /^(wiki|kapitel|meeting|quelle)_/.test(k)).map((k) => x[k])));
    l.forEach((k) => {
      const D = x[k], da = rest.includes(k.slice(5)) || (!!D.p && !!A.seite(D.p)); if (da === !D.frei) return; n += 1;
      if (da) { x[k] = Object.assign({}, D); delete x[k].frei; } else x[k] = Object.assign({}, D, { frei: A.heute() });
    });
    const alt = l.filter((k) => x[k].frei && A.diff(x[k].frei) < -60); for (const k of alt) { n += 1; if (x[k].pdf) await A.pdfWeg(k.slice(5)); else delete x[k]; } if (n) A.sichern();
  };

  /* ---------- Ein Stück Text daraus: als Zitat oder To-do, beides mit dem Weg zurück zur Seite ---------- */

  A.pdfZitat = (id, t, s) => ({ i: A.neu(), a: 'zi', t: [[t + ' ', ''], ['S. ' + (A.druckSeite(id, s) || s), '', 'pdf:' + id + '/' + s]] });
  A.pdfTitel = (t) => { const s = (/^.{12,110}?[.!?](?=\s|$)/.exec(t) || [t])[0].replace(/\.$/, ''); return s.length > 120 ? s.slice(0, 118).replace(/\s+\S*$/, '') + ' …' : s; };
  A.pdfTodo2 = (id, t, s) => { let n = ''; A.tu('To-do angelegt', () => { n = A.neuesTodo(Object.assign(A.lies(A.pdfTitel(t), A.quelleZu(id) && A.thesis.seite() ? A.thesis.seite().id : 'home'), { notiz: [A.pdfZitat(id, t, s)] })); }); A.sag('To-do angelegt', { knopf: 'Öffnen', tu: () => A.todoFrage(n) }); };

  /* ---------- Die Karte in der Notiz ---------- */

  A.pdfStand = (u) => { const D = A.z.x['bild_' + u]; return JSON.stringify(D ? [D.n, D.s, D.g, D.zu, (D.u || '').length] : 0); };
  A.pdfKarte = (u, name, auf) => {
    const D = A.istPdf(u), bild = D && /^data:image\/(webp|jpeg|png);base64,/.test(D.u || '') ? h('img', { src: D.u, alt: '' }) : ic('file-text');
    const in2 = [h('span.npb', bild), h('span.npt', h('b', (D && D.n) || name || 'PDF'), h('small', D ? A.pdfGroesse(D) : u ? 'Noch nicht auf diesem Gerät' : 'Wird abgelegt …'))];
    return auf ? h('button.npdf', { type: 'button', title: 'PDF öffnen', onpointerdown: (e) => e.preventDefault(), onclick: () => auf() }, in2) : h('span.npdf', in2);
  };
  // Dateien auswählen. art: 'foto' öffnet gleich die Kamera, 'bild' nimmt nur Bilder
  A.dateiWahl = (nimm, art) => { const f = h('input', { type: 'file', accept: art === 'foto' || art === 'bild' ? 'image/*' : 'image/*,application/pdf', capture: art === 'foto' ? 'environment' : null, multiple: art !== 'foto', class: 'versteckt', onchange: () => { const l = [...f.files]; f.remove(); if (l.length) nimm(l); } }); A.wurzel().append(f); f.click(); };
  // Der Knopf unten auf der Seite: ein Bild oder ein PDF, am Handy auch gleich ein Foto
  A.anhangKnopf = (ed) => h('button.pill.ic.anhk', { type: 'button', 'aria-label': 'Bild oder PDF anhängen', title: 'Bild oder PDF anhängen', onclick: () => ed.nz.anhang() }, ic('paperclip'));
  // Eine Datei lässt sich auf die ganze Seite ziehen. Ohne das hier würde der Browser sie öffnen und die App wäre weg.
  const mitDatei = (e) => !!e.dataTransfer && [...e.dataTransfer.types].includes('Files');
  A.faengtDatei = (el, nimm) => {
    let n = 0; const aus = () => { n = 0; el.classList.remove('faengt'); };
    el.addEventListener('dragenter', (e) => { if (!mitDatei(e)) return; n += 1; el.classList.add('faengt'); }); el.addEventListener('dragleave', () => { n -= 1; if (n <= 0) aus(); });
    el.addEventListener('drop', (e) => { aus(); if (!mitDatei(e) || e.defaultPrevented) return; e.preventDefault(); const l = [...e.dataTransfer.files]; if (l.length) nimm(l); });
  };
  A.faengt = (el, ed) => {
    A.faengtDatei(el, (l) => ed.nz.dateien(l, null));
    // Strg Z gilt der Notiz auch, wenn die Schreibmarke gerade nirgends steht, zum Beispiel nach einem Zitat aus dem PDF daneben
    el.addEventListener('keydown', (e) => { const k = e.key.toLowerCase(); if (!(e.ctrlKey || e.metaKey) || e.altKey || e.defaultPrevented || !/^[zy]$/.test(k) || imFeld(e)) return; e.preventDefault(); if (k === 'y' || e.shiftKey) ed.nz.wieder(); else ed.nz.zurueck(); });
  };
  addEventListener('dragover', (e) => { if (mitDatei(e)) e.preventDefault(); }); addEventListener('drop', (e) => { if (mitDatei(e)) e.preventDefault(); });
})();
