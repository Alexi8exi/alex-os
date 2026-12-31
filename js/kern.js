/* Alex OS: Helfer, Datum, Rechnen, Eintippen verstehen und Fragen an die Daten. */
'use strict';
const A = { widgets: {}, z: null };

/* ---------- Zeichnen ---------- */

// h('button.pill.go', {onclick: f}, 'Text') baut ein Element. Text landet immer als Text im Dokument, nie als HTML.
A.h = (art, eig, ...kinder) => {
  const m = /^([a-z0-9]*)(.*)$/i.exec(art);
  const el = document.createElement(m[1] || 'div');
  if (m[2]) el.className = m[2].split('.').filter(Boolean).join(' ');
  if (eig != null && (typeof eig !== 'object' || eig.nodeType || Array.isArray(eig))) { kinder.unshift(eig); eig = null; }
  let wert;
  for (const k in eig || {}) {
    const v = eig[k];
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = (el.className + ' ' + v).trim();
    else if (k === 'style') for (const s in v) { if (s.startsWith('--')) el.style.setProperty(s, v[s]); else el.style[s] = v[s]; }
    else if (k === 'value') wert = v;
    else if (k === 'checked' || k === 'disabled' || k === 'inert') el[k] = !!v;
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  el.append(...kinder.flat(4).filter((x) => x != null && x !== false && x !== '').map((x) => (x.nodeType ? x : String(x))));
  if (wert !== undefined) el.value = wert;
  return el;
};
const h = A.h;

A.ic = (name, klasse) => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('class', 'i' + (klasse ? ' ' + klasse : ''));
  s.setAttribute('aria-hidden', 'true');
  s.innerHTML = SYMBOLE[name] || SYMBOLE.puzzle; // feste Zeichenwege aus symbole.js
  return s;
};
const ic = A.ic;

// svg('circle', {r: 5}) für Ringe und Linien
A.svg = (tag, eig, ...kinder) => {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const k in eig || {}) if (eig[k] != null && eig[k] !== false) el.setAttribute(k, eig[k]);
  el.append(...kinder.flat(3).filter((x) => x != null && x !== false).map((x) => (x.nodeType ? x : String(x))));
  return el;
};

A.ring = (anteil, dicke, mitte) => {
  const r = 50 - dicke / 2, u = 2 * Math.PI * r;
  const a = Math.max(0, Math.min(1, anteil || 0));
  return h('span.ring', A.svg('svg', { viewBox: '0 0 100 100', 'aria-hidden': 'true' },
    A.svg('circle', { cx: 50, cy: 50, r: r, class: 'ra', 'stroke-width': dicke }),
    a > 0 && A.svg('circle', { cx: 50, cy: 50, r: r, class: 'rb', 'stroke-width': dicke, 'stroke-dasharray': (u * a).toFixed(1) + ' ' + u.toFixed(1), transform: 'rotate(-90 50 50)' })), mitte && h('span', mitte));
};

A.perle = (farbe, stil, klasse) => h('span.perle.l-' + farbe + (klasse ? '.' + klasse : ''), { style: stil || {}, 'aria-hidden': 'true' });
A.ruhig = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
A.neu = () => Date.now().toString(36).slice(-5) + Math.random().toString(36).slice(2, 7);
A.klon = (o) => (o === undefined ? undefined : JSON.parse(JSON.stringify(o)));
A.pw = (e) => (e.key === 'Enter' && !e.isComposing);

/* ---------- Datum und Zeit, immer in der Zeit des Geräts ---------- */

