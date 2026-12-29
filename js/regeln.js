/* Alex OS: kleine Regeln, die nur auftauchen, wenn sie etwas zu sagen haben.
   Abends der Rest auf morgen, sonntags eine kurze Runde, je Projekt eine Zeile „Hier weitermachen“. */
'use strict';

/* ---------- Abends: Was heute nicht mehr wird, geht auf morgen ---------- */

// Eine Frist, die erst später kommt, bleibt stehen. Dann wandert nur der Stern.
A.schiebAuf = (t, d) => { if (t.d && t.d > d) { t.st = true; t.sa = d; } else { t.d = d; A.stern(t, false); } };
A.aufMorgen = (l) => { const m = A.plus(A.heute(), 1); A.tu('Auf morgen', () => l.forEach((t) => A.schiebAuf(t, m)), { sag: l.length === 1 ? '„' + l[0].t + '“ steht morgen oben' : l.length + ' To-dos stehen morgen oben' }); };
// Solange der Check-in am Abend ruft, fehlt die Zeile. Er macht dasselbe.
A.abendZeile = (T) => (new Date().getHours() >= 20 && T.offen.length && !A.checkinDran() ? h('button.lnk.nochl', { type: 'button', 'data-fk': 'morgen', onclick: () => A.aufMorgen(T.offen) }, ic('moon'), T.offen.length === 1 ? 'Auf morgen verschieben' : 'Diese ' + T.offen.length + ' auf morgen verschieben') : '');

/* ---------- Je Projekt eine Zeile: Wo war ich? ---------- */

