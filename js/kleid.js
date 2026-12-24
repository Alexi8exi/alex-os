/* Alex OS: sorgt dafür, dass beim Öffnen nichts aufblitzt. Bis die App gezeichnet ist, steht nur die Farbe da, die ihr Rand zuletzt hatte, und der gewählte Stil hängt schon an. Was es an Stilen gibt, steht in js/stile.js. */
'use strict';
(() => {
  const lies = (k) => { try { return JSON.parse(localStorage.getItem('alex-os-' + k)); } catch (e) { return null; } };
  const r = lies('rand') || {}, f = r[r.t === 'auto' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dunkel' : 'hell') : r.t];
  if (/^#[0-9a-f]{6}$/i.test(f)) { const e = document.documentElement; e.style.background = f; e.classList.add('gleich'); document.querySelector('meta[name=theme-color]').content = f; }
  const n = lies('stil');
  if (typeof n !== 'string' || !/^[a-z]+$/.test(n)) return;
  for (const d of ['alle', n]) {
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'stile/' + d + '.css'; l.dataset.stil = n;
    l.setAttribute('blocking', 'render'); document.head.append(l);
  }
})();
