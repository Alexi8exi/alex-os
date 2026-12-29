/* Alex OS: was nur ein Stil hat. HEIM baut Home am Laptop, HANDY den Kopf von Home am Handy, NAV zeichnet hinter die Projekte, ZEILE steht unter dem Kopf einer Projektseite.
   Die Widgets sind überall dieselben. Ein Stil gibt ihnen nur einen anderen Platz. */
'use strict';

const HEIM = {}, HANDY = {}, NAV = {}, ZEILE = {};

/* ---------- Bauteile ---------- */

const jetztM = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const uhrzeit = (k) => h('span' + (k || ''), { 'data-jetzt': 'zeit' }, A.uhr(jetztM()));
// Der Wochentag für sich, damit ihn ein schmaler Kopf weglassen kann
const wtag = () => h('span.lang', A.WTL[new Date().getDay()] + ', ');
const tagLang = (ohne) => { const d = new Date(); return (ohne ? '' : A.WTL[d.getDay()] + ', ') + d.getDate() + '. ' + A.MO[d.getMonth()]; };
const offenText = () => { const D = A.heuteDrei(), n = D.offen.length + D.weitere; return D.geschafft && !D.weitere ? 'Alles geschafft' : n ? n + ' offen' : 'Nichts offen'; };
// Heute, Termine und „Kommt auf dich zu“ haben auf Home ihren festen Platz, alles andere folgt darunter
const teile = (s) => { const l = A.folge(s).slice(), nimm = (typ) => { const i = l.findIndex((w) => w.typ === typ); return i < 0 ? null : l.splice(i, 1)[0]; }; return { todos: nimm('todos'), termine: nimm('termine'), kommt: nimm('kommt'), rest: l }; };
const stelleW = (s, l, art) => { l = [].concat(l || []).filter(Boolean); if (!l.length) return ''; const g = A.gitter(s, l); g.dataset.art = art || 'eng'; g.classList.add(art || 'eng'); return g; };
const uebrige = (s, T) => [stelleW(s, T.rest, T.rest.length > 1 ? 'mittel' : 'eng'), schublade(s, false)];
const kn = (s) => h('div.kn', A.kopfKnoepfe(s, 0));
// Zeichnet etwas neu, das mit der Uhr geht
const mitUhr = (el, mal) => { let m = jetztM(); mal(m); A.jede(el, 5000, () => { const n = jetztM(); if (n !== m) { m = n; mal(m); } }); return el; };
// Dreht sich langsam. Der Anfang hängt an der Uhr, damit beim Neuzeichnen nichts springt.
const dreh = (k, sek) => '<g class="' + k + '" style="animation-delay:-' + (Date.now() / 1000 % (sek || 90)).toFixed(1) + 's">';
const bildAus = (box, text, klasse) => { const b = A.svg('svg', { viewBox: box, class: klasse || 'sbild', 'aria-hidden': 'true' }); b.innerHTML = text; return b; }; // nur feste Zeichenwege und Zahlen

// Ist gerade das Home eines Stils zu sehen? Beim Bearbeiten, zu zweit und in den anderen Ansichten gilt das normale Raster.
A.daheim = () => !!A.stil() && breit() && A.u.seite === 'home' && A.u.ansicht === 'heute' && !A.u.edit && !A.u.neben;
A.stilHeim = (s) => h('main.page.glas.p-home.heim', { 'data-nr': 0 }, HEIM[A.stil().id](s, teile(s)));
A.stilNav = () => { const S = A.stil(); return S && NAV[S.id] ? NAV[S.id]() : ''; };
A.stilZeile = (s, nr) => { const S = A.stil(); return S && ZEILE[S.id] && s.id !== 'home' && s.status !== 'archiv' ? ZEILE[S.id](s, nr) : ''; };
A.stilHandy = (s) => {
  const o = HANDY[A.stil().id] ? HANDY[A.stil().id](s) : {};
  return seiteH('home', [o.titel || h('h1', uhrzeit(), h('small', A.dat(A.heute()))), A.standZeichen(), rund('search', 'Suchen oder eintippen', () => A.zeileAuf(), 'suche'), A.fokusKnopf()], o.oben || '', A.handyGitter(s));
};

