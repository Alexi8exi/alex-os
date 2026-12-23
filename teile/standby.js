/* Alex OS: Standby. Große Uhr, der nächste Block und der Tag als Licht über Berlin oder Shanghai. */
'use strict';

(() => {
  const K = [[0, '#080B12', '#0F141D', '#BFCBE0', '#3A455A', '#070A10', '#5A4E86', '#2C5C7C', '#3C5A66'], [6.5, '#0E1424', '#222842', '#CFCFE8', '#4C4F78', '#11142A', '#7A5AA0', '#35608C', '#4A6A78'], [7.5, '#2B3256', '#5B4C6C', '#E6D8E8', '#7A6A92', '#241F3E', '#B87FA8', '#5B78B4', '#A08AA6'], [8.1, '#8C95BB', '#E6B8A8', '#FFEFE6', '#E3A99B', '#6A5273', '#FFB7A0', '#8FA6DD', '#FFD9B8'], [9.5, '#DCE5F2', '#F6E9DF', '#FFFFFF', '#DCD9DF', '#8791A6', '#FFD3C2', '#BFD6F4', '#FFF0DA'], [12, '#EAF0F7', '#DDE4ED', '#FFFFFF', '#CDD5DF', '#7D8998', '#F6CDD3', '#BFD8F4', '#D6EFDD'], [14.6, '#E9EAEE', '#F3DCC2', '#FFFDF6', '#EBD3B0', '#9C7D5C', '#FFC29A', '#C4D2EE', '#FFEFC6'], [15.9, '#A3A1C4', '#F2B894', '#FFF0DD', '#F0A675', '#7A4658', '#FF9A86', '#9A8FE0', '#FFD79A'], [17, '#1F2340', '#4A3557', '#D9CDE8', '#6A5688', '#1A1630', '#A8609A', '#4A5CA8', '#7A6AA0'], [19, '#0B0F1A', '#141A28', '#C3CDE2', '#3E4860', '#090C14', '#5E5190', '#2E5E80', '#3E5C6A'], [24, '#080B12', '#0F141D', '#BFCBE0', '#3A455A', '#070A10', '#5A4E86', '#2C5C7C', '#3C5A66']];
  // Sonnenauf- und -untergang in Stunden der Gerätezeit, nach der üblichen Näherung (auf wenige Minuten genau)
  A.sonne = (d, lat, lon) => {
    const rad = Math.PI / 180, J = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 12) / 864e5) - 10957, js = J - lon / 360, M = (357.5291 + 0.98560028 * js) % 360, C = 1.9148 * Math.sin(M * rad) + 0.02 * Math.sin(2 * M * rad) + 0.0003 * Math.sin(3 * M * rad), L = (M + C + 282.9372) % 360, tr = js + 0.0053 * Math.sin(M * rad) - 0.0069 * Math.sin(2 * L * rad), dk = Math.asin(Math.sin(L * rad) * Math.sin(23.44 * rad)), w = Math.acos(grenze((Math.sin(-0.833 * rad) - Math.sin(lat * rad) * Math.sin(dk)) / (Math.cos(lat * rad) * Math.cos(dk)), -1, 1)) / rad;
    const std = (x) => { const t = new Date((x + 10957.5) * 864e5); return t.getHours() + t.getMinutes() / 60; };
    return { auf: std(tr - w / 360), unter: std(tr + w / 360) };
  };
  A.mond = (d) => { const a = (((d / 864e5 - 10962.76) / 29.530588853) % 1 + 1) % 1, voll = (1 - Math.cos(2 * Math.PI * a)) / 2; return voll > 0.985 ? 'Vollmond' : voll < 0.02 ? 'Neumond' : (a < 0.5 ? 'Zunehmender' : 'Abnehmender') + ' Mond, ' + Math.round(voll * 100) + ' %'; };
  const ort = () => (/Shanghai|Chongqing|Urumqi|PRC/.test(A.hierZone()) ? [31.23, 121.47, 'Shanghai'] : [52.52, 13.405, 'Berlin']);
  let standbyB = null;
  A.standby = () => {
    if (standbyB) return; A.schliesse();
    const O = ort(), S = A.sonne(new Date(), O[0], O[1]), P = A.plan(), u = 2 * Math.PI * 43.8;
    const zeit = h('b.uhr'), datum = h('p.sdat'), wann = h('p.swann'), was = h('p.swas'), himmel = h('span'), perle = A.perle('home'), zeiger = A.svg('g', null, A.svg('circle', { cx: 50, cy: 6.2, r: 2.2, class: 'now1' }), A.svg('circle', { cx: 50, cy: 6.2, r: 1.1, class: 'now2' }));
    const bogen = (a, b, k) => A.svg('circle', { cx: 50, cy: 50, r: 43.8, class: k, 'stroke-dasharray': (Math.max(3, b - a) / 1440 * u).toFixed(2) + ' ' + u.toFixed(2), transform: 'rotate(' + (a / 4 + 90) + ' 50 50)' });
    const boegen = P.l.map((b) => bogen(b.von, b.bis, 'bg p-' + A.farbe(b.p))), txt = (x, y, t) => A.svg('text', { x: x, y: y }, t);
    const ring = h('div.stag', perle, A.svg('svg', { viewBox: '0 0 100 100', 'aria-hidden': 'true' }, A.svg('circle', { cx: 50, cy: 50, r: 43.8, class: 'rg1' }), bogen(S.auf * 60, S.unter * 60, 'rg2'), boegen, txt(10.5, 50, '6'), txt(50, 10.8, '12'), txt(89.5, 50, '18'), txt(50, 89.6, '0'), zeiger));
    const regler = h('input', { type: 'range', min: 0, max: 1439, step: 5, 'aria-label': 'Uhrzeit ansehen', oninput: (e) => { hand = +e.target.value; mal(); clearTimeout(zurueck); zurueck = setTimeout(() => { hand = null; mal(); }, 8000); } });
    const b = h('dialog.standby', { 'aria-label': 'Standby' }, h('header', h('span.smarke', A.perle('home', null, 'f-' + (A.z.x.look.perle || 'x')), 'Standby'), h('span.sp'), h('button.pill.ic', { type: 'button', 'aria-label': 'Vollbild', title: 'Vollbild', onclick: () => { try { const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); if (p) p.catch(() => A.sag('Vollbild geht hier nicht.')); } catch (e) { A.sag('Vollbild geht hier nicht.'); } } }, ic('maximize-2')), h('button.pill.ic', { type: 'button', 'aria-label': 'Standby beenden', title: 'Schließen (Esc)', onclick: () => b.close() }, ic('x'))),
      ring, h('main', datum, zeit, wann, was), h('footer', himmel, h('label.sauto', h('span', 'Kommt von selbst nach'), h('select', { onchange: (e) => A.leise('standby', (z) => { z.x.einst.standby = +e.target.value; }) }, [[0, 'nie'], [2, '2 Min.'], [5, '5 Min.'], [15, '15 Min.']].map((x) => h('option', { value: x[0], selected: +A.z.x.einst.standby === x[0] }, x[1])))), h('label.szieh', h('span', 'Durch den Tag ziehen'), regler)));
    let hand = null, zurueck = 0;
    const mal = () => {
      const d = new Date(), m = hand != null ? hand : d.getHours() * 60 + d.getMinutes(), st = m / 60;
      // Die Farben sind für 8:15 bis 15:54 gemischt und werden auf die Sonne von heute gestreckt
      const X = [[0, 0], [S.auf, 8.25], [(S.auf + S.unter) / 2, 12], [S.unter, 15.9], [24, 24]], j = Math.max(0, X.findIndex((x) => x[0] > st) - 1), hh = X[j][1] + (st - X[j][0]) / (X[j + 1][0] - X[j][0]) * (X[j + 1][1] - X[j][1]);
      const i = Math.max(0, K.findIndex((x) => x[0] > hh) - 1), f = (hh - K[i][0]) / (K[i + 1][0] - K[i][0]), teil = (c, n) => parseInt(c.slice(1 + 2 * n, 3 + 2 * n), 16), misch = (n) => [0, 1, 2].map((q) => Math.round(teil(K[i][n], q) * (1 - f) + teil(K[i + 1][n], q) * f)), rgb = (c) => 'rgb(' + c.join(',') + ')';
      const o = misch(1), n = misch(2), lin = (v) => { const w = v / 255; return w <= 0.03928 ? w / 12.92 : Math.pow((w + 0.055) / 1.055, 2.4); }, hell = (p) => [0, 1, 2].reduce((a, q) => a + [0.2126, 0.7152, 0.0722][q] * lin(o[q] * (1 - p) + n[q] * p), 0), farbe = (p) => (hell(p) > 0.181 ? '#06080C' : '#FFFFFF');
      const tag = st >= S.auf && st < S.unter, weg = tag ? (st - S.auf) / (S.unter - S.auf) : ((st < S.auf ? st + 24 : st) - S.unter) / (24 - S.unter + S.auf), a = Math.PI * (1 - weg), g = b.style;
      g.background = 'linear-gradient(180deg,' + rgb(o) + ',' + rgb(n) + ')'; g.setProperty('--t1', farbe(0.06)); g.setProperty('--t2', farbe(0.45)); g.setProperty('--t3', farbe(0.94)); g.setProperty('--glut', rgb(misch(3)));
      b.classList.toggle('dunkel', hell(0.5) <= 0.19); b.classList.toggle('hell', hell(0.5) > 0.19);
      ['c1', 'c2', 'c3', 'v1', 'v2', 'v3'].forEach((k, q) => perle.style.setProperty('--' + k, rgb(misch(q + 3))));
      perle.style.setProperty('--hx', (50 + 27 * Math.cos(a)).toFixed(1) + '%'); perle.style.setProperty('--hy', (50 - 33 * Math.sin(a)).toFixed(1) + '%'); perle.style.setProperty('--gl', (Math.sqrt(Math.max(0, Math.sin(a))) * (tag ? 0.98 : 0.86)).toFixed(2)); perle.style.setProperty('--re', tag ? 0.5 : 0.16);
      zeiger.setAttribute('transform', 'rotate(' + (m / 4 + 180) + ' 50 50)'); zeit.textContent = A.uhr(m); datum.textContent = A.WTL[d.getDay()] + ', ' + d.getDate() + '. ' + A.MO[d.getMonth()];
      const jetzt = P.l.find((x) => m >= x.von && m < x.bis), dann = P.l.find((x) => x.von > m), T = A.termine().find((t) => t.d > A.heute());
      boegen.forEach((e, q) => e.classList.toggle('an', P.l[q] === jetzt));
      wann.textContent = jetzt ? 'Jetzt, noch ' + A.dauer(jetzt.bis - m) : dann ? (dann.von - m < 90 ? 'In ' + A.dauer(dann.von - m) : 'Um ' + A.uhr(dann.von)) : T ? A.wann(T.d).replace(/^./, (x) => x.toUpperCase()) + (T.z ? ', ' + T.z.replace(/^0/, '') : '') : ''; was.textContent = jetzt ? jetzt.t : dann ? dann.t : T ? T.t : 'Für heute ist alles gut';
      himmel.replaceChildren(ic(tag ? 'sun' : 'moon'), O[2] + ': ' + (tag ? (st < 12 ? 'Sonne seit ' + A.uhr(S.auf * 60) : 'Sonne bis ' + A.uhr(S.unter * 60)) : st < S.auf ? 'Sonnenaufgang um ' + A.uhr(S.auf * 60) : A.mond(d.getTime()))); if (hand == null) regler.value = m;
    };
    mal(); const t = setInterval(mal, 5000); standbyB = b;
    // Solange die Uhr da ist, bleibt der Bildschirm an
    let wach = null; const halte = async () => { try { if (navigator.wakeLock && !document.hidden) wach = await navigator.wakeLock.request('screen'); if (!standbyB && wach) wach.release(); } catch (e) { /* dann geht er eben aus */ } }; halte(); document.addEventListener('visibilitychange', halte);
    b.addEventListener('close', () => { clearInterval(t); b.remove(); standbyB = null; document.removeEventListener('visibilitychange', halte); if (wach) wach.release().catch(() => {}); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); });
    A.wurzel().append(b); b.showModal(); b.querySelector('[title^=Schließen]').focus({ preventScroll: true });
  };
})();
