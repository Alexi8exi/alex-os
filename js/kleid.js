/* Alex OS: hängt den gewählten Stil an, noch bevor die Seite zum ersten Mal erscheint, damit nichts aufblitzt. Was es gibt, steht in js/stile.js. */
'use strict';
(() => {
  let n = ''; try { n = JSON.parse(localStorage.getItem('alex-os-stil') || '""'); } catch (e) { /* dann Perlen */ }
  if (typeof n !== 'string' || !/^[a-z]+$/.test(n)) return;
  for (const d of ['alle', n]) {
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'stile/' + d + '.css'; l.dataset.stil = n;
    l.setAttribute('blocking', 'render'); document.head.append(l);
  }
})();
