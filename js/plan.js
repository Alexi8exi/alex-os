/* Alex OS: der Tagesplan. Feste Regeln, kein Zufall:
   1. Termine stehen fest, davor und danach bleiben 15 Minuten frei.
   2. Die drei To-dos von heute bekommen die frühesten Lücken, höchstens 90 Minuten am Stück, ohne Angabe 30.
   3. Alles bis fünf Minuten liegt zusammen im Block „Quick Wins“.
   Vorschläge sind gestrichelt. „Passt so“ oder Ziehen macht sie fest. Das ändert nie die Frist eines To-dos. */
'use strict';

const TAG = { von: 540, bis: 1320 }; // 9 bis 22 Uhr
const jetztMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const hhmm = (m) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');

// Höchstens drei für heute. Was heute schon erledigt ist, zählt mit, damit nichts nachrückt.
A.heuteDrei = (max) => {
  const n = max || 3, offen = A.fuerHeute(), fertig = Object.values(A.z.todos).filter((t) => t.ok === A.heute() && (t.st || (t.d && t.d <= A.heute())));
  const zeig = offen.slice(0, Math.max(0, n - fertig.length));
  return { offen: zeig, fertig: fertig.slice(-n), weitere: offen.length - zeig.length, geschafft: fertig.length > 0 && !zeig.length };
};
// Der Vorschlag am Morgen: drei To-dos für heute. Zuerst, was du selbst gewählt hast, dann was heute und in den nächsten zwei Tagen fällig ist, zuletzt Überfälliges, das jüngste vorn.
// Was höchstens fünf Minuten dauert, zählt nicht, das liegt bei den Quick Wins. In nicht stehen die Nummern, die du abgewählt hast.
A.fokusVorschlag = (nicht) => {
  const h0 = A.heute(), klein = (t) => t.min > 0 && t.min <= 5, stern = (t) => t.st && !(t.sa > h0), rang = (t) => (t.st && t.sa === h0 ? 0 : t.d === h0 ? 1 : stern(t) ? 2 : t.d > h0 ? 3 : 4);
  return A.offeneTodos().filter((t) => !(nicht && nicht.has(t.id)) && !(t.ruht > h0) && (rang(t) === 0 || !klein(t)) && (stern(t) || (t.d && A.diff(t.d) <= 2 && !(t.st && t.sa > h0))))
    .sort((a, b) => rang(a) - rang(b) || (rang(a) === 4 ? b.d.localeCompare(a.d) : 0) || A.nachWichtig(a, b)).slice(0, Math.max(0, 3 - A.heuteDrei().fertig.length));
};
const kleine = (l3) => {
  const drei = l3 || A.heuteDrei().offen, klein = (t) => t.min > 0 && t.min <= 5, l = drei.filter(klein);
  return l.concat(A.offeneTodos().filter((t) => klein(t) && !l.includes(t) && !(t.d && A.diff(t.d) > 7))).slice(0, 3);
};

// Mit l3 rechnet er für diese To-dos statt für die drei von heute, so zeigt der Check-in den Tag schon vor dem Bestätigen
A.plan = (l3) => {
  const iso = A.heute(), jetzt = jetztMin(), B = [], raus = [], fest = (A.z.x.plan || {})[iso] || {}, drei = l3 ? { offen: l3, geschafft: false } : A.heuteDrei(), qw = kleine(l3);
  A.termine(null, iso).filter((t) => t.d <= iso && t.z).forEach((t) => { const a = A.min(t.z); B.push({ von: a, bis: Math.max(a + 15, A.min(t.bis) || a + 60), t: t.t, art: 'termin', p: t.p, id: t.id, ort: t.ort }); });
  const lang = (t) => Math.max(15, Math.min(t.min || 30, 90)), block = (t, von, art, n) => B.push({ von: von, bis: von + n, t: t.t, art: art, p: t.p, id: t.id });
  const gilt = (id) => fest[id] && fest[id][0] + fest[id][1] > jetzt; // verpasst und noch offen: kommt als Vorschlag wieder
  // Feste Uhrzeit am To-do selbst oder von dir in den Plan gelegt
  const da = new Set();
  A.offeneTodos().forEach((t) => { if (gilt(t.id)) { block(t, fest[t.id][0], 'fest', fest[t.id][1]); da.add(t.id); } else if (t.d === iso && t.z) { block(t, A.min(t.z), 'fest', lang(t)); da.add(t.id); } });
  const quick = (von, art) => B.push({ von: von, bis: von + 15, t: qw.length > 1 ? 'Quick Wins' : qw[0].t, art: art, p: qw.length > 1 ? 'home' : qw[0].p, id: qw.length > 1 ? 'klein' : qw[0].id, ids: qw.map((t) => t.id) });
  if (qw.length > 1 && gilt('klein')) quick(fest.klein[0], 'fest');
  const ab = Math.max(TAG.von, Math.ceil((jetzt + 1) / 15) * 15);
  const frei = (n) => { let s = ab; for (const b of B.slice().sort((x, y) => x.von - y.von)) { const puffer = b.art === 'termin' ? 15 : 0; if (s + n <= b.von - puffer) return s; s = Math.max(s, Math.ceil((b.bis + puffer) / 15) * 15); } return s + n <= TAG.bis ? s : null; };
  drei.offen.filter((t) => !da.has(t.id) && !(qw.length > 1 && qw.includes(t))).forEach((t) => { const n = lang(t), s = frei(n); if (s == null) raus.push(t); else block(t, s, 'vorschlag', n); });
  if (qw.length > 1 && !gilt('klein') && !drei.geschafft) { const s = frei(15); if (s != null) quick(s, 'vorschlag'); }
  return { l: B.sort((a, b) => a.von - b.von || a.bis - b.bis), raus: raus, jetzt: jetzt, geschafft: drei.geschafft, schluss: jetzt > TAG.bis - 30 };
};

