/* Alex OS: Paket für Nachfolger. Aus einer abgeschlossenen Seite werden ein Handbuch als PDF, ein Kalender mit neuen Fristen,
   Tabellen und ein Text für Notion, alles in einer ZIP-Datei. Entsteht auf dem Gerät, nichts wird verschickt. */
'use strict';

(() => {
  const P = A.Satz, T = P.T, absatz = P.absatz, Q = A.pdfTeile, klein = Q.klein, dick = Q.dick, gefuellt = (l) => (l || []).filter((e) => e && String(e.t || e.f || '').trim());

  /* ---------- ZIP schreiben ---------- */

  const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k += 1) c = c & 1 ? (c >>> 1) ^ 0xEDB88320 : c >>> 1; return c >>> 0; });
  const crc = (u) => { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i += 1) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  // dateien: [{n: Name, d: Text, Bytes oder Blob}]
  A.zip = async (dateien) => {
    const teile = [], mitte = [], jetzt = new Date(), zeit = jetzt.getHours() << 11 | jetzt.getMinutes() << 5 | jetzt.getSeconds() >> 1, tag = (jetzt.getFullYear() - 1980) << 9 | (jetzt.getMonth() + 1) << 5 | jetzt.getDate(); let ab = 0;
    const kopf = (sig, l) => { const d = new DataView(new ArrayBuffer(l)); d.setUint32(0, sig, true); return d; };
    for (const f of dateien) {
      const roh = typeof f.d === 'string' ? new TextEncoder().encode(f.d) : f.d instanceof Blob ? new Uint8Array(await f.d.arrayBuffer()) : f.d, n = new TextEncoder().encode(f.n); let u = roh, art = 0;
      try { const e = new Uint8Array(await new Response(new Blob([roh]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); if (e.length < roh.length) { u = e; art = 8; } } catch (e) { /* dann ungepackt */ }
      const c = crc(roh), a = kopf(0x04034b50, 30), z = kopf(0x02014b50, 46);
      [[a, 4], [z, 6]].forEach((x) => { const d = x[0], o = x[1]; d.setUint16(o, 20, true); d.setUint16(o + 2, 0x0800, true); d.setUint16(o + 4, art, true); d.setUint16(o + 6, zeit, true); d.setUint16(o + 8, tag, true); d.setUint32(o + 10, c, true); d.setUint32(o + 14, u.length, true); d.setUint32(o + 18, roh.length, true); d.setUint16(o + 22, n.length, true); });
      z.setUint16(4, 20, true); z.setUint32(42, ab, true); teile.push(a, n, u); mitte.push(z, n); ab += 30 + n.length + u.length;
    }
    const lang = mitte.reduce((s, x) => s + x.byteLength, 0), e = kopf(0x06054b50, 22); e.setUint16(8, dateien.length, true); e.setUint16(10, dateien.length, true); e.setUint32(12, lang, true); e.setUint32(16, ab, true);
    return new Blob(teile.concat(mitte, [e]), { type: 'application/zip' });
  };

  /* ---------- Kalender und Tabellen ---------- */

  const icsText = (t) => String(t || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  const falte = (z) => { const e = new TextEncoder(), aus = []; let s = '', n = 0; for (const c of z) { const l = e.encode(c).length; if (n + l > 73) { aus.push(s); s = ' '; n = 1; } s += c; n += l; } aus.push(s); return aus.join('\r\n'); };
  // tage: [{d: iso, de, z: 'HH:MM', bis, t: Titel, i: Text, ort, vorher: Tage für die Erinnerung}]
  A.icsText = (name, tage) => {
    const nu = (iso) => iso.replace(/-/g, ''), stempel = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, ''), id = A.neu();
    const uhr = (iso, z, plus) => { const m = A.min(z) + (plus || 0), d = m >= 1440 ? A.plus(iso, 1) : iso; return nu(d) + 'T' + String(Math.floor(m / 60) % 24).padStart(2, '0') + String(m % 60).padStart(2, '0') + '00'; };
    const l = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Alex OS//DE', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:' + icsText(name)];
    tage.forEach((t, i) => { l.push('BEGIN:VEVENT', 'UID:' + id + '-' + i + '@alex-os', 'DTSTAMP:' + stempel, t.z ? 'DTSTART:' + uhr(t.d, t.z) : 'DTSTART;VALUE=DATE:' + nu(t.d), t.z ? 'DTEND:' + (t.bis && A.min(t.bis) > A.min(t.z) ? uhr(t.d, t.bis) : uhr(t.d, t.z, 60)) : 'DTEND;VALUE=DATE:' + nu(A.plus(t.de && t.de > t.d ? t.de : t.d, 1)), 'SUMMARY:' + icsText(t.t)); if (t.i) l.push('DESCRIPTION:' + icsText(t.i)); if (t.ort) l.push('LOCATION:' + icsText(t.ort)); if (t.vorher != null) l.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsText(t.t), 'TRIGGER:' + (t.vorher ? '-P' + t.vorher + 'D' : 'PT9H'), 'END:VALARM'); l.push('END:VEVENT'); });
    return l.concat('END:VCALENDAR').map(falte).join('\r\n') + '\r\n';
  };
  // Mit Semikolon und Kennung für Excel auf Deutsch. Ein Apostroph davor verhindert, dass Text als Formel läuft.
  A.csvText = (z) => '\ufeff' + z.map((r) => r.map((v) => { let s = v == null ? '' : typeof v === 'number' ? String(v).replace('.', ',') : String(v); if (typeof v !== 'number' && /^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[";\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(';')).join('\r\n') + '\r\n';

  /* ---------- Was im Paket steht ---------- */

  const stichtag = (s) => {
    const w = s.w.find((x) => x.typ === 'fristen' && x.o.datum) || s.w.find((x) => x.typ === 'countdown' && x.o.datum); if (w) return w.typ === 'fristen' && w.d.zwei && w.o.datum2 ? w.o.datum2 : w.o.datum;
    const F = new Set([s.id].concat(nachkommen(s.id))), t = Object.values(A.z.termine).filter((x) => F.has(x.p)).sort((a, b) => (b.g || 0) - (a.g || 0) || b.d.localeCompare(a.d))[0]; return (t && t.d) || s.bis || (s.fertig || {}).am || A.heute();
  };
  const neuerName = (s, d) => { const j = d.slice(0, 4); return /\b20\d\d\b/.test(s.name) ? s.name.replace(/\b20\d\d\b/, j) : s.name + ' ' + j; };
  const PHASEN = [[57, 'Mehr als acht Wochen vorher'], [29, 'Acht bis vier Wochen vorher'], [8, 'Die letzten vier Wochen'], [1, 'Die letzte Woche'], [0, 'Am Tag selbst'], [-9999, 'Danach']];
  const vorher = (n) => (n > 0 ? A.tageT(n) + ' vorher' : n < 0 ? A.tageT(-n) + ' danach' : 'am Tag');
  // Die Nächsten fangen mit leeren Kästchen an
  const leer = (n) => A.klon(A.nb(n)).map((b) => { if (b.a === 'ck') b.ok = 0; return b; });
  const sammle = (s, u) => {
    const F = [s.id].concat(nachkommen(s.id)), S = new Set(F), W = F.map((id) => A.z.seiten[id]).flatMap((x) => x.w.map((w) => Object.assign({ von: x }, { w: w }))), typ = (...t) => W.filter((x) => t.includes(x.w.typ)), todos = Object.values(A.z.todos).filter((t) => S.has(t.p) && !t.ablage).map((t) => (A.nLeer(t.notiz) ? t : Object.assign({}, t, { notiz: leer(t.notiz) }))), plan = [];
    typ('fristen').forEach((x) => gefuellt(x.w.d.l).forEach((e) => plan.push({ t: e.t, n: +e.n || 0, art: 'Frist' })));
    Object.values(A.z.termine).filter((t) => S.has(t.p)).forEach((t) => plan.push({ t: t.t, n: A.diff(u.alt, t.d), art: 'Termin', ort: t.ort, z: t.z, bis: t.bis, dauer: t.de && t.de > t.d ? A.diff(t.de, t.d) : 0, notiz: t.notiz }));
    typ('checkliste', 'schritte').forEach((x) => gefuellt(x.w.d.l).filter((e) => e.d).forEach((e) => plan.push({ t: e.t, n: A.diff(u.alt, e.d), art: 'Schritt', notiz: e.n || '' })));
    todos.filter((t) => t.ok).forEach((t) => plan.push({ t: t.t, n: A.diff(u.alt, t.ok), art: 'To-do', min: t.min, wer: t.wer, notiz: t.notiz }));
    plan.sort((a, b) => b.n - a.n || (a.art === 'Frist' ? -1 : 1));
    return { F: F, W: typ, plan: plan, todos: todos, fertig: todos.filter((t) => t.ok), offen: todos.filter((t) => !t.ok), leute: Object.values(A.z.leute).filter((l) => S.has(l.p)) };
  };
  const ohneTag = (w) => gefuellt(w.d.l).filter((e) => w.typ === 'ablauf' || !e.d);
  const neuD = (u, n) => A.plus(u.neu, -n), datL = (iso) => A.dat(iso) + iso.slice(0, 4);

  const handbuch = async (s, u) => {
    await A.pdfBereit(); const D = sammle(s, u), z = [], ab = (t, l, o) => z.push(...Q.abschnitt(t, l, o)), f = Q.F(s.farbe);
    const notizen = D.W('notiz').map((x) => [A.wname(x.w), leer(A.notizVon(x.w))]).filter((x) => !A.nLeer(x[1])); await Q.ladeBilder(D.todos.map((t) => t.notiz).concat(notizen.map((x) => x[1])));
    const kopf = Q.kopfVon({ id: 'paket', name: u.name, farbe: s.farbe, frage: 'Handbuch aus ' + s.name + (u.name === s.name ? '' : ' vom ' + A.datJ(u.alt)) + (u.an ? ', für ' + u.an : '') }, {}); z.push(...kopf);
    const fruehst = D.plan.length ? D.plan[0].n : 0, fokus = D.F.reduce((a, id) => a + A.fokusMin(id), 0);
    z.push(...Q.kacheln([{ w: A.dat(u.neu, true) + u.neu.slice(0, 4), e: 'neues Datum, ein ' + A.WTL[A.tag(u.neu).getDay()] }, fruehst > 0 && { w: fruehst, e: 'Tage Vorlauf, dann beginnt das Erste' }, D.fertig.length && { w: D.fertig.length, e: D.fertig.length === 1 ? 'To-do war nötig' : 'To-dos waren nötig' }, fokus >= 60 && { w: A.nz(fokus / 60, 0), e: 'Stunden Arbeit im Fokus' }].filter(Boolean), s.farbe));
    ab('Zuerst lesen', Q.liste([['Was dabei herauskam', (s.fertig || {}).bleibt], ['Nächstes Mal anders', (s.fertig || {}).anders], ['Mein Rat', u.rat]].filter((x) => x[1] && x[1].trim()).map((x) => absatz([klein(x[0] + '\n'), T(x[1].trim(), { g: 10.5 })], { zh: 15 }))));
    // Rückwärtsplan in Phasen, mit dem neuen Datum
    if (D.plan.length) {
      const l = PHASEN.map((p, i) => [p[1], D.plan.filter((e) => e.n >= p[0] && (i === 0 || e.n < PHASEN[i - 1][0]))]).filter((x) => x[1].length);
      ab('Rückwärtsplan', l.flatMap((x) => Q.unter(x[0]).concat(Q.liste(x[1].map((e) => {
        const a = absatz([(e.art === 'Frist' ? dick : T)(e.t, { g: 9.5 })].concat(e.art === 'To-do' ? [] : [klein(' \u00a0' + e.art + (e.ort ? ', ' + e.ort : ''))], e.min ? [klein(' \u00a0' + A.dauer(e.min))] : [], u.namen && e.wer ? [klein(' \u00a0' + e.wer)] : []), { x: 17, b: P.BR - 17 - 190, zh: 14 });
        a[0].ops.push(...Q.haken(0, 2.5, false), ...absatz(klein(vorher(e.n)), { x: P.BR - 180, b: 90, zh: 14, rechts: true })[0].ops, ...absatz(T(datL(neuD(u, e.n)), { g: 9.5 }), { x: P.BR - 84, b: 84, zh: 14, rechts: true })[0].ops); return a;
      })))), { rechts: 'gerechnet auf ' + datL(u.neu) });
    }
    D.W('checkliste', 'schritte', 'ablauf').forEach((x) => { const l = ohneTag(x.w).map((e) => ({ t: e.t + (e.s && x.w.typ === 'schritte' && e.s !== 'fertig' ? ' (' + e.s + ')' : '') })); if (l.length) ab(A.wname(x.w), Q.paare(l, Q.hakenZeile, Q.breiteE)); });
    const E = D.W('entscheidung').flatMap((x) => gefuellt(x.w.d.l)); if (E.length) ab('Entscheidungen und warum', Q.liste(E.map((e) => absatz([dick(e.f, { g: 9.5 }), T('\n' + (e.a != null ? e.a : 'Offen geblieben: ' + (e.o || []).join(' oder ')), { g: 9.5 })].concat(e.i ? [klein('\n' + e.i)] : []), { zh: 13.6 }))));
    if (u.budget) D.W('budget').forEach((x) => { const l = gefuellt(x.w.d.l), c = x.w.o.zeichen || '€', ist = (e) => e.ist !== '' && e.ist != null; if (l.length) ab(A.wname(x.w), Q.tabelle([{ n: 'Posten', weit: 1 }, { n: '' }, { n: 'Geplant', r: 1 }, { n: 'Echt', r: 1 }], l.slice().sort((a, b) => (a.art === 'ein' ? 0 : 1) - (b.art === 'ein' ? 0 : 1)).map((e) => [e.t, klein(e.art === 'ein' ? 'Einnahme' : 'Ausgabe'), A.geld(+e.plan || 0, c), ist(e) ? A.geld(+e.ist, c) : klein('unbekannt')])), { rechts: x.w.d.bsp ? 'Beispielzahlen' : '' }); });
    if (u.notizen) { notizen.forEach((x) => ab(x[0], Q.notiz(x[1], { vor: 7, farbe: f }))); const t = D.todos.filter((x) => !A.nLeer(x.notiz)); if (t.length) ab('Notizen aus den To-dos', Q.liste(t.map((x) => absatz(dick(x.t, { g: 9.5 }), { zh: 14 }).concat(Q.notiz(x.notiz, { g: 9, c: '#3D4855', farbe: f }))))); }
    const L = D.W('links').flatMap((x) => gefuellt(x.w.d.l)).filter((e) => A.linkOk(e.u)); if (L.length) ab('Links', Q.tabelle([{ n: '' }, { n: '', weit: 1 }], L.map((e) => [e.t, klein(e.u.replace(/^https?:\/\/(www\.)?/, ''), { u: e.u, c: '#2A5BD7' })]), { ohneKopf: true }));
    if (D.offen.length) ab('Offen geblieben', Q.paare(D.offen.map((t) => ({ t: t.t + (u.namen && t.wer ? ' (' + t.wer + ')' : '') })), Q.hakenZeile, Q.breiteE));
    if (u.namen && D.leute.length) ab('Menschen', Q.tabelle([{ n: 'Name' }, { n: 'Rolle' }, { n: 'Woher', weit: 1 }, { n: 'Kanäle' }], D.leute.map((p) => [dick(p.n, { g: 9.5 }), p.r || '', klein(p.wo || ''), klein(p.k || '')])));
    if (u.tafeln) { const da = new Set(), l = D.W('tafel').map((x) => [A.wname(x.w), A.tafelVon(x.w)]).concat(A.tafeln().filter((t) => D.F.includes(A.z.x['tafel_' + t.id].s)).map((t) => [t.n, t.id])); l.forEach((x) => { const t = A.z.x['tafel_' + x[1]]; if (!t || da.has(x[1])) return; da.add(x[1]); const b = Q.brett(A.klon(t.e)); if (b.length) ab(x[0], b); }); }
    return { dok: A.pdfSeiten(z, { titel: u.name + ', Handbuch', fuss: 'Übergeben am ' + A.datJ(A.heute()), bilder: Q.bilder(), kopf: { t: u.name, f: s.farbe } }), D: D };
  };
  const markdown = (s, u, D) => {
    const z = ['# ' + u.name, 'Übergabe aus ' + s.name + ', neues Datum: ' + A.datJ(u.neu), ''], f = s.fertig || {}; if (f.bleibt) z.push('**Was dabei herauskam:** ' + f.bleibt); if (f.anders) z.push('**Nächstes Mal anders:** ' + f.anders); if (u.rat.trim()) z.push('**Mein Rat:** ' + u.rat.trim());
    if (D.plan.length) z.push('', '## Rückwärtsplan', ...D.plan.map((e) => '- [ ] ' + datL(neuD(u, e.n)) + ': ' + e.t + ' (' + vorher(e.n) + ')'));
    D.W('checkliste', 'schritte', 'ablauf').forEach((x) => { const l = ohneTag(x.w); if (l.length) z.push('', '## ' + A.wname(x.w), ...l.map((e) => '- [ ] ' + e.t)); });
    const E = D.W('entscheidung').flatMap((x) => gefuellt(x.w.d.l)); if (E.length) z.push('', '## Entscheidungen', ...E.map((e) => '- **' + e.f + '** ' + (e.a != null ? e.a : 'offen geblieben') + (e.i ? ' (' + e.i + ')' : '')));
    if (u.notizen) { D.W('notiz').forEach((x) => { const n = leer(A.notizVon(x.w)); if (!A.nLeer(n)) z.push('', '## ' + A.wname(x.w), A.nAlsText(n)); }); D.todos.filter((t) => !A.nLeer(t.notiz)).forEach((t) => z.push('', '## ' + t.t, A.nAlsText(t.notiz))); }
    if (D.offen.length) z.push('', '## Offen geblieben', ...D.offen.map((t) => '- [ ] ' + t.t));
    return z.join('\n') + '\n';
  };
  // Alle Dateien des Pakets
  const packe = async (s, u, h2) => {
    const D = h2.D, l = [{ n: 'Handbuch.pdf', d: await A.pdfDatei(h2.dok) }], tage = D.plan.filter((e) => e.art !== 'To-do').map((e) => ({ d: neuD(u, e.n), de: e.dauer ? A.plus(neuD(u, e.n), e.dauer) : '', z: e.z, bis: e.bis, ort: e.ort, t: u.name + ': ' + e.t, i: vorher(e.n), vorher: e.art === 'Frist' ? 3 : 1 }));
    if (!tage.some((t) => t.d === u.neu)) tage.push({ d: u.neu, t: u.name, vorher: 1 }); l.push({ n: 'Fristen für den Kalender.ics', d: A.icsText(u.name, tage) });
    if (D.plan.length) l.push({ n: 'Rückwärtsplan.csv', d: A.csvText([['Was', 'Art', 'Tage vorher', 'Neues Datum', 'Dauer in Minuten'].concat(u.namen ? ['Wer'] : [], u.notizen ? ['Notiz'] : [])].concat(D.plan.map((e) => [e.t, e.art, e.n, neuD(u, e.n), e.min || ''].concat(u.namen ? [e.wer || ''] : [], u.notizen ? [A.nLeer(e.notiz) ? '' : A.nAlsText(e.notiz)] : [])))) });
    const B = u.budget ? D.W('budget').flatMap((x) => gefuellt(x.w.d.l)) : []; if (B.length) l.push({ n: 'Budget.csv', d: A.csvText([['Posten', 'Art', 'Geplant', 'Echt']].concat(B.map((e) => [e.t, e.art === 'ein' ? 'Einnahme' : 'Ausgabe', +e.plan || 0, e.ist !== '' && e.ist != null ? +e.ist : '']))) });
    l.push({ n: 'Zum Einfügen in Notion.md', d: markdown(s, u, D) }); return l;
  };
  A.paketBau = async (id, u) => { const s = A.z.seiten[id], h2 = await handbuch(s, u); return { dok: h2.dok, dateien: await packe(s, u, h2) }; };
  A.paketVor = (id) => { const s = A.z.seiten[id], alt = stichtag(s), neu = A.plus(alt, 364); return { alt: alt, neu: neu, name: neuerName(s, neu), an: '', rat: '', namen: false, budget: true, notizen: true, tafeln: true }; };

  /* ---------- Dialog ---------- */

  A.paketAuf = (id) => {
    const s = A.seite(id); if (!s) return; const u = A.paketVor(id); let nr = 0, t0 = 0, offen = true, eigen = false;
    const kiste = h('div.pdfv', { tabindex: 0, role: 'region', 'aria-label': 'Vorschau vom Handbuch' }), info = h('p.x', { role: 'status' }), knopf = h('button.pill.go', { type: 'button' }, ic('package-check'), 'Paket sichern'), V = A.pdfVorschau(kiste), dl = h('ul.pakl');
    const bau = () => { clearTimeout(t0); t0 = setTimeout(async () => {
      const n = nr += 1; kiste.setAttribute('aria-busy', 'true');
      try {
        const r = await A.paketBau(id, A.klon(u)); if (n !== nr || !offen) return; V.zeig(r.dok); kiste.removeAttribute('aria-busy');
        const z = await A.zip(r.dateien); if (n !== nr || !offen) return; info.textContent = 'Eine ZIP-Datei mit ' + r.dateien.length + ' Dateien, ' + Math.max(1, Math.round(z.size / 1000)) + ' KB';
        dl.replaceChildren(...r.dateien.map((x) => h('li', ic({ pdf: 'file-text', ics: 'calendar-days', csv: 'table', md: 'notebook-pen' }[x.n.split('.').pop()] || 'file-text'), x.n)));
        knopf.onclick = async () => { knopf.disabled = true; if (await A.sichereAls(Q.rein('Paket ' + u.name) + '.zip', z)) b.zu(); knopf.disabled = false; };
      } catch (e) { console.error('Paket', e); if (n === nr && offen) { kiste.removeAttribute('aria-busy'); kiste.replaceChildren(h('p.leerw', 'Die Vorschau geht gerade nicht. Lade die Seite einmal neu.')); } }
    }, 220); };
    const name = A.feld({ k: 'name', l: 'So heißt es dann', breit: true }, u.name, (v) => { u.name = v.trim() || s.name; eigen = true; bau(); }), setz = (k) => (v) => { u[k] = v; bau(); };
    const links = h('div.pdfl', h('p.s', 'Alles, was die Nächsten brauchen, damit sie nicht bei null anfangen. Fristen rechnen sich auf das neue Datum um, Haken sind weg.'),
      h('div.form', A.feld({ k: 'neu', l: 'Neues Datum', t: 'datum', i: 'Damals war es ' + datL(u.alt) + '.' }, u.neu, (v) => { if (!A.tag(v)) return; u.neu = v; if (!eigen) { u.name = neuerName(s, v); name.querySelector('input').value = u.name; } bau(); }), A.feld({ k: 'an', l: 'Geht an', p: 'optional' }, '', setz('an')), name, A.feld({ k: 'rat', l: 'Dein Rat in zwei Sätzen', t: 'lang', z: 2, p: 'Womit würdest du heute anfangen?' }, '', setz('rat'))),
      h('div.form', A.feld({ k: 'namen', l: 'Namen und Kontakte', t: 'schalter', i: 'Aus: nur, was du selbst in Texte getippt hast' }, false, setz('namen')), A.feld({ k: 'budget', l: 'Budget', t: 'schalter' }, true, setz('budget')), A.feld({ k: 'notizen', l: 'Notizen', t: 'schalter' }, true, setz('notizen')), A.feld({ k: 'tafeln', l: 'Whiteboards', t: 'schalter' }, true, setz('tafeln'))), h('div.feld.breit', h('label', 'Im Paket'), dl));
    const b = A.blatt({ titel: 'Paket für Nachfolger', klasse: 'gross pdfb p-' + s.farbe, inhalt: h('div.pdfi', links, kiste), fuss: [info, h('span.sp'), knopf], beimZu: () => { offen = false; clearTimeout(t0); V.zu(); } });
    bau(); return b;
  };
})();
