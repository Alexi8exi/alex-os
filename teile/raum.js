/* Alex OS: Projekt-Raum. Jedes Projekt ist eine Perle, je näher der nächste Termin, desto größer. Der Regler geht 30 Wochen nach vorn. */
'use strict';

(() => {
  A.raeume = {};
  const laeuft = (t, iso) => A.zeitraum(t) && t.d < iso; // ein langer Zeitraum, der schon begonnen hat: es zählt sein Ende
  const wannT = (t) => (laeuft(t, A.heute()) ? 'bis ' + A.dat(t.de, true) : A.wann(t.d));
  A.dringend = (p, ab) => {
    const iso = A.plus(A.heute(), ab), w = (d) => Math.exp(-Math.max(0, A.diff(d, iso)) / 13);
    const t = A.termine(p, iso).reduce((a, x) => a + (x.g || 0.5) * w(laeuft(x, iso) ? x.de : x.d), 0), o = A.offeneTodos(p), d = o.filter((x) => x.d && (x.d >= iso || !ab)).reduce((a, x) => a + 0.25 * w(x.d), 0);
    return Math.min(1.15, 0.05 + Math.min(0.2, o.length * 0.025) + t + d);
  };
  const beobachte = (el, f) => { const o = new ResizeObserver(() => { if (!el.isConnected) { o.disconnect(); return; } f(); }); o.observe(el); };

  A.raumStart = (el, key, opt) => {
    opt = opt || {};
    const R = A.raeume[key] = (!opt.vor && A.raeume[key]) || { B: [], ab: 0, wahl: null };
    cancelAnimationFrame(R.raf);
    const P = A.tabs().filter((s) => s.id !== 'home');
    let W = 0, H = 0, griff = null, bewegt = 0;
    R.B = P.map((s, i) => {
      const b = R.B.find((x) => x.p === s.id) || { p: s.id, r: 0, i: i };
      b.wort = h('b', s.name); b.sub = h('small');
      b.el = h('button.kugel.p-' + s.farbe, { type: 'button', 'data-fk': 'r' + s.id, 'aria-pressed': R.wahl === s.id ? 'true' : 'false',
        onpointerdown: (e) => { const q = el.getBoundingClientRect(); griff = { b: b, x: e.clientX - q.left, y: e.clientY - q.top }; bewegt = 0; lauf(); const z = (f) => { bewegt += Math.abs(f.movementX) + Math.abs(f.movementY); griff.x = f.clientX - q.left; griff.y = f.clientY - q.top; }, los = () => { griff = null; removeEventListener('pointermove', z); removeEventListener('pointerup', los); removeEventListener('pointercancel', los); }; addEventListener('pointermove', z); addEventListener('pointerup', los); addEventListener('pointercancel', los); },
        onclick: () => { if (bewegt > 8) return; if (opt.klein) A.geh(b.p); else { R.wahl = b.p; R.B.forEach((x) => x.el.setAttribute('aria-pressed', String(x === b))); if (opt.beiWahl) opt.beiWahl(b.p); } } }, A.perle(s.farbe), b.wort, b.sub);
      return b;
    });
    el.replaceChildren(...R.B.map((b) => b.el));
    const ziele = () => { const S = Math.sqrt(W * H / 612000); R.B.forEach((b) => { b.z = Math.min(H * 0.46, (58 + 116 * Math.pow(A.dringend(b.p, R.ab), 0.85)) * S); const t = A.termine(b.p, A.plus(A.heute(), R.ab))[0]; b.sub.textContent = !t ? 'nebenher' : R.ab ? (laeuft(t, A.plus(A.heute(), R.ab)) ? 'bis ' + A.dat(t.de, true) : A.dat(t.d, true)) : wannT(t); }); };
    const schritt = () => {
      const B = R.B; let v = 0;
      B.forEach((b) => { b.r += (b.z - b.r) * 0.09; const g = griff && griff.b === b; b.vx = g ? (griff.x - b.x) * 0.25 : ((b.vx || 0) + (W / 2 - b.x) * 0.0016) * 0.9; b.vy = g ? (griff.y - b.y) * 0.25 : ((b.vy || 0) + (H / 2 - b.y) * 0.0034) * 0.9; b.ox = b.x; b.oy = b.y; b.x += b.vx; b.y += b.vy; });
      for (let k = 0; k < 6; k += 1) {
        for (let i = 0; i < B.length; i += 1) for (let j = i + 1; j < B.length; j += 1) { const a = B[i], b = B[j], dx = b.x - a.x, dy = b.y - a.y, s = a.r + b.r + 6, d = Math.hypot(dx, dy) || 0.01; if (d < s) { const q = (s - d) * 0.42 / d, m = b.r * b.r / (a.r * a.r + b.r * b.r) * 2; a.x -= dx * q * m; a.y -= dy * q * m; b.x += dx * q * (2 - m); b.y += dy * q * (2 - m); } }
        B.forEach((b) => { b.x = grenze(b.x, b.r + 3, W - b.r - 3); b.y = grenze(b.y, b.r + 3, H - b.r - 3); });
      }
      B.forEach((b) => { b.vx = (b.x - b.ox) * 0.9; b.vy = (b.y - b.oy) * 0.9; v = Math.max(v, Math.abs(b.x - b.ox), Math.abs(b.y - b.oy), Math.abs(b.z - b.r) * 0.4); });
      return v;
    };
    const zeig = () => R.B.forEach((b) => { const s = b.el.style; s.transform = 'translate(' + (b.x - b.r).toFixed(1) + 'px,' + (b.y - b.r).toFixed(1) + 'px)'; s.width = s.height = (b.r * 2).toFixed(1) + 'px'; s.setProperty('--gr', (b.r * 2).toFixed(0) + 'px'); s.fontSize = Math.max(opt.klein ? 11 : 15, Math.min(30, b.r * 0.21)).toFixed(1) + 'px'; b.sub.hidden = b.r < 34; b.wort.hidden = b.r < 20; });
    const lauf = () => {
      cancelAnimationFrame(R.raf); let still = 0;
      if (A.ruhig()) { for (let i = 0; i < 400; i += 1) schritt(); zeig(); return; }
      const bild = () => { if (!el.isConnected) return; const v = schritt(); zeig(); still = v < 0.05 && !griff ? still + 1 : 0; if (still < 12) R.raf = requestAnimationFrame(bild); };
      R.raf = requestAnimationFrame(bild);
    };
    beobachte(el, () => {
      const w = el.clientWidth, hh = el.clientHeight; if (!w || !hh || (w === W && hh === H)) return;
      const war = W; W = w; H = hh; ziele();
      const neu = R.B.filter((b) => b.x == null);
      if (neu.length || !war) { R.B.forEach((b, i) => { if (b.x == null) { b.x = W / 2 + Math.cos(i * 2.4) * (0.06 + i * 0.033) * W; b.y = H / 2 + Math.sin(i * 2.4) * (0.07 + i * 0.037) * H; b.r = b.z; } }); for (let i = 0; i < (neu.length ? 500 : 60); i += 1) schritt(); zeig(); } else lauf();
    });
    R.setzAb = (n) => { R.ab = n; ziele(); lauf(); };
    return R;
  };
  A.raumGross = () => {
    const feld = h('div.raum'), karte = h('aside.well.rk'), kopfT = h('b'), lage = h('span'), W = 30; let R;
    const tage = (w) => (w === 0 ? 0 : w * 7 - ((new Date().getDay() + 6) % 7)), last = (w) => A.termine(null, A.plus(A.heute(), tage(w))).filter((t) => A.diff(t.d) < tage(w + 1));
    const malK = () => { const p = R.wahl, s = p && A.seite(p); if (!s) return; const t = A.termine(p, A.plus(A.heute(), R.ab)).slice(0, 3), l = A.offeneTodos(p); karte.className = 'well rk p-' + s.farbe; karte.replaceChildren(h('h3', ic(s.icon), s.name), h('dl', t.length ? t.map((x) => h('div', h('dt', A.dat(x.d)), h('dd', x.t, h('small', wannT(x))))) : h('p.s', 'Kein fester Termin. Läuft nebenher.')), l.length ? h('p.s', l.length === 1 ? 'Ein To-do offen: ' + l[0].t : l.length + ' To-dos offen, zuerst: ' + l[0].t) : '', h('button.pill', { type: 'button', onclick: () => A.geh(p) }, 'Öffnen', ic('chevron-right'))); };
    const malZ = (w) => { const d = A.plus(A.heute(), tage(w)), l = last(w); kopfT.textContent = w === 0 ? 'Diese Woche' : 'Woche ab ' + A.tag(d).getDate() + '. ' + A.MO[A.tag(d).getMonth()]; lage.textContent = !l.length ? 'nichts Festes' : l.slice(0, 3).map((x) => x.t).join(', ') + (l.length > 3 ? ' und ' + (l.length - 3) + ' mehr' : ''); };
    const regler = h('input', { type: 'range', min: 0, max: W, step: 1, value: 0, 'aria-label': 'Woche', oninput: (e) => { malZ(+e.target.value); R.setzAb(tage(+e.target.value)); malK(); } });
    const eng = () => { let m = 0, g = -1; for (let w = 1; w <= W; w += 1) { const x = last(w).reduce((a, t) => a + (t.g || 0.5), 0); if (x > g + 0.01) { g = x; m = w; } } regler.value = m; regler.dispatchEvent(new Event('input')); };
    const mon = []; for (let i = 1; i < 8; i += 1) { const d = A.tag(A.heute()), m = new Date(d.getFullYear(), d.getMonth() + i, 1, 12), x = A.diff(A.iso(m)) / (W * 7) * 100; if (x < 97) mon.push(h('span', { style: { left: x + '%' } }, A.MO[m.getMonth()])); }
    const punkte = A.termine(null).filter((t) => A.diff(t.d) <= W * 7).map((t) => h('i.p-' + A.farbe(t.p), { title: t.t, style: { left: A.diff(t.d) / (W * 7) * 100 + '%', '--g': 5 + Math.min(1.3, t.g || 0.5) * 6 + 'px' } }));
    if (A.raeume.gross) A.raeume.gross.ab = 0;
    R = A.raumStart(feld, 'gross', { beiWahl: malK });
    if (!R.wahl || !A.seite(R.wahl)) R.wahl = A.tabs().filter((s) => s.id !== 'home').sort((a, b) => A.dringend(b.id, 0) - A.dringend(a.id, 0)).map((s) => s.id)[0];
    R.B.forEach((b) => b.el.setAttribute('aria-pressed', String(b.p === R.wahl)));
    malK(); malZ(0);
    return h('div.raum-g', feld, karte, h('footer.reise', h('p', kopfT, lage, h('button.lnk', { type: 'button', onclick: eng }, 'Zur engsten Woche', ic('chevron-right'))), h('div.pktw', { 'aria-hidden': 'true' }, punkte), regler, h('div.mon', { 'aria-hidden': 'true' }, mon)));
  };
})();