const zwei = (n) => String(n).padStart(2, '0');
A.iso = (d) => d.getFullYear() + '-' + zwei(d.getMonth() + 1) + '-' + zwei(d.getDate());
A.heute = () => A.iso(new Date());
A.tag = (iso) => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(iso || ''); return m ? new Date(+m[1], m[2] - 1, +m[3], 12) : null; };
A.plus = (iso, n) => { const d = A.tag(iso); d.setDate(d.getDate() + n); return A.iso(d); };
A.diff = (iso, von) => { const a = A.tag(iso), b = A.tag(von || A.heute()); return a && b ? Math.round((a - b) / 864e5) : null; };
A.WT = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
A.WTL = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
A.MO = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
A.dat = (iso, kurz) => { const d = A.tag(iso); return d ? (kurz ? '' : A.WT[d.getDay()] + ' ') + d.getDate() + '.' + (d.getMonth() + 1) + '.' : ''; };
A.datJ = (iso) => { const d = A.tag(iso); return d ? d.getDate() + '. ' + A.MO[d.getMonth()] + ' ' + d.getFullYear() : ''; };
A.wann = (iso) => {
  const n = A.diff(iso);
  if (n == null) return '';
  if (n === 0) return 'heute';
  if (n === 1) return 'morgen';
  if (n === -1) return 'gestern';
  if (n < 0) return 'vor ' + (-n < 21 ? -n + ' Tagen' : Math.round(-n / 7) + ' Wochen');
  return n < 21 ? 'in ' + n + ' Tagen' : 'in ' + Math.round(n / 7) + ' Wochen';
};
A.tageT = (n) => (n === 1 ? '1 Tag' : n + ' Tage');
A.kw = (iso) => { const d = A.tag(iso); d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7)); const e = new Date(d.getFullYear(), 0, 4, 12); return 1 + Math.round(((d - e) / 864e5 - 3 + ((e.getDay() + 6) % 7)) / 7); };
A.montag = (iso) => A.plus(iso, -((A.tag(iso).getDay() + 6) % 7));
A.min = (z) => { const m = /^(\d{1,2}):(\d\d)/.exec(z || ''); return m ? m[1] * 60 + +m[2] : null; };
A.uhr = (m) => Math.floor(m / 60) % 24 + ':' + zwei(Math.round(m) % 60);
A.dauer = (m) => (m < 60 ? m + ' Min.' : (m % 60 ? Math.floor(m / 60) + ' Std. ' + (m % 60) + ' Min.' : m / 60 + ' Std.'));

/* ---------- Zahlen ---------- */

A.zahl = (x) => {
  if (typeof x === 'number') return x;
  let t = String(x == null ? '' : x).replace(/[^\d.,\-]/g, '');
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  const n = parseFloat(t);
  return isFinite(n) ? n : 0;
};
A.nz = (n, stellen) => (isFinite(n) ? n.toLocaleString('de-DE', { maximumFractionDigits: stellen == null ? 2 : stellen }) : '–');
A.geld = (n, zeichen) => { const s = Math.abs(n).toLocaleString('de-DE', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }); return (n < 0 ? '−' : '') + (zeichen === '¥' ? '¥ ' + s : s + ' ' + (zeichen || '€')); };

// Eigener kleiner Rechner: Zahlen, + - * / %, Klammern, Namen und min, max, rund. Kein eval.
A.rechne = (formel, werte) => {
  const t = String(formel || '').replace(/×/g, '*').replace(/(^|[\d\s)])x(?=\s*[\d(])/g, '$1*').replace(/:/g, '/').replace(/−/g, '-');
  const z = [];
  const re = /\s*(?:(\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:[.,]\d+)?)|([a-zäöüß_][\wäöüß]*)|(.))/giy;
  let m;
  while (re.lastIndex < t.length && (m = re.exec(t))) {
    if (m[1] !== undefined) z.push({ n: A.zahl(m[1]) });
    else if (m[2]) z.push({ w: m[2].toLowerCase() });
    else if (m[3] && m[3].trim()) z.push({ o: m[3] });
  }
  let i = 0;
  const ist = (o) => z[i] && z[i].o === o;
  const F = { min: Math.min, max: Math.max, rund: (a, b) => { const k = Math.pow(10, b || 0); return Math.round(a * k) / k; }, wurzel: Math.sqrt };
  const zahl = () => {
    const k = z[i];
    if (!k) return NaN;
    i += 1;
    if (k.o === '(') { const v = plus(); i += 1; return v; }
    if (k.o === '-') return -zahl();
    if (k.o === '+') return zahl();
    if (k.n !== undefined) { if (ist('%')) { i += 1; return k.n / 100; } return k.n; }
    if (k.w && F[k.w] && ist('(')) { i += 1; const a = [plus()]; while (ist(';') || ist(',')) { i += 1; a.push(plus()); } i += 1; return F[k.w](...a); }
    if (k.w && werte && k.w in werte) { if (ist('%')) { i += 1; return werte[k.w] / 100; } return werte[k.w]; }
    return NaN;
  };
  const mal = () => { let v = zahl(); while (ist('*') || ist('/')) { const o = z[i].o; i += 1; const w = zahl(); v = o === '*' ? v * w : v / w; } return v; };
  const plus = () => {
    let v = mal();
    while (ist('+') || ist('-')) {
      const o = z[i].o; i += 1;
      const pz = z[i] && z[i].n !== undefined && z[i + 1] && z[i + 1].o === '%' && !(z[i + 2] && /[*/]/.test(z[i + 2].o || '')); // „500 - 25%“ zieht 25 Prozent ab
      const w = mal();
      v = pz ? v * (o === '+' ? 1 + w : 1 - w) : o === '+' ? v + w : v - w;
    }
    return v;
  };
  if (!z.length) return null;
  const v = plus();
  return i >= z.length && isFinite(v) ? v : null;
};
A.name2 = (s) => String(s || '').toLowerCase().replace(/[^\wäöüß]+/g, '');