// Legt Blöcke für heute fest. Alte Tage fallen nach einer Woche weg.
A.legeFest = (l) => {
  const x = A.z.x, iso = A.heute(); x.plan = x.plan || {};
  for (const d in x.plan) if (A.diff(d) < -7) delete x.plan[d];
  x.plan[iso] = x.plan[iso] || {};
  l.forEach((b) => { const t = A.z.todos[b.id]; if (t && t.d === iso && t.z) t.z = hhmm(b.von); else x.plan[iso][b.id] = [b.von, b.bis - b.von]; });
};
const oeffneBlock = (b) => (b.art === 'termin' ? A.terminFrage(b.id) : b.id === 'klein' ? A.quickWins(b.ids) : A.todoFrage(b.id));
A.quickWins = (ids) => {
  const kiste = h('div'), mal = () => kiste.replaceChildren(...ids.map((id) => A.z.todos[id]).filter(Boolean).map((t) => A.todoZeile(t, { projekt: true })));
  mal(); A.beiMale.add(mal);
  A.blatt({ titel: 'Quick Wins', klasse: 'klein', inhalt: kiste, beimZu: () => A.beiMale.delete(mal) });
};
A.blockInfo = (b) => (b.id === 'klein' ? b.ids.length + ' Stück' : b.art === 'termin' ? 'bis ' + A.uhr(b.bis) : A.dauer(b.bis - b.von));

