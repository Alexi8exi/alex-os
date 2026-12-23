/* Alex OS: Fokus. Erst ein To-do wählen, dann sind nur noch dieses To-do und die Zeit da. */
'use strict';

/* ---------- Die Uhr läuft weiter, auch wenn die Seite neu lädt ---------- */

A.uhrStand = () => A.u.uhr || null;
const uhrMerke = () => { A.hier.merk('uhr', A.u.uhr || null); weckeUm(); };
const uhrRest = (u) => (u.rest != null ? u.rest : u.bis - Date.now());
let wecker = null;
const weckeUm = () => { const u = A.u.uhr; if (!wecker) { try { wecker = new Worker('js/wecker.js'); wecker.onmessage = () => A.uhrTick(); } catch (e) { return; } } wecker.postMessage(u && u.rest == null ? Math.max(1, u.bis - Date.now() + 40) : 0); };
A.uhrLade = () => {
  const u = A.hier.lies('uhr', null);
  A.u.uhr = u && typeof u.lang === 'number' && (u.rest != null || typeof u.bis === 'number') ? u : null;
  if (A.u.uhr) weckeUm();
  setInterval(A.uhrTick, 500);
};
// Fokuszeit zählt für das Projekt, Unterseiten zählen für ihren Tab
A.fokusBuche = (p, min) => { let s = A.seite(p); while (s && s.eltern && A.seite(s.eltern)) s = A.seite(s.eltern); const f = A.z.x.fokus, d = A.heute(), k = s ? s.id : 'home'; f[d] = f[d] || {}; f[d][k] = (f[d][k] || 0) + min; };
A.uhrLos = (o) => {
  A.u.uhr = { p: o.p, t: o.t || '', id: o.id || '', art: o.art || 'fokus', lang: o.min, bis: Date.now() + o.min * 6e4, rest: null };
  A.u.vorbei = null; uhrMerke(); gong(0); if (A.u.uhr.art === 'fokus') { spiele(A.hier.lies('klang', 0)); erlaube(); } else spiele(0);
  A.male(); if (!o.still) A.fokusAuf();
};
A.uhrHalt = () => { const u = A.u.uhr; if (!u) return; if (u.rest != null) { u.bis = Date.now() + u.rest; u.rest = null; if (u.art === 'fokus') spiele(A.hier.lies('klang', 0)); } else { u.rest = Math.max(0, u.bis - Date.now()); spiele(0); } uhrMerke(); A.male(); malFokus(); };
A.uhrPlus = (min) => { const u = A.u.uhr; if (!u) return; u.lang += min; if (u.rest != null) u.rest += min * 6e4; else u.bis += min * 6e4; uhrMerke(); A.uhrTick(); };
A.uhrEnde = (fertig) => {
  const u = A.u.uhr; if (!u) return;
  const min = fertig ? u.lang : Math.floor((u.lang * 6e4 - Math.max(0, uhrRest(u))) / 6e4);
  A.u.uhr = null; uhrMerke(); spiele(0);
  if (u.art !== 'pause' && min >= 5) A.tu('Fokuszeit', () => A.fokusBuche(u.p, min)); else A.male();
  if (fertig) { gong(1); melde(u.art === 'pause' ? 'Pause vorbei' : 'Geschafft', u.art === 'pause' ? 'Bereit für die nächste Runde?' : A.dauer(min) + ' ' + A.pname(u.p)); }
  if (fertig || (min >= 5 && u.art !== 'pause')) { A.u.vorbei = Object.assign({ min: min }, u); A.fokusAuf(); return; }
  if (fokusB) fokusB.close();
  if (u.art !== 'pause') A.sag('Unter fünf Minuten zählen nicht');
};
A.uhrTick = () => {
  const u = A.u.uhr; if (!u) return; const r = uhrRest(u);
  if (r <= 0) { A.uhrEnde(true); return; }
  const s = Math.ceil(r / 1000), t = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'), a = 1 - r / (u.lang * 6e4);
  document.querySelectorAll('[data-uhr=zeit]').forEach((e) => { if (e.textContent !== t) e.textContent = t; });
  document.querySelectorAll('[data-uhr=ring] .rb').forEach((e) => { const l = 2 * Math.PI * +e.getAttribute('r'); e.setAttribute('stroke-dasharray', (l * Math.max(0.001, a)).toFixed(2) + ' ' + l.toFixed(2)); });
};