// Betrag auf Chinesisch, Zeichen und Pinyin
A.zh = (n) => {
  const D = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'], P = ['líng', 'yī', 'èr', 'sān', 'sì', 'wǔ', 'liù', 'qī', 'bā', 'jiǔ'];
  n = Math.round(n);
  if (n > 99999 || n < 0) return { c: '', p: '' };
  if (n === 0) return { c: '零', p: 'líng' };
  if (n === 1) return { c: '一', p: 'yí' };
  if (n === 2) return { c: '两', p: 'liǎng' };
  let c = '', p = '', leer = false;
  const stelle = (z, e, l, eins) => {
    if (!z) { if (c) leer = true; return; }
    if (leer) { c += '零'; p += 'líng '; leer = false; }
    const zw = z === 2 && e !== '十' && e !== '';
    if (!(z === 1 && e === '十' && !c)) { c += zw ? '两' : D[z]; p += zw ? 'liǎng' : z === 1 && eins ? eins : P[z]; }
    c += e; p += l + (e && e !== '十' ? ' ' : '');
  };
  stelle(Math.floor(n / 10000), '万', 'wàn', 'yí'); stelle(Math.floor(n / 1000) % 10, '千', 'qiān', 'yì'); stelle(Math.floor(n / 100) % 10, '百', 'bǎi', 'yì'); stelle(Math.floor(n / 10) % 10, '十', 'shí', '');
  if (n % 10 === 2 && /shí$/.test(p)) p += "'";
  stelle(n % 10, '', '', '');
  return { c: c, p: p.trim() };
};
A.kannReden = () => 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
A.sprich = (t) => {
  try {
    const u = new SpeechSynthesisUtterance(t);
    u.lang = 'zh-CN'; u.rate = 0.85;
    const v = speechSynthesis.getVoices().find((x) => /^zh/i.test(x.lang));
    if (v) u.voice = v;
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  } catch (e) { A.sag('Vorlesen geht in diesem Browser nicht.'); }
};
A.kopiere = (t, was) => {
  const ok = () => A.sag((was || 'Text') + ' kopiert');
  const alt = () => A.blatt({ titel: 'Zum Kopieren', inhalt: h('textarea.ein.lang', { rows: 12, readonly: true, value: t, onfocus: (e) => e.target.select() }) });
  try { navigator.clipboard.writeText(t).then(ok, alt); } catch (e) { alt(); }
};

/* ---------- Daten ---------- */

// Jedes Stück ist ein eigenes Dokument: s_ Seite, t_ To-do, d_ Termin, l_ Person, x_ alles Übrige.
const ARTEN = { s: 'seiten', t: 'todos', d: 'termine', l: 'leute' };
A.docs = (z) => {
  const m = new Map();
  for (const k in ARTEN) for (const id in z[ARTEN[k]]) m.set(k + '_' + id, z[ARTEN[k]][id]);
  for (const id in z.x) m.set('x_' + id, { v: z.x[id] });
  return m;
};
// Ändert vorhandene Objekte an Ort und Stelle, damit ein offener Dialog nicht ins Leere schreibt
const ersetze = (alt, neu) => { for (const k in alt) if (!(k in neu)) delete alt[k]; return Object.assign(alt, neu); };
A.setze = (id, o) => {
  const k = id[0], n = id.slice(2), neu = A.klon(o);
  if (k === 'x') { if (neu && 'v' in neu) A.z.x[n] = neu.v; return; }
  if (!ARTEN[k]) return;
  const kiste = A.z[ARTEN[k]], alt = kiste[n];
  if (!alt) { kiste[n] = neu; return; }
  if (k === 's' && Array.isArray(neu.w)) neu.w = neu.w.map((w) => { const a = (alt.w || []).find((x) => x.id === w.id); return a ? ersetze(a, w) : w; });
  ersetze(alt, neu);
};
A.nimmWeg = (id) => { const k = id[0], n = id.slice(2); if (k === 'x') delete A.z.x[n]; else if (ARTEN[k]) delete A.z[ARTEN[k]][n]; };
// JSON mit sortierten Feldern: derselbe Inhalt ergibt immer denselben Text
A.json = (o) => JSON.stringify(o, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v).sort().reduce((a, x) => { a[x] = v[x]; return a; }, {}) : v));