A.hierFrage = (id) => {
  const s = A.seite(id); if (!s) return;
  A.frage({ titel: 'Hier weitermachen', werte: { t: s.hier ? s.hier.t : '' }, felder: [{ k: 't', l: 'Wo stehst du gerade, und was kommt als Nächstes?', p: 'zum Beispiel: Kapitel 2 steht, als Nächstes der Leitfaden', erst: true }], pflicht: 't', okT: 'Merken',
    ok: (n) => A.tu('Merkzeile', () => { s.hier = { t: n.t, am: A.heute() }; }), weg: s.hier ? () => A.tu('Merkzeile entfernt', () => { delete s.hier; }) : null });
};
// Was du nicht selbst notierst, merkt sich die App: {Seite: [{id: Dokument, am: Zeit}]}, die letzten drei Stellen, an denen du geschrieben hast.
// Es zählt, was du schreibst: Titel und Notiz eines To-dos, Blöcke der Seite, Artikel, Whiteboard. Verschieben, Sterne und Haken zählen nicht, sonst stünde hier nach jedem Check-in etwas anderes.
const geschrieben = (d) => A.json(['n', 'l', 'z'].map((k) => (Array.isArray((d || {})[k]) ? d[k].map((e) => (e && typeof e === 'object' && !Array.isArray(e) ? Object.assign({}, e, { ok: 0, am: 0 }) : e)) : 0)));
A.spur = (l) => { // l: [Dokument, vorher, nachher] aus dem letzten Schritt
  if (l.length > 12) return null; // eingespielt oder in einem Rutsch sortiert
  const am = Date.now(), alt = A.z.x.zuletzt || {}, neu = {}, gleich = (a, b, k) => k.every((x) => A.json(a[x]) === A.json(b[x])), rein = (p, id) => { if (p && p !== 'home' && A.seite(p)) (neu[p] = neu[p] || []).push({ id: id, am: am }); };
  l.forEach(([id, vor, nach]) => {
    if (nach === null || !/^(?:t_|s_|x_wiki_|x_tafel_)/.test(id)) return; const n = id.slice(2), v = vor ? JSON.parse(vor) : null, x = A.z.x[n], t = A.z.todos[n];
    if (id[0] === 't') { if (t && !t.ok && !t.ablage && (v ? !gleich(v, t, ['t', 'notiz']) : !A.nLeer(t.notiz))) rein(t.p, id); } else if (id[0] === 's') { if (v && A.seite(n)) A.seite(n).w.forEach((w) => { const a = (v.w || []).find((y) => y.id === w.id); if (a && geschrieben(a.d) !== geschrieben(w.d)) rein(n, id + '/' + w.id); }); } else if (n.startsWith('tafel_')) rein(n.slice(6), id); else if (x && !(v && gleich(v.v || {}, x, ['t', 'b', 'kurz', 'kurs']))) rein(x.s, id);
  });
  // Dieselbe Stelle frischt höchstens alle zehn Minuten auf, sonst wäre bei jedem Satz ein Stück mehr abzugleichen
  const P = Object.keys(neu).filter((p) => !neu[p].every((x) => (alt[p] || []).some((y) => y.id === x.id && am - y.am < 6e5))); if (!P.length) return null;
  return Object.assign({}, alt, Object.fromEntries(P.map((p) => [p, neu[p].concat((alt[p] || []).filter((x) => !neu[p].some((y) => y.id === x.id))).slice(0, 3)])));
};
const spurStelle = (id, F) => {
  const n = id.slice(2);
  if (id[0] === 't') { const t = A.z.todos[n]; return t && !t.ok && !t.ablage && F.has(t.p) ? { t: t.t, auf: () => A.todoFrage(n) } : null; }
  if (id[0] === 's') { const f = A.findeW(n.split('/')[1]); return f ? { t: A.wname(f.w), auf: () => A.zeigeZeile(f.s.id, f.w.id) } : null; }
  const x = A.z.x[n]; if (!x) return null;
  if (n.startsWith('wiki_')) return F.has(x.s) ? { t: x.t || 'Ohne Titel', auf: () => A.wikiAuf(x.id) } : null;
  return (x.e || []).length ? { t: 'Whiteboard', auf: () => A.tafel(n.slice(6)) } : null;
};
// Erst ab dem nächsten Tag: Wer heute schon hier war, weiß noch, wo.
const hierSelbst = (s) => {
  if (s.id === 'home' || s.w.some((w) => w.typ === 'weiterschreiben')) return ''; const F = new Set(A.familie(s.id)), l = Object.entries(A.z.x.zuletzt || {}).filter((x) => F.has(x[0])).flatMap((x) => x[1]).sort((a, b) => b.am - a.am).map((x) => [x.am, spurStelle(x.id, F)]).find((x) => x[1]), d = l && A.iso(new Date(l[0]));
  return l && d < A.heute() && A.diff(d) > -60 ? A.leiseZeile('history', 'Zuletzt ' + A.wann(d), l[1].t, 'hier', l[1].auf) : '';
};
// Eine Zeile ohne Kasten unter dem Seitentitel, die man lesen kann, aber nicht muss
A.leiseZeile = (icon, vor, text, fk, tu) => h('button.lzl', { type: 'button', 'data-fk': fk, onclick: tu }, ic(icon), h('span', vor + ': ', h('b', text)));
A.leiseZeilen = (s) => { const l = s.status !== 'aktiv' ? [] : [s.hier ? '' : hierSelbst(s), A.meetingZeile(s), A.gedankenZeile(s)].filter(Boolean); return l.length ? h('div.lzls', l) : ''; };
// Was du selbst notiert hast, steht im Band und geht vor
A.hierZeile = (s) => (!s.hier || s.status !== 'aktiv' ? '' : h('div.band.hierw', ic('bookmark'), h('button.tdt', { type: 'button', 'data-fk': 'hier', onclick: () => A.hierFrage(s.id) }, h('b', s.hier.t), h('small', A.dataliste(['Hier weitermachen', 'notiert ' + A.wann(s.hier.am)]))), h('button.ik', { type: 'button', 'aria-label': 'Erledigt, Zeile entfernen', title: 'Erledigt', 'data-fk': 'hierx', onclick: () => A.tu('Merkzeile erledigt', () => { delete s.hier; }) }, ic('check'))));

/* ---------- Sonntags: aufräumen, nach vorn schauen, drei Dinge für Montag ---------- */

