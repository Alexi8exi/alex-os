/* Alex OS: Was ins PDF kommt. Macht aus Seiten, To-dos, Notizen und Widgets Zeilen für pdf.js und öffnet den Dialog dazu. */
'use strict';

(() => {
  const P = A.Satz, T = P.T, absatz = P.absatz, neben = P.neben, BR = P.BR, TINTE = P.TINTE, GRAU = P.GRAU, LEISE = P.LEISE, LINIE = P.LINIE, FLAECHE = P.FLAECHE, BLAU = '#2A5BD7', STRICH = '#CFD6DE';
  const F = (farbe) => A.PDFFARBE[farbe] || A.PDFFARBE.home, seite = (id) => A.z.seiten[id];
  const klein = (s, e) => T(s, Object.assign({ g: 8.5, c: GRAU }, e || {})), dick = (s, e) => T(s, Object.assign({ f: 'f' }, e || {}));
  const jahr = (iso) => (iso.slice(0, 4) !== A.heute().slice(0, 4) ? iso.slice(0, 4) : ''), tagL = (iso, kurz) => (A.tag(iso) ? A.dat(iso, kurz) + jahr(iso) : ''), uhr = (z) => String(z || '').replace(/^0/, '');
  const linie = (y, c, x) => ({ k: 'l', x1: x || 0, y1: y, x2: BR, y2: y, c: c || LINIE, w: 0.5 });
  const zahlVon = (l) => l.reduce((a, b) => a + b, 0), gefuellt = (l) => (l || []).filter((e) => e && String(e.t || e.f || e.v || '').trim());
  const adresse = (u, e) => klein(u.replace(/^(https?:\/\/(www\.)?|tel:)/, '').replace(/\/$/, ''), Object.assign({ u: u, c: BLAU }, e || {})), linkDa = (u) => A.linkOk(u) || A.telOk(u);
  let weiter = false; // zum Weitergeben, also ohne Namen und ohne Privates

  /* ---------- Bausteine ---------- */

  // Mehrere Einträge untereinander, dazwischen eine feine Linie
  const liste = (l, x) => l.filter((z) => z.length).flatMap((z, i) => { const a = z.map((q) => Object.assign({}, q)), n = a.length - 1; a[0].ops = (i ? [linie(0, LINIE, x)] : []).concat(a[0].ops.map((o) => P.schieb(o, 0, 5))); a[0].h += 5; a[0].vor = 0; a[n].h += 5; a[n].kleb = false; if (n < 8) a.forEach((q, k) => { q.kleb = k < n; }); return a; });
  const abschnitt = (t, z, o) => {
    if (!z || !z.length) return []; o = o || {};
    const r = o.rechts ? absatz(klein(o.rechts), { x: 0, b: BR, zh: 21, rechts: true })[0].ops : [], kopf = absatz(dick(t, { g: 12, ls: -0.12 }), { b: BR - 130, zh: 21, kleb: true });
    kopf[0].vor = o.vor == null ? 22 : o.vor; kopf[0].ops.push(...r); if (o.marke !== false) { kopf[0].marke = t; kopf[0].ebene = 1; } const k = kopf[kopf.length - 1]; k.h += 1.5; k.ops.push(linie(k.h - 0.5, STRICH)); kopf.forEach((q) => { q.kleb = true; });
    // Kurze Abschnitte bleiben auf einer Seite zusammen
    if (zahlVon(z.map((q) => q.h + (q.vor || 0))) < 230) z = z.map((q, i) => (i < z.length - 1 ? Object.assign({}, q, { kleb: true }) : q));
    return kopf.concat(z);
  };
  const unter = (t, r) => { const z = absatz([dick(t, { g: 9.5, c: GRAU }), r ? klein(' \u00a0' + r) : T('')], { zh: 15, vor: 10, kleb: true }); z[z.length - 1].h += 1; return z; };
  const haken = (x, y, an, f) => (an ? [{ k: 'r', x: x, y: y, b: 9, h: 9, r: 2.8, c: f || GRAU }, { k: 'w', d: [['M', x + 2.3, y + 4.7], ['L', x + 3.9, y + 6.3], ['L', x + 6.8, y + 2.9]], s: '#FFFFFF', w: 1.2 }] : [{ k: 'r', x: x + 0.4, y: y + 0.4, b: 8.2, h: 8.2, r: 2.6, s: '#98A3B0', w: 0.85 }]);
  const stern = (x, y, r, c) => ({ k: 'w', c: c, d: Array.from({ length: 10 }, (_, i) => { const w = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r; return [i ? 'L' : 'M', x + Math.cos(w) * q, y + Math.sin(w) * q]; }).concat([['Z']]) });
  const punkt = (x, y, f) => ({ k: 'k', x: x, y: y, r: 2.6, c: f });
  const balken = (x, y, b, n, f) => [{ k: 'r', x: x, y: y, b: b, h: 4, r: 2, c: '#E3E8ED' }].concat(n > 0 ? [{ k: 'r', x: x, y: y, b: Math.max(4, Math.min(1, n) * b), h: 4, r: 2, c: f }] : []);
  // Kästen mit einer großen Zahl: {w: Zahl, e: was sie heißt, n: Anteil für den Balken}
  const kacheln = (l, f, vor) => {
    const n = 4, L = 9, b = (BR - L * (n - 1)) / n, aus = [];
    for (let i = 0; i < l.length; i += n) {
      const r = l.slice(i, i + n), H = r.some((k) => k.n != null) ? 70 : 61, ops = [];
      r.forEach((k, j) => {
        const x = j * (b + L); let g = 20; const w = String(k.w); while (g > 10 && P.weite(w, { f: 'f', g: g, ls: -0.4 }) > b - 22) g -= 1;
        ops.push({ k: 'r', x: x, y: 0, b: b, h: H, r: 10, c: FLAECHE }, ...P.tinte(P.umbruch([dick(w, { g: g, ls: -0.4, c: k.c || TINTE })], b)[0], x + 11, 25));
        absatz(klein(k.e, { g: 8 }), { x: x + 11, b: b - 18, zh: 10.4 }).slice(0, 2).forEach((z, m) => ops.push(...z.ops.map((o) => P.schieb(o, 0, 32 + m * 10.4))));
        if (k.n != null) ops.push(...balken(x + 11, H - 11, b - 22, k.n, F(f)));
      });
      aus.push({ h: H, vor: i ? L : vor == null ? 16 : vor, ops: ops });
    }
    return aus;
  };
  // Hinterlegter Kasten um Zeilen
  const kasten = (z, x, b, c) => { const p = 6, H = zahlVon(z.map((q, i) => q.h + (i ? q.vor || 0 : 0))) + 2 * p, a = z.map((q) => Object.assign({}, q, { kleb: true })), n = a.length - 1; a[0].ops = [{ k: 'r', x: x, y: 0, b: b, h: H, r: 7, c: c }].concat(a[0].ops.map((o) => P.schieb(o, 0, p))); a[0].h += p; a[n].h += p; a[n].kleb = false; return a; };
  // Spalten {n: Kopf, r: rechtsbündig, f: Schrift, weit: bekommt den freien Platz}, Zellen sind Text oder Läufe. zeile.mehr hängt Zeilen an.
  const tabelle = (sp, reihen, o) => {
    if (!reihen.length) return []; o = o || {}; const L = 14, zelle = (c, s) => (Array.isArray(c) ? c : c && c.s !== undefined ? [c] : [T(c == null ? '' : c, { g: 9.5, f: s.f || 'r' })]), roh = (c) => Math.max(0, ...P.umbruch(c, 9999).map((z) => z.b));
    const natur = sp.map((s, i) => Math.max(P.weite(s.n || '', klein('')), ...reihen.concat(o.summe ? [o.summe] : []).map((r) => roh(zelle(r[i], s)))) + 0.5), platz = BR - L * (sp.length - 1); let b = natur.slice();
    if (zahlVon(b) <= platz) { let w = sp.findIndex((s) => s.weit); if (w < 0) w = b.indexOf(Math.max(...b.map((v, i) => (sp[i].r ? 0 : v)))); b[Math.max(0, w)] += platz - zahlVon(b); } else {
      const fest = new Set(); for (let k = 0; k < sp.length; k += 1) { const rest = platz - zahlVon(b.filter((_, i) => fest.has(i))), n = sp.length - fest.size, teil = rest / Math.max(1, n); let neu = false; natur.forEach((v, i) => { if (!fest.has(i) && v <= teil) { fest.add(i); b[i] = v; neu = true; } }); if (!neu) { const s = zahlVon(natur.filter((_, i) => !fest.has(i)).map(Math.sqrt)); natur.forEach((v, i) => { if (!fest.has(i)) b[i] = Math.max(34, Math.sqrt(v) / s * rest); }); break; } }
      const zu = zahlVon(b) - platz; if (zu > 0) b[b.indexOf(Math.max(...b))] -= zu;
    }
    const x = b.map((_, i) => zahlVon(b.slice(0, i)) + L * i), reihe = (z, zh) => neben(z.map((c, i) => absatz(zelle(c, sp[i]), { x: x[i], b: b[i], zh: zh || 13.4, rechts: sp[i].r })));
    const kz = sp.some((s, i) => P.weite(s.n || '', klein('', { g: 8 })) > b[i]) ? 11 : 17, kopf = sp.some((s) => s.n) && !o.ohneKopf ? neben(sp.map((s, i) => absatz(klein(s.n, { g: 8, c: LEISE }), { x: x[i], b: b[i], zh: kz, rechts: s.r }))) : [];
    kopf.forEach((k, i) => { k.kleb = true; k.istKopf = 1; if (i === kopf.length - 1) k.ops.push(linie(k.h)); });
    const z = liste(reihen.map((r) => reihe(r).concat(r.mehr || []))); z.forEach((q) => { q.wieder = kopf; }); if (o.summe) { const s = reihe(o.summe); s[0].ops = [linie(0, STRICH)].concat(s[0].ops.map((q) => P.schieb(q, 0, 5))); s[0].h += 10; if (z.length) z[z.length - 1].kleb = true; z.push(...s); }
    return kopf.concat(z);
  };
  // Kurze Einträge in zwei Spalten, wenn sie passen
  const paare = (l, mach, breite) => { const b = (BR - 20) / 2; if (l.length < 6 || l.some((e) => breite(e) > b)) return liste(l.map((e) => mach(e, 0, BR))); const n = Math.ceil(l.length / 2); return liste(Array.from({ length: n }, (_, i) => neben([mach(l[i], 0, b)].concat(l[i + n] ? [mach(l[i + n], b + 20, b)] : [])))); };

  /* ---------- Notizen ---------- */

  const laeufe = (t, e) => A.nStuecke(t).map((x) => { const m = x[1] || '', u = A.linkOk(x[2]) ? x[2] : '', fett = m.includes('b') || e.f === 'f'; return T(x[0], Object.assign({}, e, { f: m.includes('c') ? 'm' : fett ? 'f' : m.includes('i') ? 'k' : e.f || 'r', sch: fett && m.includes('i'), du: m.includes('u') ? 1 : 0, st: m.includes('s') || e.st ? 1 : 0, hi: m.includes('m') ? 1 : 0, u: u, c: u ? BLAU : e.c }, m.includes('c') ? { g: e.g * 0.92 } : {})); });
  const notiz = (n, o) => {
    o = Object.assign({ x: 0, g: 10, c: TINTE, vor: 2 }, o || {});
    const l = A.nb(n).filter((b) => ['tr', 'bi'].includes(b.a) || A.nKlar(b.t).trim()).map((b) => (A.nBis(b) ? Object.assign({}, b, { t: b.t + A.nBis(b) }) : b.a === 'ta' ? b : Object.assign({}, b, { t: A.nAus(b) }))), nr = A.nNummern(l), g = o.g, zh = +(g * 1.46).toFixed(1), aus = [];
    l.forEach((b, i) => {
      const x = o.x + Math.min(5, b.e || 0) * 13, e = { g: g, c: o.c }, vor = (v) => (aus.length ? v : o.vor), text = (xx, mehr, oo) => absatz(laeufe(b.t, Object.assign({}, e, mehr || {})), Object.assign({ x: xx, zh: zh, vor: vor(g * 0.22) }, oo || {})); let z;
      if (/^h[123]$/.test(b.a)) { const k = { h1: 1.4, h2: 1.2, h3: 1.06 }[b.a]; z = text(x, { g: +(g * k).toFixed(1), f: 'f', ls: -0.1, c: TINTE }, { zh: +(g * k * 1.36).toFixed(1), vor: vor(g * 0.85), kleb: true }); }
      else if (b.a === 'ck') { z = text(x + 15, b.ok ? { c: LEISE } : {}); z[0].ops.push(...haken(x, zh / 2 - 4.5, b.ok, GRAU)); }
      else if (b.a === 'li') { z = text(x + 12); z[0].ops.push({ k: 'k', x: x + 4, y: zh / 2, r: g * 0.17, c: GRAU }); }
      else if (b.a === 'nr') { z = text(x + 16); z[0].ops.push(...absatz(T(nr.get(b) + '.', { g: g, c: GRAU }), { x: x - 4, b: 15, zh: zh, rechts: true })[0].ops); }
      else if (b.a === 'au') { z = text(x + 12, { f: 'f' }); const m = zh / 2; z[0].ops.push({ k: 'w', c: GRAU, d: [['M', x + 1.6, m - 1.8], ['L', x + 6.8, m - 1.8], ['L', x + 4.2, m + 2.4], ['Z']] }); if (l[i + 1] && (l[i + 1].e || 0) > (b.e || 0)) z[z.length - 1].kleb = true; }
      else if (b.a === 'zi') { z = text(x + 11, { c: GRAU }, { vor: vor(4) }); z.forEach((q, k) => q.ops.push({ k: 'r', x: x, y: k ? 0 : 1, b: 2, h: q.h - (k ? 0 : 1), r: 0, c: o.farbe || STRICH })); }
      else if (b.a === 'hi') { z = kasten(text(x + 11, {}, { b: BR - x - 22, vor: 0 }), x, BR - x, '#FFF6DC'); z[0].vor = vor(5); z[z.length - 1].h += 2; }
      else if (b.a === 'co') { z = absatz(T(A.nKlar(b.t).replace(/\t/g, '  ').replace(/^ +/gm, (s) => '\u00a0'.repeat(s.length)), { f: 'm', g: +(g * 0.88).toFixed(1), c: TINTE, block: 1 }), { x: x + 10, b: BR - x - 20, zh: +(g * 1.36).toFixed(1) }); z = z.length > 34 ? z : kasten(z, x, BR - x, '#F0F2F5'); z[0].vor = vor(5); }
      else if (b.a === 'tr') z = [{ h: 9, vor: vor(3), ops: [linie(4.5, STRICH, x)] }];
      else if (b.a === 'bi') {
        const d = bilder.get(b.u), H = A.z.x['bild_' + b.u]; if (A.istHand(H)) { z = A.handStreifen(H, x, BR - x); z[0].vor = vor(6); if (A.nKlar(b.t).trim()) { z[z.length - 1].kleb = true; z.push(...absatz(laeufe(b.t, { g: 8, c: GRAU }), { x: x, zh: 13, vor: 2 })); } } else if (b.v === 'pdf') { const D = A.istPdf(b.u) || {}; z = absatz(klein('PDF: ' + A.dateiName(b) + (D.s ? ', ' + (D.s === 1 ? '1 Seite' : D.s + ' Seiten') : '')), { x: x, zh: zh, vor: vor(4) }); } else if (!d) { z = absatz(klein('[Bild' + (A.nKlar(b.t) ? ': ' + A.nKlar(b.t) : ', hier nicht ladbar') + ']'), { x: x, zh: zh, vor: vor(4) }); } else {
          const k = Math.min((BR - x) / d.b, 300 / d.h, 0.62), bb = d.b * k, hh = d.h * k; z = [{ h: hh, vor: vor(6), kleb: !!A.nKlar(b.t).trim(), ops: [{ k: 'i', x: x, y: 0, b: bb, h: hh, r: 6, u: b.u }] }]; if (A.nKlar(b.t).trim()) z.push(...absatz(laeufe(b.t, { g: 8, c: GRAU }), { x: x, zh: 13, vor: 2 }));
        }
      } else z = text(x);
      aus.push(...z);
    });
    return aus;
  };

  /* ---------- Bilder aus Notizen vorab laden ---------- */

  let bilder = new Map();
  const ladeBilder = async (l) => {
    const u = [...new Set(l.flatMap((n) => A.nb(n)).filter((b) => b.a === 'bi' && b.u && b.v !== 'pdf').map((b) => b.u))].filter((x) => !bilder.has(x) && !A.istHand(A.z.x['bild_' + x]));
    await Promise.all(u.map((x) => new Promise((ok) => {
      const el = new Image(), t = setTimeout(ok, 8000), aus = () => { clearTimeout(t); ok(); };
      el.onload = () => { try { const c = document.createElement('canvas'); c.width = c.height = 1; const d = c.getContext('2d'); d.drawImage(el, 0, 0, 1, 1); d.getImageData(0, 0, 1, 1); bilder.set(x, { el: el, b: el.naturalWidth || 400, h: el.naturalHeight || 300 }); } catch (e) { /* fremde Adresse, darf nicht mit */ } aus(); };
      el.onerror = aus; el.src = A.nBildAdresse(x);
    })));
  };

  /* ---------- To-dos, Termine, Menschen ---------- */

  const todo = (t, was, o) => {
    o = o || {}; const x = 17 + (t.st && !t.ok ? 13 : 0), meta = A.dataliste([o.projekt ? A.pname(t.p) : '', t.ok ? tagL(t.ok) : t.d ? tagL(t.d) + (t.z ? ', ' + A.uhrText(t) : '') : uhr(t.z), !t.ok && t.min ? A.dauer(t.min) : '', weiter ? '' : t.wer]), mb = meta ? Math.min(210, P.weite(meta, klein(''))) : 0;
    const l = absatz(T(t.t, { c: t.ok ? GRAU : TINTE, f: t.st && !t.ok ? 'f' : 'r' }), { x: x, b: BR - x - (mb ? mb + 14 : 0), zh: 14.2 });
    l[0].ops.push(...haken(0, 2.6, t.ok, GRAU)); if (t.st && !t.ok) l[0].ops.push(stern(21.5, 7.1, 4.3, '#D99A1B'));
    if (meta) l[0].ops.push(...P.tinte(P.umbruch([klein(meta)], mb + 1)[0], BR - mb, P.grund(14.2, 8.5)));
    return l.concat(was.has('notizen') ? notiz(t.notiz, { x: 17, g: 9, c: '#3D4855', vor: 1.5, farbe: F(A.farbe(t.p)) }) : []);
  };
  const termin = (t, was, o) => {
    o = o || {}; const f = F(A.farbe(t.p)), zeit = t.z ? uhr(t.z) + (t.bis ? ' bis ' + uhr(t.bis) : ' Uhr') : '', bis = t.de && t.de > t.d ? 'bis ' + tagL(t.de) : '';
    const wo = A.dataliste([o.projekt ? A.pname(t.p) : '', zeit, t.uhrDort, bis, t.ort]);
    return neben([absatz(dick(tagL(t.d), { g: 9.5 }), { x: o.projekt ? 12 : 0, b: 80, zh: 14.2 }), absatz([T(t.t)].concat(wo ? [klein('\n' + wo)] : []), { x: 92, b: BR - 92 - 84, zh: 14.2 }), absatz(klein(A.wann(t.d)), { x: BR - 80, b: 80, zh: 14.2, rechts: true })]).map((z, i) => (i || !o.projekt ? z : Object.assign(z, { ops: z.ops.concat([punkt(3, 7.1, f)]) }))).concat(was.has('notizen') ? notiz(t.notiz, { x: 92, g: 9, c: '#3D4855', vor: 1.5, farbe: f }) : []);
  };
  const menschen = (l, was) => tabelle([{ n: 'Name' }, { n: 'Nächster Schritt', weit: 1 }, { n: 'Kanäle' }, { n: 'Zuletzt', r: 1 }], l.map((p) => { const r = [[dick(p.n, { g: 9.5 })].concat(p.r ? [klein('\n' + p.r)] : []), p.ns || '', klein(p.k || ''), klein(p.zuletzt ? tagL(p.zuletzt) : '')]; r.mehr = was.has('notizen') ? notiz(p.notiz, { g: 9, c: '#3D4855', vor: 3 }) : []; return r; }));

  /* ---------- Widgets: Gruppe und was davon aufs Papier kommt ---------- */

  const NAME = { fristen: 'Fristen', noten: 'Noten', eigen: 'Eigene Rechnung', rueckblick: 'Tagesrückblicke', leseliste: 'Leseliste', ablauf: 'Dokumente' }, EINMAL = ['gewohnheiten', 'perlenglas'];
  const W = {}, sag = (typ, gruppe, f) => { W[typ] = { g: gruppe, f: f }; };
  const hakenZeile = (e, x, b) => { const z = absatz(T(e.t, { g: 9.5, c: e.ok ? LEISE : TINTE }), { x: x + 15, b: b - 15, zh: 13.8 }); z[0].ops.push(...haken(x, 2.4, e.ok, GRAU)); return z; }, breiteE = (e) => 15 + P.weite(e.t, { f: 'r', g: 9.5 });
  sag('notiz', 'notizen', (w, s) => ({ z: notiz(A.notizVon(w), { vor: 7, farbe: F(s.farbe) }) }));
  // Eine Zeile mit allem, was daran hängt: rechts der Tag, darunter Notiz und Adresse. Was fertig ist, steht nur noch mit Haken da.
  const zeileVoll = (e, nr) => {
    const x = nr ? 22 : 17, tag = e.d && !e.ok ? tagL(e.d) : '', rb = tag ? P.weite(tag, klein('')) + 1 : 0, z = absatz([T(e.t, { g: 9.5, c: e.ok ? LEISE : TINTE })].concat(e.s ? [klein(' \u00a0' + e.s)] : []), { x: x, b: BR - x - (rb ? rb + 14 : 0), zh: 14 });
    z[0].ops.push(...(nr && !e.ok ? absatz(dick(String(nr), { g: 8.5, c: GRAU }), { x: 0, b: 13, zh: 14, mitte: true })[0].ops : haken(nr ? 2 : 0, 2.5, e.ok, GRAU)), ...(tag ? absatz(klein(tag), { x: BR - rb, b: rb, zh: 14, rechts: true })[0].ops : []));
    if (!e.ok && e.n) z.push(...absatz(klein(e.n), { x: x, zh: 12.4 })); if (!e.ok && linkDa(e.u)) z.push(...absatz(adresse(e.u, { g: 8 }), { x: x, zh: 12.4 })); return z;
  };
  sag('checkliste', 'listen', (w) => { const l = gefuellt(w.d.l); return { r: l.length ? l.filter((e) => e.ok).length + ' von ' + l.length : '', z: l.some((e) => !e.ok && (e.d || e.s || e.n || linkDa(e.u))) ? liste(l.map((e) => zeileVoll(e))) : paare(l, hakenZeile, breiteE) }; });
  sag('schritte', 'listen', (w) => { const l = gefuellt(w.d.l); return { r: l.filter((e) => e.ok).length + ' von ' + l.length, z: liste(l.map((e, i) => zeileVoll(e, i + 1))) }; });
  // Gewählte Kurse stehen hier in einer Zeile, ihre einzelnen Termine fehlen dafür unter „Termine“
  sag('kurse', 'listen', (w, s) => { const K = kursListe(s.id), l = K ? K.k.l : [], an = l.filter((x) => kursGewaehlt(K.s.id, x.id)); return { r: an.length ? A.kursStand(s.id) : l.length ? 'noch keiner gewählt' : '', z: tabelle([{ n: 'Kurs', weit: 1 }, { n: 'Wann' }, { n: 'ECTS', r: 1 }], (an.length ? an : l).map((x) => [[T(x.n, { g: 9.5 })].concat(x.wer ? [klein('\n' + x.wer)] : []), klein(kursWann(x)), x.e ? A.nz(+x.e) : ''])) }; });
  sag('kapitelstand', 'listen', () => { const t = A.thesis, l = A.z.x.thesis.kap; return { r: t.seitenT(t.rumpf()) + ' Seiten', z: tabelle([{ n: '' }, { n: 'Kapitel', weit: 1 }, { n: 'Stand' }, { n: 'Seiten', r: 1 }], l.map((k, i) => [klein(String(i + 1)), k.t || 'Ohne Titel', klein((t.STAND.find((x) => x[0] === (k.st || 'gliederung')) || t.STAND[0])[1]), klein(t.seitenT(t.seiten(k.id)) + ' von ' + (k.ziel || 5))])) }; });
  sag('befundstand', 'listen', () => {
    const d = A.z.x.thesis, F1 = A.z.x.faelle, B = weiter ? [] : F1.befunde, beleg = (b) => (b.q || []).map((id) => A.quelle(id)).filter(Boolean).map(A.quelleKurz).concat((b.i || []).map((id) => F1.interviews.find((i) => i.id === id)).filter(Boolean).map((i) => i.code)).join(', '); if (!B.length) return null;
    return { t: 'Befunde', r: String(B.length), z: d.dim.concat([{ id: '', n: 'Ohne Dimension' }]).flatMap((y) => { const l = B.filter((b) => (d.dim.some((x) => x.id === b.dim) ? b.dim : '') === y.id); return l.length ? unter(y.n).concat(liste(l.map((b) => absatz([dick(((d.faelle.find((f) => f.id === b.fall) || {}).n || 'Alle Fälle') + ' \u00a0', { g: 9.5 }), T(b.t, { g: 9.5 })].concat(beleg(b) ? [klein('\n' + beleg(b))] : []), { zh: 13.6 })))) : []; }) };
  });
  sag('wartet', 'listen', (w) => ({ z: tabelle([{ n: 'Worauf', weit: 1 }, { n: 'Von wem' }, { n: 'Gefragt am', r: 1 }].filter((_, i) => i !== 1 || !weiter), gefuellt(w.d.l).map((e) => [e.t, e.wer || '', e.seit ? tagL(e.seit) + ', ' + A.wann(e.seit) : ''].filter((_, i) => i !== 1 || !weiter))) }));
  sag('entscheidung', 'listen', (w) => ({ r: gefuellt(w.d.l).filter((e) => e.a == null).length ? gefuellt(w.d.l).filter((e) => e.a == null).length + ' offen' : 'alles entschieden', z: liste(gefuellt(w.d.l).map((e) => absatz([dick(e.f, { g: 9.5 })].concat(e.a != null ? [T('\n' + e.a, { g: 9.5 }), klein(e.am ? ' \u00a0entschieden am ' + tagL(e.am) : '')] : [T('\n' + (e.o || []).filter(Boolean).join(' oder '), { g: 9.5 })], e.i ? [klein('\n' + e.i)] : []), { zh: 13.6 }))) }));
  sag('links', 'listen', (w) => ({ z: tabelle([{ n: '' }, { n: '', weit: 1 }], gefuellt(w.d.l).filter((e) => linkDa(e.u)).map((e) => [e.t, adresse(e.u)]), { ohneKopf: true }) }));
  sag('ablauf', 'listen', (w) => { const l = gefuellt(w.d.l); return { r: l.filter((e) => e.s === 'fertig').length + ' von ' + l.length + ' fertig', z: tabelle([{ n: 'Was' }, { n: 'Stand' }, { n: 'Gültig bis' }, { n: 'Notiz', weit: 1 }].filter((_, i) => i !== 2 || l.some((e) => e.d)), l.map((e) => [e.t, e.s || 'fehlt', e.d ? A.datJ(e.d) : '', klein(e.i || '')].filter((_, i) => i !== 2 || l.some((x) => x.d)))) }; });
  sag('leseliste', 'listen', (w) => ({ z: tabelle([{ n: 'Titel', weit: 1 }, { n: 'Von' }, { n: 'Stand', r: 1 }], gefuellt(w.d.l).map((e) => { const r = [A.linkOk(e.u) ? T(e.t, { g: 9.5, u: e.u, c: BLAU }) : e.t, klein(e.von || ''), klein({ laeuft: 'dran', fertig: 'fertig' }[e.s] || 'offen')]; r.mehr = e.n ? absatz(klein(e.n), { zh: 12.4 }) : []; return r; })) }));
  sag('ideen', 'listen', (w) => ({ z: liste(gefuellt(w.d.l).map((e) => { const z = absatz(T(e.t, { g: 9.5 }), { x: 12, zh: 13.8 }); z[0].ops.push({ k: 'k', x: 3.5, y: 6.9, r: 1.5, c: GRAU }); return z; })) }));
  sag('zeigen', 'listen', (w) => ({ z: w.o.gross ? kasten(absatz([T(w.o.gross, { g: 17 })].concat(w.o.klein ? [klein('\n' + w.o.klein)] : []), { x: 14, b: BR - 28, zh: 23 }), 0, BR, FLAECHE).map((z, i) => (i ? z : Object.assign(z, { vor: 6 }))) : [] }));
  sag('karten', 'listen', (w) => ({ r: gefuellt(w.o.l).length + ' Karten', z: tabelle([{ n: 'Vorne' }, { n: 'Hinten', weit: 1 }], gefuellt(w.o.l).map((e) => [e.v, e.h || ''])) }));
  sag('tabelle', 'listen', (w) => {
    const S = w.o.spalten || [], Z = (w.d.z || []).filter((z) => (z.v || []).some((v) => v !== '' && v != null && v !== false)), zelle = (v, t) => (t === 'haken' ? (v ? 'ja' : '–') : t === 'datum' ? tagL(v) : t === 'zahl' ? (v === '' || v == null ? '' : A.nz(A.zahl(v))) : t === 'link' && A.linkOk(v) ? klein(v.replace(/^https?:\/\/(www\.)?/, ''), { u: v, c: BLAU }) : v || '');
    return { z: Z.length ? tabelle(S.map((x) => ({ n: x.n, r: x.t === 'zahl' })), Z.map((z) => S.map((x, i) => zelle(z.v[i], x.t))), w.o.summe ? { summe: S.map((x, i) => (x.t === 'zahl' ? dick(A.nz(zahlVon(Z.map((z) => A.zahl(z.v[i])))), { g: 9.5 }) : i ? '' : dick('Summe', { g: 9.5 }))) } : {}) : [] };
  });
  sag('countdown', 'termine', (w) => { const n = w.o.datum ? A.diff(w.o.datum) : null; return n == null ? null : { k: { w: n === 0 ? 'Heute' : Math.abs(n), e: (n === 0 ? '' : (Math.abs(n) === 1 ? 'Tag' : 'Tage') + (n < 0 ? ' her, ' : ' bis ')) + (/^bis /i.test(A.wname(w)) && n > 0 ? A.wname(w).slice(4) : A.wname(w) === 'Countdown' ? A.datJ(w.o.datum) : A.wname(w)) + (A.wname(w) === 'Countdown' ? '' : ', ' + tagL(w.o.datum, true)) } }; });
  sag('zeitraum', 'termine', (w) => { const g = A.diff(w.o.bis, w.o.von), n = -A.diff(w.o.von); return !g || g < 1 ? null : { k: { w: n < 0 ? tagL(w.o.von, true) : n > g ? 'vorbei' : Math.round(n / g * 100) + ' %', e: A.wname(w) + (n < 0 ? ' beginnt' : ', bis ' + tagL(w.o.bis, true)), n: Math.max(0, Math.min(1, n / g)) } }; });
  sag('fristen', 'termine', (w) => { const d = w.d.zwei && w.o.datum2 ? w.o.datum2 : w.o.datum, l = gefuellt(w.d.l); return !d ? null : { r: 'gerechnet auf ' + tagL(d), z: tabelle([{ n: 'Frist', weit: 1 }, { n: 'Tage vorher', r: 1 }, { n: 'Bis', r: 1 }, { n: '', r: 1 }], l.map((e) => ({ e: e, d: A.plus(d, -(+e.n || 0)) })).sort((a, b) => a.d.localeCompare(b.d)).map((x) => [x.e.ok ? T(x.e.t, { g: 9.5, c: LEISE }) : x.e.t, klein(String(+x.e.n || 0)), tagL(x.d), klein(x.e.ok ? 'erledigt' : A.diff(x.d) < 0 ? A.tageT(-A.diff(x.d)) + ' drüber' : A.wann(x.d))])) }; });
  sag('meilen', 'termine', (w) => { const l = gefuellt(w.d.l).slice().sort((a, b) => (a.d || '9').localeCompare(b.d || '9')); return { r: l.filter((e) => e.ok).length + ' von ' + l.length + ' geschafft', z: liste(l.map((e) => { const z = absatz(T(e.t, { g: 9.5, c: e.ok ? LEISE : TINTE }), { x: 17, b: BR - 180, zh: 14 }); z[0].ops.push(...haken(0, 2.5, e.ok, GRAU), ...absatz(T(e.d ? tagL(e.d) : 'offen', { g: 9.5 }), { x: BR - 170, b: 90, zh: 14, rechts: true })[0].ops, ...(e.d ? absatz(klein(e.ok ? 'geschafft' : A.wann(e.d)), { x: BR - 72, b: 72, zh: 14, rechts: true })[0].ops : [])); return z; })) }; });
  sag('kennzahl', 'zahlen', (w) => { const l = w.d.l || [], z = l[l.length - 1]; return !z ? null : { k: { w: A.nz(z.w), e: A.dataliste([...new Set([A.wname(w), w.o.einheit, w.o.ziel ? 'Ziel ' + A.nz(+w.o.ziel) : ''])]), n: w.o.ziel ? z.w / w.o.ziel : null } }; });
  sag('fortschritt', 'zahlen', (w) => ({ k: { w: A.nz(+w.d.w || 0) + ' von ' + A.nz(+w.o.ziel || 1), e: A.dataliste([...new Set([A.wname(w), w.o.einheit])]), n: (+w.d.w || 0) / (+w.o.ziel || 1) } }));
  sag('zaehler', 'zahlen', (w) => (w.d.w ? { k: { w: A.nz(+w.d.w), e: A.wname(w) + { tag: ', am ' + tagL(w.d.am || A.heute()), woche: ', in der Woche', nie: '' }[w.o.neu || 'tag'] } } : null));
  sag('tempo', 'zahlen', (w) => { if (!w.o.frist) return null; const z = +w.o.ziel || 1, v = +w.d.w || 0, n = Math.max(1, Math.floor(Math.max(0, A.diff(w.o.frist)) / 7 * (+w.o.tage || 3))); return { k: { w: A.nz(Math.max(0, Math.ceil((z - v) / n / 10) * 10)), e: 'Wörter je Schreibtag, ' + A.nz(v) + ' geschrieben', n: v / z } }; });
  sag('budget', 'zahlen', (w) => {
    const l = gefuellt(w.d.l), z = w.o.zeichen || '€', ist = (e) => e.ist !== '' && e.ist != null, wert = (e) => (ist(e) ? +e.ist : +e.plan || 0), art = (a) => l.filter((e) => (e.art || 'aus') === a), S = (a, f) => zahlVon(art(a).map(f)); if (!l.length) return null;
    const r = (e) => [e.t, A.geld(+e.plan || 0, z), ist(e) ? A.geld(+e.ist, z) : klein('offen')], kopf = [{ n: 'Posten', weit: 1 }, { n: 'Geplant', r: 1 }, { n: 'Echt', r: 1 }], d = S('ein', wert) - S('aus', wert);
    return { r: (w.d.bsp ? 'Beispielzahlen, ' : '') + (d < 0 ? 'es fehlen ' : 'es bleiben ') + A.geld(Math.abs(d), z), z: ['ein', 'aus'].flatMap((a) => (art(a).length ? unter({ ein: 'Einnahmen', aus: 'Ausgaben' }[a]).concat(tabelle(kopf, art(a).map(r), { summe: [dick('Summe', { g: 9.5 }), dick(A.geld(S(a, (e) => +e.plan || 0), z), { g: 9.5 }), dick(A.geld(S(a, (e) => (ist(e) ? +e.ist : 0)), z), { g: 9.5 })] })) : [])) };
  });
  sag('ausgaben', 'zahlen', (w) => { const l = w.d.l || [], z = w.o.zeichen || '€', M = [...new Set(l.map((e) => e.d.slice(0, 7)))].sort().reverse().slice(0, 3); return !l.length ? null : { r: w.o.budget ? 'Budget ' + A.geld(+w.o.budget, z) + ' im Monat' : '', z: M.flatMap((m) => { const K = {}, x = l.filter((e) => e.d.startsWith(m)); x.forEach((e) => { K[e.k] = (K[e.k] || 0) + e.b; }); return unter(A.MO[+m.slice(5) - 1] + ' ' + m.slice(0, 4)).concat(tabelle([{ n: '', weit: 1 }, { n: '', r: 1 }], Object.entries(K).sort((a, b) => b[1] - a[1]).map((e) => [e[0], A.geld(Math.round(e[1] * 100) / 100, z)]), { ohneKopf: true, summe: [dick('Summe', { g: 9.5 }), dick(A.geld(Math.round(zahlVon(x.map((e) => e.b)) * 100) / 100, z), { g: 9.5 })] })); }) }; });
  sag('noten', 'zahlen', (w) => { const l = gefuellt(w.d.l), da = l.filter((x) => x.n !== '' && x.n != null), e = zahlVon(da.map((x) => +x.e || 0)); return !l.length ? null : { r: (w.d.bsp ? 'Beispielnoten, ' : '') + (e ? 'Schnitt ' + A.nz(zahlVon(da.map((x) => x.n * x.e)) / e, 1) + ', Ziel ' + A.nz(A.zahl(w.o.ziel), 1) : ''), z: tabelle([{ n: 'Kurs', weit: 1 }, { n: 'ECTS', r: 1 }, { n: 'Note', r: 1 }], l.map((x) => [x.t, A.nz(+x.e || 0), x.n === '' || x.n == null ? klein('offen') : A.nz(+x.n, 1)])) }; });
  sag('diagramm', 'zahlen', (w, s) => {
    const l = (w.o.werte || []).filter((x) => x.y !== '' && x.y != null); if (!l.length) return null; const H = 96, m = Math.max(1, ...l.map((x) => +x.y || 0)), b = Math.min(64, BR / l.length), f = F(w.o.farbe || s.farbe), ops = [linie(H + 14, STRICH)], X = (i) => i * b + b / 2, Y = (v) => H + 14 - v / m * H * 0.88;
    if (w.o.form === 'linie') ops.push({ k: 'w', s: f, w: 1.8, d: l.map((x, i) => [i ? 'L' : 'M', X(i), Y(+x.y || 0)]) }, ...l.map((x, i) => ({ k: 'k', x: X(i), y: Y(+x.y || 0), r: 2.6, c: f }))); else l.forEach((x, i) => ops.push({ k: 'r', x: X(i) - Math.min(17, b * 0.36), y: Y(+x.y || 0), b: Math.min(34, b * 0.72), h: Math.max(0.5, H + 14 - Y(+x.y || 0)), r: 3, c: f }));
    l.forEach((x, i) => { ops.push(...absatz(dick(A.nz(+x.y || 0), { g: 8 }), { x: X(i) - b / 2, b: b, zh: 11, mitte: true })[0].ops.map((o) => P.schieb(o, 0, Y(+x.y || 0) - 13)), ...absatz(klein(x.x, { g: 7.5 }), { x: X(i) - b / 2, b: b, zh: 11, mitte: true })[0].ops.map((o) => P.schieb(o, 0, H + 17))); });
    return { r: w.o.einheit || '', z: [{ h: H + 32, vor: 8, ops: ops }] };
  });
  sag('eigen', 'zahlen', (w) => {
    const V = w.d.v || {}, w2 = {}, l = (w.o.teile || []).filter((t) => t && t.art), eh = (n, t) => (/^[€$¥£]$/.test(t.e || '') ? A.geld(Math.round(n * 100) / 100, t.e) : A.nz(n) + (t.e ? ' ' + t.e : ''));
    const r = l.map((t, i) => {
      const k = A.name2(t.n), v = V[i]; let n = 0;
      if (t.art === 'formel' || t.art === 'balken') { n = A.rechne(String(t.f || '').toLowerCase(), w2) || 0; w2[k] = n; return [t.n, t.art === 'balken' && t.ziel ? eh(n, t) + ' von ' + eh(+t.ziel, t) : dick(eh(n, t), { g: 9.5 })]; }
      if (['zahl', 'regler', 'zaehler'].includes(t.art)) { n = A.zahl(v != null ? v : t.art === 'regler' ? t.von || 0 : 0); w2[k] = n; return [t.n, eh(n, t)]; }
      if (t.art === 'haken') { w2[k] = v ? 1 : 0; return [t.n, v ? 'ja' : 'nein']; }
      if (t.art === 'liste') { const L = (v || []).filter((x) => x.t); w2[k] = L.filter((x) => x.ok).length; return [t.n, L.map((x) => (x.ok ? '× ' : '– ') + x.t).join('\n')]; }
      if (t.art === 'link') return A.linkOk(t.u) ? [t.n, klein(t.u.replace(/^https?:\/\//, ''), { u: t.u, c: BLAU })] : null; if (t.art === 'satz') return [t.n, '']; return v ? [t.n, String(v)] : null;
    }).filter(Boolean);
    return { z: r.length ? tabelle([{ n: '' }, { n: '', weit: 1 }], r, { ohneKopf: true }) : [] };
  });
  sag('gewohnheiten', 'zahlen', () => { const l = Object.values(A.z.x.gewohnheiten).sort((a, b) => a.nr - b.nr), m = A.montag(A.heute()); return { z: tabelle([{ n: 'Gewohnheit', weit: 1 }, { n: 'Diese Woche', r: 1 }, { n: 'In den letzten 30 Tagen', r: 1 }, { n: 'In Folge', r: 1 }], l.map((g) => { const T0 = Object.keys(g.tage || {}); return [g.n, T0.filter((d) => d >= m).length + ' von ' + g.ziel, klein(String(T0.filter((d) => A.diff(d) > -30).length)), klein(A.tageT(A.serie(g)))]; })) }; });
  sag('perlenglas', 'zahlen', (w) => { const von = A.heute().slice(0, 8) + '01', K = {}; Object.entries(A.z.x.fokus).forEach((e) => { if (e[0] >= von) for (const p in e[1]) K[p] = (K[p] || 0) + e[1][p]; }); const l = Object.entries(K).sort((a, b) => b[1] - a[1]); return !l.length ? null : { t: 'Fokuszeit im ' + A.MO[+von.slice(5, 7) - 1], r: (A.z.x.bspFokus ? 'Beispielstunden, ' : '') + A.nz(zahlVon(l.map((e) => e[1])) / 60, 0) + ' Stunden', z: liste(l.map((e) => { const z = absatz(T(A.pname(e[0]), { g: 9.5 }), { b: 110, zh: 14 }); z[0].ops.push(...balken(116, 5, BR - 180, e[1] / l[0][1], F(A.farbe(e[0]))), ...absatz(klein(A.nz(e[1] / 60, 1) + ' Std.'), { x: BR - 60, b: 60, zh: 14, rechts: true })[0].ops); return z; })) }; });
  sag('rueckblick', 'privat', (w) => { const E = w.d.e || {}, f = (w.o.fragen || []).filter(Boolean); return { z: liste(Object.keys(E).sort().reverse().filter((d) => (E[d].a || []).some((a) => a && a.trim())).slice(0, 40).map((d) => absatz([dick(tagL(d), { g: 9.5 })].concat(f.flatMap((q, i) => ((E[d].a || [])[i] ? [klein('\n' + q + ' \u00a0'), T(E[d].a[i], { g: 9.5 })] : []))), { zh: 13.6 }))) }; });
  sag('tafel', 'tafeln', (w, s, o) => { const id = A.tafelVon(w); return { tafel: id, z: o.tafel(id) }; });

  /* ---------- Whiteboard als Zeichnung ---------- */

  const wegAus = (d, x, y, k) => { const aus = []; let n = [0, 0]; for (const m of d.matchAll(/([MLCQ])([^MLCQ]*)/g)) { const z = m[2].trim().split(/[\s,]+/).map(Number).map((v, i) => (i % 2 ? (v - y) * k : (v - x) * k)); if (m[1] === 'Q') { aus.push(['C', n[0] + (z[0] - n[0]) * 2 / 3, n[1] + (z[1] - n[1]) * 2 / 3, z[2] + (z[0] - z[2]) * 2 / 3, z[3] + (z[1] - z[3]) * 2 / 3, z[2], z[3]]); } else aus.push([m[1]].concat(z)); n = z.slice(-2); } return aus; };
  const brett = (l) => {
    if (!l.length) return [];
    const Q = new Map(l.filter((e) => e.a !== 'l').map((e) => [e.id, tKasten(e)]));
    // Zettel sind auf dem Papier so hoch wie ihr Text
    l.filter((e) => e.a === 'z').forEach((e) => { const q = Q.get(e.id), g = zSchrift(e.t); e.zeilen = P.umbruch([T(e.t || '', { g: g })], q.b - 32); q.h = Math.max(104, e.zeilen.length * g * 1.32 + 30); });
    const H = huelle([...Q.values()]); if (!H) return []; const r = 6, k = Math.min((BR - 2 * r) / H.b, 600 / H.h, 0.62), X = (v) => (v - H.x) * k + r, Y = (v) => (v - H.y) * k + r, ops = [], fz = (e) => fa(e), hell = (f, n) => A.farbMisch(A.VERLAUF[f] ? A.VERLAUF[f][1] : '#CDD5DF', '#FFFFFF', n);
    const mal = {
      r: (e, q) => { ops.push({ k: 'r', x: X(q.x), y: Y(q.y), b: q.b * k, h: q.h * k, r: 24 * k, c: hell(fz(e), 0.14), s: hell(fz(e), 0.6), w: 0.7 }); if (e.t) ops.push(...P.tinte(P.umbruch([dick(e.t, { g: 22 * k, c: F(fz(e)) })], 9999)[0], X(q.x + 20), Y(q.y + 38))); },
      o: (e, q) => { const cx = X(q.x + q.b / 2), cy = Y(q.y + q.h / 2), a = q.b / 2 * k, b = q.h / 2 * k, c = 0.5523; ops.push({ k: 'w', c: hell(fz(e), 0.14), s: hell(fz(e), 0.8), w: 1, a: 0.9, d: [['M', cx + a, cy], ['C', cx + a, cy + b * c, cx + a * c, cy + b, cx, cy + b], ['C', cx - a * c, cy + b, cx - a, cy + b * c, cx - a, cy], ['C', cx - a, cy - b * c, cx - a * c, cy - b, cx, cy - b], ['C', cx + a * c, cy - b, cx + a, cy - b * c, cx + a, cy], ['Z']] }); },
      l: (e) => { const p = pfeilEnden(e, (id) => Q.get(id)); if (p) ops.push({ k: 'w', s: F(fz(e)), a: 0.65, w: Math.max(0.8, 2.5 * k), d: wegAus(pfeilWeg(...p), H.x - r / k, H.y - r / k, k) }); },
      z: (e, q) => { const g = zSchrift(e.t); ops.push({ k: 'r', x: X(q.x), y: Y(q.y), b: q.b * k, h: q.h * k, r: 18 * k, c: hell(fz(e), 0.42), s: hell(fz(e), 0.75), w: 0.4 }); e.zeilen.forEach((z, i) => ops.push(...z.t.map((t) => ({ k: 't', x: X(q.x + 16) + t.x * k, y: Y(q.y + 14 + i * g * 1.32 + g * 1.02), s: t.s, f: 'r', g: g * k, c: TINTE, ls: 0 })))); },
      t: (e, q) => { const g = TEXTG[e.g || 0]; P.umbruch([dick(e.t || '', { g: g, c: F(fz(e)) })], e.b || 9999).forEach((z, i) => ops.push(...z.t.map((t) => ({ k: 't', x: X(q.x + 4) + t.x * k, y: Y(q.y + 2 + i * g * 1.25 + g * 0.98), s: t.s, f: 'f', g: g * k, c: F(fz(e)), ls: 0 })))); },
      s: (e) => { const p = punkte(e); if (p.length) ops.push({ k: 'w', s: F(fz(e)), a: e.m ? 0.3 : 1, w: Math.max(0.6, (e.w || 3) * k), d: wegAus(strichWeg(p), H.x - r / k, H.y - r / k, k) }); }
    };
    ['r', 'o', 'l', 'z', 't', 's'].forEach((a) => l.filter((e) => e.a === a).forEach((e) => mal[a](e, Q.get(e.id))));
    const z = [{ h: H.h * k + 2 * r, vor: 8, ops: ops }];
    // Sehr große Bretter werden klein, dann stehen die Gedanken noch einmal als Liste darunter
    const t = l.filter((e) => (e.a === 'z' || e.a === 't') && String(e.t || '').trim()); if (k < 0.34 && t.length) z.push(...unter('Alle Gedanken', String(t.length)), ...paare(t.map((e) => ({ t: String(e.t).replace(/\s*\n\s*/g, ', '), f: F(fa(e)) })), (e, x, b) => { const y = absatz(T(e.t, { g: 9 }), { x: x + 12, b: b - 12, zh: 13 }); y[0].ops.push(punkt(x + 3.5, 6.5, e.f)); return y; }, (e) => 12 + P.weite(e.t, { f: 'r', g: 9 })));
    return z;
  };

  /* ---------- Eine Seite des Cockpits ---------- */

  const kopfVon = (s, o) => {
    const x = 42, rechts = s.status === 'archiv' ? (s.fertig && s.fertig.am ? 'abgeschlossen am ' + A.datJ(s.fertig.am) : 'abgeschlossen') : s.bis ? 'bis ' + A.datJ(s.bis) : '', z = absatz(dick(o.name || s.name, { g: 24, ls: -0.72 }), { x: x, b: BR - x - (rechts ? 130 : 0), zh: 29, vor: o.vor || 0, kleb: true });
    z[0].ops.push({ k: 'p', x: 0, y: s.frage || o.frage ? 6 : 0, d: 29, f: s.farbe }); if (rechts) z[0].ops.push(...absatz(klein(rechts), { x: BR - 130, b: 130, zh: 34, rechts: true })[0].ops);
    if (s.frage || o.frage) z.push(...absatz(T(o.frage || s.frage, { g: 10.5, c: GRAU }), { x: x, zh: 15, kleb: true })); z.forEach((q) => { q.kleb = true; });
    z[0].marke = o.name || s.name; z[0].ebene = 0; z[0].ziel = 's_' + s.id; return z;
  };
  /* ---------- Literatur und Nachschlagewerk ---------- */

  const literatur = (was) => {
    const l = A.quellen().sort((a, b) => A.quelleKurz(a).localeCompare(A.quelleKurz(b), 'en')); if (!l.length) return [];
    return abschnitt('Literatur', liste(l.map((q) => { const f = q.fields || {}, u = A.linkOk(f.link) ? f.link : f.doi ? 'https://doi.org/' + f.doi : '', s = was.has('notizen') ? f.notiz || f.ki || '' : ''; return absatz([dick(A.quelleKurz(q) + ' \u00a0', { g: 9.5 }), T(q.title || '', Object.assign({ g: 9.5 }, u ? { u: u, c: BLAU } : {})), klein('\n' + A.dataliste([f.erschienenIn, f.strang, q.status === 'gelesen' ? 'gelesen' : 'zu lesen']))].concat(s ? [T('\n' + s, { g: 9, c: '#3D4855' })] : []), { zh: 13.4 }); })), { rechts: l.length === 1 ? 'eine Quelle' : l.length + ' Quellen' });
  };
  // Ein Artikel: Titel, Kurzfassung, Steckbrief, Text, Quellen
  const artikel = (a, f, allein) => {
    a = A.kursAlsArtikel(a);
    const z = [], K = (a.info || []).filter((x) => x && x[1]);
    if (!allein) { const k = absatz(dick(a.t || 'Ohne Titel', { g: 12, ls: -0.12 }), { zh: 17, vor: 20, kleb: true }); k[0].marke = a.t; k[0].ebene = 2; z.push(...k); if (a.kurz) z.push(...absatz(T(a.kurz, { g: 9.5, c: GRAU }), { zh: 13.6, kleb: true })); }
    if (K.length) z.push(...K.flatMap((x, i) => neben([absatz(klein(x[0], { g: 9 }), { b: 96, zh: 13.6 }), absatz(laeufe(x[1], { g: 9, c: TINTE }), { x: 102, zh: 13.6 })], i ? 0 : 6)));
    z.push(...notiz(a.b, { vor: 6, g: 9.5, farbe: f })); const Q = (a.q || []).filter((x) => x && x[0]);
    if (Q.length) z.push(...unter('Quellen'), ...Q.flatMap((x) => absatz(A.linkOk(x[1]) ? klein(x[0], { u: x[1], c: BLAU }) : klein(x[0]), { zh: 12.6 })));
    return z;
  };
  const wiki = (s) => {
    const alle = A.wikiAlle(s.id), l = alle.filter((a) => !A.wikiOber(a)), D = ((A.z.x['doku_' + s.id] || {}).l || []).filter((d) => d.st !== 'ä' && A.linkOk(d.u)), T0 = [...new Set(l.map((a) => a.k || 'Ohne Thema'))]; if (!l.length) return [];
    return [{ kopfzeile: { t: s.name + ', Nachschlagewerk', f: s.farbe }, neu: 600 }].concat(kopfVon({ id: 'w_' + s.id, farbe: s.farbe }, { name: 'Nachschlagewerk', frage: s.name + ', ' + (alle.length === 1 ? 'ein Artikel' : alle.length + ' Artikel'), vor: 40 }), T0.flatMap((k) => abschnitt(k, l.filter((a) => (a.k || 'Ohne Thema') === k).flatMap((a) => [a].concat(A.wikiDazu(a))).flatMap((a) => artikel(a, F(s.farbe))), { vor: 26 })),
      D.length ? abschnitt('Dokumente', tabelle([{ n: '' }, { n: '', weit: 1 }], D.map((d) => [T(d.t, { g: 9.5, u: d.u, c: BLAU }), klein(d.w || '')]), { ohneKopf: true })) : []);
  };

  // Alles zu einer Seite: Zahlen, Termine, To-dos, Widgets, Menschen, Erledigtes
  const teile = (s, was, o) => {
    const z = [], eigene = (l) => Object.values(l).filter((t) => t.p === s.id), K = [], W2 = [], heute = A.heute(), taf = new Set(), ber = A.bereicheVon(s);
    const auf = Object.values(A.z.todos).filter((t) => t.p === s.id && !t.ok && !t.ablage), sortiert = (l) => l.slice().sort((a, b) => (b.st ? 1 : 0) - (a.st ? 1 : 0) || (a.d || '9').localeCompare(b.d || '9') || (a.nr || 0) - (b.nr || 0));
    const oo = { tafel: (id) => { if (!id || taf.has(id) || o.tafeln.has(id)) return []; taf.add(id); o.tafeln.add(id); return brett(A.klon((A.z.x['tafel_' + id] || { e: [] }).e)); } };
    s.w.slice().sort((a, b) => (a.lade ? 1 : 0) - (b.lade ? 1 : 0) || (a.y || 0) - (b.y || 0) || (a.x || 0) - (b.x || 0)).forEach((w) => {
      const d = W[w.typ]; if (!d || !(d.g === 'privat' ? was.has('notizen') && !o.weiter : was.has(d.g))) return;
      // Gewohnheiten und Fokuszeit gibt es nur einmal, auch wenn das Widget auf mehreren Seiten liegt
      if (EINMAL.includes(w.typ)) { if (s.id === 'home' || o.tafeln.has(w.typ)) return; o.tafeln.add(w.typ); }
      let r; try { r = d.f(w, s, oo); } catch (e) { console.error('PDF', w.typ, e); r = null; } if (!r) return;
      if (r.k) K.push(r.k); else if (r.z && r.z.length) W2.push(abschnitt(r.t || w.o.titel || NAME[w.typ] || A.wname(w), r.z, { rechts: r.r }));
    });
    if (K.length) z.push(...kacheln(K.slice(0, 8), s.farbe));
    if (s.fertig && (s.fertig.bleibt || s.fertig.anders)) z.push(...abschnitt('Rückblick', liste([['Was bleibt', s.fertig.bleibt], ['Nächstes Mal anders', s.fertig.anders]].filter((x) => x[1]).map((x) => absatz([klein(x[0] + '\n'), T(x[1])], { zh: 14.2 })))));
    if (was.has('termine')) {
      const mitKurs = was.has('listen') && s.w.some((w) => w.typ === 'kurse'), l = eigene(A.alleTermine()).filter((t) => t.d && (s.status === 'archiv' || (t.de || t.d) >= heute) && !(mitKurs && t.kurs)).sort((a, b) => (a.d + (a.z || '')).localeCompare(b.d + (b.z || ''))), n = o.kurz && l.length > 14 ? 12 : l.length;
      z.push(...abschnitt('Termine', liste(l.slice(0, n).map((t) => termin(t, was))), { rechts: n < l.length ? n + ' von ' + l.length + ', bis ' + tagL(l[l.length - 1].d) : '' }));
    }
    if (was.has('todos') && auf.length) {
      const kb = s.w.find((w) => w.typ === 'kanban' && (!w.o.quelle || w.o.quelle === 'seite')), S = kb ? (kb.o.spalten || []).filter(Boolean) : [];
      z.push(...abschnitt('To-dos', S.length > 1 ? S.flatMap((n, i) => { const l = sortiert(auf.filter((t) => Math.min(S.length - 1, t.sp || 0) === i)); return l.length ? unter(n, String(l.length)).concat(liste(l.map((t) => todo(t, was)))) : []; }) : liste(sortiert(auf).map((t) => todo(t, was))), { rechts: auf.length + ' offen' }));
    }
    W2.forEach((x) => z.push(...x));
    if (was.has('listen') && ber.includes('literatur')) z.push(...literatur(was));
    // In „Alles Wichtige“ stehen nur die, bei denen als Nächstes etwas ansteht
    if (was.has('menschen')) { const a = (o.allein && s.id === 'kont' ? Object.values(A.z.leute) : eigene(A.z.leute)).filter((p) => !p.fa || !p.as).sort((x, y) => x.n.localeCompare(y.n, 'de')), l = o.kurz ? a.filter((p) => p.ns) : a; if (l.length) z.push(...abschnitt('Menschen', menschen(l, was), { rechts: l.length < a.length ? l.length + ' von ' + a.length : '' })); }
    if (was.has('fertig')) { const l = eigene(A.z.todos).filter((t) => t.ok).sort((a, b) => b.ok.localeCompare(a.ok)); if (l.length) z.push(...abschnitt('Geschafft', liste(l.map((t) => todo(t, was))), { rechts: l.length + ' erledigt' })); }
    if (was.has('tafeln')) A.tafeln().filter((t) => A.z.x['tafel_' + t.id].s === s.id && t.e.length).forEach((t) => { const b = oo.tafel(t.id); if (b.length) z.push(...abschnitt('Whiteboard: ' + t.n, b)); });
    return z;
  };
  const vonSeite = (s, was, o) => {
    const z = teile(s, was, o), kinder = A.kinder(s.id).filter((k) => (s.status === 'archiv' ? k.status === 'archiv' : k.status === 'aktiv')).map((k) => [k, teile(k, was, o)]).filter((x) => x[1].length);
    const buch = was.has('wiki') ? wiki(s) : [];
    if (!z.length && !kinder.length && !buch.length) { if (!o.allein) return []; z.push(...absatz(T('Auf dieser Seite steht noch nichts, was in ein PDF passt.', { c: GRAU }), { vor: 18 })); }
    return [{ kopfzeile: { t: s.name, f: s.farbe }, neu: 380 }].concat(kopfVon(s, { vor: 40 }), z, kinder.flatMap((x) => {
      const k = absatz(dick(x[0].name, { g: 16, ls: -0.35 }), { x: 25, zh: 21, vor: 32, kleb: true }); k[0].ops.push({ k: 'p', x: 0, y: 1.5, d: 17, f: x[0].farbe }); k[0].marke = x[0].name; k[0].ebene = 1; k[0].ziel = 's_' + x[0].id;
      const t = x[1].map((q) => (q.marke ? Object.assign({}, q, { marke: null }) : q)); t[0] = Object.assign({}, t[0], { vor: Math.min(t[0].vor || 0, 12) }); return k.concat(t);
    }), buch);
  };

  /* ---------- Auf einen Blick ---------- */

  // Eine Zeile, die nie umbricht: Was nicht passt, endet mit drei Punkten
  const ein = (l, x, b, zh) => { let s = l.s; if (P.weite(s, l) > b) { while (s.length > 1 && P.weite(s.trimEnd() + ' …', l) > b) s = s.slice(0, -1); s = s.trimEnd() + ' …'; } return P.tinte(P.umbruch([Object.assign({}, l, { s: s.replace(/ /g, '\u00a0') })], 9999)[0], x, P.grund(zh || 14.2, l.g)); };

  const blick = (ids, was) => {
    const heute = A.heute(), S = new Set(ids.flatMap((id) => A.familie(id))), T0 = A.offeneTodos().filter((t) => S.has(t.p) || t.p === 'home'), D = A.termine().filter((t) => S.has(t.p) || t.p === 'home'), wichtig = was.has('todos') ? T0.filter((t) => t.st || (t.d && A.diff(t.d) <= 0)) : [], bald = D.filter((t) => A.diff(t.d) <= 28);
    const z = kopfVon({ id: 'blick', name: 'Alles Wichtige', farbe: 'home', frage: 'Stand: ' + A.WTL[A.tag(heute).getDay()] + ', ' + A.datJ(heute) }, {}), min = zahlVon(Object.entries(A.z.x.fokus).filter((e) => e[0] >= heute.slice(0, 8) + '01').flatMap((e) => Object.values(e[1])));
    z.push(...kacheln([was.has('todos') && { w: T0.length, e: T0.length === 1 ? 'offenes To-do' : 'offene To-dos' }, was.has('todos') && { w: wichtig.length, e: 'heute wichtig' }, was.has('termine') && { w: bald.length, e: 'Termine in den nächsten vier Wochen' }, was.has('zahlen') && min ? { w: A.nz(min / 60, 0), e: 'Stunden Fokus im ' + A.MO[+heute.slice(5, 7) - 1] + (A.z.x.bspFokus ? ', Beispiel' : '') } : null].filter(Boolean), 'home'));
    const ohne = new Set(was); ohne.delete('notizen'); z.push(...abschnitt('Heute wichtig', liste(wichtig.map((t) => todo(t, ohne, { projekt: true }))), { marke: false }));
    if (was.has('termine')) z.push(...abschnitt('Die nächsten Termine', liste(D.slice(0, 8).map((t) => { const r = klein(A.dataliste([A.pname(t.p), A.wann(t.d)])), b = P.weite(r.s, r); return [{ h: 14.2, ops: [punkt(3, 7.1, F(A.farbe(t.p)))].concat(ein(dick(tagL(t.d), { g: 9.5 }), 12, 76), ein(klein(uhr(t.z)), 92, 34), ein(T(t.t), 128, BR - 128 - b - 14), ein(r, BR - b, b + 1)) }]; })), { marke: false, rechts: D.length > 8 ? 'von ' + D.length : '' }));
    const zeilen = ids.map(seite).filter((s) => s.id !== 'home' && o2.da.has(s.id)).map((s) => {
      const F1 = new Set(A.familie(s.id)), n = T0.filter((t) => F1.has(t.p)).length, t = D.find((d) => F1.has(d.p));
      return [{ h: 16, ops: [{ k: 'p', x: 0, y: 1, d: 14, f: s.farbe }].concat(ein(dick(s.name, { g: 10.5 }), 23, 128, 16), ein(T(n ? n + ' offen' : 'nichts offen', { g: 9.5, c: n ? TINTE : LEISE }), 158, 74, 16), t ? ein(T(tagL(t.d), { g: 9.5 }), 238, 68, 16).concat(ein(klein(t.t), 310, BR - 310 - 34, 16)) : ein(klein('kein Termin', { c: LEISE }), 238, 90, 16), [{ k: 't', ziel: 's_' + s.id, x: BR - 26, bb: 26, y: P.grund(16, 9.5), s: '', f: 'f', g: 9.5, c: F(s.farbe), ls: 0 }, { k: 'z', ziel: 's_' + s.id, x: 0, y: -4, b: BR, h: 24 }]) }];
    });
    return z.concat(abschnitt('Projekte', liste(zeilen), { marke: false, rechts: 'Seite' }));
  };
  const o2 = { da: new Set() };

  /* ---------- Zusammensetzen ---------- */

  A.PDFWAS = [['todos', 'To-dos', 'list-todo'], ['termine', 'Termine', 'calendar-days'], ['notizen', 'Notizen', 'notebook-pen'], ['listen', 'Listen und Links', 'list-checks'], ['zahlen', 'Zahlen und Geld', 'calculator'], ['menschen', 'Menschen', 'users'], ['tafeln', 'Whiteboards', 'sticky-notes'], ['wiki', 'Nachschlagewerk', 'book-open'], ['fertig', 'Erledigtes', 'check']];
  const FUER = { mich: ['todos', 'termine', 'notizen', 'listen', 'zahlen', 'menschen', 'tafeln'], weiter: ['todos', 'termine', 'notizen', 'listen', 'tafeln'] };
  const fuss = () => 'Alex OS, Stand ' + A.datJ(A.heute()), rein = (n) => n.replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'Alex OS';
  // o: {ids: Seiten, was: Set, weiter, blick} oder {todo: Nummer} oder {notiz: Nummer des Widgets} oder {artikel: Nummer im Nachschlagewerk} oder {blatt: {t, p, eig, notiz}} für einen Termin
  A.pdfBau = async (o) => {
    await A.pdfBereit(); const z = A.z; weiter = !!o.weiter;
    if (o.artikel) { const a = z.x['wiki_' + o.artikel], s = seite(a.s) || seite('home'); await ladeBilder([a.b]); return A.pdfSeiten(kopfVon({ id: 'a', name: a.t || 'Ohne Titel', farbe: s.farbe, frage: a.kurz || s.name }, {}).concat(artikel(a, F(s.farbe), true)), { titel: a.t || 'Artikel', fuss: [s.name, A.wikiStand(a)].filter(Boolean).join(', '), bilder: bilder, kopf: { t: a.t || 'Ohne Titel', f: s.farbe } }); }
    if (o.todo || o.blatt) {
      const t = o.blatt || z.todos[o.todo], f = F(A.farbe(t.p)); await ladeBilder([t.notiz]);
      const k = absatz(dick(t.t, { g: 22, ls: -0.6 }), { zh: 27, kleb: true }), eig = (t.eig || [['Projekt', A.pname(t.p)], ['Tag', t.d ? A.WTL[A.tag(t.d).getDay()] + ', ' + A.datJ(t.d) + (t.z ? ', ' + uhr(t.z) + ' Uhr' : '') : ''], ['Dauer', t.min ? A.dauer(t.min) : ''], ['Wer', t.wer], ['Erledigt', t.ok ? A.datJ(t.ok) : '']]).filter((x) => x[1]);
      const e = eig.flatMap((x, i) => neben([absatz(klein(x[0], { g: 9.5 }), { b: 70, zh: 15.5 }), absatz(T(x[1], { g: 9.5 }), { x: 74, zh: 15.5 })], i ? 0 : 10)); if (eig.length) e[0].ops.push(punkt(BR - 4, 7.7, f));
      return A.pdfSeiten(k.concat(e, [{ h: 8, vor: 8, ops: [linie(0, STRICH)] }], notiz(t.notiz, { vor: 4, farbe: f })), { titel: t.t, fuss: fuss(), bilder: bilder, kopf: { t: t.t, f: A.farbe(t.p) } });
    }
    if (o.notiz) { const g = A.findeW(o.notiz), n = A.notizVon(g.w), t = A.wname(g.w); await ladeBilder([n]); return A.pdfSeiten(kopfVon({ id: 'n', name: t, farbe: g.w.o.farbe || g.s.farbe, frage: g.s.name }, {}).concat(notiz(n, { vor: 18, farbe: F(g.s.farbe) })), { titel: t, fuss: fuss(), bilder: bilder, kopf: { t: t, f: g.s.farbe } }); }
    const S = o.ids.map(seite).filter(Boolean), Fam = new Set(S.flatMap((s) => [s.id].concat(A.kinder(s.id).map((k) => k.id))));
    if (o.was.has('notizen')) await ladeBilder(Object.values(z.todos).concat(Object.values(z.termine), Object.values(z.leute)).filter((x) => Fam.has(x.p)).map((x) => x.notiz).concat([...Fam].flatMap((id) => seite(id).w.filter((w) => w.typ === 'notiz').map(A.notizVon)), o.was.has('wiki') ? S.flatMap((s) => A.wikiAlle(s.id).map((a) => a.b)) : []));
    const oo = { weiter: o.weiter, tafeln: new Set(), allein: S.length === 1 && !o.blick, kurz: o.blick }, l = S.map((s) => [s, vonSeite(s, o.was, oo)]).filter((x) => x[1].length); o2.da = new Set(l.map((x) => x[0].id));
    if (o.was.has('tafeln') && o.blick) { const rest = A.tafeln().filter((t) => !oo.tafeln.has(t.id) && t.e.length && !/^w/.test(t.id)); if (rest.length) l.push([null, [{ kopfzeile: { t: 'Whiteboards', f: 'home' }, neu: 380 }].concat(kopfVon({ id: 'tafeln', name: 'Whiteboards', farbe: 'home' }, { vor: 40 }), rest.flatMap((t) => abschnitt(t.n, brett(A.klon(t.e)))))]); }
    const titel = o.blick ? 'Alex OS, alles Wichtige' : S.map((s) => s.name).join(', '), kopf = o.blick ? [{ kopfzeile: { t: 'Alles Wichtige', f: 'home' } }].concat(blick(o.ids, o.was)) : [];
    if (!kopf.length && l[0]) l[0][1].forEach((q) => { if (q.neu) q.neu = 0; });
    return A.pdfSeiten(kopf.concat(l.flatMap((x) => x[1])), { titel: titel, fuss: fuss(), bilder: bilder });
  };
  A.pdfName = (o) => rein(o.todo ? A.z.todos[o.todo].t : o.blatt ? o.blatt.t : o.artikel ? A.z.x['wiki_' + o.artikel].t || 'Artikel' : o.notiz ? A.wname(A.findeW(o.notiz).w) : o.blick ? 'Alex OS' : o.ids.length < 3 ? o.ids.map((id) => seite(id).name).join(' und ') : 'Alex OS') + ' ' + A.heute() + '.pdf';

  /* ---------- Vorschau: Seiten erst malen, wenn man sie sieht ---------- */

  A.pdfVorschau = (kiste) => {
    let dok = null, breite = 0; const auge = new IntersectionObserver((l) => l.forEach((e) => { if (e.isIntersecting) mal(e.target); }), { root: kiste, rootMargin: '400px' });
    const mal = (f) => { if (f.breit === breite || !dok) return; f.breit = breite; A.pdfMale(dok, f.nr, f.querySelector('canvas'), breite * Math.min(3, Math.max(2, devicePixelRatio || 1))); };
    const mass = () => { const f = kiste.querySelector('figure'); if (!f) return; const b = f.clientWidth; if (b && Math.abs(b - breite) > 1) { breite = b; kiste.querySelectorAll('figure').forEach((x) => { const r = x.getBoundingClientRect(), k = kiste.getBoundingClientRect(); if (r.bottom > k.top - 400 && r.top < k.bottom + 400) mal(x); }); } };
    const groesse = new ResizeObserver(mass); groesse.observe(kiste);
    return { zeig: (d) => { const oben = kiste.scrollTop; dok = d; breite = 0; auge.disconnect(); kiste.replaceChildren(...d.seiten.map((_, i) => { const f = h('figure', h('canvas', { role: 'img', 'aria-label': 'Seite ' + (i + 1) + ' von ' + d.seiten.length })); f.nr = i; return f; })); kiste.scrollTop = oben; mass(); kiste.querySelectorAll('figure').forEach((f) => auge.observe(f)); }, zu: () => { auge.disconnect(); groesse.disconnect(); } };
  };

  /* ---------- Dialog ---------- */

  A.pdfAuf = (vor) => {
    vor = vor || {}; const jetzt = seite(A.u.seite), hier = vor.seite ? seite(vor.seite) : jetzt && jetzt.id !== 'home' ? jetzt : null, einzeln = vor.todo || vor.notiz || vor.artikel || vor.blatt;
    const u = { umfang: vor.umfang || (hier ? 'seite' : 'alles'), wahl: new Set(hier ? [hier.id] : A.tabs().filter((s) => s.id !== 'home').slice(0, 2).map((s) => s.id)), fuer: 'mich', was: new Set(FUER.mich) };
    const links = h('div.pdfl'), kiste = h('div.pdfv', { tabindex: 0, role: 'region', 'aria-label': 'Vorschau' }), info = h('p.x', { role: 'status' }), knopf = h('button.pill.go', { type: 'button', 'data-erst': 1 }, ic('file-down'), 'PDF sichern'); let nr = 0, datei = null, t0 = 0, offen = true;
    const auftrag = () => (einzeln ? { todo: vor.todo, notiz: vor.notiz, artikel: vor.artikel, blatt: vor.blatt } : { ids: u.umfang === 'seite' ? [hier.id] : u.umfang === 'alles' ? ['home'].concat(A.tabs().filter((s) => s.id !== 'home').map((s) => s.id)) : Object.keys(A.z.seiten).filter((id) => u.wahl.has(id)).sort((a, b) => (seite(a).nr || 0) - (seite(b).nr || 0)), blick: u.umfang === 'alles', was: u.was, weiter: u.fuer === 'weiter' });
    const vorschau = A.pdfVorschau(kiste), sag2 = (t) => info.replaceChildren(t, h('span.nurpc', '. Das PDF entsteht auf deinem Gerät.'));
    const bau = async () => {
      const n = nr += 1, a = auftrag(); clearTimeout(t0); datei = null; kiste.setAttribute('aria-busy', 'true'); knopf.disabled = !einzeln && !a.ids.length;
      if (knopf.disabled) { kiste.replaceChildren(h('p.leerw', 'Wähl links mindestens eine Seite aus.')); info.textContent = ''; return; }
      try {
        const dok = await A.pdfBau(a); if (n !== nr || !offen) return; vorschau.zeig(dok); kiste.removeAttribute('aria-busy');
        const s = dok.seiten.length + (dok.seiten.length === 1 ? ' Seite' : ' Seiten'); sag2(s);
        // Die Datei liegt schon bereit, wenn du auf „PDF sichern“ tippst
        t0 = setTimeout(() => { const d = datei = A.pdfDatei(dok); d.then((b) => { if (n === nr && offen) sag2(s + ', ' + (b.size > 1e6 ? A.nz(b.size / 1e6, 1) + ' MB' : Math.round(b.size / 1000) + ' KB')); }, () => {}); }, 250);
        knopf.onclick = async () => { knopf.disabled = true; try { const d = await (datei || A.pdfDatei(dok)); if (await A.sichereAls(A.pdfName(a), d)) b.zu(); } catch (e) { console.error('PDF', e); A.sag('Das PDF ließ sich nicht schreiben.'); } knopf.disabled = false; };
      } catch (e) { console.error('PDF', e); if (n === nr && offen) { kiste.removeAttribute('aria-busy'); kiste.replaceChildren(h('p.leerw', 'Die Vorschau geht gerade nicht. Bist du offline? Lade die Seite einmal neu.')); knopf.disabled = true; } }
    };
    const chip = (an, tu, ...k) => h('button.chip', { type: 'button', 'aria-pressed': String(an), onclick: tu }, ...k);
    const mal = () => {
      const S = A.tabs().filter((s) => s.id !== 'home'), arch = Object.values(A.z.seiten).filter((s) => s.status === 'archiv' && !(s.eltern && (seite(s.eltern) || {}).status === 'archiv'));
      links.replaceChildren(A.feld({ k: 'umfang', l: 'Umfang', t: 'seg', w: [hier && ['seite', hier.name.length > 14 ? 'Diese Seite' : 'Nur ' + hier.name], ['alles', 'Alles Wichtige'], ['wahl', 'Auswählen']].filter(Boolean) }, u.umfang, (v) => { u.umfang = v; mal(); bau(); }),
        u.umfang === 'wahl' ? h('div.chips.umbruch', { role: 'group', 'aria-label': 'Seiten' }, S.concat(arch).map((s) => chip(u.wahl.has(s.id), () => { if (u.wahl.has(s.id)) u.wahl.delete(s.id); else u.wahl.add(s.id); mal(); bau(); }, A.perle(s.farbe), s.name))) : '',
        A.feld({ k: 'fuer', l: 'Für wen', t: 'seg', w: [['mich', 'Für mich'], ['weiter', 'Zum Weitergeben']], i: u.fuer === 'weiter' ? 'Ohne Kontakte, Noten, Geld, Erledigtes und Rückblicke.' : 'Mit allem, was auf den Seiten steht.' }, u.fuer, (v) => { u.fuer = v; u.was = new Set(FUER[v]); mal(); bau(); }),
        h('div.feld.breit', h('label', 'Was hinein soll'), h('div.chips.umbruch', { role: 'group', 'aria-label': 'Was hinein soll' }, A.PDFWAS.filter((x) => x[0] !== 'wiki' || auftrag().ids.some((id) => A.wikiAlle(id).length)).map((x) => chip(u.was.has(x[0]), (e) => { if (u.was.has(x[0])) u.was.delete(x[0]); else u.was.add(x[0]); e.currentTarget.setAttribute('aria-pressed', String(u.was.has(x[0]))); bau(); }, ic(x[2]), x[1])))));
    };
    if (!einzeln) mal();
    const b = A.blatt({ titel: 'Als PDF sichern', klasse: 'gross pdfb' + (einzeln ? ' allein' : ''), inhalt: h('div.pdfi', einzeln ? '' : links, kiste), fuss: [info, h('span.sp'), knopf], beimZu: () => { offen = false; clearTimeout(t0); vorschau.zu(); } });
    bau(); return b;
  };
  A.pdfTodo = (id) => A.pdfAuf({ todo: id });
  A.pdfNotiz = (id) => A.pdfAuf({ notiz: id });
  A.pdfArtikel = (id) => A.pdfAuf({ artikel: id });
  A.pdfBlatt = (o) => A.pdfAuf({ blatt: o });
  A.pdfTeile = { notiz: notiz, abschnitt: abschnitt, liste: liste, tabelle: tabelle, kacheln: kacheln, unter: unter, kasten: kasten, paare: paare, kopfVon: kopfVon, haken: haken, hakenZeile: hakenZeile, breiteE: breiteE, klein: klein, dick: dick, tagL: tagL, F: F, balken: balken, punkt: punkt, linie: linie, fuss: fuss, rein: rein, bilder: () => bilder, ladeBilder: ladeBilder, brett: brett };
})();