A.def('tagesplan', {
  name: 'Tagesplan', g: 'zeit', icon: 'calendar-clock', info: 'Termine und die drei To-dos von heute, zum Verschieben', b: 5, h: 6, mb: 3, mh: 4,
  zeichne(w, c) {
    const P = A.plan(), l = P.l.filter((b) => b.bis > P.jetzt), vor = l.filter((b) => b.art === 'vorschlag');
    const nun = h('div.pjetzt', { 'aria-hidden': 'true' }, h('b', { 'data-jetzt': 'zeit' }, A.uhr(P.jetzt)), h('i'));
    if (!l.length) return h('div.plan', nun, h('p.leerw', P.geschafft ? 'Alles geschafft. Der Rest des Tages gehört dir.' : P.schluss ? 'Für heute ist Schluss.' : 'Noch nichts geplant. Ein Stern am To-do bringt es hierher.'));
    // Ein Punkt je Minute, damit Dauer und Lücken stimmen. Lange Lücken werden gestaucht.
    const K = 1.12, hoch = (b) => Math.max(42, (b.bis - Math.max(b.von, P.jetzt)) * K), reihen = [];
    let bis = P.jetzt, linie = false;
    const strich = () => { if (!linie) { reihen.push(nun); linie = true; } };
    l.forEach((b) => {
      const laeuft = b.von <= P.jetzt; if (!laeuft) strich();
      const luft = laeuft ? 0 : Math.min(44, Math.max(0, b.von - bis) * K); bis = Math.max(bis, b.bis);
      reihen.push(h('div.pz' + (laeuft ? '.nun' : ''), { style: { marginTop: Math.max(6, Math.round(luft)) + 'px' } }, h('time', A.uhr(b.von)),
        h('button.bl.p-' + A.farbe(b.p) + (b.art === 'vorschlag' ? '.v' : ''), { type: 'button', 'data-fk': 'b' + b.id, style: { height: Math.round(Math.min(118, hoch(b))) + 'px' }, title: b.art === 'termin' ? (b.ort || null) : 'Ziehen verschiebt, Klicken öffnet', 'aria-label': A.uhr(b.von) + ' bis ' + A.uhr(b.bis) + ' ' + b.t + (b.art === 'vorschlag' ? ', Vorschlag' : ''), 'aria-keyshortcuts': b.art === 'termin' ? null : 'ArrowUp ArrowDown',
          onclick: (e) => { if (e.currentTarget.dataset.zog) { delete e.currentTarget.dataset.zog; return; } oeffneBlock(b); }, onpointerdown: (e) => { if (b.art !== 'termin' && !c.vor) schiebe(e, b, K); },
          onkeydown: (e) => { const r = { ArrowUp: -15, ArrowDown: 15 }[e.key]; if (!r || b.art === 'termin' || c.vor) return; e.preventDefault(); verlege(b, b.von + r); } }, h('b', b.t), h('span', laeuft ? 'noch ' + A.dauer(b.bis - P.jetzt) : A.blockInfo(b)))));
    });
    strich();
    return {
      r: vor.length ? h('button.mini', { type: 'button', 'data-fk': 'passt', title: 'Vorschläge fest eintragen', onclick: () => c.tu('Tagesplan festgelegt', () => A.legeFest(vor), { sag: 'Dein Tag steht' }) }, 'Passt so') : '',
      el: h('div.plan.rolle', reihen, P.raus.length ? h('p.x', P.raus.length === 1 ? 'Passt heute nicht mehr: ' + P.raus[0].t : P.raus.length + ' To-dos passen heute nicht mehr.') : '')
    };
  }
});
const verlege = (b, von) => { const n = b.bis - b.von, v = Math.max(Math.ceil(jetztMin() / 15) * 15, Math.min(1440 - n, Math.round(von / 15) * 15)); if (v !== b.von || b.art === 'vorschlag') A.tu('Tagesplan geändert', () => A.legeFest([Object.assign({}, b, { von: v, bis: v + n })])); };
// Einen Block mit der Maus verschieben, in Schritten von 15 Minuten
const schiebe = (e, b, K) => {
  if (e.button || e.pointerType === 'touch') return;
  const el = e.currentTarget, zeit = el.parentNode.querySelector('time'), y0 = e.clientY; let an = false, neu = b.von;
  const zieh = (f) => {
    const dy = f.clientY - y0; if (!an) { if (Math.abs(dy) < 5) return; an = true; el.dataset.zog = '1'; el.classList.add('zieht'); A.sperre(true); }
    el.style.transform = 'translateY(' + dy + 'px)'; neu = Math.max(0, Math.round((b.von + dy / K) / 15) * 15); zeit.textContent = A.uhr(Math.max(jetztMin(), neu));
  };
  const los = (ok) => { removeEventListener('pointermove', zieh); removeEventListener('pointerup', gut); removeEventListener('pointercancel', schlecht); if (!an) return; el.classList.remove('zieht'); el.style.transform = ''; A.sperre(false); if (ok && neu !== b.von) verlege(b, neu); else A.male(); };
  const gut = () => los(true), schlecht = () => los(false);
  addEventListener('pointermove', zieh); addEventListener('pointerup', gut); addEventListener('pointercancel', schlecht);
};
// Zu jeder Minute: Plan und Handy-Startseite neu zeichnen, aber nicht unter den Fingern
let zuletztDa = '';
A.neueMinute = () => { const da = A.heute() + new Date().getHours() + '|' + A.termine().length + A.checkinDran(); if (zuletztDa && da !== zuletztDa && A.breit() && !document.querySelector('.bearbeiten, .gitter :focus, .bl.zieht')) A.male(); zuletztDa = da; if (A.breit()) document.querySelectorAll('.a-tagesplan').forEach((e) => { if (!e.matches('.bearbeiten *') && !e.querySelector('.zieht')) A.maleW(e.dataset.w); }); else if (A.u.seite === 'home') A.male(); if (A.breit() && A.u.seite === 'home' && A.u.ansicht === 'jetzt') A.male(); };

// Alle drei geschafft: ein paar Perlen steigen auf
A.perlenSteigen = () => {
  if (A.ruhig()) return;
  const F = ['home', 'blau', 'tuerkis', 'violett', 'gelb', 'pink', 'gruen'], k = h('div.steigt', { 'aria-hidden': 'true' }, Array.from({ length: 11 }, (_, i) => A.perle(F[i % F.length], { left: 12 + Math.random() * 60 + '%', '--gr': 16 + Math.random() * 38 + 'px', animationDelay: (Math.random() * 0.9).toFixed(2) + 's', animationDuration: (2.4 + Math.random() * 1.6).toFixed(2) + 's' })));
  A.wurzel().append(k); setTimeout(() => k.remove(), 5200);
};
