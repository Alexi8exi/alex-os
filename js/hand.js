/* Alex OS: Von Hand schreiben, mit Finger, Stift oder Maus. Ein Blatt ist ein Dokument bild_<Nummer>: {s: Striche, b: Breite, am}.
   Ein Strich ist eine Liste ganzer Zahlen in Viertelpixeln: Dicke, der Anfang (x, y), dann der Weg von Punkt zu Punkt. Alles ab 40 ist der Marker.
   Ein Blatt wird nie geändert, sondern durch ein neues ersetzt. So holt „Rückgängig“ in der Notiz das alte wieder. */
'use strict';
(() => {
  const Q = 4, FINGER = 10, FEIN = 8, MARKER = 64, MARK = (s) => s[0] >= 40, LINIE = 46, GELB = '#FFD54A', DECKT = 0.5, VOLL = 110000;

  /* ---------- Striche ---------- */

  const punkte = (s) => { const p = []; let x = 0, y = 0; for (let i = 1; i < s.length; i += 2) { x += s[i]; y += s[i + 1]; p.push([x / Q, y / Q]); } return p; };
  const packe = (w, p) => { const z = [w]; let x0 = 0, y0 = 0; p.forEach(([x, y], i) => { const a = Math.round(x * Q), b = Math.round(y * Q); if (i && a === x0 && b === y0) return; z.push(a - x0, b - y0); x0 = a; y0 = b; }); return z; };
  // Runde Bögen, aber Ecken bleiben Ecken: An jedem Punkt wird höchstens fünf Pixel weit abgekürzt
  const zuege = (p) => {
    const d = [['M', ...p[0]]]; if (p.length < 2) return d.concat([['L', p[0][0], p[0][1] + 0.1]]);
    for (let i = 1; i < p.length - 1; i += 1) {
      const a = p[i - 1], m = p[i], b = p[i + 1], v = Math.hypot(a[0] - m[0], a[1] - m[1]) || 1, n = Math.hypot(b[0] - m[0], b[1] - m[1]) || 1, x = Math.min(v / 2, 5) / v, y = Math.min(n / 2, 5) / n;
      if (i === 1 || v > 10) d.push(['L', m[0] + (a[0] - m[0]) * x, m[1] + (a[1] - m[1]) * x]);
      d.push(['Q', m[0], m[1], m[0] + (b[0] - m[0]) * y, m[1] + (b[1] - m[1]) * y]);
    }
    return d.concat([['L', ...p[p.length - 1]]]);
  }, weg = (p) => zuege(p).map((q) => q[0] + q.slice(1).map((n) => +n.toFixed(1)).join(' ')).join('');
  const merk = new WeakMap(), teil = (s) => {
    let t = merk.get(s); if (t) return t; const p = punkte(s), w = s[0] / Q, m = (f, i) => p.reduce((a, q) => f(a, q[i]), p[0][i]); t = { p: p, w: w, d: weg(p), l: m(Math.min, 0) - w, o: m(Math.min, 1) - w, r: m(Math.max, 0) + w, u: m(Math.max, 1) + w };
    merk.set(s, t); return t;
  };
  const flaeche = (t) => t.flaeche || (t.flaeche = new Path2D(t.d));
  // Nach Dicke gebündelt, der Marker zuerst. So liegt die Schrift oben, und übereinander wird er nicht dunkler.
  const lagen = (l) => { const m = new Map(); l.forEach((s) => { if (!m.has(s[0])) m.set(s[0], []); m.get(s[0]).push(s); }); return [...m].sort((a, b) => b[0] - a[0]); };

  /* ---------- In der Notiz und beim Drucken ---------- */

  A.istHand = (D) => !!(D && Array.isArray(D.s) && D.s.length);
  const rahmen = (D) => { const l = D.s.map(teil), k = (f, wo) => l.reduce((m, t) => f(m, t[wo]), l[0][wo]), x = Math.floor(k(Math.min, 'l')) - 1, y = Math.floor(k(Math.min, 'o')) - 5; return { l: x, o: y, b: Math.max(24, Math.ceil(k(Math.max, 'r')) + 2 - x), h: Math.max(24, Math.ceil(k(Math.max, 'u')) + 6 - y) }; }; // nur das Beschriebene, ohne den leeren Rand
  A.handBild = (D) => {
    const R = rahmen(D);
    return A.svg('svg', { class: 'handsvg', viewBox: [R.l, R.o, R.b, R.h].join(' '), style: '--b:' + R.b + 'px', role: 'img', 'aria-label': 'Handschrift' }, ...lagen(D.s).map(([w, l]) => A.svg('path', { d: l.map((s) => teil(s).d).join(''), 'stroke-width': w / Q, class: w >= 40 ? 'm' : '' })));
  };
  // Für die PDF-Datei: Linien statt eines Bilds, in Streifen von etwa einer Zeile. So bleibt die Schrift scharf, und ein langes Blatt läuft über mehrere Seiten.
  A.handStreifen = (D, x, breit) => {
    const R = rahmen(D), k = Math.min(breit / R.b, 0.62), T = D.s.map(teil), E = [R.o], in3 = (a, b) => a + (b - a) * 2 / 3;
    while (E[E.length - 1] + LINIE * 1.6 < R.o + R.h) { // geteilt wird da, wo die wenigsten Striche laufen, also zwischen zwei Zeilen
      const e = E[E.length - 1]; let m = Infinity, y = e + LINIE; for (let v = e + 24; v <= e + 80; v += 3) { const n = T.reduce((s, t) => s + (t.o < v && t.u > v ? 100 : 0), Math.abs(v - e - LINIE)); if (n < m) { m = n; y = v; } } E.push(y);
    }
    const l = E.map((o, i) => ({ h: ((E[i + 1] || R.o + R.h) - o) * k, vor: i ? 0 : 6, kleb: false, ops: [] }));
    D.s.slice().sort((a, b) => b[0] - a[0]).forEach((s) => {
      const t = teil(s), wo = t.o + Math.min(t.u - t.o, 24) / 2; let n = E.length - 1, a = null; while (n && E[n] > wo) n -= 1; const X = (v) => x + (v - R.l) * k, Y = (v) => (v - E[n]) * k;
      l[n].ops.push({ k: 'w', s: MARK(s) ? GELB : '#16181D', w: t.w * k, a: MARK(s) ? DECKT : 1, d: zuege(t.p).map((q) => { const e = [q[q.length - 2], q[q.length - 1]], z = q[0] === 'Q' ? ['C', X(in3(a[0], q[1])), Y(in3(a[1], q[2])), X(in3(e[0], q[1])), Y(in3(e[1], q[2])), X(e[0]), Y(e[1])] : [q[0], X(e[0]), Y(e[1])]; a = e; return z; }) });
      for (let i = n; i < E.length - 1 && t.u > E[i + 1] + 14; i += 1) l[i].kleb = true; // eine Skizze bleibt zusammen
    });
    return l;
  };

  // Der Knopf unten auf der Seite, überall wo es etwas zum Anfassen gibt
  A.stiftKnopf = (ed) => h('button.pill.ic.stiftk', { type: 'button', 'aria-label': 'Von Hand schreiben', title: 'Von Hand schreiben', onclick: () => ed.nz.stift() }, ic('signature'));

  /* ---------- Das Blatt ---------- */

  // D: ein vorhandenes Blatt oder nichts, o: {merke(Blatt oder null), zu()}. Es sichert sich beim Schließen, beim Weglegen des Handys und alle 20 Sekunden.
  A.handBlatt = (D, o) => {
    let S = A.istHand(D) ? D.s.slice() : [], stand = S, rueck = [], y0 = 0, W = 0, H = 0, k = 1, links = 0, B = D ? D.b : 0, g = null, werk = 'stift', bild = 0, gleit = 0, penUhr = 0, gesagt = false;
    let stiftDa = !!A.hier.lies('stift', 0), fingerMalt = !stiftDa || !!A.hier.lies('fingermalt', 0); const finger = new Map();
    const fest = h('canvas', { 'aria-hidden': 'true' }), nass = h('canvas', { 'aria-hidden': 'true' }), weiter = h('button.pill.ic.handw', { type: 'button', 'aria-label': 'Weiter unten schreiben', title: 'Weiter unten schreiben', hidden: true, onclick: () => rolleZu(tief() - LINIE * 1.6) }, ic('arrow-down'));
    const feld = h('div.handf', { role: 'img', 'aria-label': 'Schreibfläche' }, fest, nass, weiter);
    const kn = (name, icon, t) => h('button', { type: 'button', 'aria-label': t, title: t, 'aria-pressed': String(name === werk), onclick: () => { werk = name; malKopf(); } }, ic(icon));
    const werke = h('div.seg.handt', { role: 'group', 'aria-label': 'Werkzeug' }, kn('stift', 'pen-line', 'Stift'), kn('marker', 'highlighter', 'Marker'), kn('radierer', 'eraser', 'Radierer'));
    const zurueck = h('button.pill.ic', { type: 'button', 'aria-label': 'Rückgängig', title: 'Rückgängig', onclick: () => { if (!rueck.length) return; S = rueck.pop(); nachher(); } }, ic('undo-2'));
    const mitFinger = h('button.pill.ic', { type: 'button', onclick: () => { fingerMalt = !fingerMalt; A.hier.merk('fingermalt', fingerMalt ? 1 : null); malKopf(); A.sag(fingerMalt ? 'Der Finger schreibt mit. Zwei Finger schieben das Blatt.' : 'Nur der Stift schreibt. Der Finger schiebt das Blatt.'); } }, ic('hand'));
    const malKopf = () => { [...werke.children].forEach((e, i) => e.setAttribute('aria-pressed', String(['stift', 'marker', 'radierer'][i] === werk))); zurueck.disabled = !rueck.length; mitFinger.hidden = !stiftDa; mitFinger.setAttribute('aria-pressed', String(fingerMalt)); mitFinger.title = fingerMalt ? 'Der Finger schreibt mit' : 'Der Finger schiebt das Blatt'; mitFinger.setAttribute('aria-label', 'Finger schreibt mit'); };

    /* Zeichnen */
    const tief = () => S.reduce((m, s) => Math.max(m, teil(s).u), 0), ende = () => Math.max(0, tief() + (H * 0.72) / k - H / k); // so weit lässt sich das Blatt schieben
    const farbe = () => { const c = getComputedStyle(feld); return { tinte: c.color, linie: c.borderTopColor }; };
    const stell = (c) => { const x = c.getContext('2d'), d = c.width / W; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.setTransform(d * k, 0, 0, d * k, d * links, -d * k * y0); x.lineCap = x.lineJoin = 'round'; return x; };
    const zieh = (x, l, F) => lagen(l).forEach(([w, m]) => { x.lineWidth = w / Q; x.globalAlpha = w >= 40 ? DECKT : 1; x.strokeStyle = w >= 40 ? GELB : F.tinte; const P = new Path2D(); m.forEach((s) => P.addPath(flaeche(teil(s)))); x.stroke(P); x.globalAlpha = 1; });
    const male = () => {
      bild = 0; if (!W) return; const x = stell(fest), F = farbe(), u = y0 + H / k; x.strokeStyle = F.linie; x.lineWidth = 1 / k; x.beginPath(); for (let y = Math.ceil((y0 + 1) / LINIE) * LINIE; y < u; y += LINIE) { x.moveTo(0, y); x.lineTo(B, y); } x.stroke();
      if (links > 1) { x.beginPath(); x.moveTo(0, y0); x.lineTo(0, u); x.moveTo(B, y0); x.lineTo(B, u); x.stroke(); }
      zieh(x, S.filter((s) => { const t = teil(s); return t.u > y0 && t.o < u; }), F); const t = tief(); weiter.hidden = !S.length || t < y0 + (H * 0.68) / k;
    };
    const bald = () => { if (!bild) bild = requestAnimationFrame(male); };
    const nachher = () => { male(); malKopf(); };
    const messe = () => {
      const r = feld.getBoundingClientRect(), d = Math.min(3, devicePixelRatio || 1); if (!r.width || !r.height) return; W = r.width; H = r.height; if (!B || (!D && !S.length && !rueck.length)) B = Math.min(760, Math.round(W)); k = Math.min(W / B, 1.6); links = Math.max(0, (W - B * k) / 2);
      [fest, nass].forEach((c) => { c.width = Math.round(W * d); c.height = Math.round(H * d); }); y0 = Math.min(y0, Math.max(0, ende())); male();
    };

    /* Schieben, mit etwas Schwung */
    const rolle = (y) => { const n = Math.max(0, Math.min(ende(), y)); if (n === y0) return false; y0 = n; bald(); return true; };
    const rolleZu = (y) => { cancelAnimationFrame(gleit); if (A.ruhig()) { rolle(y); return; } const von = y0, t0 = performance.now(), los = (t) => { const n = Math.min(1, (t - t0) / 260), e = 1 - Math.pow(1 - n, 3); rolle(von + (y - von) * e); if (n < 1) gleit = requestAnimationFrame(los); }; gleit = requestAnimationFrame(los); };
    const schwung = (l) => {
      const j = performance.now(), m = l.filter((q) => j - q[0] < 110), a = m[0], b = m[m.length - 1]; let v = a && b[0] - a[0] > 8 && j - b[0] < 60 ? (b[1] - a[1]) / (b[0] - a[0]) : 0, t0 = 0;
      const los = (t) => { const d = t0 ? Math.min(40, t - t0) : 0, y = y0 + v * d; t0 = t; v *= Math.pow(0.996, d); rolle(y); if (Math.abs(v) > 0.03 && y >= 0 && y <= ende()) gleit = requestAnimationFrame(los); }; if (Math.abs(v) > 0.15 && !A.ruhig()) gleit = requestAnimationFrame(los);
    };

    /* Finger, Stift und Maus */
    const ort = (e) => { const r = feld.getBoundingClientRect(); return [(e.clientX - r.left - links) / k, (e.clientY - r.top) / k + y0]; };
    const merkeAlt = () => { rueck.push(S); if (rueck.length > 200) rueck.shift(); };
    // Ganze Striche, auch wenn der Radierer schnell darüberfährt: Zwischen zwei Meldungen wird alle vier Pixel nachgesehen
    const trifft = (t, x, y, n) => { if (x < t.l - n || x > t.r + n || y < t.o - n || y > t.u + n) return false; const w = n + t.w / 2; return t.p.some((p, i) => { const q = t.p[i + 1] || p, a = q[0] - p[0], b = q[1] - p[1], l = a * a + b * b, f = l ? Math.max(0, Math.min(1, ((x - p[0]) * a + (y - p[1]) * b) / l)) : 0; return Math.hypot(p[0] + f * a - x, p[1] + f * b - y) < w; }); };
    const radiere = (e) => {
      const [x, y] = ort(e), [x1, y1] = g.zuletzt || [x, y], n = (e.pointerType === 'pen' ? 5 : 9) / k, m = Math.max(1, Math.ceil(Math.hypot(x - x1, y - y1) / 4)); g.zuletzt = [x, y];
      const rest = S.filter((s) => { const t = teil(s); for (let i = 1; i <= m; i += 1) if (trifft(t, x1 + ((x - x1) * i) / m, y1 + ((y - y1) * i) / m, n)) return false; return true; });
      if (rest.length < S.length) { if (!g.war) { merkeAlt(); g.war = true; } S = rest; bald(); }
    };
    const strich = (e) => {
      const rad = werk === 'radierer' || (e.pointerType === 'pen' && (e.buttons & 34)); if (!rad && S.reduce((n, s) => n + s.length, 0) > VOLL) { if (!gesagt) { gesagt = true; A.sag('Dieses Blatt ist voll. Fang bitte ein neues an.'); } return; }
      stell(nass); g = { art: rad ? 'weg' : 'strich', id: e.pointerId, stift: e.pointerType === 'pen', t: Date.now(), l: 0, p: [ort(e)], w: werk === 'marker' ? MARKER : e.pointerType === 'touch' ? FINGER : FEIN };
      if (rad) radiere(e); else malNass();
    };
    const malNass = () => { const x = stell(nass); if (g && g.art === 'strich') zieh(x, [packe(g.w, g.p)], farbe()); };
    let nassBild = 0; const nassBald = () => { if (!nassBild) nassBild = requestAnimationFrame(() => { nassBild = 0; malNass(); }); };
    const schieb = (y) => { g = { art: 'schieb', y: y, l: 0, spur: [] }; }, mitte = () => [...finger.values()].reduce((s, q) => s + q.clientY, 0) / finger.size;
    feld.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button') || (e.pointerType === 'mouse' && e.button > 0)) return; e.preventDefault(); cancelAnimationFrame(gleit); try { feld.setPointerCapture(e.pointerId); } catch (x) { /* künstliche Zeiger können das nicht */ }
      if (e.pointerType !== 'touch') { if (e.pointerType === 'pen') { penUhr = Date.now(); if (!stiftDa) { stiftDa = true; A.hier.merk('stift', 1); fingerMalt = false; malKopf(); } } g = null; strich(e); return; }
      finger.set(e.pointerId, e); if ((g && g.stift) || Date.now() - penUhr < 500) return; // die Hand liegt beim Schreiben auf
      if (!fingerMalt) { if (finger.size === 1) schieb(e.clientY); return; }
      if (finger.size === 1) { strich(e); return; }
      if (g && g.art !== 'schieb' && Date.now() - g.t > 350 && g.l > 26) return; // mitten im Wort kommt ein Ballen dazu
      if (g && g.war) S = rueck.pop(); g = null; stell(nass); malKopf(); schieb(mitte()); bald();
    });
    feld.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'pen') penUhr = Date.now(); if (e.pointerType === 'touch') { if (!finger.has(e.pointerId)) return; finger.set(e.pointerId, e); } if (!g) return;
      if (g.art === 'schieb') { if (e.pointerType !== 'touch') return; const y = mitte(), d = g.y - y; g.l += Math.abs(d); g.y = y; if (g.l < 6) return; rolle(y0 + d / k); g.spur.push([performance.now(), y0]); return; }
      if (e.pointerId !== g.id) return; if (g.art === 'weg') { radiere(e); return; }
      const l = e.getCoalescedEvents ? e.getCoalescedEvents() : []; (l.length ? l : [e]).forEach((q) => { const p = ort(q), v = g.p[g.p.length - 1], n = Math.hypot(p[0] - v[0], p[1] - v[1]); if (n < 0.8) return; g.l += n; g.p.push(p); }); nassBald();
    });
    const los = (e, ab) => {
      if (e.pointerType === 'pen') penUhr = Date.now(); if (e.pointerType === 'touch') { finger.delete(e.pointerId); if (g && g.art === 'schieb') { if (finger.size) g.y = mitte(); else { const l = g.spur; g = null; schwung(l); } return; } }
      if (!g || e.pointerId !== g.id) return; const f = g; g = null; if (f.art === 'strich') { if (!ab) { merkeAlt(); S = S.concat([packe(f.w, ausduennen(f.p, 0.3))]); } male(); stell(nass); malKopf(); } else nachher();
    };
    // Ohne das hält Chrome den Strich für ein Wischen und verschluckt den nächsten Tipp auf die Leiste
    feld.addEventListener('touchstart', (e) => { if (!e.target.closest('button')) e.preventDefault(); }, { passive: false });
    feld.addEventListener('pointerup', (e) => los(e)); feld.addEventListener('pointercancel', (e) => los(e, true)); feld.addEventListener('contextmenu', (e) => e.preventDefault());
    feld.addEventListener('wheel', (e) => { e.preventDefault(); rolle(y0 + (e.deltaY * (e.deltaMode === 1 ? 20 : 1)) / k); }, { passive: false });

    /* Sichern */
    const sichere = (zu) => { if (S === stand || (!S.length && !zu)) return; stand = S; o.merke(S.length ? { s: S, b: B, am: A.heute() } : null); };
    const weggelegt = () => { if (document.hidden) sichere(); }, uhr = setInterval(sichere, 20000), auge = new ResizeObserver(messe);
    const taste = (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.stopPropagation(); zurueck.click(); } };
    const b = A.blatt({ titel: 'Handschrift', klasse: 'handb', inhalt: feld, kopf: (zu) => [zurueck, mitFinger, h('span.sp'), werke, h('span.sp'), h('button.pill.go', { type: 'button', onclick: zu }, 'Fertig')],
      beimZu: () => { clearInterval(uhr); auge.disconnect(); document.removeEventListener('visibilitychange', weggelegt, true); cancelAnimationFrame(gleit); cancelAnimationFrame(bild); sichere(true); if (o.zu) o.zu(); } });
    b.el.addEventListener('keydown', taste); document.addEventListener('visibilitychange', weggelegt, true); malKopf(); messe(); auge.observe(feld); if (S.length) { y0 = Math.max(0, Math.min(ende(), tief() - (H * 0.6) / k)); male(); }
    b.el.tabIndex = -1; b.el.focus({ preventScroll: true }); return b;
  };
})();