/* ---------- 3 Future Tech: der Tagesring ---------- */

const RAD = Math.PI / 180;
const auf360 = (r, g) => (500 + r * Math.cos((g - 90) * RAD)).toFixed(1) + ' ' + (500 + r * Math.sin((g - 90) * RAD)).toFixed(1);
const bogen = (r, a, b) => 'M' + auf360(r, a) + 'A' + r + ' ' + r + ' 0 ' + (b - a > 180 ? 1 : 0) + ' 1 ' + auf360(r, b);
const striche = (r1, r2, n) => Array.from({ length: n }, (_, i) => 'M' + auf360(r1, i * 360 / n) + 'L' + auf360(r2, i * 360 / n)).join('');
const tagesring = () => {
  const b = bildAus('0 0 1000 1000', '<defs><radialGradient id="tr1"><stop stop-color="var(--bi1)"/><stop offset="1" stop-color="var(--bi2)"/></radialGradient><linearGradient id="tr2" x1="0" y1="1" x2="1" y2="0"><stop stop-color="var(--bi3)"/><stop offset="1" stop-color="var(--bi4)"/></linearGradient></defs>'
    + '<circle cx="500" cy="500" r="330" fill="url(#tr1)"/><path d="' + striche(346, 356, 288) + '" stroke="var(--zug)" stroke-width="1.5"/><path d="' + striche(340, 364, 24) + '" stroke="var(--ink2)" stroke-width="2.5"/>'
    + '<circle cx="500" cy="500" r="300" fill="none" stroke="var(--line)" stroke-width="22"/><path class="weg" fill="none" stroke="url(#tr2)" stroke-width="22"/>'
    + dreh('dreh') + '<path d="' + bogen(420, 10, 70) + bogen(420, 130, 160) + bogen(420, 215, 300) + '" fill="none" stroke="var(--akz)" stroke-width="3"/></g><path d="' + bogen(262, 200, 340) + bogen(262, 20, 160) + '" fill="none" stroke="var(--bi5)" stroke-width="2"/>'
    + '<g class="zeiger"><path stroke="var(--zwei)" stroke-width="7" d="M500 230V116"/><circle cx="500" cy="104" r="11" fill="var(--zwei)"/></g>'
    + '<g fill="var(--ink2)" font-size="21" text-anchor="middle">' + [0, 6, 12, 18].map((n) => { const p = auf360(388, n * 15).split(' '); return '<text x="' + p[0] + '" y="' + (+p[1] + 7) + '">' + n + '</text>'; }).join('') + '</g>', 'ringb');
  return mitUhr(b, (m) => { const g = Math.min(359.9, Math.max(0.1, m / 4)); b.querySelector('.weg').setAttribute('d', bogen(300, 0, g)); b.querySelector('.zeiger').setAttribute('transform', 'rotate(' + g.toFixed(2) + ' 500 500)'); });
};
const ringMitte = () => h('div.ringm', tagesring(), h('p', uhrzeit('.uhrg'), h('small', offenText())));
// Auf Home stehen die Projekte um den Ring, auf jeder anderen Seite an einem Bogen am linken Rand
NAV.future = () => (A.daheim() && innerWidth >= 1180 ? ringMitte() : bildAus('0 0 1400 1400', '<circle cx="700" cy="700" r="699" fill="none" stroke="var(--rand)" stroke-width="1.5"/><path stroke="var(--zug)" stroke-width="1.5" d="' + Array.from({ length: 91 }, (_, i) => i - 45).map((g) => { const c = Math.cos(g * RAD), s = Math.sin(g * RAD), r = g % 5 ? 686 : 676; return 'M' + (700 + r * c).toFixed(1) + ' ' + (700 + r * s).toFixed(1) + 'L' + (700 + 694 * c).toFixed(1) + ' ' + (700 + 694 * s).toFixed(1); }).join('') + '"/>', 'bogenb'));
HEIM.future = (s, T) => [h('header.top', h('h1', wtag(), tagLang(true), h('small.kurzuhr', uhrzeit())), A.sichtWahl(), h('span.sp'), A.kopfKnoepfe(s, 0)), h('div.wo.spl', A.hinweis(s, 0), stelleW(s, T.todos), uebrige(s, T)), h('div.wo.spr', stelleW(s, [T.termine, T.kommt]))];
HANDY.future = () => ({ titel: h('h1.tagh', A.dat(A.heute())), oben: ringMitte() });