/* ---------- Klang: zwei weiche Töne am Ende, Regen oder Meer währenddessen. Alles entsteht im Browser. ---------- */

let ton = null, laut = null;
const horch = () => { ton = ton || new (window.AudioContext || window.webkitAudioContext)(); if (ton.state === 'suspended') ton.resume(); return ton; };
const gong = (an) => { try { const c = horch(); if (!an) return; [[523.25, 0], [783.99, 0.28]].forEach((x) => { const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + x[1]; o.frequency.value = x[0]; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.12, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6); o.connect(g).connect(c.destination); o.start(t); o.stop(t + 1.7); }); } catch (e) { /* dann eben leise */ } };
const spiele = (k) => {
  if (laut) { const l = laut; laut = null; try { l.g.gain.cancelScheduledValues(ton.currentTime); l.g.gain.setTargetAtTime(0, ton.currentTime, 0.25); setTimeout(() => l.q.stop(), 1500); } catch (e) { /* schon still */ } }
  if (!k) return;
  try {
    const c = horch(), n = c.sampleRate * 5, m = c.sampleRate, roh = new Float32Array(n + m), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    let l = 0; for (let i = 0; i < n + m; i += 1) { const w = Math.random() * 2 - 1; l = (l + 0.02 * w) / 1.02; roh[i] = k === 1 ? w * 0.4 + l : l * 3; }
    for (let i = 0; i < n; i += 1) d[i] = i < m ? roh[i] * (i / m) + roh[n + i] * (1 - i / m) : roh[i]; // Anfang und Ende gehen ineinander über
    const q = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    q.buffer = b; q.loop = true; f.type = k === 1 ? 'bandpass' : 'lowpass'; f.frequency.value = k === 1 ? 2400 : 480;
    g.gain.setValueAtTime(0, c.currentTime); g.gain.linearRampToValueAtTime(k === 1 ? 0.16 : 0.42, c.currentTime + 1.5);
    q.connect(f).connect(g);
    if (k === 2) { const w = c.createGain(), o = c.createOscillator(), t = c.createGain(); w.gain.value = 0.62; o.frequency.value = 0.11; t.gain.value = 0.36; o.connect(t).connect(w.gain); g.connect(w).connect(c.destination); o.start(); } else g.connect(c.destination);
    q.start(); laut = { q: q, g: g };
  } catch (e) { laut = null; }
};

/* ---------- Meldungen, auch wenn das Fenster verdeckt ist ---------- */

const erlaube = () => { try { if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission(); } catch (e) { /* ohne Meldungen geht es auch */ } };
const melde = async (titel, text) => {
  if (document.visibilityState === 'visible' || !('Notification' in window) || Notification.permission !== 'granted') return;
  const o = { body: text, icon: 'symbole/app-192.png', badge: 'symbole/marke-96.png', tag: 'alex-os', lang: 'de' };
  try { const r = await navigator.serviceWorker.getRegistration(); if (r) await r.showNotification(titel, o); else new Notification(titel, o); } catch (e) { /* dann bleibt es beim Ton */ }
};
// Fünf Minuten vor einem Termin meldet sich die App
const gemeldet = new Set();
A.terminNah = (m) => A.termine(null, A.heute()).filter((t) => t.d === A.heute() && t.z && A.min(t.z) - m > 0 && A.min(t.z) - m <= 5 && !gemeldet.has(t.id)).forEach((t) => { gemeldet.add(t.id); const s = 'In ' + (A.min(t.z) - m) + ' Minuten: ' + t.t; A.sag(s, { knopf: 'Ansehen', tu: () => A.terminFrage(t.id) }); if (A.u.uhr) gong(1); melde(s, A.dataliste([t.ort, A.uhr(A.min(t.z)) + ' Uhr'])); });

