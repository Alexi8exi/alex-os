/* Alex OS: Wohin damit? Eine Auswahl aus Terminen, To-dos und freien Notizen mit Suche, und der Weg für Zeilen, die in eine andere Notiz gehören.
   Ein Ziel ist {dok, kal, t}: A.stelle liest und schreibt seine Notiz, auch die eines Termins aus dem Google Kalender. */
'use strict';
(() => {
  const um = (z) => String(z || '').replace(/^0/, ''), kurz = (t, n) => (t.length > n ? t.slice(0, n - 1).trim() + '…' : t);
  const wann = (d) => { const n = A.diff(d); return n > -2 && n < 2 ? A.wann(d) : A.dat(d); };

  /* ---------- Die Auswahl ---------- */

  const termin = (t) => { const o = A.oertlich(t); return { art: 'd', dok: t.k ? (t.nt ? 'd_' + t.nt : 'x_meeting_' + (t.nk || t.k)) : 'd_' + t.id, kal: t.k && !t.nt ? t : null, t: t.t, p: t.p, d: o.d + (o.z || ''), vorbei: A.vorbei(t), jetzt: !!o.z && A.begonnen(o) && !A.vorbei(o), n: !A.nLeer(t.notiz), s: wann(o.d) + (o.z ? ', ' + um(o.z) : '') }; };
  const todo = (t) => ({ art: 't', dok: 't_' + t.id, t: t.t, p: t.p, s: t.d ? A.bisWann(t) : '' });
  // o: {titel, text: worum es geht, p: Projekt, ohne: Dokumente, die nicht infrage kommen, nur: 't' für To-dos, neu: auch eine neue Notiz steht zur Wahl, bib: auch eine Bibliothek, lit: auch die Literatur der Thesis, mappe: auch die Dokumentenmappe, nimm(Ziel), sonst(): nichts gewählt}
  A.wohin = (o) => {
    const K = new Set(A.kern(o.text || '')), gleich = (t) => A.kern(t).filter((w) => K.has(w)).length, ohne = new Set(o.ohne || []), heute = new Set(A.fuerHeute().map((t) => t.id)), alles = o.nur !== 't';
    const D = A.offeneTodos().map((t) => [gleich(t.t) * 10 + (o.p && t.p === o.p ? 3 : 0) + (heute.has(t.id) ? 2 : 0) + (t.d ? 1 : 0), todo(t)]).sort((a, b) => b[0] - a[0]).map((x) => x[1]).filter((x) => !ohne.has(x.dok));
    // Erst, was noch kommt, der nächste Termin zuerst. Nach vorn rückt, was die Zeile beim Namen nennt, dann, was gerade läuft, dann dasselbe Projekt, dann, wo du schon mitschreibst. Aus einer Reihe steht ohne Suche nur der nächste da.
    const T = alles ? A.alleTermine().filter((t) => t.d && !A.zeitraum(t) && A.diff(t.d) > -91 && A.diff(t.d) < 181 && A.lebt(t.p)).map(termin).filter((x) => !ohne.has(x.dok)) : [], F = new Set(o.p && o.p !== 'home' ? A.familie(o.p) : []), rang = (x) => gleich(x.t) * 10 + (x.jetzt ? 5 : 0) + (F.has(x.p) ? 3 : 0) + (x.n ? 1 : 0), nah = (l, r) => l.sort((a, b) => rang(b) - rang(a) || r * a.d.localeCompare(b.d)), einmal = (l) => [...new Map(l.slice().reverse().map((x) => [A.terminArt(x.t) + x.p, x])).values()].reverse(), kommt = nah(T.filter((x) => !x.vorbei), 1), war = nah(T.filter((x) => x.vorbei), -1);
    const N = alles ? A.freieNotizen().map((m) => ({ art: 'n', dok: 'x_meeting_' + m.id, t: A.notizTitel(m), p: m.p, am: m.am, s: wann(A.iso(new Date(m.am))) })).filter((x) => !ohne.has(x.dok)).sort((a, b) => gleich(b.t) - gleich(a.t) || b.am - a.am) : [];
    // Ohne Suche: vier, die kommen, und zwei, die waren. Was die Zeile oder Datei beim Namen nennt, steht davor, auch wenn es schon vorbei ist.
    const nennt = (l) => l.sort((a, b) => (gleich(b.t) ? 1 : 0) - (gleich(a.t) ? 1 : 0));
    let da = false; const liste = h('div.twl'), nimm = (x) => { da = true; b.zu(); o.nimm(x); }, was = alles ? 'Termin, To-do oder Notiz suchen' : 'To-do suchen';
    const treffer = () => { const w = A.einfach(feld.value).split(/\s+/).filter(Boolean), f = (l) => l.filter((x) => { const y = A.einfach(x.t + ' ' + A.pname(x.p) + ' ' + x.s); return w.every((z) => y.includes(z)); }); return w.length ? [f(kommt.concat(war)).slice(0, 12), f(D).slice(0, alles ? 12 : 40), f(N).slice(0, 8)] : [nennt(einmal(kommt).slice(0, 4).concat(einmal(war).slice(0, 2))), D.slice(0, alles ? 8 : 40), N.slice(0, 3)]; };
    const feld = h('input', { type: 'text', inputmode: 'search', enterkeyhint: 'done', placeholder: was, 'aria-label': was, autocomplete: 'off', oninput: () => mal(), onkeydown: (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); const x = treffer().flat()[0]; if (x && feld.value.trim()) nimm(x); } } });
    const zeile = (x) => h('button.zl.p-' + A.farbe(x.p), { type: 'button', onclick: () => nimm(x) }, h('i.dot'), h('span', h('b', x.t), h('small', A.dataliste(x.art === 'd' ? [x.s, x.p === 'home' ? '' : A.pname(x.p)] : [A.pname(x.p), x.s]))));
    // „Neue Notiz“ steht immer an derselben Stelle: ganz oben, nach einer Suche ganz unten
    const mal = () => { const [t, d, n] = treffer(), sucht = !!feld.value.trim(), neu = o.neu ? [h('button.zl.twln', { type: 'button', onclick: () => nimm({ art: 'n', dok: 'x_meeting_' + A.neu(), frei: { p: o.p || 'home' }, t: 'Neue Notiz' }) }, ic('plus'), h('span', h('b', 'Neue Notiz')))].concat(o.bib ? h('button.zl.twln', { type: 'button', onclick: () => nimm({ art: 'b' }) }, ic('library-big'), h('span', h('b', 'In eine Bibliothek'), h('small', 'Zu einem Kurs oder Projekt'))) : []).concat(o.lit ? h('button.zl.twln', { type: 'button', onclick: () => nimm({ art: 'q' }) }, ic('library'), h('span', h('b', 'In die Literatur'), h('small', 'Als Quelle für deine Arbeit'))) : []).concat(o.mappe ? A.mappen().map((m) => h('button.zl.twln', { type: 'button', onclick: () => nimm({ art: 'm', w: m.w.id }) }, ic('id-card'), h('span', h('b', 'In die Dokumentenmappe'), h('small', m.s.name)))) : []) : []; liste.replaceChildren(...(sucht ? [] : neu), ...(t.length ? [h('h4', 'Termine')].concat(t.map(zeile)) : []), ...(d.length ? (alles ? [h('h4', 'To-dos')] : []).concat(d.map(zeile)) : []), ...(n.length ? [h('h4', 'Notizen')].concat(n.map(zeile)) : []), ...(t.length + d.length + n.length ? [] : [h('p.s', alles ? 'Nichts gefunden.' : D.length ? 'Kein offenes To-do gefunden.' : 'Gerade ist kein To-do offen.')]), ...(sucht ? neu : [])); };
    mal(); const b = A.blatt({ titel: o.titel || (alles ? 'Verschieben nach' : 'An welches To-do?'), klasse: 'klein.twahlb', inhalt: [alles || D.length > 6 ? h('label.such', ic('search'), feld) : '', liste], beimZu: () => { if (!da && o.sonst) o.sonst(); } });
  };

  /* ---------- Zeilen umziehen, immer in einem laufenden Schritt ---------- */

  // Unten an eine Notiz, ohne leere Zeilen davor. Was schon da ist, kommt nicht doppelt.
  A.nHinten = (x, l) => { const n = A.nb(x).slice(), da = new Set(n.map((b) => b.i)); while (n.length && n[n.length - 1].a === 'p' && !A.nKlar(n[n.length - 1].t).trim()) n.pop(); return n.concat(l.filter((b) => !da.has(b.i))); };
  // Ein To-do oder Termin aus diesen Zeilen führt danach zur neuen Notiz zurück
  const gehoert = (l, von, nach) => { if (von) l.forEach((b) => [A.nTodo(b)].concat(A.nStuecke(b.t).map((s) => /^termin:/.test(s[2] || '') && A.z.termine[s[2].slice(7)])).forEach((x) => { if (x && x.aus === von) x.aus = nach; })); };
  A.nHin = (Z, l, von) => { const s = A.stelle(Z); if (!s) return false; s.setz(A.nHinten(s.b, l)); gehoert(l, von, Z.dok); return true; };
  // Holt Zeilen zurück und gibt sie so, wie sie dort inzwischen aussehen. Was dort gelöscht wurde, fehlt in der Antwort.
  A.nHer = (Z, ids, von) => { const s = A.stelle(Z), l = s ? A.nb(s.b).filter((b) => ids.has(b.i)) : []; if (l.length) { s.setz(A.nb(s.b).filter((b) => !ids.has(b.i))); gehoert(l, Z.dok, von); } return l; };
  A.zielName = (Z) => (Z.frei ? 'einer neuen Notiz' : '„' + kurz(Z.t || 'Notiz', 34) + '“');
})();
