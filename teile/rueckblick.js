/* Alex OS: Semesterrückblick. Rechnet aus Fokuszeit, To-dos, Gewohnheiten, Kontakten und Archiv eine Folge großer Karten,
   am Ende steht ein Poster als Bild oder PDF. Ohne KI, alles auf dem Gerät. */
'use strict';

(() => {
  const P = A.Satz, T = P.T, absatz = P.absatz, Q = A.pdfTeile, WT = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
  // Die besonderen Perlen aus grund.css, damit auch das Poster sie malen kann
  Object.assign(A.VERLAUF, { mond: ['#F7FAFF', '#C3D3EC', '#6B82AC', '#D9C6FF', '#93C0FF', '#E6F4FF'], jade: ['#F1FBF3', '#98D2AF', '#2C7A53', '#DDF5B9', '#74CFB4', '#E9FFF0'], gold: ['#FFF9E8', '#F0CC7D', '#A5751C', '#FFBE94', '#FFF0B0', '#FFFBE6'], koralle: ['#FFF1EC', '#F5A897', '#AE4640', '#FFBFDF', '#FFD59C', '#FFF0E8'], nacht: ['#DEDBFF', '#7C73DA', '#221F66', '#F28FD2', '#5CB8FF', '#C9BBFF'], opal: ['#FFFFFF', '#E3DDEE', '#8C84B4', '#FF8FB8', '#6FE0DC', '#FFE07A'] });

  /* ---------- Zeiträume: Herbst geht bis Ende Januar, Frühjahr bis Ende August ---------- */

  const herbst = (j) => ({ k: 'h' + j, n: 'Herbst ' + j, von: j + '-09-01', bis: j + 1 + '-01-31' }), fruehjahr = (j) => ({ k: 'f' + j, n: 'Frühjahr ' + j, von: j + '-02-01', bis: j + '-08-31' });
  const semester = (iso) => { const j = +iso.slice(0, 4), m = +iso.slice(5, 7); return m >= 9 ? herbst(j) : m === 1 ? herbst(j - 1) : fruehjahr(j); }, davor = (R) => semester(A.plus(R.von, -1));
  A.zeitraeume = () => {
    const h0 = A.heute(), j = h0.slice(0, 4), S = semester(h0), l = [S], v = davor(S); if (A.rueckDaten(v, A.z).karten) l.push(v);
    return l.concat({ k: 'j' + j, n: 'Das Jahr ' + j, von: j + '-01-01', bis: j + '-12-31' }, { k: 'alles', n: 'Alles bisher', von: '2000-01-01', bis: '2099-12-31' });
  };

  /* ---------- Rechnen ---------- */

  const dreh = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]);
  // Längste Strecke im Zeitraum, ein einzelner fehlender Tag darf dazwischenliegen
  const strecke = (tage, von, bis) => { const l = Object.keys(tage).filter((d) => tage[d] && d >= von && d <= bis).sort(); let gut = 0, n = 0, joker = 1, v = null; l.forEach((d) => { const s = v ? A.diff(d, v) : 1; if (s === 1) n += 1; else if (s === 2 && joker) { n += 1; joker = 0; } else { n = 1; joker = 1; } gut = Math.max(gut, n); v = d; }); return { lang: gut, mal: l.length }; };
  const typVon = (D) => {
    if (D.tage < 10) return null;
    const l = Object.keys(D.tag).sort(), alle = A.diff(l[l.length - 1], l[0]) + 1, m = l.map((d) => D.tag[d].m).sort((a, b) => b - a); let s = 0, n = 0; while (s < D.min / 2) { s += m[n]; n += 1; }
    const oben = D.proj[0].min / D.min, zugleich = l.reduce((a, d) => a + D.tag[d].n, 0) / l.length;
    return [
      { n: 'Marathon', stil: 'jade', p: l.length / alle / 0.62, t: 'An ' + l.length + ' von ' + alle + ' Tagen warst du im Fokus. Du kommst über die Strecke ans Ziel.' },
      { n: 'Sprint', stil: 'koralle', p: 0.3 / (n / l.length), t: 'Die Hälfte deiner Fokuszeit steckt in nur ' + n + ' Tagen. Wenn es zählt, gibst du Gas.' },
      { n: 'Jonglage', stil: 'opal', p: zugleich / 2.6, t: 'An einem normalen Fokustag hattest du ' + A.nz(zugleich, 1) + ' Projekte zugleich in der Luft.' },
      { n: 'Tiefgang', stil: 'nacht', p: oben / 0.42, t: Math.round(oben * 100) + ' % deiner Fokuszeit gingen in ' + D.proj[0].n + '. Du bleibst an einer Sache dran.' }
    ].sort((a, b) => b.p - a.p)[0];
  };
  A.rueckDaten = (R, z, bsp) => {
    const bis = !bsp && R.bis > A.heute() ? A.heute() : R.bis, drin = (d) => !!d && d.slice(0, 10) >= R.von && d.slice(0, 10) <= bis, summe = (o, k, n) => { o[k] = (o[k] || 0) + n; };
    const ober = (p) => { let s = z.seiten[p], n = 0; while (s && s.eltern && z.seiten[s.eltern] && n < 9) { p = s.eltern; s = z.seiten[p]; n += 1; } return p; }, wer = (p) => { const s = z.seiten[p]; return s ? { p: p, n: s.id === 'home' ? 'Ohne Projekt' : s.name, f: s.farbe } : { p: p, n: 'Ohne Projekt', f: 'home' }; }, wtag = (d) => (A.tag(d).getDay() + 6) % 7;
    const D = { R: R, bis: bis, bsp: !!bsp, laeuft: R.bis > bis, min: 0, tag: {}, wt: [0, 0, 0, 0, 0, 0, 0] }, F = {}, WP = WT.map(() => ({})), fokus = z.x.bspFokus && !bsp ? {} : z.x.fokus;
    for (const d in fokus) if (drin(d)) { const da = new Set(); let m = 0; for (const p in fokus[d]) { const n = +fokus[d][p] || 0, q = ober(p); if (!n) continue; summe(F, q, n); summe(WP[wtag(d)], q, n); da.add(q); m += n; } if (m) { D.tag[d] = { m: m, n: da.size }; D.wt[wtag(d)] += m; D.min += m; } }
    const tage = Object.keys(D.tag).sort(); D.tage = tage.length; D.perlen = Math.floor(D.min / 25); D.proj = dreh(F).map((x) => Object.assign(wer(x[0]), { min: x[1] }));
    if (D.tage) { const n = [0, 0, 0, 0, 0, 0, 0]; for (let d = tage[0]; d <= bis; d = A.plus(d, 1)) n[wtag(d)] += 1; D.wm = D.wt.map((m, i) => (n[i] ? m / n[i] : 0)); D.best = D.wm.indexOf(Math.max(...D.wm)); const x = dreh(WP[D.best])[0]; D.bestP = x ? wer(x[0]) : null; }
    const t = Object.values(z.todos).filter((x) => x.ok && drin(x.ok)).sort((a, b) => a.ok.localeCompare(b.ok)), jeTag = {}, jeP = {}; t.forEach((x) => { summe(jeTag, x.ok.slice(0, 10), 1); summe(jeP, ober(x.p || 'home'), 1); });
    D.todos = t.map((x) => wer(ober(x.p || 'home')).f); D.tTag = dreh(jeTag)[0] || null; D.tProj = dreh(jeP).map((x) => Object.assign(wer(x[0]), { z: x[1] })); D.tVorn = D.tProj.find((x) => x.n !== 'Ohne Projekt') || null;
    D.gew = z.x.bspFokus && !bsp ? [] : Object.values(z.x.gewohnheiten).map((g) => Object.assign({ n: g.n, f: g.farbe }, strecke(g.tage, R.von, bis))).filter((g) => g.mal).sort((a, b) => b.lang - a.lang || b.mal - a.mal);
    D.leute = Object.values(z.leute).filter((l) => (bsp || !l.bsp) && drin(l.zuletzt)).map((l) => Object.assign({ name: l.n }, wer(ober(l.p || 'home')))); const jeL = {}; D.leute.forEach((l) => summe(jeL, l.p, 1)); const o = dreh(jeL)[0]; D.leuteP = o && o[1] > 1 ? wer(o[0]) : null;
    D.zu = Object.values(z.seiten).filter((s) => s.status === 'archiv' && s.fertig && drin(s.fertig.am)).sort((a, b) => a.fertig.am.localeCompare(b.fertig.am)).map((s) => ({ n: s.name, f: s.farbe, am: s.fertig.am, bleibt: s.fertig.bleibt || '' }));
    D.typ = typVon(D); D.karten = [D.min >= 60, D.proj.length > 1 && D.min >= 120, D.tage >= 5, D.todos.length >= 3, D.gew[0] && D.gew[0].lang >= 3, D.leute.length >= 2, D.zu.length, D.typ].filter(Boolean).length; return D;
  };

  // Erfundenes Semester, damit man sieht, wie es aussieht. Steht überall als Beispiel dran.
  const beispiel = (R) => {
    let s = 20261; const zuf = () => { s = s * 48271 % 2147483647; return s / 2147483647; }, W = [0.8, 1.6, 1.1, 1, 0.7, 0.35, 0.3]; // Montag bis Sonntag
    const S = A.tabs().filter((x) => x.id !== 'home' && x.id !== 'kont').slice(0, 7), L = S.map((x, i) => [x.id, [34, 22, 17, 10, 9, 5, 3][i]]), LT = S.map((x, i) => [x.id, [12, 16, 24, 34, 8, 6, 5][i]]), aus = (l) => { let r = zuf() * l.reduce((a, x) => a + x[1], 0); for (const x of l) { r -= x[1]; if (r < 0) return x[0]; } return 'home'; }, farbe = (i) => (S[i % Math.max(1, S.length)] || { farbe: 'blau' }).farbe, p = (i) => (L[i % Math.max(1, L.length)] || ['home'])[0];
    const z = { seiten: {}, todos: {}, leute: {}, x: { fokus: {}, gewohnheiten: {} } }; Object.values(A.z.seiten).filter((x) => x.status !== 'archiv').forEach((x) => { z.seiten[x.id] = { id: x.id, name: x.name, farbe: x.farbe, eltern: x.eltern, status: 'aktiv' }; });
    let nr = 0; const todo = (d) => { nr += 1; z.todos['b' + nr] = { ok: d, p: aus(LT) }; }, N = [{}, {}, {}];
    for (let d = R.von, i = 0; d <= R.bis; d = A.plus(d, 1), i += 1) {
      const w = (A.tag(d).getDay() + 6) % 7, k = W[w]; if (zuf() < 0.42 + 0.34 * k) { const f = {}; for (let n = 1 + Math.round(k * 3.4 * zuf()); n > 0; n -= 1) { const q = w === 1 && zuf() < 0.4 ? p(0) : aus(L); f[q] = (f[q] || 0) + 25; } z.x.fokus[d] = f; }
      for (let n = Math.floor(zuf() * 1.9 * (0.5 + k)); n > 0; n -= 1) todo(d); if (i === 43) for (let n = 0; n < 7; n += 1) todo(d);
      if ((i > 62 && i < 87) || zuf() < 0.5) N[0][d] = 1; if (zuf() < 0.36) N[1][d] = 1; if (zuf() < 0.12) N[2][d] = 1;
    }
    ['Vokabeln', 'Sport', 'Lesen'].forEach((n, i) => { z.x.gewohnheiten['b' + i] = { n: n, farbe: farbe(i + 1), tage: N[i] }; });
    ['Mira Voss', 'Jon Harms', 'Paul Ebert', 'Sara Kim', 'Tom Reis', 'Eva Lund', 'Nils Ott', 'Ana Cruz', 'Ben Falk', 'Ida Roth', 'Max Blum', 'Zoe Hart', 'Ole Winter', 'Rosa Diaz', 'Kai Busch'].forEach((n, i) => { z.leute['b' + i] = { n: n, p: p((i * 3) % 7 < 4 ? 1 : i), zuletzt: A.plus(R.von, 10 + i * 9) }; });
    [['Der schwerste Kurs', 0, 74, 'Bestanden, und die Angst davor ist weg.'], ['Die Konferenz', 1, 96, 'Acht Zusagen, zwei auf der Warteliste.'], ['Der Umzug', 2, 118, 'Zehn Minuten zu Fuß bis zum Campus.']].forEach((x, i) => { z.seiten['b' + i] = { id: 'b' + i, name: x[0], farbe: farbe(x[1]), status: 'archiv', fertig: { am: A.plus(R.von, x[2]), bleibt: x[3] } }; });
    return z;
  };

  /* ---------- Zahlen für Poster und PDF ---------- */

  const std = (m) => A.nz(m / 60, 0), tagM = (iso) => A.tag(iso).getDate() + '. ' + A.MO[A.tag(iso).getMonth()], spanne = (D) => (D.R.k === 'alles' ? 'Alles bis ' + tagM(D.bis) : tagM(D.R.von) + ' bis ' + tagM(D.R.bis)) + (D.laeuft && D.R.k !== 'alles' ? ', Stand ' + tagM(D.bis) : '');
  const zahlen = (D) => [D.min >= 60 && { w: std(D.min), e: 'Stunden im Fokus' }, D.todos.length && { w: A.nz(D.todos.length, 0), e: D.todos.length === 1 ? 'To-do erledigt' : 'To-dos erledigt' }, D.gew[0] && D.gew[0].lang > 1 && { w: D.gew[0].lang, e: 'Tage am Stück ' + D.gew[0].n }, D.leute.length && { w: D.leute.length, e: D.leute.length === 1 ? 'Mensch gesprochen' : 'Menschen gesprochen' }, D.zu.length && { w: D.zu.length, e: D.zu.length === 1 ? 'Kapitel abgeschlossen' : 'Kapitel abgeschlossen' }, D.tage >= 5 && { w: WT[D.best], e: 'war dein stärkster Tag' }].filter(Boolean);

  // Poster im Hochformat, 1080 mal 1920. Namen von Menschen stehen nicht darauf.
  A.rueckPoster = async (D) => {
    await A.pdfBereit(); const c0 = h('canvas', { width: 1080, height: 1920 }), c = c0.getContext('2d'), rgba = (f, a) => 'rgba(' + [1, 3, 5].map((i) => parseInt(f.slice(i, i + 2), 16)).join() + ',' + a + ')';
    const text = (s, x, y, g, o) => { o = o || {}; let q = g; c.fillStyle = o.c || '#11161D'; c.textAlign = o.a || 'left'; const setz = () => { c.font = q + 'px ' + (o.f || 'AOSr') + ', "Noto Sans SC", sans-serif'; try { c.letterSpacing = (q * (o.ls || 0)).toFixed(1) + 'px'; } catch (e) { /* alter Browser */ } }; setz(); while (o.b && q > 18 && c.measureText(s).width > o.b) { q -= 2; setz(); } c.fillText(s, x, y); return c.measureText(s).width; };
    const fleck = (x, y, r, f, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(f, a)); g.addColorStop(1, rgba(f, 0)); c.fillStyle = g; c.fillRect(0, 0, 1080, 1920); }, kasten = (x, y, b, hh, r) => { c.beginPath(); c.roundRect(x, y, b, hh, r); };
    const V = (i) => (A.VERLAUF[(D.proj[i] || D.proj[0] || { f: 'home' }).f] || A.VERLAUF.home), g0 = c.createLinearGradient(0, 0, 0, 1920); g0.addColorStop(0, '#F3F6FA'); g0.addColorStop(1, '#D9DFE8'); c.fillStyle = g0; c.fillRect(0, 0, 1080, 1920);
    fleck(40, 260, 900, V(0)[1], 0.75); fleck(1120, 760, 820, V(1)[1], 0.7); fleck(120, 1500, 860, V(2)[1], 0.6); fleck(1060, 1900, 640, V(0)[4], 0.6);
    // Glasscheibe
    c.save(); c.shadowColor = 'rgba(24,34,54,.22)'; c.shadowBlur = 90; c.shadowOffsetY = 40; kasten(56, 56, 968, 1808, 84); c.fillStyle = 'rgba(255,255,255,.52)'; c.fill(); c.restore(); kasten(56, 56, 968, 1808, 84); const rand = c.createLinearGradient(56, 56, 1024, 1864); rand.addColorStop(0, '#fff'); rand.addColorStop(0.5, 'rgba(255,255,255,.35)'); rand.addColorStop(1, '#fff'); c.strokeStyle = rand; c.lineWidth = 4; c.stroke();
    A.malePerle(c, 146, 156, 26, 'home', { s: 0.6 }); text('Alex OS', 190, 169, 36, { f: 'AOSf', ls: -0.02 }); if (D.bsp) { c.font = '30px AOSf'; kasten(792, 126, 162, 60, 30); c.fillStyle = '#11161D'; c.fill(); text('Beispiel', 873, 166, 30, { f: 'AOSf', c: '#fff', a: 'center', ls: -0.01 }); }
    text(D.R.n, 116, 330, 128, { f: 'AOSf', ls: -0.05, b: 850 }); text(spanne(D), 122, 392, 36, { c: '#3E4754', ls: -0.01, b: 840 });
    // Perlenhaufen, die Fläche entspricht der Zeit
    const l = (D.proj.length ? D.proj.slice(0, 6) : [{ f: D.typ ? D.typ.stil : 'home', min: 1 }]).map((x, i) => ({ f: x.f, r: Math.max(34, 205 * Math.sqrt(x.min / (D.proj.length ? D.proj[0].min : 1))), x: Math.cos(i * 2.4) * i * 60, y: Math.sin(i * 2.4) * i * 60 }));
    for (let k = 0; k < 900; k += 1) { l.forEach((b) => { b.x *= 0.985; b.y *= 0.972; }); for (let i = 0; i < l.length; i += 1) for (let j = i + 1; j < l.length; j += 1) { const a = l[i], b = l[j], dx = b.x - a.x || 0.1, dy = b.y - a.y, d = Math.hypot(dx, dy), s = a.r + b.r + 16; if (d < s) { const q = (s - d) / d / 2; a.x -= dx * q; a.y -= dy * q; b.x += dx * q; b.y += dy * q; } } }
    const x0 = Math.min(...l.map((b) => b.x - b.r)), x1 = Math.max(...l.map((b) => b.x + b.r)), y0 = Math.min(...l.map((b) => b.y - b.r)), y1 = Math.max(...l.map((b) => b.y + b.r)), m = Math.min(1.1, 820 / (x1 - x0), 470 / (y1 - y0)); l.forEach((b) => A.malePerle(c, 540 + (b.x - (x0 + x1) / 2) * m, 676 + (b.y - (y0 + y1) / 2) * m, b.r * m, b.f, { s: 0.8 }));
    let y = 998; D.proj.slice(0, 3).forEach((x, i) => { A.malePerle(c, 134, y - 13, 15, x.f, { schatten: false }); text(x.n, 170, y, 42, { f: i ? 'AOSr' : 'AOSf', ls: -0.025, b: 560 }); text(std(x.min) + ' Std.', 962, y, 42, { a: 'right', c: '#3E4754', ls: -0.02 }); y += 62; });
    const Z = zahlen(D).slice(0, 6), oben = y - 14, hoch = 146; Z.forEach((k, i) => { const x = 117 + (i % 2) * 430, yy = oben + Math.floor(i / 2) * (hoch + 14), b = i === Z.length - 1 && Z.length % 2 ? 846 : 416; kasten(x, yy, b, hoch, 34); c.fillStyle = 'rgba(255,255,255,.6)'; c.fill(); text(String(k.w), x + 30, yy + 80, 70, { f: 'AOSf', ls: -0.045, b: b - 60 }); text(k.e, x + 32, yy + 121, 29, { c: '#3E4754', ls: -0.01, b: b - 60 }); });
    if (D.typ) { A.malePerle(c, 176, 1752, 58, D.typ.stil, { s: 0.7 }); text('Arbeitstyp', 264, 1727, 30, { c: '#3E4754', ls: -0.01 }); text(D.typ.n, 261, 1791, 68, { f: 'AOSf', ls: -0.04, b: 640 }); }
    return c0;
  };
  A.rueckPdf = async (D) => {
    await A.pdfBereit(); const z = [], ab = (t, l, o) => z.push(...Q.abschnitt(t, l, o)), zeile = (a, x, n, f, r) => { const q = absatz(a, { x: x, b: 170 - x, zh: 14 }); q[0].ops.push(...Q.balken(180, 5, P.BR - 180 - 74, n, Q.F(f)), ...absatz(T(r, { g: 9.5 }), { x: P.BR - 66, b: 66, zh: 14, rechts: true })[0].ops); return q; };
    z.push(...Q.kopfVon({ id: 'rueck', name: D.R.n, farbe: 'home', frage: 'Rückblick, ' + spanne(D) + (D.bsp ? '. Beispiel mit erfundenen Zahlen.' : '') }, {}), ...Q.kacheln(zahlen(D), 'home'));
    if (D.typ) ab('Arbeitstyp ' + D.typ.n, absatz(T(D.typ.t), { zh: 15, vor: 7 }));
    if (D.proj.length) ab('Wohin die Zeit ging', Q.liste(D.proj.slice(0, 10).map((x) => { const q = zeile(Q.dick(x.n, { g: 9.5 }), 14, x.min / D.proj[0].min, x.f, x.min < 60 ? A.dauer(x.min) : std(x.min) + ' Std.'); q[0].ops.push(Q.punkt(3, 7, Q.F(x.f))); return q; })), { rechts: 'zusammen ' + std(D.min) + ' Stunden, ' + D.perlen + ' Perlen' });
    if (D.tage >= 5) ab('Fokus nach Wochentag', Q.liste(WT.map((t, i) => zeile((i === D.best ? Q.dick : T)(t, { g: 9.5 }), 0, D.wm[i] / D.wm[D.best], i === D.best && D.bestP ? D.bestP.f : 'home', A.dauer(Math.round(D.wm[i] / 5) * 5) || '0'))), { rechts: 'im Schnitt je Tag' });
    if (D.gew.length) ab('Gewohnheiten', Q.tabelle([{ n: 'Gewohnheit', weit: 1 }, { n: 'So oft', r: 1 }, { n: 'Längste Strecke', r: 1 }], D.gew.map((g) => [g.n, g.mal + ' Mal', A.tageT(g.lang)])));
    if (D.zu.length) ab('Abgeschlossen', Q.liste(D.zu.map((s) => absatz([Q.dick(s.n, { g: 9.5 }), Q.klein(' \u00a0' + A.datJ(s.am))].concat(s.bleibt ? [T('\n' + s.bleibt, { g: 9.5 })] : []), { zh: 14 }))));
    if (D.leute.length > 1) ab('Menschen', absatz(T(D.leute.length + ' Gespräche mit ' + D.leute.length + ' Menschen' + (D.leuteP ? ', die meisten aus ' + D.leuteP.n : '') + '.', { g: 9.5 }), { zh: 14, vor: 7 }));
    return A.pdfSeiten(z, { titel: 'Rückblick ' + D.R.n, fuss: Q.fuss(), bilder: Q.bilder(), kopf: { t: 'Rückblick ' + D.R.n, f: 'home' } });
  };

  /* ---------- Die Karten ---------- */

  const zaehl = (n) => { const e = h('b.rzahl', { 'aria-hidden': 'true' }, A.nz(n, 0)); if (A.ruhig() || n < 4) return e; e.textContent = '0'; const t0 = performance.now(), bild = (t) => { const x = Math.min(1, Math.max(0, t - t0) / 1200); e.textContent = A.nz(Math.round(n * (1 - Math.pow(1 - x, 4))), 0); if (x < 1) requestAnimationFrame(bild); }; requestAnimationFrame(bild); return e; };
  const kopfZ = (n, was) => h('h2.rgr', { 'aria-label': A.nz(n, 0) + ' ' + was }, zaehl(n), h('span.rh', { 'aria-hidden': 'true' }, was)), satz = (t) => h('p.rs', t);
  const buch = (n) => { const w = String(n || '').trim().split(/\s+/); return ((w[0] || '')[0] || '?').toUpperCase() + (w.length > 1 ? w[w.length - 1][0].toUpperCase() : ''); };
  const karten = (D, los) => {
    const l = [], neu = (klasse, farbe, mach, stil) => l.push({ k: klasse, f: farbe, s: stil, mach: mach });
    if (D.min >= 60) neu('fokus', 'home', () => {
      const krug = h('div.krug', { role: 'img', 'aria-label': 'Glas mit Perlen: ' + D.proj.map((x) => x.n + ' ' + std(x.min) + ' Stunden').join(', ') }); A.glasStart(krug, 'rueck', D.proj.filter((x) => x.min >= 25).slice(0, 12).map((x) => ({ p: x.p, n: Math.floor(x.min / 25) })), 'regen');
      const v = D.bsp || D.R.k[0] === 'j' || D.R.k === 'alles' ? null : A.rueckDaten(davor(D.R), A.z), mehr = v && v.min >= 60 ? Math.round((D.min - v.min) / 60) : 0;
      return [kopfZ(Math.round(D.min / 60), 'Stunden im Fokus'), krug, satz('Das sind ' + A.nz(D.perlen, 0) + ' Perlen an ' + D.tage + ' Tagen.' + (mehr ? ' ' + Math.abs(mehr) + ' Stunden ' + (mehr > 0 ? 'mehr' : 'weniger') + ' als im ' + v.R.n + '.' : ''))];
    });
    if (D.proj.length > 1 && D.min >= 120) neu('proj', D.proj[0].f, () => [h('h2.rh', 'Am meisten bekam ' + D.proj[0].n), h('div.rproj', D.proj.slice(0, 5).map((x, i) => h('div', { style: { '--n': Math.sqrt(x.min / D.proj[0].min).toFixed(3), '--i': i } }, A.perle(x.f), h('b', x.n), h('span', std(x.min) + ' Std.')))), satz(Math.round(D.proj[0].min / D.min * 100) + ' % deiner Fokuszeit, gefolgt von ' + D.proj[1].n + ' mit ' + Math.round(D.proj[1].min / D.min * 100) + ' %.')]);
    if (D.tage >= 5) neu('wt', (D.bestP || { f: 'home' }).f, () => [h('h2.rh', 'Dein stärkster Tag war der ' + WT[D.best]), h('div.rwt', { role: 'img', 'aria-label': WT.map((t, i) => t + ' ' + (A.dauer(Math.round(D.wm[i])) || 'nichts')).join(', ') }, WT.map((t, i) => h('div' + (i === D.best ? '.an.p-' + (D.bestP || { f: 'home' }).f : ''), { style: { '--n': (D.wm[i] / D.wm[D.best]).toFixed(3), '--i': i } }, h('i'), h('span', t.slice(0, 2))))), satz('Im Schnitt ' + A.dauer(Math.round(D.wm[D.best] / 5) * 5) + ' im Fokus' + (D.bestP ? ', am häufigsten für ' + D.bestP.n : '') + '.')]);
    if (D.todos.length >= 3) neu('todos', (D.tVorn || D.tProj[0]).f, () => [kopfZ(D.todos.length, 'To-dos erledigt'), h('div.rfeld', { 'aria-hidden': 'true' }, D.todos.slice(-260).map((f, i) => h('span.perle.l-' + f, { style: { '--i': i } }))), satz((!D.tVorn ? '' : D.tVorn === D.tProj[0] ? 'Die meisten für ' + D.tVorn.n + '.' : 'Unter den Projekten liegt ' + D.tVorn.n + ' vorn.') + (D.tTag[1] > 2 ? ' Dein Rekord: ' + D.tTag[1] + ' an einem Tag, am ' + tagM(D.tTag[0]) + '.' : ''))]);
    if (D.gew[0] && D.gew[0].lang >= 3) neu('gew', D.gew[0].f, () => { const g = D.gew[0], r = D.gew.slice(1, 4); return [kopfZ(g.lang, 'Tage am Stück ' + g.n), h('div.rkette', { 'aria-hidden': 'true' }, Array.from({ length: Math.min(90, g.lang) }, (_, i) => h('span.perle.l-' + g.f, { style: { '--i': i } }))), satz('Insgesamt ' + g.mal + ' Mal.' + (r.length ? ' Dazu ' + r.map((x) => x.n + ' ' + x.mal + ' Mal').join(', ') + '.' : ''))]; });
    if (D.leute.length >= 2) neu('leute', (D.leuteP || D.leute[0]).f, () => [kopfZ(D.leute.length, 'Menschen gesprochen'), h('div.rleute', { 'aria-hidden': 'true' }, D.leute.slice(0, 24).map((x, i) => h('span.p-' + x.f, { title: x.name, style: { '--i': i } }, buch(x.name)))), satz(D.leuteP ? 'Die meisten kennst du über ' + D.leuteP.n + '.' : 'Aus ganz verschiedenen Ecken.')]);
    if (D.zu.length) neu('zu', D.zu[D.zu.length - 1].f, () => [h('h2.rh', D.zu.length === 1 ? 'Ein Kapitel ist zu' : D.zu.length + ' Kapitel sind zu'), h('div.rbrett', D.zu.slice(-4).map((s, i) => h('div', { style: { '--i': i } }, A.perle(s.f), h('b', s.n), h('span', s.bleibt || A.datJ(s.am)))))]);
    if (D.typ) neu('typ', 'home', () => [h('p.rs', 'Dein Arbeitstyp'), h('span.perle.l-home.f-' + D.typ.stil, { 'aria-hidden': 'true' }), h('h2.rh.xl', D.typ.n), satz(D.typ.t)], 'f-' + D.typ.stil);
    neu('ende', 'home', () => {
      const bild = h('div.rposter', { 'aria-busy': 'true' }), png = h('button.pill.go', { type: 'button', disabled: true }, ic('image'), 'Als Bild sichern'), pdf = h('button.pill', { type: 'button' }, ic('file-down'), 'Als PDF'), name = 'Rückblick ' + D.R.n + (D.bsp ? ' (Beispiel)' : '');
      A.rueckPoster(D).then((c) => { c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Poster: ' + zahlen(D).map((k) => k.w + ' ' + k.e).join(', ')); bild.removeAttribute('aria-busy'); bild.replaceChildren(c); png.disabled = false; png.onclick = () => c.toBlob(async (b) => { if (b) { png.disabled = true; await A.sichereAls(name + '.png', b); png.disabled = false; } }, 'image/png'); }).catch((e) => { console.error('Poster', e); bild.replaceChildren(h('p.s', 'Das Poster geht gerade nicht. Lade die Seite einmal neu.')); });
      pdf.onclick = async () => { pdf.disabled = true; try { await A.sichereAls(name + '.pdf', await A.pdfDatei(await A.rueckPdf(D))); } catch (e) { console.error('Rückblick', e); A.sag('Das PDF geht gerade nicht.'); } pdf.disabled = false; };
      return [bild, h('div.rtu', h('h2.rh', 'Das war dein ' + (D.R.k === 'alles' ? 'Weg bis hier' : D.R.n.replace(/^Das /, '')) + '.'), satz(D.bsp ? 'So kann dein Rückblick aussehen. Die Zahlen sind erfunden.' : 'Zum Behalten oder Verschicken. Namen stehen nicht auf dem Bild.'), h('div.reihe', png, pdf), h('button.lnk', { type: 'button', onclick: () => los(0) }, ic('rotate-ccw'), 'Noch einmal von vorn'))];
    });
    l.forEach((k, i) => { if (i && !k.s && k.f === l[i - 1].f && k.f !== 'home') k.f = 'home'; }); return l;
  };

  /* ---------- Ablauf ---------- */

  A.rueckblickAuf = (k) => {
    if (document.querySelector('.rueck')) return; A.schliesse();
    const L = A.zeitraeume(); let R = L.find((x) => x.k === k) || (k ? semester(A.heute()) : L[0]), D, K = [], i = -1, bsp = false, zuB;
    const seg = h('div.rseg', { 'aria-hidden': 'true' }), marke = h('span.rmarke'), buehne = h('div.rbuehne', { 'aria-live': 'polite', tabindex: -1 }), vor = h('button.pill.ic.rz.r', { type: 'button', 'aria-label': 'Weiter', onclick: () => geh(i + 1) }, ic('chevron-right')), rueck = h('button.pill.ic.rz.l', { type: 'button', 'aria-label': 'Zurück', onclick: () => geh(i - 1) }, ic('chevron-left'));
    const b = h('dialog.rueck', { 'aria-label': 'Rückblick' }, buehne, h('header', seg, h('div', marke, h('span.sp'), h('button.pill.ic', { type: 'button', 'aria-label': 'Rückblick schließen', title: 'Schließen (Esc)', onclick: () => b.close() }, ic('x')))), rueck, vor);
    const zeig = (farbe, stil, klasse, ...in_) => { const alt = buehne.lastElementChild, neu = h('section.rkarte.l-' + farbe + '.p-' + farbe + (stil ? '.' + stil : '') + '.r-' + klasse, h('div.rin', in_)); buehne.append(neu); clearTimeout(zuB); if (alt) { alt.inert = true; alt.classList.add('weg'); zuB = setTimeout(() => { while (buehne.children.length > 1) buehne.firstElementChild.remove(); }, A.ruhig() ? 0 : 650); } };
    const kopf = () => { marke.replaceChildren(A.perle('home', null, 'f-' + (A.z.x.look.perle || 'x')), h('b', D.R.n), bsp ? h('span.rbsp', 'Beispiel') : ''); seg.replaceChildren(...K.map((_, n) => h('i' + (n <= i ? '.an' : '')))); seg.hidden = i < 0; vor.hidden = i < 0 || i >= K.length - 1; rueck.hidden = i < 0; };
    const lade = (r, alsBsp) => { R = r; bsp = !!alsBsp; D = bsp ? A.rueckDaten(R.k === 'alles' || R.k[0] === 'j' ? semester(A.heute()) : R, beispiel(R.k === 'alles' || R.k[0] === 'j' ? semester(A.heute()) : R), true) : A.rueckDaten(R, A.z); K = karten(D, geh); };
    const titel = () => {
      const genug = D.karten >= 3; i = -1; kopf();
      zeig('home', 'f-' + (A.z.x.look.perle || 'x'), 'start', A.perle('home', null, 'f-' + (A.z.x.look.perle || 'x')), h('h2.rh.xl', genug ? (R.k === 'alles' ? 'Alles bisher' : R.k[0] === 'j' ? R.n : 'Dein ' + R.n) : 'Noch zu früh für deinen Rückblick'),
        satz(genug ? spanne(D) + '.' : 'Dafür braucht es ungefähr zwei Wochen mit Fokuszeit und erledigten To-dos. Am Ende des Semesters meldet er sich von selbst.'),
        h('div.reihe', genug ? h('button.pill.go', { type: 'button', onclick: () => geh(0) }, ic('play'), 'Los geht’s') : h('button.pill.go', { type: 'button', onclick: () => { lade(R, true); geh(0); } }, ic('play'), 'Beispiel ansehen'), !genug && D.karten ? h('button.pill', { type: 'button', onclick: () => geh(0) }, 'Trotzdem zeigen') : ''),
        L.length > 1 ? h('div.seg' + (L.length > 3 ? '.vier' : ''), { role: 'group', 'aria-label': 'Zeitraum' }, L.map((x) => h('button', { type: 'button', 'aria-pressed': String(x.k === R.k), onclick: () => { lade(x); titel(); } }, x.n))) : '');
      const g = buehne.lastElementChild.querySelector('.go'); if (g && b.open) g.focus({ preventScroll: true });
    };
    const geh = (n) => { if (n < 0) { if (bsp) lade(R); titel(); return; } if (n >= K.length) return; i = n; kopf(); const c = K[n], a = document.activeElement; if (!a || a === document.body || a.hidden || buehne.contains(a)) buehne.focus({ preventScroll: true }); zeig(c.f, c.s, c.k, c.mach()); };
    b.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); geh(i + 1); } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); if (i >= 0) geh(i - 1); } else if (e.key === 'Home') geh(-1); else if (e.key === 'End') geh(K.length - 1); else if (e.key === ' ' && !e.target.closest('button')) { e.preventDefault(); geh(i + 1); } });
    // Tippen links geht zurück, sonst weiter. Am Handy zählt auch das Glas mit, und wischen geht auch.
    const finger = matchMedia('(pointer: coarse)').matches; let x0 = null;
    buehne.addEventListener('click', (e) => { if (i < 0 || e.target.closest(finger ? 'button,a,canvas' : 'button,a,canvas,.krug') || String(getSelection())) return; geh(e.clientX < innerWidth * 0.3 ? i - 1 : i + 1); });
    buehne.addEventListener('pointerdown', (e) => { x0 = e.pointerType === 'touch' ? e.clientX : null; });
    buehne.addEventListener('pointerup', (e) => { const dx = x0 === null ? 0 : e.clientX - x0; x0 = null; if (i >= 0 && Math.abs(dx) > 50) geh(dx < 0 ? i + 1 : i - 1); });
    b.addEventListener('close', () => b.remove()); lade(R); A.wurzel().append(b); b.showModal(); titel();
    if (R.k === (A.rueckReif() || {}).k) A.leise('rueck', (z) => { z.x.einst.rueck = R.k; });
  };
})();
