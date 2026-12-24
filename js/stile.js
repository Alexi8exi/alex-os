/* Alex OS: Stile. Zehn Gesichter für dieselbe App, jedes in mehreren Farben, hell und dunkel. Ein Stil ändert Farben, Schrift, Navigation und den Aufbau von Home, nie die Inhalte.
   Das Aussehen steht in stile/. Hier stehen die Liste, das Umziehen und die Auswahl, in js/stilheim.js die Bauteile, die nur ein Stil hat. */
'use strict';

// dunkel: Ohne eigene Wahl ist der Stil dunkel. reihe: Die Projekte stehen unten oder oben, Unterseiten bekommen dort eine eigene Zeile. liste: Widgets stehen untereinander.
// farben: Kennung und Name. Die erste ist die, mit der der Stil gedacht ist, jede andere steht als .w-<kennung> in der Datei des Stils.
A.STILE = [
  { id: '', name: 'Perlen', farben: A.PERLEN },
  { id: 'future', name: 'Future Tech', dunkel: 1, farben: [['', 'Petrol'], ['kobalt', 'Kobalt'], ['ultra', 'Ultraviolett'], ['reaktor', 'Reaktor'], ['magma', 'Magma'], ['graphit', 'Graphit']] },
  { id: 'bento', name: 'Bento', reihe: 1, farben: [['', 'Bunt'], ['sorbet', 'Sorbet'], ['wald', 'Wald'], ['beere', 'Beere'], ['kueste', 'Küste'], ['kreide', 'Kreide']] },
  { id: 'raumglas', name: 'Raumglas', dunkel: 1, farben: [['', 'Abendrot'], ['fjord', 'Fjord'], ['nordlicht', 'Nordlicht'], ['wueste', 'Wüste'], ['ozean', 'Ozean'], ['nebel', 'Nebelwald']] },
  { id: 'stapel', name: 'Kartenstapel', farben: [['', 'Bunt'], ['pastell', 'Pastell'], ['erde', 'Erde'], ['meer', 'Meer'], ['abend', 'Abendsonne'], ['schiefer', 'Schiefer']] },
  { id: 'werkbank', name: 'Werkbank', dunkel: 1, farben: [['', 'Minze'], ['indigo', 'Indigo'], ['bernstein', 'Bernstein'], ['rose', 'Rosé'], ['himmel', 'Himmel'], ['kreide', 'Kreide']] },
  { id: 'iris', name: 'Iris', dunkel: 1, reihe: 1, farben: [['', 'Rubin'], ['saphir', 'Saphir'], ['smaragd', 'Smaragd'], ['bernstein', 'Bernstein'], ['amethyst', 'Amethyst'], ['eis', 'Eis']] },
  { id: 'saeure', name: 'Säuregelb', reihe: 1, farben: [['', 'Gelb'], ['orange', 'Orange'], ['pink', 'Pink'], ['mint', 'Mint'], ['eis', 'Eisblau'], ['flieder', 'Flieder']] },
  { id: 'punktjahr', name: 'Punktjahr', reihe: 1, farben: [['', 'Orange'], ['blau', 'Blau'], ['gruen', 'Grün'], ['himbeer', 'Himbeere'], ['violett', 'Violett'], ['papier', 'Papier']] },
  { id: 'index', name: 'Index', reihe: 1, liste: 1, farben: [['', 'Beton'], ['papier', 'Papier'], ['salbei', 'Salbei'], ['himmel', 'Himmel'], ['rose', 'Rosé'], ['blaupause', 'Blaupause']] }
];

/* ---------- Umziehen ---------- */