// Zeilen in Listen haben eine feste Nummer. Nur so weiß der Abgleich, welche Zeile gemeint ist, wenn zwei Geräte dieselbe Liste ändern.
// Alte Zeilen bekommen sie aus ihrem Text (dann ist sie auf jedem Gerät dieselbe), neue eine zufällige.
const textNr = (t) => { let n = 5381; for (let i = 0; i < t.length; i += 1) n = (n * 33 + t.charCodeAt(i)) >>> 0; return 'z' + n.toString(36); };
A.nummeriere = (s, neu) => (s.w || []).forEach((w) => {
  const l = w.d && w.d.l; if (!Array.isArray(l) || l.every((e) => e && e.id) || !l.every((e) => e && typeof e === 'object')) return;
  const da = new Set(l.map((e) => e.id)); l.forEach((e) => { if (e.id) return; let id = neu ? A.neu() : textNr(String(e.t || e.f || e.n || '')); while (da.has(id)) id += 'x'; e.id = id; da.add(id); });
});

// Hält die Daten in Form, auch wenn eine ältere Fassung gespeichert war
A.pruefe = (daten) => {
  const z = daten || A.z, s = A.startdaten.leer();
  for (const k in s) if (!z[k]) z[k] = s[k];
  for (const k in s.x) if (z.x[k] == null) z.x[k] = s.x[k];
  for (const o of ['thesis', 'faelle']) for (const k in s.x[o]) if (z.x[o][k] === undefined) z.x[o][k] = s.x[o][k];
  delete z.x.look.thema; // Hell und dunkel gehört zum Gerät, nicht zu den Daten
  if (!z.seiten.home || A.homeAlt(z.seiten.home)) z.seiten.home = A.homeSeite();
  for (const id in z.seiten) {
    const p = z.seiten[id];
    p.id = id; if (!Array.isArray(p.w)) p.w = [];
    p.w = p.w.filter((w) => w && w.typ);
    p.w.forEach((w) => { if (!w.id) w.id = A.neu(); w.o = w.o || {}; w.d = w.d || {}; });
    A.nummeriere(p);
    if (p.status === 'pause' && p.pauseBis && A.diff(p.pauseBis) <= 0) { p.status = 'aktiv'; delete p.pauseBis; }
  }
};

/* ---------- Papierkorb ---------- */

// Papierkorb: 30 Tage, höchstens 60 Stücke
A.wegwerfen = (art, name, inhalt) => {
  const k = A.z.x.papier; k.unshift({ id: A.neu(), art: art, name: name, am: A.heute(), i: A.klon(inhalt) });
  A.z.x.papier = k.filter((x) => A.diff(x.am) > -30).slice(0, 60);
  while (A.z.x.papier.length > 1 && JSON.stringify(A.z.x.papier).length > 180000) A.z.x.papier.pop(); // ein Dokument fasst höchstens 256 KB
};

/* ---------- Fragen an die Daten ---------- */

