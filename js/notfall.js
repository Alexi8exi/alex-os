/* Alex OS: der Rückweg, wenn eine neue Fassung nicht startet. Lädt zuerst und hängt von nichts anderem ab. */
'use strict';
setTimeout(() => {
  const s = navigator.serviceWorker && navigator.serviceWorker.controller; if (document.documentElement.dataset.da === '1' || !s) return;
  const k = new MessageChannel();
  k.port1.onmessage = (e) => {
    const alt = e.data.alt; if (document.documentElement.dataset.da === '1' || (!alt && !e.data.vorige)) return;
    const d = document.createElement('div'), a = document.createElement('a');
    d.setAttribute('role', 'alert'); d.style.cssText = 'position:fixed;left:16px;right:16px;bottom:24px;z-index:99;margin:auto;max-width:440px;padding:18px 20px;border-radius:22px;background:#10151C;color:#fff;font:16px/1.45 system-ui,sans-serif;box-shadow:0 12px 40px rgba(0,0,0,.3)';
    d.textContent = 'Alex OS startet nicht richtig. Deine Daten sind sicher.'; a.href = alt ? '?neue' : '?vorige'; a.textContent = alt ? 'Die neue Fassung starten' : 'Die vorige Fassung starten'; a.style.cssText = 'display:block;margin-top:10px;color:#fff;font-weight:600';
    d.append(a); document.body.append(d);
  };
  s.postMessage({ was: 'fassungen' }, [k.port2]);
}, 12000);
