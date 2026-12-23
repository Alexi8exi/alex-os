/* Alex OS: ein Wecker im Hintergrund. Browser bremsen Uhren in verdeckten Fenstern, hier läuft sie genau. */
let t = 0;
onmessage = (e) => { clearTimeout(t); if (e.data > 0) t = setTimeout(() => postMessage(1), e.data); };