A.seite = (id) => A.z.seiten[id] || null;
A.farbe = (id) => (A.seite(id) || {}).farbe || 'home';
A.pname = (id) => (id === 'home' || !A.seite(id) ? 'Inbox' : A.seite(id).name); // was zu keinem Projekt gehört, liegt in der Inbox
A.aktive = () => Object.values(A.z.seiten).filter((s) => s.status === 'aktiv').sort((a, b) => (a.nr || 0) - (b.nr || 0));
A.tabs = () => A.aktive().filter((s) => !s.eltern);
A.kinder = (id) => Object.values(A.z.seiten).filter((s) => s.eltern === id).sort((a, b) => (a.nr || 0) - (b.nr || 0));
A.familie = (id) => [id].concat(A.kinder(id).filter((k) => k.status !== 'archiv').flatMap((k) => A.familie(k.id)));
A.lebt = (p) => { const s = A.seite(p); return !s || s.status === 'aktiv'; };
A.offeneTodos = (p) => {
  const f = p ? new Set(A.familie(p)) : null;
  return Object.values(A.z.todos).filter((t) => !t.ok && !t.ablage && (f ? f.has(t.p) : A.lebt(t.p)) && !A.abgegeben(t)).sort(A.nachWichtig); // was unterwegs jemand anderes übernimmt, siehe vertretung.js
};
A.nachWichtig = (a, b) => (b.st ? 1 : 0) - (a.st ? 1 : 0) || (a.d || '9999').localeCompare(b.d || '9999') || (a.z || '99').localeCompare(b.z || '99') || (a.nr || 0) - (b.nr || 0);
// Heute zuerst, was heute fällig ist oder heute einen Stern bekam, dann ältere Sterne, dann Überfälliges, das jüngste vorn
A.fuerHeute = () => {
  const h0 = A.heute(), stern = (t) => t.st && !(t.sa > h0), rang = (t) => (t.d === h0 || (t.st && t.sa === h0) ? 0 : t.st ? 1 : 2); // ein Stern kann auch erst ab Montag gelten
  return A.offeneTodos().filter((t) => stern(t) || (t.d && A.diff(t.d) <= 0)).sort((a, b) => rang(a) - rang(b) || (rang(a) === 2 ? b.d.localeCompare(a.d) : 0) || (rang(a) === 0 ? (a.z || '99').localeCompare(b.z || '99') : 0) || A.nachWichtig(a, b));
};
A.stern = (t, an) => { t.st = !!an; if (an) t.sa = A.heute(); else delete t.sa; };
// Ein Zeitraum von Wochen zählt nur am ersten und letzten Tag. Läuft er schon, steht er in Listen bei seinem Ende.
A.zeitraum = (t) => !!t.de && A.diff(t.de, t.d) > 4;
A.termine = (p, ab) => {
  const f = p ? new Set(A.familie(p)) : null, von = ab || A.heute(), wo = (t) => (A.zeitraum(t) && t.d < von ? t.de : t.d) + (t.z || '');
  return A.alleTermine().filter((t) => t.d && (t.de || t.d) >= von && (ab || !A.vorbei(t)) && (f ? f.has(t.p) : A.lebt(t.p) && !A.abgegeben(t))).sort((a, b) => wo(a).localeCompare(wo(b))); // mit ab zählt der ganze Tag, sonst nur, was noch kommt
};
A.fokusMin = (p, von) => { let n = 0; for (const d in A.z.x.fokus) if (!von || d >= von) n += A.z.x.fokus[d][p] || 0; return n; };

A.neuesTodo = (o, nr) => { // nr: die Nummer stand schon vorher fest
  const id = nr || A.neu();
  const t = A.z.todos[id] = Object.assign({ id: id, t: '', p: 'home', d: '', z: '', min: 0, st: false, wdh: '', nr: Date.now() }, o);
  if (t.st) t.sa = A.heute(); else delete t.sa;
  if (t.z && A.weckAngebot) A.weckAngebot();
  return id;
};
// Erledigt ein To-do, ohne selbst ein Schritt zu sein. Wiederholt es sich, liegt danach das nächste bereit.
A.erledige = (t) => {
  t.ok = A.heute(); if (!t.wdh) return;
  const basis = t.d && A.diff(t.d) > 0 ? t.d : A.heute(), d = A.tag(basis);
  if (t.wdh === 'monat') { const m = d.getMonth(); d.setMonth(m + 1); if (d.getMonth() !== (m + 1) % 12) d.setDate(0); }
  const n = t.wdh === 'tag' ? A.plus(basis, 1) : t.wdh === 'woche' ? A.plus(t.d && A.diff(t.d) > -7 ? t.d : basis, 7) : A.iso(d);
  const k = A.klon(t); ['ok', 'id', 'sa', 'cl'].forEach((x) => delete k[x]); k.st = false; k.d = n; if (Array.isArray(k.notiz)) { k.notiz = A.nLos(k.notiz); k.notiz.forEach((b) => { delete b.ok; }); } // die Checkliste beginnt von vorn
  A.neuesTodo(k);
};
A.hake = (id, dazu) => { // dazu(t) gehört zum selben Schritt
  const t = A.z.todos[id]; if (!t) return;
  const vorher = A.heuteDrei().offen.length;
  A.tu(t.ok ? 'To-do wieder offen' : 'To-do erledigt', () => { if (dazu) dazu(t); if (t.ok) delete t.ok; else A.erledige(t); });
  if (vorher && A.heuteDrei().geschafft) A.perlenSteigen();
};