/* ---------- 5 Bento: Kacheln ---------- */

// Der nächste Countdown von allen Seiten. Gibt es keinen, zählt der nächste Termin.
const naechstesZiel = () => {
  const l = Object.values(A.z.seiten).filter((s) => s.id !== 'home' && s.status === 'aktiv' && A.lebt(s.eltern)).flatMap((s) => s.w.filter((w) => w.typ === 'countdown' && w.o.datum && A.diff(w.o.datum) >= 0).map((w) => ({ n: A.diff(w.o.datum), d: w.o.datum, t: s.name, x: A.wname(w), p: s.id }))).sort((a, b) => a.n - b.n);
  if (l.length) return l[0];
  const t = A.termine().find((x) => A.diff(x.d) > 0); return t ? { n: A.diff(t.d), d: t.d, t: A.pname(t.p), x: t.t, p: t.p } : null;
};
const FAHRT = /→|\bhbf\b|\bice\b|\bzug\b|\bbahn\b/i, FLUG = /\bflug|\bflieg|airport|flughafen/i;
const fahrtText = (t) => t.t + ' ' + (t.ort || '');
// Die nächste Reise der kommenden zwei Monate, sonst einfach der nächste Termin
const naechsteFahrt = () => { const l = A.termine().filter((t) => !A.zeitraum(t)); return l.find((t) => A.diff(t.d) < 60 && (FAHRT.test(fahrtText(t)) || FLUG.test(fahrtText(t)))) || l[0]; };
const FENSTER = 'M222 114h48v24h-48zM284 114h48v24h-48zM346 114h48v24h-48zM408 114h48v24h-48z';
const fahrtBild = (t) => { const b = bildAus('0 0 480 200', '<circle cx="392" cy="52" r="30" fill="var(--fb1)"/><path d="M0 150c80-60 150-50 220-20s150-60 260-30v100H0z" fill="var(--fb2)"/><path d="M0 172c120-30 260-20 480-14v42H0z" fill="var(--fb3)"/>'
  + (FLUG.test(fahrtText(t)) ? '<path d="M480 58H250l-62-34h-24l22 38c-20 5-34 13-34 20 0 10 28 14 66 14h262z" fill="var(--fb6)"/><path d="M330 82 236 142h34l128-60z" fill="var(--fb4)"/><path d="M196 74h20v10h-20zM300 66h12v10h-12zM326 66h12v10h-12zM352 66h12v10h-12zM378 66h12v10h-12zM404 66h12v10h-12zM430 66h12v10h-12zM456 66h12v10h-12z" fill="var(--fb5)"/>'
    : FAHRT.test(fahrtText(t)) ? '<path d="M480 104H214c-50 0-92 24-112 48-4 6 0 12 8 12h370z" fill="var(--fb6)"/><path d="M480 150H104c-4 7-1 14 6 14h370z" fill="var(--fb4)"/><path d="M196 114c-22 4-40 13-54 24h50c6 0 9-3 9-8v-16z' + FENSTER + '" fill="var(--fb5)"/><path d="M60 170h420v5H60z" fill="var(--fb5)"/>' : ''), 'fbild'); b.setAttribute('preserveAspectRatio', 'xMinYMax slice'); return b; };
