/* Alex OS: „Kommt auf dich zu“. Feste Regeln, kein Zufall:
   1. Jedes To-do mit Datum und jeder wichtige Termin meldet sich 14 Tage vorher, das Nächste zuerst. Ab 7 und ab 2 Tagen fällt es mehr auf.
      Am Handy stehen die nächsten zwei ganz oben auf Home, der Block macht dahinter weiter.
      Steht die To-do-Liste derselben Seite daneben, kommen hier nur Termine und Abgaben, sonst stünde alles doppelt da.
   2. Aus einem Weg steht hier immer nur der eine nächste Schritt. Abhaken holt den folgenden.
   3. Wer länger als gewünscht nichts gehört hat, steht hier, höchstens zwei Personen.
   Was heute dran ist, steht schon unter „Heute“ und kommt hier nicht noch einmal vor. */
'use strict';

const BLOCKWORT = /^(Lernen|Vorbereiten): /; // die Blöcke vor einer Prüfung sind selbst keine Fristen
const FEST = /frist|abgabe|abgeben|einreich|deadline|\bdue\b|submi|schließt|schluss|anmeld|bewerb|prüfung|klausur|\bexams?\b|verteidig|defen[cs]e|\bvisum\b|\bvisa\b/i; // steht fest, egal wie weit du bist
const FRISTWORT = new RegExp(FEST.source + '|proposal|\\bdraft\\b', 'i');
const stehtFest = (t) => (t.g || 0) >= 0.7 || (FEST.test(t.t) && !BLOCKWORT.test(t.t));
A.istFrist = (x) => (x.g || 0) >= 0.7 || (FRISTWORT.test(x.t) && !BLOCKWORT.test(x.t)) || (x.min || 0) >= 120;

// Alles mit Datum in den nächsten Tagen. bis = 0 heißt: ohne Grenze.
A.vorlauf = (p, bis) => {
  const F = p ? new Set(A.familie(p)) : null, gilt = (x) => (F ? F.has(x.p) : A.lebt(x.p)), nah = (x) => { const n = A.diff(x.d); return n > 0 && (!bis || n <= bis); };
  return Object.values(A.z.todos).filter((t) => t.d && !t.ok && !t.ablage && !t.st && gilt(t) && nah(t) && !A.abgegeben(t)).map((t) => ({ art: 'todo', o: t }))
    .concat(A.termine(p || undefined).filter((t) => nah(t) && !A.abgegeben(t)).map((t) => ({ art: 'termin', o: t })))
    .map((x) => Object.assign(x, { n: A.diff(x.o.d), wichtig: A.istFrist(x.o) }))
    .sort((a, b) => a.o.d.localeCompare(b.o.d) || (b.wichtig ? 1 : 0) - (a.wichtig ? 1 : 0) || (a.o.z || '99').localeCompare(b.o.z || '99'));
};
// Was davon oben steht: das Nächste zuerst, alles andere wird mitgezählt. ab = so viele stehen schon anderswo, fest = nur Termine und Abgaben.
// Ein wichtiger Termin bekommt immer eine der Zeilen, sonst ginge er hinter lauter kleinen To-dos unter.
A.fristen = (p, bis, max, ab, fest) => {
  const l = A.vorlauf(p, bis).filter((x) => (x.art === 'todo' ? !fest || stehtFest(x.o) : x.wichtig)).slice(ab || 0), n = max || 3, vorn = l.slice(0, n), t = n > 2 && !vorn.some((x) => x.art === 'termin') && l.find((x) => x.art === 'termin');
  if (t) vorn[n - 1] = t;
  return { l: vorn, weitere: l.length - vorn.length };
};

/* ---------- Der nächste Schritt ---------- */