const stilVon = (id) => A.STILE.find((s) => s.id && s.id === id) || null, stilLinks = () => [...document.querySelectorAll('link[data-stil]')];
let getragen = stilVon((stilLinks()[0] || { dataset: {} }).dataset.stil), zieht = null;
// Der Stil, der gerade zu sehen ist. null heißt Perlen.
A.stil = () => getragen;
// Gewählt ist, was in den Daten steht. Getragen wird es erst, wenn seine Dateien da sind, so ist nie etwas halb Angezogenes zu sehen.
A.stilWechsel = () => {
  const soll = stilVon(A.z.x.look.stil), id = soll ? soll.id : '';
  if (id === (getragen ? getragen.id : '')) { zieht = null; if (A.hier.lies('stil', '') !== id) A.hier.merk('stil', id || null); return; }
  if (!soll) { stilLinks().forEach((l) => l.remove()); getragen = zieht = null; A.hier.merk('stil', null); return; }
  if (zieht === id) return;
  zieht = id;
  const alt = stilLinks(), neu = ['alle', id].map((d) => h('link', { rel: 'stylesheet', href: 'stile/' + d + '.css', media: 'not all', 'data-stil': id }));
  Promise.all(neu.map((l) => new Promise((ja, nein) => { l.onload = ja; l.onerror = nein; document.head.append(l); }))).then(() => {
    if (zieht !== id) { neu.forEach((l) => l.remove()); return; }
    alt.forEach((l) => l.remove()); neu.forEach((l) => { l.media = 'all'; });
    getragen = soll; zieht = null; A.male();
  }, () => { neu.forEach((l) => l.remove()); zieht = null; A.sag('Dieser Stil lässt sich gerade nicht laden.'); });
};

/* ---------- Farbe, hell und dunkel ---------- */

// Jeder Stil merkt sich seine eigene Farbe. Bei Perlen ist es die Perle auf Home.
const farbeVon = (S) => { const l = A.z.x.look, k = S && S.id ? (l.farben || {})[S.id] : l.perle; return (S || A.STILE[0]).farben.some((f) => f[0] === k) ? k : ''; };
const nimmFarbe = (S, k) => A.tu('Farbe gewechselt', (z) => { const l = z.x.look; if (!S || !S.id) l.perle = k; else { l.farben = l.farben || {}; if (k) l.farben[S.id] = k; else delete l.farben[S.id]; } });
// auto, hell oder dunkel. Perlen richtet sich nach dem Gerät und merkt sich die Wahl nur dort. Ein Stil bleibt ohne Wahl so, wie er gedacht ist, und nimmt sie auf alle Geräte mit.
const LICHT = [['auto', 'Gerät'], ['hell', 'Hell'], ['dunkel', 'Dunkel']], istLicht = (t) => LICHT.some((x) => x[0] === t);
A.licht = () => { const S = A.stil(), t = S ? (A.z.x.look.licht || {})[S.id] : A.hier.lies('thema', 'auto'); return istLicht(t) ? t : !S ? 'auto' : S.dunkel ? 'dunkel' : 'hell'; };
A.setzLicht = (t) => { const S = A.stil(); if (S) A.tu('Hell und dunkel gewechselt', (z) => { (z.x.look.licht = z.x.look.licht || {})[S.id] = t; }); else { A.hier.merk('thema', t); A.male(); } };
A.stilKlassen = () => { const S = getragen, f = farbeVon(S); return 'stil stil-' + S.id + (f ? ' w-' + f : ''); };
// Der Rand des Fensters bekommt die Farbe des Grundes. Die Farben stehen nur in der CSS-Datei, hier werden sie einmal ausgerechnet.
const rand = new Map();
A.stilRand = (d) => {
  const k = A.stilKlassen() + d, sonst = d ? '#0C0E13' : '#EEF1F5'; if (rand.has(k)) return rand.get(k);
  const fehlt = stilLinks().find((l) => !l.sheet); if (fehlt) { fehlt.onload = () => (A.bereit ? A.male() : A.kleide()); return sonst; } // beim Öffnen kann die Datei noch unterwegs sein
  const c = getComputedStyle(id$('os')), x = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  x.fillStyle = sonst; x.fillStyle = (c.getPropertyValue('--rahmen') || c.getPropertyValue('--bg1')).trim(); x.fillRect(0, 0, 1, 1); // versteht der Browser die Farbe nicht, bleibt die erste stehen
  const f = '#' + [...x.getImageData(0, 0, 1, 1).data].slice(0, 3).map((n) => n.toString(16).padStart(2, '0')).join(''); rand.set(k, f); return f;
};
// js/kleid.js zeigt beim nächsten Öffnen gleich diese Farbe, auch wenn das Gerät inzwischen von hell auf dunkel gewechselt hat
let gemerkt = '';
A.merkRand = (d, f) => {
  const k = getragen ? A.stilKlassen() : '', t = A.licht(), e = document.documentElement; e.classList.remove('gleich'); e.style.background = '';
  const neu = [k, t, d, f].join(); if (neu === gemerkt) return; gemerkt = neu;
  const alt = A.hier.lies('rand', {}); A.hier.merk('rand', Object.assign(alt.k === k ? alt : { k: k }, { t: t, [d ? 'dunkel' : 'hell']: f }));
};