const zielKachel = (k) => { const z = naechstesZiel(); return z ? h('button.' + k, { type: 'button', 'data-fk': 'ziel', title: z.x + ', ' + A.datJ(z.d), onclick: () => A.geh(z.p) }, h('span', (z.n === 1 ? 'Tag bis ' : 'Tage bis ') + z.t), h('strong', String(z.n)), h('small', A.dat(z.d))) : ''; };
HEIM.bento = (s, T) => {
  const [[find, ged], be, fokus] = A.kopfKnoepfe(s, 0), r = naechsteFahrt(), rest = T.rest.length || s.w.some((w) => w.lade);
  return h('div.wo.bn', h('section.bk.uhrk', h('p', tagLang()), be, h('h1', uhrzeit()), ged), h('div.bakt', find, fokus),
    r ? h('button.bk.fahrt', { type: 'button', 'data-fk': 'fahrt', onclick: () => A.terminFrage(r.id) }, h('b', r.t), h('span', A.dataliste([A.dat(r.d) + (r.z ? ', ' + A.terminUhr(r) : ''), A.wann(r.d)])), fahrtBild(r)) : '',
    h('div.bband', A.sichtWahl(), A.hinweis(s, 0)), T.todos ? h('section.bk.kheute', stelleW(s, T.todos)) : '', T.termine ? h('section.bk.ktermine', stelleW(s, T.termine)) : '', zielKachel('bk.ziel'), T.kommt ? h('section.bk.kkommt', stelleW(s, T.kommt)) : '', rest ? h('section.krest', uebrige(s, T)) : '');
};
HANDY.bento = () => ({ titel: h('h1', 'Heute'), oben: h('div.bkh', h('section.bk.uhrk', h('p', tagLang()), h('b', uhrzeit())), zielKachel('bk.ziel')) });

/* ---------- 11 Raumglas: drei Scheiben vor einer Landschaft ---------- */

HEIM.raumglas = (s, T) => h('div.wo.drei3', h('div.rl', h('section.scheibe.gzeit', h('p', tagLang()), h('h1', uhrzeit())), T.termine ? h('section.scheibe', stelleW(s, T.termine)) : ''),
  h('div.rm', h('section.scheibe.gmitte', kn(s), A.sichtWahl(), A.hinweis(s, 0), stelleW(s, T.todos)), T.rest.length || s.w.some((w) => w.lade) ? h('section.scheibe', uebrige(s, T)) : ''),
  h('div.rr', T.kommt ? h('section.scheibe', stelleW(s, T.kommt)) : '', zielKachel('scheibe.gziel')));

/* ---------- 12 Kartenstapel: jedes Projekt eine Karte ---------- */

const karten = () => A.tabs().filter((s) => s.id !== 'home' && !(s.nh && !breit())).map((s, i, a) => { const n = A.naechsterSchritt(s.id), z = A.offeneTodos(s.id).filter((t) => t.st || (t.d && A.diff(t.d) <= 0)).length; return h('button.ka.p-' + s.farbe, { type: 'button', 'data-fk': 'ka' + s.id, style: { '--i': i, '--n': a.length }, onclick: () => A.geh(s.id, A.letzterBereich(s.id)) }, ic(s.icon), h('b', s.name), h('span', s.hier ? 'Weiter: ' + s.hier.t : n.leer ? '' : n.t), z ? h('i', { title: z + ' für heute' }, String(z)) : ''); });
const tagSatz = () => { const e = A.termine(null, A.heute()).filter((t) => t.d === A.heute() && t.z && A.min(t.z) > jetztM())[0], D = A.heuteDrei(), n = D.offen.length + D.weitere; return tagLang(true) + '. ' + (D.geschafft && !n ? 'Alles geschafft' : n ? n + (n === 1 ? ' Sache ist offen' : ' Sachen sind offen') : 'Nichts ist offen') + (e ? ', um ' + A.uhr(A.min(e.z)) + ' ' + e.t : '') + '.'; };
const stapelKopf = () => h('h1', h('span', A.WTL[new Date().getDay()] + ','), ' ', h('span', uhrzeit(), ' Uhr'));
HEIM.stapel = (s, T) => [h('div.wo.spl', stapelKopf(), h('p.tsatz1', tagSatz()), kn(s), A.sichtWahl(), A.hinweis(s, 0), stelleW(s, [T.termine, T.kommt]), uebrige(s, T)), h('div.wo.st', h('div.stk1', karten()), h('section.vorn', stelleW(s, T.todos)))];
HANDY.stapel = (s) => ({ titel: stapelKopf(), oben: h('div.stk1', karten()) });

