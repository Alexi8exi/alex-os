/* Alex OS: Perlenglas. Eine Perle je 25 Minuten Fokus, zwei gleiche verschmelzen zu einer größeren. */
'use strict';

const beobachte = (el, f) => { const o = new ResizeObserver(() => { if (!el.isConnected) { o.disconnect(); return; } f(); }); o.observe(el); };
A.glaeser = {};
A.glasStart = (krug, key, soll, vor) => {
  const regen = vor === 'regen', G = (!vor && A.glaeser[key]) || { B: [], neu: true }; if (!vor || regen) A.glaeser[key] = G;
  cancelAnimationFrame(G.raf);
  let W = 0, H = 0, r0 = 10, griff = null, still = 0;
  const N = Math.max(1, soll.reduce((a, x) => a + x.n, 0)), R = (b) => r0 * Math.pow(Math.SQRT2, b.s);
  const da = (p) => G.B.filter((b) => b.p === p).reduce((a, b) => a + Math.pow(2, b.s), 0);
  const neu = (p, s) => { const b = { p: p, s: s }; G.B.push(b); return b; };
  G.B = G.B.filter((b) => soll.some((x) => x.p === b.p && x.n > 0));
  soll.forEach((x) => { const d = da(x.p); if (d === x.n) return; if (!G.neu && x.n > d && x.n - d <= 4) { for (let i = d; i < x.n; i += 1) neu(x.p, 0); } else { G.B = G.B.filter((b) => b.p !== x.p); for (let s = 0; s < 12; s += 1) if (x.n >> s & 1) neu(x.p, s); } });
  const el = (b) => { b.el = A.perle(A.farbe(b.p)); b.el.title = A.pname(b.p) + ', ' + A.dauer(25 * Math.pow(2, b.s)); if (!vor) b.el.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') return; e.preventDefault(); const q = krug.getBoundingClientRect(), z = (f) => { griff.x = f.clientX - q.left; griff.y = f.clientY - q.top; }, los = () => { griff = null; removeEventListener('pointermove', z); removeEventListener('pointerup', los); }; griff = { b: b, x: e.clientX - q.left, y: e.clientY - q.top }; addEventListener('pointermove', z); addEventListener('pointerup', los); lauf(); }); krug.append(b.el); };
  G.B.forEach(el);
  const schritt = () => {
    const w = 6, C = Math.min(W * 0.26, H * 0.24); let v = 0;
    G.B.forEach((b) => { const g = griff && griff.b === b, vx = (b.x - b.ox) * 0.985, vy = (b.y - b.oy) * 0.985; b.ox = b.x; b.oy = b.y; if (g) { b.x += (griff.x - b.x) * 0.3; b.y += (griff.y - b.y) * 0.3; } else { b.x += grenze(vx, -14, 14); b.y += grenze(vy, -14, 14) + 0.34; } });
    for (let k = 0; k < 8; k += 1) {
      for (let i = 0; i < G.B.length; i += 1) for (let j = i + 1; j < G.B.length; j += 1) {
        const a = G.B[i], b = G.B[j], ra = R(a), rb = R(b), dx = b.x - a.x, dy = b.y - a.y, s = ra + rb, d = Math.hypot(dx, dy) || 0.01;
        if (d >= s) continue;
        if (a.p === b.p && a.s === b.s && !vor) { a.x = (a.x + b.x) / 2; a.y = (a.y + b.y) / 2; a.ox = a.x; a.oy = a.y; a.s += 1; b.el.remove(); G.B.splice(j, 1); j -= 1; a.el.classList.remove('pop'); void a.el.offsetWidth; a.el.classList.add('pop'); a.el.title = A.pname(a.p) + ', ' + A.dauer(25 * Math.pow(2, a.s)); continue; }
        const q = (s - d) * 0.5 / d, m = rb * rb / (ra * ra + rb * rb) * 2; a.x -= dx * q * m; a.y -= dy * q * m; b.x += dx * q * (2 - m); b.y += dy * q * (2 - m);
      }
      G.B.forEach((b) => { const r = R(b); b.x = grenze(b.x, w + r, W - w - r); if (b.y > H - w - r) b.y = H - w - r; const cx = b.x < W / 2 ? w + C : W - w - C, cy = H - w - C; if (b.y > cy && (b.x < w + C || b.x > W - w - C)) { const dx = b.x - cx, dy = b.y - cy, d = Math.hypot(dx, dy), m = Math.max(1, C - r); if (d > m) { b.x = cx + dx / d * m; b.y = cy + dy / d * m; } } });
    }
    G.B.forEach((b) => { v = Math.max(v, Math.abs(b.x - b.ox), Math.abs(b.y - b.oy)); });
    return v;
  };
  const zeig = () => G.B.forEach((b) => { const r = R(b), s = b.el.style; s.transform = 'translate(' + (b.x - r).toFixed(1) + 'px,' + (b.y - r).toFixed(1) + 'px)'; s.setProperty('--gr', (r * 2).toFixed(1) + 'px'); });
  const lauf = () => {
    cancelAnimationFrame(G.raf); still = 0;
    if (A.ruhig()) { for (let i = 0; i < 500; i += 1) schritt(); zeig(); return; }
    let n = 0; const bild = () => { if (!krug.isConnected) return; const v = schritt(); zeig(); n += 1; still = v < 0.4 && !griff ? still + 1 : 0; if (still < 25 && n < 1500) G.raf = requestAnimationFrame(bild); else G.B.forEach((b) => { b.ox = b.x; b.oy = b.y; }); };
    G.raf = requestAnimationFrame(bild);
  };
  G.lauf = lauf;
  beobachte(krug, () => {
    const w = krug.clientWidth, hh = krug.clientHeight; if (!w || !hh || (w === W && hh === H)) return;
    const f = G.W && !G.neu ? w / G.W : 0, g = G.H ? hh / G.H : 1; W = w; H = hh; G.W = w; G.H = hh; r0 = Math.min(W * 0.085, 22, Math.sqrt(0.5 * W * H / (Math.PI * N)));
    const frisch = G.B.filter((b) => b.x == null);
    if (G.neu || !f) { G.B.slice().sort((a, b) => b.s - a.s).forEach((b, i) => { b.x = W * (0.25 + 0.5 * ((i * 0.618) % 1)); b.y = H * 0.85 - i * r0 * 1.7; b.ox = b.x; b.oy = b.y; }); if (regen && !A.ruhig()) { let y = -10; G.B.slice().sort((a, b) => b.s - a.s).forEach((b) => { y -= R(b) * 1.5; b.y = y; b.oy = y; y -= R(b) * 1.5; }); G.neu = false; zeig(); lauf(); return; } for (let i = 0; i < 420; i += 1) schritt(); G.neu = false; zeig(); }
    else { G.B.forEach((b) => { if (b.x == null) return; b.x *= f; b.y *= g; b.ox = b.x; b.oy = b.y; }); frisch.forEach((b, i) => { b.x = W * 0.5 + (i % 2 ? 9 : -9); b.y = -r0 * (1.5 + i * 2.4); b.ox = b.x; b.oy = b.y; }); zeig(); lauf(); }
  });
};
A.glasSchuettel = (key) => { const G = A.glaeser[key]; if (!G) return; G.B.forEach((b) => { b.ox = b.x + (Math.random() - 0.5) * 22; b.oy = b.y + 5 + Math.random() * 13; }); if (!A.ruhig()) G.lauf(); };