const WEGE = new Set(['schritte', 'checkliste']);
// Wege, die auf Home sprechen: je Weg genau ein Schritt, der erste offene
A.naechstePunkte = (p) => {
  const aus = [];
  Object.values(A.z.seiten).filter((s) => s.status === 'aktiv' && A.lebt(s.eltern) && (!p || A.familie(p).includes(s.id))).sort((a, b) => (a.nr || 0) - (b.nr || 0)).forEach((s) => s.w.forEach((w) => {
    if (!WEGE.has(w.typ) || !w.o.home) return; const l = w.d.l || [], i = l.findIndex((e) => !e.ok); if (i >= 0) aus.push({ s: s, w: w, e: l[i], i: i, n: l.length });
  }));
  return aus;
};
A.hakePunkt = (id, i) => { const f = A.findeW(id); if (!f) return; A.tu('Schritt erledigt', () => A.hakeZeile(f.w.d.l[i]), { sag: 'Erledigt. ' + ((x) => (x ? 'Als Nächstes: ' + x.t : 'Das war der letzte Schritt.'))((f.w.d.l || []).find((e, k) => !e.ok && k !== i)) }); };
// Springt auf der Seite zu einer Zeile und hebt sie kurz hervor
A.zeigeZeile = (seite, widget, i) => {
  const f = A.findeW(widget); if (f && i != null && ((f.w.d.l || [])[i] || {}).ok) A.fertigZeigen(widget); // was erledigt ist, liegt sonst zusammengefaltet
  A.geh(seite);
  const holen = () => { if (f && (f.w.lade || !document.querySelector('.gitter [data-w="' + widget + '"]'))) A.ladeAuf(widget); const k = document.querySelector('dialog .imblatt[data-w="' + widget + '"]') || document.querySelector('.gitter [data-w="' + widget + '"]'); if (!k) return; const z = i == null ? null : k.querySelector('[data-zl="' + i + '"]'); (z || k).scrollIntoView({ block: 'center' }); (z || k).classList.add('hell-auf'); setTimeout(() => (z || k).classList.remove('hell-auf'), 2600); };
  requestAnimationFrame(holen);
};

/* ---------- Bei wem du dich melden wolltest ---------- */

A.faelligeLeute = (p) => leute(p).filter((x) => ueber(x) > 0 && A.lebt(x.p));
// Wer in einer Ansprache dran ist, steht als eine Zeile je Seite da: „Eine Antwort · 4 zum Nachfassen“
A.ansprachZeilen = (p, hier) => A.ansprachSeiten(p).map((z) => h('div.td.nah.p-' + z.s.farbe, h('span.kzi', ic('send')), h('button.tdt', { type: 'button', 'data-fk': 'kan' + z.s.id, onclick: () => A.ansprachAuf(z.s.id) }, h('b', A.ansprachWort(z)), h('small', h('span.wo', A.dataliste([z.s.id === hier ? '' : z.s.name, 'Ansprache'])))), h('small.in', ''), ic('chevron-right', 'zr-r')));

/* ---------- Der Block ---------- */