/* ---------- 15 Werkbank: Leiste, Mitte, rechte Spalte ---------- */

HEIM.werkbank = (s, T) => [h('header.top', h('h1', wtag(), tagLang(true), h('small', uhrzeit())), A.sichtWahl(), h('span.sp'), A.kopfKnoepfe(s, 0)), h('div.wo.spm', A.hinweis(s, 0), stelleW(s, T.todos), uebrige(s, T)), h('div.wo.spr', stelleW(s, [T.termine, T.kommt]))];

/* ---------- 16 Iris: das Auge ---------- */

const auf400 = (r, g) => (400 + r * Math.sin(g * RAD)).toFixed(1) + ' ' + (400 - r * Math.cos(g * RAD)).toFixed(1);
const bogen4 = (r, a, b) => 'M' + auf400(r, a) + 'A' + r + ' ' + r + ' 0 ' + (b - a > 180 ? 1 : 0) + ' 1 ' + auf400(r, b);
const strahlen = (n, r1, r2, je, r3) => Array.from({ length: n }, (_, i) => 'M' + auf400(r1, i * 360 / n) + 'L' + auf400(je && !(i % je) ? r3 : r2, i * 360 / n)).join('');
const folgeZufall = (z) => () => (z = z * 16807 % 2147483647) / 2147483647; // immer dieselbe Folge, damit das Bild gleich bleibt
let faser = '', augen = 0; // jedes Auge braucht seinen eigenen Verlauf, sonst fehlt er, wenn das andere ausgeblendet ist
// Die drei Bögen oben sind die drei To-dos von heute. Erledigt werden sie türkis.
const auge = () => {
  if (!faser) { const zuf = folgeZufall(7); faser = Array.from({ length: 230 }, (_, i) => { const a = i * 360 / 230 + zuf() * 57.3, b = a + zuf() * 5 - 2.5, r = 158 + zuf() * 26, e = 208 + zuf() * 56; return 'M' + auf400(r, a) + 'L' + auf400(e, b); }).join(''); }
  const D = A.heuteDrei(), fertig = D.fertig.length, alle = Math.max(1, Math.min(3, fertig + D.offen.length)), weit = 180 / alle, id = 'irg' + (augen += 1);
  return bildAus('0 0 800 800', '<defs><radialGradient id="' + id + '"><stop offset=".5" stop-color="var(--bi1)"/><stop offset=".72" stop-color="var(--bi2)"/><stop offset="1" stop-color="var(--bi3)"/></radialGradient></defs><g fill="none"><circle cx="400" cy="400" r="292" fill="url(#' + id + ')"/><path d="' + faser + '" stroke="var(--bi4)" stroke-width="1.3" opacity=".6"/>'
    + dreh('dreh') + '<path d="' + Array.from({ length: 9 }, (_, i) => 'M' + auf400(152, i * 40) + 'L' + auf400(290, i * 40 + 52)).join('') + '" stroke="var(--bg1)" stroke-width="5"/><path d="' + strahlen(120, 300, 309, 5, 320) + '" stroke="var(--akz)" stroke-width="1.5"/></g>'
    + '<circle cx="400" cy="400" r="150" fill="var(--pup)" stroke="var(--akz)" stroke-width="2"/><circle cx="400" cy="400" r="137" stroke="var(--akz)" stroke-opacity=".35"/><g stroke-width="13">' + Array.from({ length: alle }, (_, i) => '<path stroke="' + (i < fertig ? 'var(--zwei)' : 'var(--akz)') + '" d="' + bogen4(343, -90 + i * weit + 4, -90 + (i + 1) * weit - 4) + '"/>').join('') + '</g><path d="' + bogen4(343, 98, 262) + '" stroke="var(--akz)" stroke-opacity=".28" stroke-width="13"/>'
    + dreh('dreh gegen', 140) + '<path d="' + strahlen(72, 366, 372) + '" stroke="var(--akz)" stroke-opacity=".6" stroke-width="1.5"/><path d="' + bogen4(386, 20, 96) + bogen4(386, 200, 236) + '" stroke="var(--zwei)" stroke-width="2"/></g><path d="M4 400h70M726 400h70M400 4v46M400 750v46" stroke="var(--akz)" stroke-width="1.5"/></g>', 'augeb');
};
const augeMitte = () => h('div.auge', auge(), h('p', uhrzeit('.uhrg'), h('small', offenText())));
NAV.iris = () => (A.daheim() || !breit() ? '' : h('div.augeh', auge()));
HEIM.iris = (s, T) => [augeMitte(), h('header.top', h('h1', A.WTL[new Date().getDay()], h('small', tagLang(true) + ', Woche ' + A.kw(A.heute()))), A.sichtWahl(), h('span.sp'), A.kopfKnoepfe(s, 0)), h('div.wo.spl', A.hinweis(s, 0), stelleW(s, T.todos), uebrige(s, T)), h('div.wo.spr', stelleW(s, [T.termine, T.kommt]))];
HANDY.iris = () => ({ titel: h('h1', A.WTL[new Date().getDay()], h('small', tagLang(true))), oben: augeMitte() });

