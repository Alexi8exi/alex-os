/* Alex OS: zeichnet QR-Codes, damit das Handy sich mit einem Foto verbinden kann. Byte-Modus, Fehlerstufe M, bis 213 Zeichen. */
'use strict';
(() => {
  // Je Größe 1 bis 10: alle Codewörter, Fehlerwörter je Block, Blöcke
  const G = [[26, 10, 1], [44, 16, 1], [70, 26, 1], [100, 18, 2], [134, 24, 2], [172, 16, 4], [196, 18, 4], [242, 22, 4], [292, 22, 5], [346, 26, 5]];
  const MITTEN = [[], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
  const EXP = new Uint8Array(512), LOG = new Uint8Array(256); for (let i = 0, x = 1; i < 255; i += 1) { EXP[i] = EXP[i + 255] = x; LOG[x] = i; x = x << 1 ^ (x > 127 ? 0x11D : 0); }
  const mal = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);
  const fehlerwoerter = (daten, n) => {
    let g = [1]; for (let i = 0; i < n; i += 1) { const h2 = Array(g.length + 1).fill(0); g.forEach((c, k) => { h2[k] ^= c; h2[k + 1] ^= mal(c, EXP[i]); }); g = h2; }
    const r = daten.concat(Array(n).fill(0)); for (let i = 0; i < daten.length; i += 1) { const f = r[i]; if (f) g.forEach((c, k) => { r[i + k] ^= mal(c, f); }); }
    return r.slice(daten.length);
  };
  const MASKEN = [(x, y) => (x + y) % 2, (x, y) => y % 2, (x) => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];

  A.qrFelder = (text) => {
    const b = [...new TextEncoder().encode(text)], v = G.findIndex((g, i) => b.length <= g[0] - g[1] * g[2] - (i > 8 ? 3 : 2)) + 1; if (!v) throw new Error('zu lang');
    const [alle, fw, bl] = G[v - 1], platz = alle - fw * bl;
    // Kennung, Länge, Daten, Ende, auffüllen
    let bits = '0100' + b.length.toString(2).padStart(v > 9 ? 16 : 8, '0') + b.map((x) => x.toString(2).padStart(8, '0')).join(''); bits += '0'.repeat(Math.min(4, platz * 8 - bits.length)); bits += '0'.repeat((8 - bits.length % 8) % 8);
    const d = bits.match(/.{8}/g).map((x) => parseInt(x, 2)); for (let i = 0; d.length < platz; i += 1) d.push(i % 2 ? 0x11 : 0xEC);
    const kurz = Math.floor(platz / bl), lange = platz % bl, B = []; for (let i = 0, p = 0; i < bl; i += 1) { const n = kurz + (i >= bl - lange ? 1 : 0); B.push(d.slice(p, p + n)); p += n; }
    const F = B.map((x) => fehlerwoerter(x, fw)), w = []; for (let i = 0; i <= kurz; i += 1) B.forEach((x) => { if (i < x.length) w.push(x[i]); }); for (let i = 0; i < fw; i += 1) F.forEach((x) => w.push(x[i]));

    const n = 17 + 4 * v, m = Array.from({ length: n }, () => Array(n).fill(0)), fest = Array.from({ length: n }, () => Array(n).fill(false));
    const setz = (x, y, a) => { if (x >= 0 && y >= 0 && x < n && y < n) { m[y][x] = a ? 1 : 0; fest[y][x] = true; } };
    for (let i = 0; i < n; i += 1) { setz(6, i, i % 2 === 0); setz(i, 6, i % 2 === 0); }
    [[3, 3], [n - 4, 3], [3, n - 4]].forEach(([cx, cy]) => { for (let y = -4; y <= 4; y += 1) for (let x = -4; x <= 4; x += 1) { const r = Math.max(Math.abs(x), Math.abs(y)); setz(cx + x, cy + y, r !== 2 && r !== 4); } });
    const M = MITTEN[v - 1], e = M.length - 1; M.forEach((cx, i) => M.forEach((cy, k) => { if ((i === 0 && k === 0) || (i === 0 && k === e) || (i === e && k === 0)) return; for (let y = -2; y <= 2; y += 1) for (let x = -2; x <= 2; x += 1) setz(cx + x, cy + y, Math.max(Math.abs(x), Math.abs(y)) !== 1); }));
    const format = (maske) => { let r = maske; for (let i = 0; i < 10; i += 1) r = r << 1 ^ (r >> 9) * 0x537; const c = (maske << 10 | r) ^ 0x5412, bit = (i) => c >> i & 1; for (let i = 0; i < 6; i += 1) setz(8, i, bit(i)); setz(8, 7, bit(6)); setz(8, 8, bit(7)); setz(7, 8, bit(8)); for (let i = 9; i < 15; i += 1) setz(14 - i, 8, bit(i)); for (let i = 0; i < 8; i += 1) setz(n - 1 - i, 8, bit(i)); for (let i = 8; i < 15; i += 1) setz(8, n - 15 + i, bit(i)); setz(8, n - 8, 1); };
    format(0); // Stufe M hat die Kennung 00
    if (v > 6) { let r = v; for (let i = 0; i < 12; i += 1) r = r << 1 ^ (r >> 11) * 0x1F25; const c = v << 12 | r; for (let i = 0; i < 18; i += 1) { const a = n - 11 + i % 3, o = Math.floor(i / 3); setz(a, o, c >> i & 1); setz(o, a, c >> i & 1); } }
    let i = 0; for (let re = n - 1; re >= 1; re -= 2) { if (re === 6) re = 5; for (let s = 0; s < n; s += 1) for (let j = 0; j < 2; j += 1) { const x = re - j, y = (re + 1 & 2) === 0 ? n - 1 - s : s; if (!fest[y][x] && i < w.length * 8) { m[y][x] = w[i >> 3] >> (7 - (i & 7)) & 1; i += 1; } } }

    const maskiere = (k) => { for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) if (!fest[y][x] && MASKEN[k](x, y) === 0) m[y][x] ^= 1; };
    const strafe = () => {
      let s = 0, schwarz = 0;
      for (const quer of [0, 1]) for (let y = 0; y < n; y += 1) { let z = ''; for (let x = 0; x < n; x += 1) z += quer ? m[x][y] : m[y][x]; (z.match(/0{5,}|1{5,}/g) || []).forEach((l) => { s += l.length - 2; }); for (let x = 0; x + 11 <= n; x += 1) { const t = z.substr(x, 11); if (t === '10111010000' || t === '00001011101') s += 40; } }
      for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) { schwarz += m[y][x]; if (x && y && m[y][x] === m[y - 1][x] && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x - 1]) s += 3; }
      return s + Math.floor(Math.abs(schwarz * 20 - n * n * 10) / (n * n)) * 10;
    };
    let gut = 0, min = Infinity; for (let k = 0; k < 8; k += 1) { maskiere(k); format(k); const s = strafe(); if (s < min) { min = s; gut = k; } maskiere(k); }
    maskiere(gut); format(gut);
    return m;
  };
  // Immer dunkel auf Weiß mit Rand, sonst finden manche Kameras ihn nicht
  A.qrBild = (text, was) => { const m = A.qrFelder(text), n = m.length + 8; let d = ''; m.forEach((z, y) => z.forEach((a, x) => { if (a) d += 'M' + (x + 4) + ' ' + (y + 4) + 'h1v1h-1z'; })); return A.svg('svg', { class: 'qr', viewBox: '0 0 ' + n + ' ' + n, role: 'img', 'aria-label': was || 'QR-Code zum Verbinden', 'shape-rendering': 'crispEdges' }, A.svg('rect', { width: n, height: n, fill: '#fff' }), A.svg('path', { d: d, fill: '#10151C' })); };
})();