const stufe3 = (n) => (n <= 2 ? '.eng' : n <= 7 ? '.bald' : '');
const fristZeile = A.fristZeile = (x, c) => {
  const o = x.o, todo = x.art === 'todo', wo = o.p !== (c && c.s.id) ? A.pname(o.p) : '', wann = A.dat(o.d) + (o.z ? ', ' + (todo ? A.uhrText(o) : A.terminUhr(o)) : '');
  return h('div.td.nah.p-' + A.farbe(o.p) + stufe3(x.n), todo ? h('input', { type: 'checkbox', 'aria-label': o.t + ' erledigt', 'data-fk': 'kc' + o.id, onchange: () => A.hake(o.id) }) : h('span.kzi', ic(x.wichtig ? 'flag' : 'calendar')),
    h('button.tdt', { type: 'button', 'data-fk': 'kt' + o.id, onclick: () => (todo ? A.todoFrage(o.id) : A.terminFrage(o.id)) }, h('b', o.t), h('small', h('span.wo', A.dataliste([wo, wann])))), h('small.in', A.wann(o.d)),
    todo ? h('button.play.stern', { type: 'button', 'aria-label': 'Auf Heute holen: ' + o.t, title: 'Auf Heute holen', 'data-fk': 'ks' + o.id, onclick: () => A.tu('Für heute', () => A.stern(A.z.todos[o.id], true)) }, ic('star')) : h('span'));
};
A.punktZeile = (x) => {
  const n = x.e.d ? A.diff(x.e.d) : null;
  return h('div.td.nah.p-' + (x.w.o.farbe || x.s.farbe) + (n != null && n < 0 ? '.eng' : n != null ? stufe3(n) : ''), h('input', { type: 'checkbox', 'aria-label': x.e.t + ' erledigt', 'data-fk': 'kw' + x.w.id, onchange: () => A.hakePunkt(x.w.id, x.i) }),
    h('button.tdt', { type: 'button', 'data-fk': 'kp' + x.w.id, onclick: () => A.zeigeZeile(x.s.id, x.w.id, x.i) }, h('b', x.e.t), h('small', h('span.wo', A.dataliste([x.s.name, 'nächster Schritt', x.e.d ? (n < 0 ? 'war bis ' : 'bis ') + A.dat(x.e.d) : x.e.s])))), h('small.in', n == null ? '' : A.wann(x.e.d)), A.hinZu(x.e.u, x.e.t, 'ku' + x.w.id) || h('span'));
};
const personZeile = (x) => h('div.td.nah.p-' + A.farbe(x.p), h('span.av', { 'aria-hidden': 'true' }, kuerzel(x.n)), h('button.tdt', { type: 'button', 'data-fk': 'kl' + x.id, onclick: () => A.personAuf(x.id) }, h('b', x.n), h('small', h('span.wo', x.ns || x.r || 'Mal wieder melden'))), h('small.in', A.zuletzt(x) ? A.wann(A.zuletzt(x)) : ''), h('button.play', { type: 'button', 'aria-label': 'Gesprochen oder geschrieben: ' + x.n, title: 'Gesprochen oder geschrieben', 'data-fk': 'kg' + x.id, onclick: (e) => A.meldeMenue(e.currentTarget, x.id) }, ic('check')));

// Am Handy ganz oben auf Home: die nächsten zwei, je eine Zeile
const OBEN = 2;
const obenW = (s) => (s.id === 'home' && !breit() ? A.folge(s).find((w) => w.typ === 'kommt' && A.handyArt(w, s) === 'offen') : null);
A.kommtOben = (s) => {
  const w = obenW(s), l = w ? A.fristen(zweig(w), +w.o.vor, OBEN).l : [];
  return l.length ? h('section.vorab', { 'aria-label': 'Kommt auf dich zu' }, l.map((x) => { const todo = x.art === 'todo', um = todo ? A.uhrText(x.o) : A.terminUhr(x.o); return h('button.zl.nah.p-' + A.farbe(x.o.p) + stufe3(x.n), { type: 'button', 'data-fk': 'kv' + x.o.id, onclick: () => (todo ? A.todoFrage(x.o.id) : A.terminFrage(x.o.id)) }, h('i.dot'), h('span', h('b', x.o.t), um ? h('small', um) : ''), h('small.in', A.wann(x.o.d))); })) : '';
};