/* ---------- 19 Säuregelb: zerschnittene Uhr, Strichcode, Warnband ---------- */

const strichcode = (saat, w) => { const zuf = folgeZufall(saat); let x = 0, d = ''; while (x < w) { const b = 1 + Math.floor(zuf() * 4) * 1.6; d += 'M' + x.toFixed(1) + ' 0h' + b.toFixed(1) + 'v60h-' + b.toFixed(1) + 'z'; x += b + 1.5 + Math.floor(zuf() * 3) * 1.7; } const s = bildAus('0 0 ' + w + ' 60', '<path d="' + d + '"/>', 'barc'); s.setAttribute('preserveAspectRatio', 'none'); return s; };
// Derselbe Text dreimal, jede Lage zeigt eine andere Scheibe
const zerschnitten = (tag, wie) => h(tag + '.gli', wie('.a'), [['.b'], ['.c']].map((k) => { const e = wie(k[0]); e.setAttribute('aria-hidden', 'true'); return e; }));
HEIM.saeure = (s, T) => [h('div.wo.spl', h('div.hz', { 'aria-hidden': 'true' }, '上海'), zerschnitten('h1', uhrzeit), h('div.subz', h('span', A.WTL[new Date().getDay()] + ' ' + A.dat(A.heute(), true)), strichcode(11, 420)), A.hinweis(s, 0), h('div.unten2', stelleW(s, T.termine), stelleW(s, T.kommt)), uebrige(s, T)), h('div.wo.spr', kn(s), A.sichtWahl(), stelleW(s, T.todos))];
HANDY.saeure = () => ({ titel: h('h1', 'Heute'), oben: h('div.glih', zerschnitten('h2', uhrzeit), h('div.subz', h('span', A.WTL[new Date().getDay()] + ' ' + A.dat(A.heute(), true)), strichcode(11, 420))) });
ZEILE.saeure = (s) => h('div.barz', strichcode(17 + s.name.length * 31, 900));

/* ---------- 25 Punktjahr: jeder Tag ein Punkt ---------- */