/* ---------- Die Ansicht ---------- */

let fokusB = null, wahl = null, atemT = 0, wach = null;
const haltWach = async (an) => { try { if (an && !wach) { wach = await navigator.wakeLock.request('screen'); wach.addEventListener('release', () => { wach = null; }); } else if (!an && wach) wach.release(); } catch (e) { wach = null; } };
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && fokusB && A.u.uhr) haltWach(true); });
const passend = (t) => (t && t.min > 70 ? 90 : t && t.min > 37 ? 50 : 25);

A.fokusStart = (id) => { if (A.u.uhr) { A.fokusAuf(); return; } A.u.vorbei = null; wahl = { id: id || '', min: passend(id && A.z.todos[id]) }; A.fokusAuf(); };
A.fokusAuf = () => {
  if (!A.u.uhr && !A.u.vorbei && !wahl) wahl = { id: '', min: 25 };
  if (!fokusB || !fokusB.isConnected) {
    A.schliesse(); fokusB = h('dialog.fokus', { 'aria-label': 'Fokus' });
    fokusB.addEventListener('close', () => { clearTimeout(atemT); haltWach(false); fokusB.remove(); fokusB = null; A.u.vorbei = null; wahl = null; });
    A.wurzel().append(fokusB); malFokus(); A.zeige(fokusB); const e = fokusB.querySelector('[data-erst]'); if (e) e.focus({ preventScroll: true });
  } else malFokus();
};
const KLANG = [['volume-x', 'Stille'], ['cloud-rain', 'Regen'], ['waves', 'Meer']];
const setzeKlang = (i) => { A.hier.merk('klang', i); spiele(i && (!A.u.uhr || (A.u.uhr.rest == null && A.u.uhr.art === 'fokus')) ? i : 0); if (i && !A.u.uhr) setTimeout(() => { if (!A.u.uhr) spiele(0); }, 4000); malFokus(); }; // vor dem Start nur eine Hörprobe
const scheibe = (p, zeit, laeuft) => h('div.linse' + (laeuft ? '.gross' : ''), laeuft ? { 'data-uhr': 'ring' } : {}, A.perle(A.farbe(p)), A.ring(0.0001, 1.6, h('b.big', laeuft ? { 'data-uhr': 'zeit' } : {}, zeit)));

