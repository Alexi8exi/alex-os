/* Alex OS: PDF. Setzt Text und Flächen auf A4, malt die Vorschau und schreibt die Datei selbst.
   Eine Seite ist eine Liste von Zeichen in Punkt, gemessen von oben links:
   t Text, r Rechteck, k Kreis, l Linie, w Weg, i Bild, p Perle, u Link nach außen, z Sprung im Dokument. */
'use strict';

(() => {
  const BL = 595.28, HL = 841.89, RAND = { l: 56, r: 56, o: 58, u: 64 }, BR = BL - RAND.l - RAND.r;
  const TINTE = '#11161D', GRAU = '#566170', LEISE = '#7A8594', LINIE = '#E4E8ED', FLAECHE = '#F4F6F8';
  // Farben der Projekte auf Papier, dazu die Verläufe ihrer Perlen: c1, c2, c3 und drei Schimmer
  const FARBE = { home: '#11161D', blau: '#2A5BD7', orange: '#C03E16', violett: '#6845C6', gelb: '#8A5700', pink: '#B02A64', tuerkis: '#0A7067', gruen: '#416B17', petrol: '#0A668C', rot: '#B4232F', indigo: '#3F46C2', oliv: '#5F6413' };
  const VERLAUF = {
    home: ['#FFFFFF', '#CDD5DF', '#7D8998', '#F6CDD3', '#BFD8F4', '#D6EFDD'], blau: ['#EAF1FF', '#86A9F7', '#2A50B8', '#C7B8FF', '#9FD3FF', '#DDF0FF'], orange: ['#FFEFE8', '#F59B7B', '#B23E1B', '#FFC0D2', '#FFD79A', '#FFF0DC'],
    violett: ['#F2EDFF', '#AC92F0', '#5A39AE', '#FFBFE6', '#9FBCFF', '#E3E0FF'], gelb: ['#FFF6E2', '#EFC06A', '#A66E0D', '#FFC2A1', '#FFE9A8', '#FFF7DC'], pink: ['#FFEDF4', '#F08DB6', '#A52B61', '#FFC3B0', '#D9B4FF', '#FFE6EE'],
    tuerkis: ['#E6FAF6', '#68CDC1', '#0C7168', '#A7D9FF', '#BFF2C9', '#E3FFF6'], gruen: ['#F3FBE8', '#ADD27E', '#4F7D1D', '#FFEFA0', '#A7EBCB', '#F2FFE0'], petrol: ['#E7F6FD', '#7AC3E6', '#136B91', '#B9C4FF', '#A6F0E6', '#E3F8FF'],
    rot: ['#FFEDEC', '#F08A86', '#A32630', '#FFC9A8', '#FFB3D1', '#FFE9E4'], indigo: ['#ECEEFF', '#949BF2', '#3A3FA8', '#E0B8FF', '#A8D0FF', '#E4E6FF'], oliv: ['#F8F8E3', '#CBCB76', '#6F7018', '#FFE0A0', '#C4EBB0', '#FCFBDD']
  };
  const rgb = (f) => [1, 3, 5].map((i) => parseInt(f.slice(i, i + 2), 16));
  const misch = (a, b, n) => { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(v * n + y[i] * (1 - n)).toString(16).padStart(2, '0')).join(''); };
  A.PDFFARBE = FARBE; A.VERLAUF = VERLAUF; A.farbMisch = misch;

  /* ---------- Perle auf einer Leinwand, wie in grund.css ---------- */

  A.malePerle = (c, x, y, r, farbe, o) => {
    const V = VERLAUF[farbe] || VERLAUF.home, L = x - r, O = y - r, D = 2 * r, w = (n) => 'rgba(255,255,255,' + n + ')', t = (f, a) => { const k = rgb(f); return 'rgba(' + k.join() + ',' + a + ')'; };
    o = Object.assign({ hx: 0.33, hy: 0.19, schatten: true }, o || {});
    c.save();
    if (o.schatten) { c.save(); c.shadowColor = 'rgba(16,24,40,.34)'; c.shadowBlur = D * 0.16 * (o.s || 1); c.shadowOffsetY = D * 0.07 * (o.s || 1); c.fillStyle = V[2]; c.beginPath(); c.arc(x, y, r * 0.95, 0, 7); c.fill(); c.restore(); }
    c.beginPath(); c.arc(x, y, r, 0, 7); c.clip();
    const kreis = (px, py, weit, stufen) => { const cx = L + px * D, cy = O + py * D, R = Math.max(...[[0, 0], [D, 0], [0, D], [D, D]].map((e) => Math.hypot(px * D - e[0], py * D - e[1]))) * weit, g = c.createRadialGradient(cx, cy, 0, cx, cy, R); stufen.forEach((s) => g.addColorStop(s[0], s[1])); c.fillStyle = g; c.fillRect(L, O, D, D); };
    kreis(o.hx + 0.05, o.hy + 0.12, 1, [[0, V[0]], [0.54, misch(V[1], '#000000', 0.98)], [0.92, misch(V[2], '#000000', 0.88)], [1, misch(V[2], '#000000', 0.66)]]);
    kreis(0.66, 0.14, 0.36, [[0, t(V[5], 0.5)], [1, t(V[5], 0)]]); kreis(0.18, 0.66, 0.42, [[0, t(V[4], 0.5)], [1, t(V[4], 0)]]); kreis(0.8, 0.62, 0.4, [[0, t(V[3], 0.5)], [1, t(V[3], 0)]]);
    kreis(0.8, 0.84, 0.24, [[0, w(0.5)], [1, w(0)]]);
    // Schatten innen, unten rechts am stärksten
    const g = c.createRadialGradient(x - D * 0.036, y - D * 0.057, r * 0.66, x - D * 0.036, y - D * 0.057, r * 1.1); g.addColorStop(0, 'rgba(16,24,40,0)'); g.addColorStop(1, 'rgba(16,24,40,.24)'); c.fillStyle = g; c.fillRect(L, O, D, D);
    c.translate(L + o.hx * D, O + o.hy * D); c.scale(1, 0.667); const q = c.createRadialGradient(0, 0, 0, 0, 0, D * 0.15); q.addColorStop(0, w(0.96)); q.addColorStop(0.38, w(0.72)); q.addColorStop(1, w(0)); c.fillStyle = q; c.fillRect(-D, -D, 2 * D, 2 * D);
    c.restore();
  };

  /* ---------- Schrift: Breiten, Paare und Zeichen, die Geist nicht kennt ---------- */

  const bytes = (t) => Uint8Array.from(atob(t), (z) => z.charCodeAt(0));
  const durch = async (u8, strom) => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(strom)).arrayBuffer());
  let S = null, laedt = null;
  const schriften = () => (laedt = laedt || (async () => {
    await A.ladeTeil('pdfschrift.js');
    const F = {};
    for (const k in A.PDFSCHRIFT) {
      const f = A.PDFSCHRIFT[k], z = [...f.z], paar = new Map();
      for (const a in f.k || {}) { const m = new Map(); f.k[a].forEach((x) => [...x[1]].forEach((b) => m.set(b, x[0]))); paar.set(a, m); }
      F[k] = { k: k, f: f, z: z, nr: new Map(z.map((x, i) => [x, i])), paar: paar, cache: new Map() };
      // Dieselbe Schrift für die Vorschau. Klappt das nicht, nimmt sie die Schrift der Seite.
      try { const face = new FontFace('AOS' + k, (await durch(bytes(f.d), new DecompressionStream('deflate'))).buffer); await face.load(); document.fonts.add(face); } catch (e) { F[k].ohne = 1; }
    }
    S = F;
  })().catch((e) => { laedt = null; throw e; }));
  const SEG = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('de', { granularity: 'grapheme' }) : null;
  const einzeln = (s) => (SEG ? [...SEG.segment(s)].map((x) => x.segment) : [...s]);
  const putz = (s) => String(s == null ? '' : s).normalize('NFC').replace(/\r\n?/g, '\n').replace(/[\u2010\u2011]/g, '-').replace(/\u2015/g, '—').replace(/[\u00a0\u202f\u2009\u2007]/g, '\u00a0').replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u00ad\u2028-\u202e\u2066-\u2069]/g, '');
  const FREMD = '"Noto Sans SC", "PingFang SC", "Microsoft YaHei", system-ui, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
  let mc = null; const fremdBreite = (s) => { mc = mc || document.createElement('canvas').getContext('2d'); mc.font = '100px ' + FREMD; return mc.measureText(s).width * 10; };
  // Zerlegt Text in Stücke aus der Schrift und fremde Zeichen wie Chinesisch oder Emoji. Breiten in Tausendstel.
  const stueck = (s, f) => {
    const F = S[f] || S.r, alt = F.cache.get(s); if (alt) return alt;
    const t = []; let b = 0, l = null, vor = '';
    einzeln(s).forEach((x) => {
      const y = F.nr.has(x) ? x : x === '\u00a0' ? ' ' : x.replace(/[\ufe0e\ufe0f\u200b-\u200d\u2060\ufeff]/g, '');
      if (!y) return;
      if (F.nr.has(y)) {
        const i = F.nr.get(y), k = (vor && F.paar.has(vor) && F.paar.get(vor).get(y)) || 0;
        if (!l) { l = { g: [], k: [], b: 0 }; t.push(l); }
        if (l.g.length) { l.k[l.g.length - 1] = k; l.b += k; b += k; }
        l.g.push(i); l.k.push(0); l.b += F.f.w[i]; b += F.f.w[i]; vor = y; return;
      }
      const w = fremdBreite(x), v = t[t.length - 1];
      if (v && v.x && /[\u2e80-\u9fff]/.test(x) && /[\u2e80-\u9fff]$/.test(v.x)) { v.x += x; v.b += w; } else t.push({ x: x, b: w });
      b += w; l = null; vor = '';
    });
    const e = { b: b, t: t, n: t.reduce((a, q) => a + (q.g ? q.g.length : 1), 0) };
    if (F.cache.size > 6000) F.cache.clear();
    F.cache.set(s, e); return e;
  };
  const weite = (s, l) => { const e = stueck(s, l.f || 'r'); return e.b * l.g / 1000 + (l.ls || 0) * e.n; };

  /* ---------- Zeilen: Läufe umbrechen und aufs Papier legen ---------- */

  // Ein Lauf ist {s, f: r normal, f fett, k kursiv, m Code, g: Größe, c: Farbe, u: Link, hi, du, st, sch}
  const T = (s, e) => Object.assign({ s: String(s == null ? '' : s), f: 'r', g: 10, c: TINTE }, e || {});
  const TEILBAR = /(?<=[\p{L}\d]{2}[-/–])(?=\p{L})|(?<=[/?&=_]\S{0,40})(?=\S{24})|(?<=[\u2e80-\u9fff\uff00-\uffef])(?=[\u2e80-\u9fff])/u;
  const umbruch = (laeufe, b) => {
    const zeilen = [[]], woerter = []; let x = 0, luecke = null, wort = [];
    const schluss = () => { if (wort.length) { woerter.push({ t: wort, b: wort.reduce((a, q) => a + q.b, 0) }); wort = []; } }, neu = () => { zeilen.push([]); x = 0; luecke = null; };
    laeufe.forEach((l) => putz(l.s).split(/(\n|[ \t\u3000]+)/).forEach((p) => {
      if (!p) return;
      if (p === '\n') { schluss(); woerter.push({ nl: 1 }); return; }
      if (/^[ \t\u3000]+$/.test(p)) { schluss(); woerter.push({ leer: { l: l, s: ' ', b: weite(' ', l) } }); return; }
      p.split(TEILBAR).forEach((q, i) => { if (i) schluss(); if (q) wort.push({ l: l, s: q, b: weite(q, l) }); });
    }));
    schluss();
    woerter.forEach((w) => {
      if (w.nl) { neu(); return; }
      if (w.leer) { if (x > 0) luecke = w.leer; return; }
      if (x > 0 && x + (luecke ? luecke.b : 0) + w.b > b + 0.05) neu();
      if (luecke) { zeilen[zeilen.length - 1].push(luecke); x += luecke.b; luecke = null; }
      if (w.b <= b) { zeilen[zeilen.length - 1].push(...w.t); x += w.b; return; }
      // Ein Wort, das breiter ist als die Zeile
      w.t.forEach((q) => { let r = ''; einzeln(q.s).forEach((z) => { if (x + weite(r + z, q.l) > b && (r || x)) { if (r) zeilen[zeilen.length - 1].push({ l: q.l, s: r }); neu(); r = ''; } r += z; }); if (r) { zeilen[zeilen.length - 1].push({ l: q.l, s: r }); x += weite(r, q.l); } });
    });
    while (zeilen.length > 1 && !zeilen[zeilen.length - 1].length) zeilen.pop();
    return zeilen.map((z) => { const t = []; let n = 0; z.forEach((q) => { const v = t[t.length - 1]; if (v && v.l === q.l) v.s += q.s; else t.push({ l: q.l, s: q.s }); }); t.forEach((q) => { q.x = n; q.b = weite(q.s, q.l); n += q.b; }); return { t: t, b: n }; });
  };
  // Zeichen einer Textzeile, y ist die Grundlinie
  const tinte = (zeile, x, y) => zeile.t.flatMap((q) => {
    const l = q.l, a = x + q.x, aus = [];
    if (l.hi) aus.push({ k: 'r', x: a - 1.2, y: y - l.g * 0.86, b: q.b + 2.4, h: l.g * 1.12, r: 2, c: '#FFEFB0' });
    if (l.f === 'm' && !l.block) aus.push({ k: 'r', x: a - 1.6, y: y - l.g * 0.88, b: q.b + 3.2, h: l.g * 1.18, r: 2.4, c: '#EEF1F4' });
    if (q.s.trim()) aus.push({ k: 't', x: a, y: y, s: q.s, f: l.f, g: l.g, c: l.c, ls: l.ls || 0, sch: l.sch });
    if (l.du || l.u) aus.push({ k: 'l', x1: a, y1: y + l.g * 0.16, x2: a + q.b, y2: y + l.g * 0.16, c: l.u ? misch(l.c, '#FFFFFF', 0.45) : l.c, w: 0.55 });
    if (l.st) aus.push({ k: 'l', x1: a, y1: y - l.g * 0.27, x2: a + q.b, y2: y - l.g * 0.27, c: l.c, w: 0.6 });
    if (l.u && A.linkOk(l.u)) aus.push({ k: 'u', x: a, y: y - l.g * 0.85, b: q.b, h: l.g * 1.15, u: l.u });
    return aus;
  });
  const grund = (zh, g) => zh / 2 + g * 0.355; // Grundlinie, damit Großbuchstaben in der Mitte der Zeile stehen
  // Absatz als Zeilen {h, vor, ops, kleb}. kleb hält eine Zeile bei der nächsten.
  const absatz = (laeufe, o) => {
    o = Object.assign({ x: 0, b: BR - (o.x || 0), zh: 14.4, vor: 0 }, o);
    const l = Array.isArray(laeufe) ? laeufe : [laeufe], z = umbruch(l, o.b), g = Math.max(...l.map((q) => q.g), 1);
    return z.map((e, i) => ({ h: o.zh, vor: i ? 0 : o.vor, kleb: (o.kleb && i === z.length - 1) || (z.length > 1 && (i === 0 || i === z.length - 2) && i < z.length - 1), ops: tinte(e, o.x + (o.rechts ? o.b - e.b : o.mitte ? (o.b - e.b) / 2 : 0), grund(o.zh, g)) }));
  };
  // Legt mehrere Spalten nebeneinander, jede ist eine Liste von Zeilen gleicher Höhe
  const neben = (spalten, vor) => { const n = Math.max(...spalten.map((s) => s.length)); return Array.from({ length: n }, (_, i) => { const da = spalten.map((s) => s[i]).filter(Boolean); return { h: Math.max(...da.map((z) => z.h)), vor: i ? 0 : vor || 0, kleb: i < n - 1, ops: da.flatMap((z) => z.ops) }; }); };
  A.Satz = { T: T, absatz: absatz, neben: neben, umbruch: umbruch, weite: (s, l) => weite(s, l), tinte: tinte, grund: grund, BR: BR, BL: BL, HL: HL, RAND: RAND, TINTE: TINTE, GRAU: GRAU, LEISE: LEISE, LINIE: LINIE, FLAECHE: FLAECHE };

  /* ---------- Seiten füllen ---------- */

  const schieb = (o, dx, dy) => {
    const n = Object.assign({}, o);
    if (o.k === 'l') { n.x1 += dx; n.x2 += dx; n.y1 += dy; n.y2 += dy; } else if (o.k === 'w') n.d = o.d.map((s) => [s[0]].concat(s.slice(1).map((v, i) => v + (i % 2 ? dy : dx)))); else { n.x += dx; n.y += dy; }
    return n;
  };
  A.Satz.schieb = schieb;
  // Aus Zeilen werden Seiten. Besondere Zeilen: {seite: Farbe und Name} beginnt eine neue Seite, {marke} setzt ein Lesezeichen.
  A.pdfSeiten = (zeilen, o) => {
    const seiten = [], marken = [], ziele = {}, unten = HL - RAND.u; let s = null, y = 0, kopf = o.kopf || null, oben = true;
    const neu = () => { s = { ops: [], kopf: seiten.length ? kopf : null }; seiten.push(s); y = RAND.o; oben = true; };
    const lege = (z) => { y += oben ? 0 : z.vor || 0; if (z.marke) marken.push({ t: z.marke, e: z.ebene || 0, s: seiten.length - 1, y: y - 10 }); if (z.ziel) ziele[z.ziel] = { s: seiten.length - 1, y: y - 10 }; z.ops.forEach((q) => s.ops.push(schieb(q, RAND.l, y))); y += z.h; oben = false; };
    neu();
    for (let i = 0; i < zeilen.length;) {
      const z = zeilen[i];
      if (z.kopfzeile !== undefined) { kopf = z.kopfzeile; i += 1; if (z.neu && !oben) { const rest = unten - y; if (rest < z.neu) neu(); } if (oben) s.kopf = null; continue; }
      let j = i, hh = 0; for (;;) { const q = zeilen[j]; hh += (j === i && oben ? 0 : q.vor || 0) + q.h; if (!q.kleb || !zeilen[j + 1] || zeilen[j + 1].kopfzeile !== undefined) break; j += 1; }
      if (y + hh > unten && !oben) { neu(); if (z.wieder && !z.istKopf) z.wieder.forEach(lege); }
      if (hh > unten - RAND.o) { if (y + z.h > unten && !oben) neu(); lege(z); i += 1; } else { for (let k = i; k <= j; k += 1) lege(zeilen[k]); i = j + 1; }
    }
    const n = seiten.length;
    seiten.forEach((q, i) => {
      const f = { g: 7.5, c: LEISE };
      if (q.kopf) { q.ops.push({ k: 'p', x: RAND.l, y: 27.5, d: 9, f: q.kopf.f }); q.ops.push(...tinte(umbruch([T(q.kopf.t, { g: 8, c: GRAU })], BR)[0], RAND.l + 14, 35)); }
      q.ops.push({ k: 'l', x1: RAND.l, y1: HL - 43, x2: BL - RAND.r, y2: HL - 43, c: LINIE, w: 0.5 });
      const l = umbruch([T(o.fuss || '', f)], BR)[0], r = umbruch([T(n > 1 ? 'Seite ' + (i + 1) + ' von ' + n : '', f)], BR)[0];
      q.ops.push(...tinte(l, RAND.l, HL - 29), ...tinte(r, BL - RAND.r - r.b, HL - 29));
      q.ops.forEach((e) => { if (e.k === 'z') e.nach = ziele[e.ziel]; if (e.k === 't' && e.ziel) { const m = ziele[e.ziel], t = m ? String(m.s + 1) : ''; e.x += e.bb - weite(t, e); e.s = t; } });
    });
    return { seiten: seiten, marken: marken, titel: o.titel, bilder: o.bilder || new Map() };
  };

  /* ---------- Vorschau auf einer Leinwand ---------- */

  const rund = (c, x, y, b, h, r) => { r = Math.min(r || 0, b / 2, h / 2); c.beginPath(); if (r) c.roundRect(x, y, b, h, r); else c.rect(x, y, b, h); };
  A.pdfMale = (dok, nr, leinwand, breite) => {
    const k = breite / BL, c = leinwand.getContext('2d'); leinwand.width = Math.round(breite); leinwand.height = Math.round(HL * k);
    c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, leinwand.width, leinwand.height); c.scale(k, k); c.lineCap = 'round'; c.lineJoin = 'round'; c.textBaseline = 'alphabetic'; c.textRendering = 'geometricPrecision'; c.fontKerning = 'normal';
    dok.seiten[nr].ops.forEach((o) => {
      c.globalAlpha = o.a == null ? 1 : o.a;
      if (o.k === 't') {
        let x = o.x; c.fillStyle = o.c;
        const fam = S[o.f].ohne ? '500 ' + o.g + 'px Geist, sans-serif' : o.g + 'px AOS' + o.f;
        // Der Schrift der Vorschau fehlen die enger gesetzten Paare, deshalb bekommt jedes Stück genau seine Breite
        stueck(o.s, o.f).t.forEach((q) => { const b = q.b * o.g / 1000 + (o.ls || 0) * (q.g ? q.g.length : 1); if (q.g) { c.font = fam; if ('letterSpacing' in c) c.letterSpacing = (o.ls || 0) + 'px'; const s = q.g.map((i) => S[o.f].z[i]).join(''), m = c.measureText(s).width; c.save(); c.translate(x, o.y); if (o.sch) c.transform(1, 0, -0.2, 1, 0, 0); if (m > 0 && b > 0) c.scale(b / m, 1); c.fillText(s, 0, 0); c.restore(); } else { if ('letterSpacing' in c) c.letterSpacing = '0px'; c.font = (o.f === 'f' ? '600 ' : '') + o.g + 'px ' + FREMD; c.fillText(q.x, x, o.y); } x += b; });
      } else if (o.k === 'r') { rund(c, o.x, o.y, o.b, o.h, o.r); if (o.c) { c.fillStyle = o.c; c.fill(); } if (o.s) { c.strokeStyle = o.s; c.lineWidth = o.w || 0.6; c.stroke(); } }
      else if (o.k === 'k') { c.beginPath(); c.arc(o.x, o.y, o.r, 0, 7); if (o.c) { c.fillStyle = o.c; c.fill(); } if (o.s) { c.strokeStyle = o.s; c.lineWidth = o.w || 0.6; c.stroke(); } }
      else if (o.k === 'l') { c.beginPath(); c.moveTo(o.x1, o.y1); c.lineTo(o.x2, o.y2); c.strokeStyle = o.c; c.lineWidth = o.w; c.stroke(); }
      else if (o.k === 'w') { c.beginPath(); o.d.forEach((s) => { if (s[0] === 'M') c.moveTo(s[1], s[2]); else if (s[0] === 'L') c.lineTo(s[1], s[2]); else if (s[0] === 'C') c.bezierCurveTo(...s.slice(1)); else c.closePath(); }); if (o.c) { c.fillStyle = o.c; c.fill(); } if (o.s) { c.strokeStyle = o.s; c.lineWidth = o.w || 1; c.stroke(); } }
      else if (o.k === 'p') A.malePerle(c, o.x + o.d / 2, o.y + o.d / 2, o.d / 2, o.f, { s: 0.7 });
      else if (o.k === 'i') { const b = dok.bilder.get(o.u); if (b) { c.save(); rund(c, o.x, o.y, o.b, o.h, o.r); c.clip(); c.drawImage(b.el, o.x, o.y, o.b, o.h); c.restore(); } }
    });
    c.globalAlpha = 1;
  };
  A.pdfFormat = [BL, HL];

  /* ---------- Die Datei ---------- */

  const Z = (n) => (Math.round(n * 100) / 100 || 0).toString(), lat = (s) => { const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i += 1) u[i] = s.charCodeAt(i) & 255; return u; };
  const farbe = (f) => rgb(f).map((v) => Z(v / 255)).join(' '), hex4 = (n) => n.toString(16).padStart(4, '0').toUpperCase();
  const satzText = (s) => '<FEFF' + Array.from({ length: s.length }, (_, i) => hex4(s.charCodeAt(i))).join('') + '>'; // Unicode-Text für Titel, Lesezeichen und fremde Zeichen
  const eckig = (x, y, b, h, r) => { r = Math.min(r || 0, b / 2, h / 2); if (!r) return [x, y, b, h].map(Z).join(' ') + ' re'; const k = r * 0.4477, p = (...a) => a.map(Z).join(' '); return p(x + r, y) + ' m ' + p(x + b - r, y) + ' l ' + p(x + b - k, y, x + b, y + k, x + b, y + r) + ' c ' + p(x + b, y + h - r) + ' l ' + p(x + b, y + h - k, x + b - k, y + h, x + b - r, y + h) + ' c ' + p(x + r, y + h) + ' l ' + p(x + k, y + h, x, y + h - k, x, y + h - r) + ' c ' + p(x, y + r) + ' l ' + p(x, y + k, x + k, y, x + r, y) + ' c h'; };
  const adresse = (u) => { try { return new URL(u).href.replace(/[^\x21-\x7e]/g, (z) => encodeURIComponent(z)).replace(/[\\()]/g, (z) => '\\' + z); } catch (e) { return ''; } };
  const leinwand = (b, h, male) => { const el = document.createElement('canvas'); el.width = Math.max(1, Math.round(b)); el.height = Math.max(1, Math.round(h)); male(el.getContext('2d')); return el; };

  A.pdfDatei = async (dok) => {
    await schriften();
    const teile = [], pos = [0]; let len = 0, nr = 0;
    const aus = (x) => { const u = typeof x === 'string' ? lat(x) : x; teile.push(u); len += u.length; }, num = () => { nr += 1; return nr; };
    const eng = async (u8) => { try { return [await durch(u8, new CompressionStream('deflate')), '/Filter/FlateDecode']; } catch (e) { return [u8, '']; } };
    const obj = (n, kopf, strom) => { pos[n] = len; if (strom) { aus(n + ' 0 obj\n<<' + kopf + '/Length ' + strom.length + '>>\nstream\n'); aus(strom); aus('\nendstream\nendobj\n'); } else aus(n + ' 0 obj\n' + kopf + '\nendobj\n'); };
    aus('%PDF-1.7\n'); aus(new Uint8Array([37, 226, 227, 207, 211, 10]));
    const katalog = num(), baum = num(), info = num(), seitenNr = dok.seiten.map(num), schr = {}, bild = new Map(), stufen = new Map();
    const schrift = (f) => (schr[f] = schr[f] || { nr: num(), da: new Map() });
    // Bilder: Perlen und fremde Zeichen mit durchsichtigem Rand, Fotos als JPEG
    const merkeBild = (k, mach) => { if (!bild.has(k)) bild.set(k, { nr: num(), mach: mach }); return bild.get(k); };
    const mitRand = (el) => async (n) => {
      const d = el().getContext('2d'), B = d.canvas.width, H = d.canvas.height, p = d.getImageData(0, 0, B, H).data, f = new Uint8Array(B * H * 3), a = new Uint8Array(B * H);
      for (let i = 0; i < B * H; i += 1) { f[i * 3] = p[i * 4]; f[i * 3 + 1] = p[i * 4 + 1]; f[i * 3 + 2] = p[i * 4 + 2]; a[i] = p[i * 4 + 3]; }
      const m = num(), [fs, ff] = await eng(f), [as, af] = await eng(a), grund2 = '/Type/XObject/Subtype/Image/Width ' + B + '/Height ' + H + '/BitsPerComponent 8';
      obj(n, grund2 + '/ColorSpace/DeviceRGB/SMask ' + m + ' 0 R' + ff, fs); obj(m, grund2 + '/ColorSpace/DeviceGray' + af, as);
    };
    const jpeg = async (el, q) => new Uint8Array(await (await new Promise((ok) => el.toBlob(ok, 'image/jpeg', q))).arrayBuffer());
    const perle = (f, B) => async (n) => {
      const el = leinwand(B, B, (d) => A.malePerle(d, B / 2, B / 2, B / 2.4, f, { s: 0.7 })), p = el.getContext('2d').getImageData(0, 0, B, B).data, a = new Uint8Array(B * B); for (let i = 0; i < B * B; i += 1) a[i] = p[i * 4 + 3];
      const bild2 = await jpeg(leinwand(B, B, (d) => { d.fillStyle = '#101828'; d.fillRect(0, 0, B, B); d.drawImage(el, 0, 0); }), 0.92), m = num(), [as, af] = await eng(a), k = '/Type/XObject/Subtype/Image/Width ' + B + '/Height ' + B + '/BitsPerComponent 8';
      obj(n, k + '/ColorSpace/DeviceRGB/SMask ' + m + ' 0 R/Filter/DCTDecode', bild2); obj(m, k + '/ColorSpace/DeviceGray' + af, as);
    };
    const foto = (b) => async (n) => {
      const max = 1400, k = Math.min(1, max / Math.max(b.b, b.h)), el = leinwand(b.b * k, b.h * k, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, c.canvas.width, c.canvas.height); c.drawImage(b.el, 0, 0, c.canvas.width, c.canvas.height); });
      obj(n, '/Type/XObject/Subtype/Image/Width ' + el.width + '/Height ' + el.height + '/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode', await jpeg(el, 0.86));
    };
    const y = (v) => HL - v;
    const inhalt = [];
    dok.seiten.forEach((s, si) => {
      let c = '1 J 1 j\n', a = 1; const noten = [], F = new Set(), X = new Set(), G = new Set();
      const klar = (v) => { v = v == null ? 1 : v; if (v === a) return; a = v; if (!stufen.has(v)) stufen.set(v, num()); G.add(v); c += '/G' + stufen.get(v) + ' gs '; };
      const setzBild = (e, x, yy, b, h) => { X.add(e.nr); return 'q ' + [b, 0, 0, h, x, yy].map(Z).join(' ') + ' cm /X' + e.nr + ' Do Q '; };
      const malen = (o, weg) => { c += (o.c ? farbe(o.c) + ' rg ' : '') + (o.s ? farbe(o.s) + ' RG ' + Z(o.w || 0.6) + ' w ' : '') + weg + (o.c && o.s ? ' B\n' : o.c ? ' f\n' : ' S\n'); };
      s.ops.forEach((o) => {
        if (o.k === 't') {
          klar(o.a); let x = o.x;
          stueck(o.s, o.f).t.forEach((q) => {
            const b = q.b * o.g / 1000 + (o.ls || 0) * (q.g ? q.g.length : 1);
            if (q.g) {
              const e = schrift(o.f), f = S[o.f].f; F.add(o.f); let h = '', t = '';
              q.g.forEach((i, n) => { e.da.set(f.g[i], [S[o.f].z[i], f.w[i]]); h += hex4(f.g[i]); if (q.k[n]) { t += '<' + h + '>' + Z(-q.k[n]); h = ''; } });
              if (h) t += '<' + h + '>';
              c += 'BT /' + 'F' + o.f + ' ' + Z(o.g) + ' Tf ' + farbe(o.c) + ' rg ' + (o.ls ? Z(o.ls) + ' Tc ' : '') + '1 0 ' + (o.sch ? '0.2' : '0') + ' 1 ' + Z(x) + ' ' + Z(y(o.y)) + ' Tm [' + t + '] TJ' + (o.ls ? ' 0 Tc' : '') + ' ET\n';
            } else {
              // 1 Punkt gleich 4 Bildpunkte, das reicht für den Druck
              const k = Math.max(4, 40 / o.g), e = merkeBild('z' + o.f + Math.round(o.g) + o.c + q.x, mitRand(() => leinwand((b + 2) * k, o.g * 1.5 * k, (d) => { d.scale(k, k); d.font = (o.f === 'f' ? '600 ' : '') + o.g + 'px ' + FREMD; d.fillStyle = o.c; d.fillText(q.x, 1, o.g * 1.1); })));
              c += '/Span<</ActualText ' + satzText(q.x) + '>>BDC ' + setzBild(e, x - 1, y(o.y) - o.g * 0.4, b + 2, o.g * 1.5) + 'EMC\n';
            }
            x += b;
          });
        } else if (o.k === 'r') { klar(o.a); malen(o, eckig(o.x, y(o.y + o.h), o.b, o.h, o.r)); }
        else if (o.k === 'k') { klar(o.a); malen(o, eckig(o.x - o.r, y(o.y + o.r), 2 * o.r, 2 * o.r, o.r)); }
        else if (o.k === 'l') { klar(o.a); c += farbe(o.c) + ' RG ' + Z(o.w) + ' w ' + Z(o.x1) + ' ' + Z(y(o.y1)) + ' m ' + Z(o.x2) + ' ' + Z(y(o.y2)) + ' l S\n'; }
        else if (o.k === 'w') { klar(o.a); malen(o, o.d.map((p) => (p[0] === 'Z' ? 'h' : p.slice(1).map((v, i) => Z(i % 2 ? y(v) : v)).join(' ') + ' ' + p[0].toLowerCase())).join(' ')); }
        else if (o.k === 'p') { klar(1); const e = merkeBild('p' + o.f + (o.d > 24 ? 'g' : ''), perle(o.f, o.d > 24 ? 260 : 120)), m = o.d * 0.1; c += setzBild(e, o.x - m, y(o.y + o.d) - m, o.d + 2 * m, o.d + 2 * m) + '\n'; }
        else if (o.k === 'i') { const b = dok.bilder.get(o.u); if (b) { klar(1); const e = merkeBild('f' + o.u, foto(b)); c += 'q ' + eckig(o.x, y(o.y + o.h), o.b, o.h, o.r) + ' W n ' + setzBild(e, o.x, y(o.y + o.h), o.b, o.h) + 'Q\n'; } }
        else if (o.k === 'u') { const u = adresse(o.u); if (u) noten.push('<</Type/Annot/Subtype/Link/Rect[' + [o.x, y(o.y + o.h), o.x + o.b, y(o.y)].map(Z).join(' ') + ']/Border[0 0 0]/A<</S/URI/URI(' + u + ')>>>>'); }
        else if (o.k === 'z' && o.nach) noten.push('<</Type/Annot/Subtype/Link/Rect[' + [o.x, y(o.y + o.h), o.x + o.b, y(o.y)].map(Z).join(' ') + ']/Border[0 0 0]/Dest[' + seitenNr[o.nach.s] + ' 0 R/XYZ 0 ' + Z(y(o.nach.y)) + ' 0]>>');
      });
      inhalt[si] = { c: c, noten: noten, F: F, X: X, G: G };
    });
    for (let i = 0; i < inhalt.length; i += 1) {
      const s = inhalt[i], n = num(), [st, fi] = await eng(lat(s.c)); obj(n, fi.slice(0), st);
      obj(seitenNr[i], '<</Type/Page/Parent ' + baum + ' 0 R/MediaBox[0 0 ' + BL + ' ' + HL + ']/Contents ' + n + ' 0 R/Resources<</Font<<' + [...s.F].map((f) => '/F' + f + ' ' + schr[f].nr + ' 0 R').join('') + '>>/XObject<<' + [...s.X].map((x) => '/X' + x + ' ' + x + ' 0 R').join('') + '>>/ExtGState<<' + [...s.G].map((g) => '/G' + stufen.get(g) + ' ' + stufen.get(g) + ' 0 R').join('') + '>>>>' + (s.noten.length ? '/Annots[' + s.noten.join('') + ']' : '') + '/Tabs/S>>');
    }
    stufen.forEach((n, v) => obj(n, '<</Type/ExtGState/ca ' + Z(v) + '/CA ' + Z(v) + '>>'));
    for (const [, b] of bild) await b.mach(b.nr);
    for (const k in schr) {
      const e = schr[k], f = S[k].f, cid = num(), be = num(), datei = num(), uni = num(), g = [...e.da.entries()].sort((a, b) => a[0] - b[0]), name = 'AOSABC+' + f.n;
      obj(e.nr, '<</Type/Font/Subtype/Type0/BaseFont/' + name + '/Encoding/Identity-H/DescendantFonts[' + cid + ' 0 R]/ToUnicode ' + uni + ' 0 R>>');
      obj(cid, '<</Type/Font/Subtype/CIDFontType2/BaseFont/' + name + '/CIDSystemInfo<</Registry(Adobe)/Ordering(Identity)/Supplement 0>>/FontDescriptor ' + be + ' 0 R/CIDToGIDMap/Identity/DW 600/W[' + g.map((x) => x[0] + '[' + x[1][1] + ']').join('') + ']>>');
      obj(be, '<</Type/FontDescriptor/FontName/' + name + '/Flags ' + (k === 'k' ? 68 : k === 'm' ? 5 : 4) + '/FontBBox[' + f.x.join(' ') + ']/ItalicAngle ' + (k === 'k' ? -10 : 0) + '/Ascent ' + f.a + '/Descent ' + f.t + '/CapHeight ' + f.c + '/StemV ' + (k === 'f' ? 120 : 80) + '/FontFile2 ' + datei + ' 0 R>>');
      obj(datei, '/Length1 ' + f.l + '/Filter/FlateDecode', bytes(f.d));
      let u = '/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo<</Registry(Adobe)/Ordering(UCS)/Supplement 0>>def\n/CMapName/Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000><FFFF>\nendcodespacerange\n';
      for (let i = 0; i < g.length; i += 100) { const t = g.slice(i, i + 100); u += t.length + ' beginbfchar\n' + t.map((x) => '<' + hex4(x[0]) + '><' + Array.from({ length: x[1][0].length }, (_, n) => hex4(x[1][0].charCodeAt(n))).join('') + '>').join('\n') + '\nendbfchar\n'; }
      const [us, uf] = await eng(lat(u + 'endcmap\nCMapName currentdict /CMap defineresource pop\nend\nend')); obj(uni, uf, us);
    }
    // Lesezeichen: Projekte, darunter ihre Abschnitte
    let wurzel = 0;
    if (dok.marken.length > 1) {
      wurzel = num(); const M = dok.marken.map((m) => Object.assign({ nr: num(), kinder: [] }, m)), oben = []; M.forEach((m) => { const v = oben[oben.length - 1]; if (m.e && v) v.kinder.push(m); else oben.push(m); });
      const reihe = (l, elter) => l.forEach((m, i) => { obj(m.nr, '<</Title ' + satzText(m.t) + '/Parent ' + elter + ' 0 R' + (i ? '/Prev ' + l[i - 1].nr + ' 0 R' : '') + (l[i + 1] ? '/Next ' + l[i + 1].nr + ' 0 R' : '') + (m.kinder.length ? '/First ' + m.kinder[0].nr + ' 0 R/Last ' + m.kinder[m.kinder.length - 1].nr + ' 0 R/Count -' + m.kinder.length : '') + '/Dest[' + seitenNr[m.s] + ' 0 R/XYZ 0 ' + Z(y(m.y)) + ' 0]>>'); reihe(m.kinder, m.nr); });
      reihe(oben, wurzel); obj(wurzel, '<</Type/Outlines/First ' + oben[0].nr + ' 0 R/Last ' + oben[oben.length - 1].nr + ' 0 R/Count ' + oben.length + '>>');
    }
    const d = new Date(), zz = (n) => String(n).padStart(2, '0'), am = 'D:' + d.getFullYear() + zz(d.getMonth() + 1) + zz(d.getDate()) + zz(d.getHours()) + zz(d.getMinutes()) + zz(d.getSeconds());
    obj(baum, '<</Type/Pages/Count ' + seitenNr.length + '/Kids[' + seitenNr.map((n) => n + ' 0 R').join(' ') + ']>>');
    obj(info, '<</Title ' + satzText(dok.titel || 'Alex OS') + '/Creator(Alex OS)/Producer(Alex OS)/CreationDate(' + am + ')>>');
    obj(katalog, '<</Type/Catalog/Pages ' + baum + ' 0 R/Lang(de-DE)/ViewerPreferences<</DisplayDocTitle true>>' + (wurzel ? '/Outlines ' + wurzel + ' 0 R' + (dok.seiten.length > 4 ? '/PageMode/UseOutlines' : '') : '') + '>>');
    const ab = len, id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
    aus('xref\n0 ' + (nr + 1) + '\n0000000000 65535 f \n' + Array.from({ length: nr }, (_, i) => String(pos[i + 1] || 0).padStart(10, '0') + ' 00000 n \n').join(''));
    aus('trailer\n<</Size ' + (nr + 1) + '/Root ' + katalog + ' 0 R/Info ' + info + ' 0 R/ID[<' + id + '><' + id + '>]>>\nstartxref\n' + ab + '\n%%EOF\n');
    return new Blob(teile, { type: 'application/pdf' });
  };
  A.pdfBereit = schriften;

  A.sichereAls = (name, daten) => { A.ladeRunter(name, daten, daten.type); A.sag('„' + name + '“ gesichert'); return true; };
})();