// Das ganze Jahr. Vergangene Tage sind gefüllt, heute ist farbig, an Tagen mit Terminen ist der Rand farbig.
const jahr = (quer) => {
  const d = new Date(), J = d.getFullYear(), erst = new Date(J, 0, 1, 12), n = Math.round((new Date(J + 1, 0, 1, 12) - erst) / 864e5), nr = Math.round((new Date(J, d.getMonth(), d.getDate(), 12) - erst) / 864e5) + 1, vor = (erst.getDay() + 6) % 7, dabei = new Set(A.termine().filter((t) => !A.zeitraum(t)).map((t) => t.d));
  const b = quer ? 25 : 17.5, r = quer ? 8.5 : 5.6, W = quer ? Math.ceil((n + vor) / 7) : 20, H = quer ? 7 : Math.ceil(n / 20);
  let x = ''; for (let i = 0; i < n; i += 1) { const k = quer ? i + vor : i, cx = (quer ? Math.floor(k / 7) : k % 20) * b + b / 2, cy = (quer ? k % 7 : Math.floor(k / 20)) * b + b / 2 + (quer ? 32 : 0), t = i + 1, voll = t < nr, iso = voll || t === nr ? '' : A.iso(new Date(J, 0, t, 12)); x += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (t === nr ? r + (quer ? 3 : 2) : r) + '"' + (voll ? '' : t === nr ? ' fill="var(--punktf)"' : ' fill="none" stroke-width="' + (dabei.has(iso) ? 3 : 1.5) + '" stroke="' + (dabei.has(iso) ? 'var(--punktf)' : 'var(--ink)') + '"') + '/>'; }
  if (quer) x = '<g font-size="15" fill="var(--ink2)">' + A.MO.map((m, i) => '<text x="' + (Math.ceil((Math.round((new Date(J, i, 1, 12) - erst) / 864e5) + vor) / 7) * b + 2) + '" y="14">' + m.slice(0, 3) + '</text>').join('') + '</g>' + x;
  const s = bildAus('0 0 ' + W * b + ' ' + (H * b + (quer ? 34 : 0)), '<g fill="var(--ink)">' + x + '</g>', 'jahrb'); s.setAttribute('aria-label', 'Heute ist Tag ' + nr + ' von ' + n); s.removeAttribute('aria-hidden'); s.setAttribute('role', 'img'); return { el: s, nr: nr, rest: n - nr };
};
const tagNr = (J) => [h('h1', 'Tag ' + J.nr), h('p', tagLang() + ', ', uhrzeit(), h('br'), J.rest ? 'Noch ' + J.rest + (J.rest === 1 ? ' Tag' : ' Tage') + ' in diesem Jahr' : 'Der letzte Tag des Jahres')];
HEIM.punktjahr = (s, T) => { const J = jahr(true); return [h('div.pkn', A.sichtWahl(), A.kopfKnoepfe(s, 0)), h('div.wo.pjahr', J.el, A.hinweis(s, 0), h('div.pdrei', h('div', tagNr(J)), h('section', stelleW(s, T.todos)), h('section', stelleW(s, [T.termine, T.kommt]))), uebrige(s, T))]; };
HANDY.punktjahr = () => { const J = jahr(false); return { titel: h('h1', 'Tag ' + J.nr), oben: h('div.pjahrh', J.el, h('p', tagLang() + ', ', uhrzeit())) }; };
// Auf einer Projektseite: das nächste halbe Jahr in Wochen, gefüllt ist, wo etwas ansteht
ZEILE.punktjahr = (s) => {
  const mo = A.montag(A.heute()), l = A.vorlauf(s.id, 190).map((x) => ({ d: x.o.d, t: x.o.t })), P = Array.from({ length: 27 }, (_, i) => { const a = A.plus(mo, i * 7), e = A.plus(a, 6), da = l.filter((x) => x.d <= e && (i ? x.d >= a : true)); return { a: a, da: da }; });
  return h('div.wochenp', { role: 'img', 'aria-label': l.length ? 'Das nächste halbe Jahr, ' + l.length + (l.length === 1 ? ' Eintrag' : ' Einträge') : 'Das nächste halbe Jahr, nichts eingetragen' }, P.map((w, i) => { const m = A.tag(w.a), neu = !i || A.tag(A.plus(w.a, -7)).getMonth() !== m.getMonth(); return h('span', { title: 'Woche ' + A.kw(w.a) + (w.da.length ? ': ' + w.da.slice(0, 6).map((x) => x.t + ' (' + A.dat(x.d) + ')').join(', ') : '') }, h('small', neu ? A.MO[m.getMonth()].slice(0, 3) : ''), h('i' + (i ? '' : '.jetzt') + (w.da.length ? '.voll' : ''))); }));
};

/* ---------- 26 Index: nur Schrift in vier Spalten ---------- */

HEIM.index = (s, T) => [h('header.top', h('h1', 'Alex OS'), h('p', tagLang(), ', ', uhrzeit()), A.sichtWahl(), h('span.sp'), A.kopfKnoepfe(s, 0)), h('div.wo', A.hinweis(s, 0), stelleW(s, [T.todos, T.termine, T.kommt].concat(T.rest)), schublade(s, false))];