const malFokus = () => {
  if (!fokusB) return;
  const u = A.u.uhr, v = A.u.vorbei, hell = A.themaKnopf(() => malFokus()), k = A.hier.lies('klang', 0), art = u ? 'laeuft' : v ? 'danach' : wahl.atem ? 'atmet' : 'waehlt';
  const zu = h('button.pill.ic', { type: 'button', 'aria-label': u ? 'Verkleinern, der Fokus läuft weiter' : 'Schließen', title: u ? 'Verkleinern' : 'Schließen', onclick: () => fokusB.close() }, ic(u ? 'minimize-2' : 'x'));
  const setz = (p, ...kinder) => {
    const f = A.farbe(p), alt = document.activeElement && fokusB.contains(document.activeElement) ? document.activeElement.dataset.fk : null; fokusB.className = 'fokus ' + art + ' p-' + f + ' l-' + f;
    fokusB.replaceChildren(h('header.fkopf', h('b.immer', { 'data-jetzt': 'zeit' }, A.uhr(new Date().getHours() * 60 + new Date().getMinutes())), h('b.nurh', 'Fokus'), h('span.sp'), h('div.seg.kl', { role: 'group', 'aria-label': 'Klang' }, KLANG.map((x, i) => h('button', { type: 'button', 'aria-pressed': String(k === i), 'aria-label': 'Klang: ' + x[1], title: x[1], 'data-fk': 'kl' + i, onclick: () => setzeKlang(i) }, ic(x[0])))), hell, zu), ...kinder);
    if (alt) { const e = fokusB.querySelector('[data-fk="' + alt + '"]'); if (e) e.focus({ preventScroll: true }); }
    A.uhrTick();
  };
  haltWach(!!u && u.rest == null);
  if (u) {
    const pause = u.art === 'pause', t = u.id && A.z.todos[u.id];
    setz(u.p, h('main', h('p.fwo', h('i.dot'), pause ? 'Pause' : A.pname(u.p)), h('h1', pause ? 'Steh auf, schau raus, trink was.' : u.t || 'Fokus'), scheibe(u.p, '', true),
      h('div.reihe', h('button.pill.go', { type: 'button', 'data-fk': 'ende', onclick: () => A.uhrEnde(false) }, pause ? 'Pause beenden' : 'Fertig'), h('button.pill', { type: 'button', 'data-fk': 'halt', onclick: A.uhrHalt }, u.rest != null ? 'Weiter' : pause ? 'Anhalten' : 'Pause'), h('button.pill', { type: 'button', 'data-fk': 'plus', onclick: () => A.uhrPlus(5) }, ic('plus'), '5 Min.'), t && !pause ? h('button.pill', { type: 'button', 'data-fk': 'notiz', onclick: () => A.todoFrage(u.id) }, ic('notebook-pen'), 'Notizen') : '')),
    pause ? '' : h('form.park', { onsubmit: (e) => { e.preventDefault(); const i = e.target.querySelector('input'), x = i.value.trim(); if (!x) return; i.value = ''; A.tu('Gedanke geparkt', () => A.neuesTodo({ t: x, p: 'home' }), { sag: 'Geparkt, liegt in deiner Inbox' }); } }, h('input', { type: 'text', placeholder: 'Gedanke? Parken und weitermachen', 'aria-label': 'Gedanken parken', 'data-fk': 'park', enterkeyhint: 'done', autocomplete: 'off' })));
  } else if (v) {
    const t = v.id && A.z.todos[v.id], P = v.min >= 75 ? 20 : v.min >= 40 ? 10 : 5, n = Math.floor(v.min / 25), pause = v.art === 'pause';
    const nach = () => { A.u.vorbei = null; wahl = { id: t && !t.ok ? t.id : '', min: pause ? 25 : passend({ min: v.lang }) }; malFokus(); };
    setz(v.p, h('main', h('div.linse.fertig', A.perle(A.farbe(v.p)), ic('check')), h('h1', pause ? 'Pause vorbei' : 'Geschafft'), h('p.s', pause ? 'Bereit für die nächste Runde?' : A.dauer(v.min) + ' für ' + A.pname(v.p) + '.' + (n === 1 ? ' Eine Perle fällt ins Glas.' : n > 1 ? ' ' + n + ' Perlen fallen ins Glas.' : '')),
      h('div.reihe', t && !t.ok && !pause ? h('button.pill.go', { type: 'button', 'data-erst': '1', onclick: () => { A.hake(t.id); malFokus(); } }, ic('check'), 'To-do erledigt') : '', pause ? '' : h('button.pill', { type: 'button', onclick: () => A.uhrLos({ min: P, p: v.p, id: v.id, t: v.t, art: 'pause' }) }, ic('coffee'), P + ' Minuten Pause'), h('button.pill' + (pause ? '.go' : ''), { type: 'button', onclick: nach }, ic('play'), 'Nächste Runde'))));
  } else if (wahl.atem) {
    const a = wahl.atem;
    setz(wahl.p, h('main', h('p.fwo', Math.ceil(a / 2) + ' von 3'), h('h1', a % 2 ? 'Einatmen' : 'Ausatmen'), h('div.atmer' + (a % 2 ? '.rein' : '.raus'), A.perle(A.farbe(wahl.p))), h('button.lnk', { type: 'button', 'data-erst': '1', onclick: () => leg(true) }, 'Überspringen', ic('chevron-right'))));
  } else {
    const drei = A.heuteDrei().offen, heute = A.fuerHeute(), alle = drei.concat(heute.filter((t) => !drei.includes(t)), A.offeneTodos().filter((t) => !heute.includes(t))), gew = wahl.id && A.z.todos[wahl.id], n = wahl.mehr ? 80 : A.breit() ? 6 : 5;
    if (!gew && alle.length && !wahl.mehr) { wahl.id = alle[0].id; wahl.min = wahl.fest || passend(alle[0]); malFokus(); return; }
    const zeig = (gew && !alle.slice(0, n).includes(gew) ? [gew] : []).concat(alle).filter((t, i, l) => l.indexOf(t) === i).slice(0, n), nimm = (t) => { wahl.id = t.id; wahl.min = wahl.fest || passend(t); malFokus(); };
    setz(gew ? gew.p : 'home', h('main', h('section.flinks', h('h1', 'Worauf willst du dich fokussieren?'),
      h('div.fliste', { role: 'radiogroup', 'aria-label': 'To-do wählen' }, zeig.map((t) => h('button.pk.p-' + A.farbe(t.p), { type: 'button', role: 'radio', 'aria-checked': String(wahl.id === t.id), 'data-fk': 'pk' + t.id, 'data-erst': wahl.id === t.id ? '1' : null, onclick: () => nimm(t) }, h('i'), h('b', t.t), h('span', h('em', A.pname(t.p) + (t.min ? ' · ' : '')), t.min ? A.dauer(t.min) : ''))), !alle.length || wahl.mehr ? A.neuZeile('Etwas anderes', (x) => { A.tu('To-do angelegt', () => { wahl.id = A.neuesTodo(Object.assign(A.lies(x, 'home'), { st: true })); wahl.mehr = false; }); malFokus(); }, 'fneu') : ''),
      h('div.reihe.flinks2', alle.length > 1 ? h('button.lnk', { type: 'button', 'data-fk': 'dice', onclick: () => { const l = alle.filter((t) => t.id !== wahl.id).slice(0, 8); nimm(l[Math.floor(Math.random() * l.length)]); } }, ic('dices'), 'Entscheide für mich') : '', !wahl.mehr && alle.length ? h('button.lnk', { type: 'button', 'data-fk': 'mehr', onclick: () => { wahl.mehr = true; malFokus(); const i = fokusB.querySelector('.neuz input'); if (i && A.breit()) i.focus(); } }, ic('plus'), 'Anderes To-do') : '')),
    h('section.frechts', scheibe(gew ? gew.p : 'home', wahl.min + ':00'), h('div.seg', { role: 'group', 'aria-label': 'Dauer' }, [25, 50, 90].map((m) => h('button', { type: 'button', 'aria-pressed': String(wahl.min === m), 'data-fk': 'm' + m, onclick: () => { wahl.min = m; wahl.fest = m; malFokus(); } }, m + ' Min.'))),
      h('button.pill.go.voll', { type: 'button', 'data-fk': 'los', disabled: !gew, onclick: () => leg(!A.hier.lies('atem', false)) }, ic('play'), 'Starten'),
      h('button.erst', { type: 'button', role: 'switch', 'aria-checked': String(!!A.hier.lies('atem', false)), 'data-fk': 'atem', onclick: () => { A.hier.merk('atem', !A.hier.lies('atem', false)); malFokus(); } }, h('i'), 'Erst drei Atemzüge'))));
  }
    A.meldungHin();
};
// Los, auf Wunsch nach drei Atemzügen
const leg = (gleich) => {
  clearTimeout(atemT); if (!wahl || !fokusB) return; const t = A.z.todos[wahl.id]; if (!t) return;
  if (!gleich && (wahl.atem || 0) < 6) { wahl.atem = (wahl.atem || 0) + 1; wahl.p = t.p; malFokus(); atemT = setTimeout(() => leg(false), 4000); return; }
  const o = { min: wahl.min, id: t.id, t: t.t, p: t.p }; wahl = null; A.uhrLos(o);
};