// Der ganze Vorlauf auf einem Blatt, wenn du mehr sehen willst als die drei Zeilen. alle = ohne Grenze, für Blöcke, die immer die nächsten zeigen
A.vorlaufBlatt = (p, alle, fest) => {
  const monat = (d) => 'Im ' + A.MO[+d.slice(5, 7) - 1] + (d.slice(0, 4) === A.heute().slice(0, 4) ? '' : ' ' + d.slice(0, 4));
  const kiste = h('div'), mal = () => { const l = alle ? A.fristen(p, 0, 999, 0, fest).l : A.vorlauf(p, 28), G = new Map(); l.forEach((x) => { const k = x.n <= 2 ? 'In den nächsten zwei Tagen' : x.n <= 7 ? 'In einer Woche' : x.n <= 14 ? 'In zwei Wochen' : x.n <= 28 ? 'In vier Wochen' : monat(x.o.d); if (!G.has(k)) G.set(k, []); G.get(k).push(x); }); kiste.replaceChildren(l.length ? h('div.gruppen', [...G.entries()].map((g) => h('div', h('h4', g[0], h('span', String(g[1].length))), g[1].map((x) => fristZeile(x))))) : h('p.leerw', alle ? 'Keine Frist in Sicht.' : 'In den nächsten vier Wochen steht nichts an.')); };
  mal(); A.beiMale.add(mal);
  const was = alle ? 'alle Fristen' : 'die nächsten vier Wochen';
  A.blatt({ titel: p ? A.pname(p) + ': ' + was : was[0].toUpperCase() + was.slice(1), inhalt: kiste, beimZu: () => A.beiMale.delete(mal) });
};
A.def('kommt', {
  name: 'Kommt auf dich zu', g: 'zeit', icon: 'signpost', info: 'Fristen mit Vorlauf, der nächste Schritt und wer auf dich wartet', b: 5, h: 5, mb: 3, mh: 2, o: { quelle: 'alle', vor: 14, max: 3, menschen: true },
  felder: [QUELLE, { k: 'vor', l: 'Fristen melden sich', t: 'wahl', w: [[7, '7 Tage vorher'], [14, '14 Tage vorher'], [28, '4 Wochen vorher'], [0, 'immer die nächsten']] }, { k: 'max', l: 'Höchstens', t: 'seg', w: [[1, '1'], [3, '3'], [5, '5']] }, { k: 'menschen', l: 'Auch Menschen zeigen', t: 'schalter' }],
  zeichne(w, c) {
    const z = zweig(w), p = z === undefined ? c.s.id : z, ab = c.hy && (obenW(c.s) || {}).id === w.id ? OBEN : 0, fest = p === c.s.id && c.s.w.some((x) => x.typ === 'todos' && !x.lade && (x.o.quelle || 'seite') === 'seite'), T = A.fristen(p, +w.o.vor, +w.o.max || 3, ab, fest), P = A.naechstePunkte(p), L = w.o.menschen ? A.faelligeLeute(p) : [], an = A.vertretungZeilen(p, c.s.id).concat(A.mappeZeilen(p, c.s.id)).concat(w.o.menschen ? A.ansprachZeilen(p, c.s.id) : []), buch = A.buchSeite(), sonst = ab && A.fristen(p, +w.o.vor, 1).l.length;
    return {
      r: T.weitere > 0 ? h('button.lnk', { type: 'button', 'data-fk': 'kmehr', onclick: () => A.vorlaufBlatt(p, !+w.o.vor, fest) }, T.weitere + ' weitere', ic('chevron-right')) : '',
      el: h('div.rolle.kommt', T.l.map((x) => fristZeile(x, c)), P.map(A.punktZeile), an, L.slice(0, 2).map(personZeile), L.length > 2 && buch ? h('button.lnk.nochl', { type: 'button', 'data-fk': 'kleute', onclick: () => A.buchAuf('') }, L.length - 2 === 1 ? 'Eine weitere Person wartet' : L.length - 2 + ' weitere Personen warten', ic('chevron-right')) : '',
        !T.l.length && !P.length && !L.length && !an.length ? h('p.leerw', +w.o.vor ? 'In den nächsten ' + (+w.o.vor === 28 ? 'vier Wochen' : w.o.vor + ' Tagen') + ' steht ' + (sonst ? 'sonst nichts' : 'keine Frist') + ' an.' : (sonst ? 'Sonst nichts' : 'Keine Frist') + ' in Sicht.') : '')
    };
  }
});