A.sonntag = () => A.extra('sonntag') && new Date().getDay() === 0 && A.z.x.einst.runde !== A.heute();
A.sonntagsBand = () => h('div.band.neu', ic('calendar-check'), h('p', h('b', 'Sonntagsrunde'), h('span', 'Kurz aufräumen, nach vorn schauen, drei Dinge für Montag.')), h('button.mini', { type: 'button', 'data-fk': 'runde', onclick: () => A.sonntagsrunde() }, 'Los'), h('button.ik', { type: 'button', 'aria-label': 'Diese Woche nicht', title: 'Diese Woche nicht', onclick: () => A.tu('Sonntagsrunde ausgelassen', (z) => { z.x.einst.runde = A.heute(); }) }, ic('x')));
A.sonntagsrunde = () => {
  const mo = A.plus(A.montag(A.heute()), 7), kiste = h('div.runde'), fuerMo = () => A.offeneTodos().filter((t) => (t.st && t.sa === mo) || t.d === mo);
  const mal = () => {
    const alt = A.alte().length, F = A.fristen(null, 14, 5), M = fuerMo(), so = A.plus(mo, 6);
    const rang = (t) => (M.includes(t) ? 0 : t.d && t.d <= so ? 1 : t.st ? 2 : t.d ? 4 : 3), L = A.offeneTodos().sort((a, b) => rang(a) - rang(b) || A.nachWichtig(a, b)).slice(0, 8);
    kiste.replaceChildren(
      h('section', h('h3', '1. Aufräumen'), alt ? h('div.zl', ic('layers'), h('span', h('b', alt === 1 ? 'Ein altes To-do ohne Tag' : alt + ' alte To-dos ohne Tag'), h('small', 'Einmal durchwischen: diese Woche, später oder ins Archiv')), h('button.mini', { type: 'button', 'data-fk': 'rauf', onclick: () => A.aufraeumen() }, 'Aufräumen')) : h('p.s', 'Nichts Altes liegen geblieben.')),
      h('section', h('h3', '2. Die nächsten zwei Wochen', F.weitere ? h('button.lnk', { type: 'button', 'data-fk': 'rmehr', onclick: () => A.vorlaufBlatt() }, F.weitere + ' weitere', ic('chevron-right')) : ''), F.l.length ? F.l.map((x) => A.fristZeile(x)) : h('p.s', 'Keine Frist in Sicht.')),
      h('section', h('h3', '3. Drei Dinge für Montag', h('span', Math.min(3, M.length) + ' von 3')), L.length ? L.map((t) => { const an = M.includes(t), fest = t.d === mo && !(t.st && t.sa === mo); return h('button.zl.mo.p-' + A.farbe(t.p), { type: 'button', 'aria-pressed': String(an), disabled: fest || (!an && M.length >= 3), 'data-fk': 'mo' + t.id, onclick: () => A.tu(an ? 'Nicht am Montag' : 'Für Montag', () => { if (an) A.stern(t, false); else { t.st = true; t.sa = mo; } }) }, ic(an ? 'star' : 'plus'), h('span', h('b', t.t), h('small', A.dataliste([A.pname(t.p), t.d ? A.dat(t.d) : ''])))); }) : h('p.s', 'Gerade ist nichts offen.')));
  };
  mal(); A.beiMale.add(mal);
  const b = A.blatt({ titel: 'Sonntagsrunde', inhalt: kiste, beimZu: () => A.beiMale.delete(mal), fuss: [h('span.sp'), h('button.pill.go', { type: 'button', onclick: () => { b.zu(); A.tu('Sonntagsrunde fertig', (z) => { z.x.einst.runde = A.heute(); }, { sag: 'Fertig. Bis Montag.' }); } }, 'Fertig')] });
};

/* ---------- Eine Prüfung oder Abgabe steht neu im Kalender: auf Wunsch drei Blöcke davor ---------- */

A.blockAngebot = (t) => {
  const lernen = /prüfung|klausur|\bexam|\bmidterm/i.test(t.t), l = [14, 7, 2].filter((n) => A.plus(t.d, -n) > A.heute()); if (!l.length || !(lernen || /abgabe|abgeben|deadline|verteidig|defen[cs]e/i.test(t.t))) return false;
  A.sagDann(2000, (lernen ? 'Lernblöcke ' : 'Arbeitsblöcke ') + (l.length > 1 ? l.slice(0, -1).join(', ') + ' und ' : '') + l[l.length - 1] + ' Tage vorher?', { knopf: 'Anlegen', ms: 12000, tu: () => A.tu('Blöcke angelegt', () => l.forEach((n) => A.neuesTodo({ t: (lernen ? 'Lernen: ' : 'Vorbereiten: ') + t.t, p: t.p, d: A.plus(t.d, -n), min: 90 })), { sag: l.length === 1 ? 'Ein Block von 90 Minuten steht im Plan' : l.length + ' Blöcke zu 90 Minuten stehen im Plan' }) });
  return true;
};