/* ---------- Auswahl: unten eine Reihe kleiner Bilder und die Farben dazu, darüber sieht man die App gleich im neuen Kleid ---------- */

const PUNKTE = 'fill="none" stroke-linecap="round" stroke-dasharray="0 8.6" stroke-width="5.4"';
const BILD = {
  '': '<defs><radialGradient id="sbp" cx=".34" cy=".26"><stop stop-color="#fff"/><stop offset=".5" stop-color="#cdd5df"/><stop offset="1" stop-color="#6f7b8b"/></radialGradient></defs><path fill="#dbe2ec" d="M0 0h160v100H0z"/><rect x="50" y="11" width="98" height="78" rx="13" fill="#fff" opacity=".78"/><path stroke="#11161d" stroke-width="4" stroke-linecap="round" d="M66 29h34"/><path stroke="#9aa5b3" stroke-width="3" stroke-linecap="round" d="M66 47h62M66 59h50M66 71h57"/><circle cx="30" cy="80" r="33" fill="url(#sbp)"/>',
  future: '<path fill="#07161b" d="M0 0h160v100H0z"/><circle cx="80" cy="50" r="34" fill="#123640"/><g fill="none"><circle cx="80" cy="50" r="42" stroke="#4d828d" stroke-width="4" stroke-dasharray="1 3.4"/><circle cx="80" cy="50" r="33" stroke="#1d4650" stroke-width="4"/><circle cx="80" cy="50" r="33" stroke="#6fdce8" stroke-width="4" stroke-dasharray="74 400" transform="rotate(-90 80 50)"/><path stroke="#ff7a3c" stroke-width="2.4" d="m97 67 14 14"/><path stroke="#e8f8fa" stroke-width="3.4" stroke-linecap="round" d="M66 50h28"/><path stroke="#4d828d" stroke-width="2.6" stroke-linecap="round" d="M10 34h22M10 46h17M10 58h20M128 34h22M128 46h16M128 58h20"/></g>',
  bento: '<path fill="#e9eaee" d="M0 0h160v100H0z"/><rect x="8" y="8" width="70" height="32" rx="8" fill="#1f3bff"/><rect x="83" y="8" width="69" height="32" rx="8" fill="#bfe3ff"/><rect x="8" y="45" width="56" height="47" rx="8" fill="#fff"/><rect x="69" y="45" width="36" height="47" rx="8" fill="#ff5533"/><circle cx="87" cy="70" r="13" fill="#ffb27a"/><rect x="110" y="45" width="42" height="26" rx="8" fill="#ffd84a"/><rect x="110" y="76" width="42" height="16" rx="8" fill="#15161a"/><path stroke="#fff" stroke-width="6" stroke-linecap="round" d="M20 24h26"/><path stroke="#c9ccd6" stroke-width="4" stroke-linecap="round" d="M18 58h34M18 69h26M18 80h30"/>',
  raumglas: '<defs><linearGradient id="sbr" x2="0" y2="1"><stop stop-color="#f3b98d"/><stop offset=".3" stop-color="#d98a7c"/><stop offset=".55" stop-color="#7a6a86"/><stop offset=".8" stop-color="#1d3a45"/><stop offset="1" stop-color="#0e232b"/></linearGradient></defs><path fill="url(#sbr)" d="M0 0h160v100H0z"/><circle cx="112" cy="30" r="9" fill="#ffe3bd"/><path fill="#22404c" d="M0 72c30-16 50-10 80-2s52-14 80-8v38H0z"/><path fill="#fff" opacity=".26" d="m20 24 32 6v42l-32 7zM140 24l-32 6v42l32 7z"/><rect x="58" y="22" width="44" height="58" rx="8" fill="#fff" opacity=".34"/><path stroke="#fff" stroke-width="3.4" stroke-linecap="round" d="M67 36h20M67 48h26M67 58h18"/>',
  stapel: '<path fill="#f3f4f7" d="M0 0h160v100H0z"/><path stroke="#17181c" stroke-width="7" stroke-linecap="round" d="M14 30h38"/><path stroke="#a5a9b5" stroke-width="3.4" stroke-linecap="round" d="M13 47h42M13 58h34M13 69h38"/><rect x="72" y="8" width="78" height="60" rx="9" fill="#ff8fc4"/><rect x="72" y="22" width="78" height="60" rx="9" fill="#9b6bff"/><rect x="72" y="36" width="78" height="60" rx="9" fill="#3f86ff"/><rect x="72" y="50" width="78" height="60" rx="9" fill="#25b981"/><rect x="72" y="64" width="78" height="60" rx="9" fill="#17181c"/><path stroke="#fff" stroke-width="3.4" stroke-linecap="round" d="M82 78h36M82 89h26"/>',
  werkbank: '<path fill="#0b0c0e" d="M0 0h160v100H0z"/><g fill="#131417" stroke="#30333a"><rect x="6.5" y="6.5" width="32" height="87" rx="5"/><rect x="43.5" y="6.5" width="110" height="14" rx="5"/><rect x="43.5" y="25.5" width="66" height="68" rx="5"/><rect x="114.5" y="25.5" width="39" height="68" rx="5"/></g><g stroke-width="3" stroke-linecap="round"><path stroke="#53e0a5" d="M13 21h14M52 38h14"/><path stroke="#6b707b" d="M13 32h17M13 43h13M13 54h16M52 50h44M52 62h36M52 74h40M122 38h20M122 50h15M122 62h22"/></g>',
  iris: '<defs><radialGradient id="sbi"><stop stop-color="#000"/><stop offset=".3" stop-color="#1a0508"/><stop offset=".55" stop-color="#7d1420"/><stop offset="1" stop-color="#2b080d"/></radialGradient></defs><path fill="#0b0305" d="M0 0h160v100H0z"/><circle cx="80" cy="47" r="32" fill="url(#sbi)"/><g fill="none"><circle cx="80" cy="47" r="24" stroke="#ff3448" stroke-width="13" stroke-dasharray=".8 2.4" opacity=".75"/><path stroke="#ff3448" stroke-width="3" d="M44 27a41 41 0 0 1 30-21M116 27A41 41 0 0 0 86 6"/><path stroke="#47e0d0" stroke-width="3" d="M116 67a41 41 0 0 1-30 21"/><path stroke="#ff3448" stroke-width="1.4" d="M8 92h144"/><path stroke="#ff3448" stroke-width="3" d="M66 92h28"/></g><circle cx="80" cy="47" r="10"/><path fill="#ffc9cc" opacity=".8" d="M10 32h20v3H10zM10 41h15v3H10zM10 50h18v3H10zM130 32h20v3h-20zM130 41h13v3h-13zM130 50h17v3h-17z"/>',
  saeure: '<path fill="#e3f51c" d="M0 0h160v100H0z"/><path stroke="#0a0a0a" stroke-width="7" d="m-2 11 12-12M12 11 24-1M26 11 38-1M40 11 52-1M54 11 66-1M68 11 80-1M82 11 94-1M96 11l12-12M110 11l12-12M124 11l12-12M138 11l12-12M152 11l12-12"/><g fill="#0a0a0a"><path d="M10 24h12v14h9V24h12v52H31V50h-9v26H10zM50 24h34v52H50zM96 60h54l0 32h-42l-12-10z"/></g><path fill="#e3f51c" d="M62 36h10v28H62z"/><path fill="#2a22ff" d="M16 44h34v10H16zM56 44h34v10H56z"/><path stroke="#e3f51c" stroke-width="3" d="M104 70h30M104 79h22"/><path stroke="#0a0a0a" stroke-width="2.4" d="M100 22v26M105 22v26M113 22v26M117 22v26M125 22v26M133 22v26M137 22v26M145 22v26"/>',
  punktjahr: '<path fill="#fcfcfc" d="M0 0h160v100H0z"/><path stroke="#161616" ' + PUNKTE + ' d="M16 34h121M16 42.6h121M16 51.2h121M16 59.8h121M16 68.4h121M16 77h112M16 85.6h112"/><path stroke="#d5d5d5" ' + PUNKTE + ' d="M136.400 77h9M136.400 85.600h9M145 34h.1M145 42.6h.1M145 51.2h.1M145 59.800h.1M145 68.400h.1"/><circle cx="128" cy="85.6" r="4.6" fill="#ff4a1c"/><path stroke="#161616" stroke-width="4" stroke-linecap="round" d="M15 17h28"/><path stroke="#a9a9a9" stroke-width="2.6" stroke-linecap="round" d="M96 17h12M116 17h12M136 17h10"/>',
  index: '<path fill="#dfe1e0" d="M0 0h160v100H0z"/><g fill="#000"><path d="M8 11h22v3.400H8zM46 11h27v3.400H46zM84 11h19v3.400H84zM122 11h25v3.400h-25zM46 26h50v3.400H46zM46 35h43v3.400H46zM46 44h54v3.400H46zM46 62h36v3.400H46zM46 71h45v3.400H46zM8 26h16v3.400H8zM8 62h20v3.400H8z"/><path d="M8 88h18v3.400H8zM46 88h15v3.400H46zM84 88h20v3.400H84zM122 88h13v3.400h-13z"/></g><path fill="#8d9190" d="M122 26h15v3.400h-15zM122 35h19v3.400h-19zM122 44h12v3.400h-12zM122 62h17v3.400h-17zM122 71h14v3.400h-14z"/>'
};
const stilBild = (id) => { const s = A.svg('svg', { viewBox: '0 0 160 100', 'aria-hidden': 'true' }); s.innerHTML = BILD[id]; return s; }; // feste Zeichenwege von oben
A.stilAuf = () => {
  const stile = h('div.stilw', { role: 'radiogroup', 'aria-label': 'Stil' }), farben = h('div.farbw', { role: 'radiogroup', 'aria-label': 'Farbe' }), licht = h('div.seg.lichtw', { role: 'group', 'aria-label': 'Hell und dunkel' });
  // Eine Reihe zum Auswählen: ein Klick oder die Pfeiltasten, die Wahl gilt sofort
  const reihe = (k, l, ist, nimm, bau) => {
    const drin = k.contains(document.activeElement);
    k.replaceChildren(...l.map((x) => { const an = x.id === ist, b = bau(x, an); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(an)); b.tabIndex = an ? 0 : -1; b.onclick = () => { if (!an) nimm(x.id); }; return b; }));
    k.onkeydown = (e) => { const r = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key]; if (!r) return; e.preventDefault(); nimm(l[(l.findIndex((x) => x.id === ist) + r + l.length) % l.length].id); };
    const an = k.querySelector('[aria-checked=true]'); if (drin) an.focus({ preventScroll: true });
    if (k.scrollWidth > k.clientWidth) k.scrollTo({ left: an.offsetLeft - k.clientWidth / 2 + an.offsetWidth / 2, behavior: drin ? 'smooth' : 'auto' });
  };
  const mal = () => {
    const gewaehlt = stilVon(A.z.x.look.stil) || A.STILE[0], S = A.stil() || A.STILE[0], d = A.dunkel() ? 'dunkel' : 'hell', fk = licht.contains(document.activeElement);
    reihe(stile, A.STILE, gewaehlt.id, (id) => A.tu('Stil gewechselt', (z) => { if (id) z.x.look.stil = id; else delete z.x.look.stil; }), (s, an) => h('button.stilk', { 'data-st': s.id }, stilBild(s.id), h('span', an ? ic('check') : '', s.name)));
    reihe(farben, S.farben.map((f) => ({ id: f[0], name: f[1] })), farbeVon(S), (id) => nimmFarbe(S, id), (f) => h('button.farbk', { 'data-fa': f.id }, S.id ? h('i.stil.' + d + (f.id ? '.w-' + f.id : '')) : h('i.perle.l-home.f-' + (f.id || 'x')), h('span', f.name)));
    licht.replaceChildren(...LICHT.map((x) => h('button', { type: 'button', 'data-li': x[0], 'aria-pressed': String(A.licht() === x[0]), onclick: () => A.setzLicht(x[0]) }, x[1])));
    if (fk) licht.querySelector('[aria-pressed=true]').focus({ preventScroll: true });
  };
  const b = A.blatt({ titel: 'Stil und Farbe', klasse: 'stilb', inhalt: [stile, h('div.stilf', farben, licht)], beimZu: () => A.beiMale.delete(mal) });
  A.beiMale.add(mal); mal(); requestAnimationFrame(mal);
  return b;
};
