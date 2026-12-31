/* Alex OS: das Kontaktbuch. Eine Liste für alle Projekte, daneben die Person mit allem, was du über sie weißt. */
'use strict';

(() => {
  const W = { q: '', p: '', id: '' }; // Suche, Projekt, offene Person
  const nach = (x) => String(x.n || '').trim(), zeichen = (n) => n.split(/\s+/).map((x) => x[0]).join('').slice(0, 2).toUpperCase();
  // Firmen, bei denen noch niemand eingetragen ist, stehen in der Ansprache. Hier findet sie die Suche.
  const alle = () => Object.values(A.z.leute).filter((x) => !x.fa || !x.as || W.q.trim()).sort((a, b) => nach(a).localeCompare(nach(b), 'de'));
  const passt = (x) => { const w = W.q.toLowerCase().split(/\s+/).filter(Boolean); if (W.p && !A.familie(W.p).includes(x.p)) return false; if (!w.length) return true; const t = [x.n, x.r, x.wo, x.ns, x.k, A.pname(x.p), A.nSuche(x.notiz)].join(' ').toLowerCase(); return w.every((y) => t.includes(y)); };
  // Öffnet das Kontaktbuch, auf Wunsch nur mit den Leuten eines Projekts
  A.buchSeite = () => A.aktive().find((s) => A.bereicheVon(s).includes('kontakte'));
  A.buchAuf = (p, id) => { const s = A.buchSeite(); if (!s) { if (id) A.personFrage(id); return; } W.q = ''; W.p = p || ''; W.id = id || ''; A.geh(s.id, 'kontakte'); };

  // Mail, Telefon und Profil aus dem, was bei „Kanäle“ und „Profil-Link“ steht
  A.kanaele = (x) => {
    const k = String(x.k || ''), mail = (/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/.exec(k) || [])[0], tel = (/(?:\+|\b0)\d[\d\s()/-]{6,}\d/.exec(k) || [])[0], u = A.linkOk(x.u) ? x.u : '';
    return [mail && { icon: 'mail', t: 'Mail', u: 'mailto:' + mail, wert: mail }, tel && { icon: 'phone', t: 'Anrufen', u: 'tel:' + tel.replace(/[^\d+]/g, ''), wert: tel }, u && { icon: 'external-link', t: /linkedin\.com/i.test(u) ? 'LinkedIn' : 'Profil', u: u, wert: u }].filter(Boolean);
  };
  /* ---------- Wo eine Person vorkommt ---------- */

  const ganz = (x) => A.einfach(x.n).trim().replace(/\s+/g, ' '), voll = (x) => (/\s/.test(ganz(x)) ? ganz(x) : ''), woerter = (t) => A.einfach(t).split(/[^\p{L}\p{N}]+/u);
  // Die Zeilen einer Notiz, in denen jemand mit @ steht. Jede Notiz wird nur einmal gelesen, eine geänderte ist ein neues Feld.
  const gelesen = new WeakMap(), verlinkt = (x) => { if (!x || typeof x !== 'object') return []; let l = gelesen.get(x); if (!l) { l = A.nb(x).flatMap((b) => A.nStuecke(b.t).filter((s) => /^person:/.test(s[2] || '')).map((s) => [s[2].slice(7), b])); gelesen.set(x, l); } return l; };
  const zeileVon = (notiz, x) => { const v = verlinkt(notiz).find((y) => y[0] === x.id), n = voll(x), b = v ? v[1] : n && A.nb(notiz).find((y) => A.einfach(A.nKlar(y.t)).includes(n)); return b ? A.nKlar(b.t).replace(/\s+/g, ' ').trim() : ''; };
  // Nennt der Titel eines Termins die Person? Beim vollen Namen immer. Beim Vornamen nur, wenn es keinen zweiten gibt und das Projekt passt.
  const vornamen = () => { const m = new Map(); A.menschen().forEach((x) => { const v = ganz(x).split(' ')[0]; if (v) m.set(v, (m.get(v) || []).concat(x)); }); return m; };
  const nah = (a, b) => a === b || A.familie(a).includes(b) || A.familie(b).includes(a);
  const imTitel = (e, V) => { const t = A.einfach(e.t).replace(/\s+/g, ' '); return [...new Set(woerter(e.t))].flatMap((w) => { const l = V.get(w) || []; return l.filter((x) => (voll(x) && t.includes(voll(x))) || (l.length === 1 && x.p !== 'home' && x.p !== 'kont' && nah(e.p, x.p))); }); };

  // Mit wem du zuletzt gesprochen hast, ohne es einzutragen: Der Termin trägt den Namen, oder die Person steht mit @ in seiner Notiz.
  // In einer Frage, Checkbox oder einem To-do ist jemand nur gemeint („@Mara fragen“), das zählt nicht.
  let merk = null; const treffen = () => {
    if (merk && performance.now() - merk.am < 100) return merk.m; const m = new Map(), V = vornamen(), nimm = (id, e, auf) => { const a = m.get(id); if (!a || a.d < e.d) m.set(id, { d: e.d, t: e.t, auf: auf }); };
    const lies = (e, notiz, auf) => { imTitel(e, V).forEach((x) => nimm(x.id, e, auf)); verlinkt(notiz).forEach(([id, b]) => { if (!/^(?:ck|fr)$/.test(b.a)) nimm(id, e, auf); }); };
    A.alleTermine().forEach((e) => { if (e.d && !A.zeitraum(e) && A.begonnen(A.oertlich(e))) lies(e, e.notiz, () => A.terminFrage(e.id)); }); A.meetingListe().filter((e) => e.frei && e.d && e.d <= A.heute()).forEach((e) => lies(e, e.b, e.auf));
    merk = { am: performance.now(), m: m }; return m;
  };
  A.zuletztWo = (x) => { const k = treffen().get(x.id); return k && k.d > (x.zuletzt || '') ? k : null; };
  A.zuletzt = (x) => (A.zuletztWo(x) || { d: x.zuletzt || '' }).d;

  // Alles, worin die Person steht: offene To-dos zuerst, dann die neueste Notiz. {icon, t, d, s: die Zeile, p, auf}
  A.genannt = (x) => {
    const n = voll(x), l = [], V = vornamen(), da = (t) => n && A.einfach(t).replace(/\s+/g, ' ').includes(n); let kommt = null, war = null;
    Object.values(A.z.todos).forEach((t) => { if (t.ablage) return; const z = zeileVon(t.notiz, x); if (z || (!t.ok && (da(t.t) || (t.wer && n && A.einfach(t.wer).trim() === n)))) l.push({ icon: t.ok ? 'circle-check' : 'circle', offen: !t.ok, t: t.t, d: t.d || '', am: t.d || A.iso(new Date(t.nr || 0)), s: z, p: t.p, auf: () => A.todoFrage(t.id) }); });
    A.alleTermine().forEach((e) => { if (!e.d || A.zeitraum(e)) return; const z = e.notiz ? zeileVon(e.notiz, x) : '', T = imTitel(e, V).includes(x), y = { icon: e.notiz && !A.nLeer(e.notiz) ? 'notebook-pen' : 'calendar-days', t: e.t, d: e.d, am: e.d, s: z, p: e.p, auf: () => A.terminFrage(e.id) }; if (!z && !T) return; if (z || y.icon === 'notebook-pen') l.push(y); else if (e.d >= A.heute()) { if (!kommt || e.d < kommt.d) kommt = y; } else if (!war || e.d > war.d) war = y; });
    A.meetingListe().filter((e) => e.frei).forEach((e) => { const z = zeileVon(e.b, x); if (z || da(e.t)) l.push({ icon: 'notebook-pen', t: e.t, d: e.d, am: e.d || '', s: z, p: e.p, auf: e.auf }); });
    A.freieNotizen().forEach((m) => { const z = zeileVon(m.b, x), t = A.notizTitel(m), d = A.iso(new Date(m.am)); if (z || da(t)) l.push({ icon: 'notebook-pen', t: t, d: d, am: d, s: z, p: m.p, auf: () => A.notizAuf(m.id) }); });
    // Ohne Datum: Notizen auf den Seiten, im Wiki und bei anderen Personen
    const fest = (dok, b, icon) => { const z = zeileVon(b, x), H = z && A.herkunft(dok); if (H) l.push({ icon: icon, t: H.t, d: '', am: '', s: z, p: '', auf: H.auf }); };
    Object.values(A.z.seiten).forEach((s) => s.w.forEach((w) => { if (w.d && Array.isArray(w.d.n)) fest('s_' + s.id + '/' + w.id, w.d.n, 'sticky-note'); })); if (A.wikiAlle) A.wikiAlle().forEach((a) => fest('x_wiki_' + a.id, a.b, 'book-open')); Object.values(A.z.leute).forEach((y) => { if (y.id !== x.id) fest('l_' + y.id, y.notiz, 'user'); });
    return l.concat([kommt, war].filter(Boolean)).sort((a, b) => (b.offen ? 1 : 0) - (a.offen ? 1 : 0) || b.am.localeCompare(a.am));
  };
  const VIER = 4, am = (d) => (Math.abs(A.diff(d)) < 2 ? A.wann(d) : A.dat(d));
  A.genanntListe = (x) => {
    const L = A.genannt(x); if (!L.length) return ''; const kiste = h('div.genannt'); let ganzL = L.length <= VIER + 1;
    const mal = () => kiste.replaceChildren(h('h3', 'Kommt vor in'), ...(ganzL ? L : L.slice(0, VIER)).map((y) => A.zeile({ class: 'p-' + A.farbe(y.p), onclick: y.auf }, ic(y.icon), h('span', h('b', y.t), h('small', A.dataliste([y.d ? am(y.d) : '', y.s && y.s !== y.t ? y.s : '']))), ic('chevron-right', 'zr-r'))), ganzL ? '' : h('button.lnk', { type: 'button', onclick: () => { ganzL = true; mal(); } }, 'Alle ' + L.length + ' zeigen'));
    mal(); return kiste;
  };

  const auf = (c) => (e) => { e.stopPropagation(); if (/^https?:/.test(c.u)) { e.preventDefault(); A.oeffne(c.u); } };
  const wann = (x) => { const d = A.zuletzt(x), k = A.zuletztWo(x), t = d && -A.diff(d); return !d ? '' : (t <= 0 ? 'heute gesprochen' : t === 1 ? 'gestern gesprochen' : 'zuletzt ' + A.datJ(d)) + (k ? ', „' + k.t + '“' : ''); };

  const wegeZeile = (x, fest) => h('div.reihe.kwege', A.kanaele(x).map((c) => h('a.pill', { href: c.u, title: c.wert, onclick: auf(c) }, ic(c.icon), c.t)), fest || x.as || x.p === 'home' ? '' : h('button.pill', { type: 'button', 'data-fk': 'kwa', title: 'Nachricht mit deiner Vorlage, danach kommt der Kontakt von selbst wieder', onclick: () => { A.schliesse(); A.ansprachAuf(x.p, x.id); } }, ic('pencil'), 'Anschreiben'), fest ? '' : h('button.pill', { type: 'button', 'data-fk': 'kwg', onclick: () => A.tu('Gesprochen', () => { A.z.leute[x.id].zuletzt = A.heute(); }, { sag: 'Notiert: heute gesprochen' }) }, ic('check'), 'Heute gesprochen'), fest ? '' : h('button.pill', { type: 'button', 'data-fk': 'kwt', onclick: () => A.tu('To-do angelegt', () => A.neuesTodo({ t: (x.ns || 'Melden') + ' (' + x.n + ')', p: x.p, min: 10 }), { sag: 'To-do angelegt' }) }, ic('list-todo'), 'Als To-do'));
  const fakten = (x) => {
    const K = A.kanaele(x), fakt = (n, w) => (w ? [h('dt', n), h('dd', w)] : ''), takt = { 5: 'alle 5 Tage', 7: 'jede Woche', 14: 'alle 2 Wochen', 28: 'alle 4 Wochen', 56: 'alle 8 Wochen', 180: 'zweimal im Jahr' }[x.takt], rest = String(x.k || '').split(/\s*·\s*/).filter((t) => t && !K.some((c) => c.wert === t)).join(' · ');
    return h('dl.winfo', [fakt('Ansprache', x.as ? h('button.lnk', { type: 'button', 'data-fk': 'kwan', onclick: () => { A.schliesse(); A.ansprachAuf(x.ap || x.p, x.id); } }, A.ansprachSatz(x)) : ''), fakt('Nächster Schritt', x.ns), fakt('Projekt', h('button.lnk', { type: 'button', 'data-fk': 'kwp', onclick: () => { A.schliesse(); A.geh(x.p); } }, h('i.dot'), A.pname(x.p))), fakt('Woher', x.wo), fakt('Kontakt', A.dataliste([takt ? 'Melden ' + takt : '', wann(x)])), fakt('Geburtstag', A.tag(x.geb) ? (x.geb.startsWith('1900') ? A.dat(x.geb.replace('1900', A.heute().slice(0, 4))).replace(/^\S+\s/, '') : A.datJ(x.geb)) : ''), fakt('Weiteres', rest)]);
  };
  const notizFeld = (x, o) => A.nEditor(Object.assign({ b: x.notiz, key: 'person' + x.id, name: 'Notiz', platz: 'Worüber habt ihr gesprochen?', klasse: 'wtext', seite: () => (A.z.leute[x.id] || x).p, aus: () => 'l_' + x.id, merke: (l) => A.leise('notiz' + x.id, () => { const y = A.z.leute[x.id]; if (!y) return; if (l === '') delete y.notiz; else y.notiz = l; }) }, o));
  A.personNotiz = notizFeld;
  const person = (x, fest, zu) => h('article.kperson.p-' + A.farbe(x.p), h('header', h('button.pill.ic.kzu', { type: 'button', 'aria-label': 'Zurück zur Liste', onclick: zu }, ic('chevron-left')), h('span.av.gross', { 'aria-hidden': 'true' }, zeichen(x.n)), h('div', h('h2', x.n), x.r ? h('p', x.r) : ''), h('span.sp'), fest ? '' : h('button.pill', { type: 'button', onclick: () => A.personFrage(x.id) }, ic('pencil'), h('span', 'Ändern'))),
    wegeZeile(x, fest), fakten(x), A.genanntListe(x), h('h3', 'Notiz'), notizFeld(x, { fest: fest }));

  // Ein Tipp auf eine Person öffnet ihre Karte: erreichen, nachlesen, etwas dazuschreiben oder einsprechen. „Ändern“ führt ins Formular.
  A.personAuf = (id) => {
    const X = () => A.z.leute[id]; if (!X()) { A.sag('Diese Person steht nicht mehr im Kontaktbuch.'); return null; } if (A.schonOffen('l_' + id)) return null;
    const name = h('h2.tdtitel', X().n), oben = h('div'), ed = notizFeld(X(), { unten: true }), leiste = A.sprechLeiste({ dok: 'l_' + id }, () => ed.nz.fokus('ende'));
    const b = A.blatt({ titel: 'Person: ' + X().n, klasse: 'todob perb p-' + A.farbe(X().p), inhalt: [name, oben, ed], fuss: [ed.nz.hand, A.anhangKnopf(ed), A.stiftKnopf(ed), leiste], beimZu: () => { A.beiMale.delete(mal); leiste.zu(); A.male(); },
      kopf: (zu) => [h('span.av', { 'aria-hidden': 'true' }, zeichen(X().n)), h('span.sp'), h('button.pill', { type: 'button', onclick: () => A.personFrage(id) }, ic('pencil'), h('span', 'Ändern')), h('button.pill.ic', { type: 'button', 'aria-label': 'Schließen', onclick: zu }, ic('x'))] });
    const mal = () => { const x = X(); if (!x) { b.zu(); return; } b.el.className = b.el.className.replace(/ p-\w+/, ' p-' + A.farbe(x.p)); name.textContent = x.n; A.prop.mal(oben, x.r ? h('p.perr', x.r) : '', wegeZeile(x), fakten(x), A.genanntListe(x), h('h3', 'Notiz')); ed.nz.lade(x.notiz); leiste.frisch(); };
    A.beiMale.add(mal); mal(); b.el.tabIndex = -1; b.el.focus({ preventScroll: true }); b.el.dataset.dok = 'l_' + id; b.ed = ed; A.faengt(b.el, ed); return b;
  };

  const baue = (s, c) => {
    const kiste = h('div.buch'), liste = h('div.kliste'), rechts = h('div.kseite'), wahl = h('div.kwahl'), ein = h('input', { type: 'search', placeholder: 'Name, Firma, Thema', 'aria-label': 'Kontakte suchen', autocomplete: 'off', value: W.q, oninput: () => { W.q = ein.value; malL(); }, onkeydown: (e) => { if (e.key === 'Escape' && ein.value) { e.stopPropagation(); ein.value = W.q = ''; malL(); } else if (e.key === 'Enter') { const b = liste.querySelector('.kname'); if (b) b.click(); } } });
    const waehle = (id) => { W.id = id; malL(); malR(); if (id && !matchMedia('(min-width: 760px)').matches) document.querySelector('.hs .wo').scrollTop = 0; };
    // Ein Ordner wie Clubs zählt seine Unterseiten mit
    const anzahl = (p) => { const F = A.familie(p); return Object.values(A.z.leute).filter((x) => F.includes(x.p)).length; };
    const malC = () => {
      const S = A.aktive().filter((x) => x.id !== 'home' && anzahl(x.id)).sort((a, b) => anzahl(b.id) - anzahl(a.id)), nimm = (p) => { W.p = p; malC(); malL(); }; if (W.p && !A.seite(W.p)) W.p = '';
      wahl.replaceChildren(h('button.chip' + (W.p ? '.p-' + A.farbe(W.p) : ''), { type: 'button', 'aria-haspopup': 'menu', onclick: (e) => A.menue(e.currentTarget, [{ icon: 'users', t: 'Alle Projekte', k: String(alle().length), an: !W.p, tu: () => nimm('') }].concat(S.map((x) => ({ el: h('i.dot.p-' + x.farbe), t: x.name, k: String(anzahl(x.id)), an: W.p === x.id, tu: () => nimm(x.id) })))) }, W.p ? h('i.dot') : '', W.p ? A.pname(W.p) : 'Alle Projekte', ic('chevron-down')), W.p ? h('button.lnk', { type: 'button', onclick: () => nimm('') }, 'Alle zeigen') : '', h('span.sp'), h('span.x.kzahl'));
    };
    const malL = () => {
      const l = alle().filter(passt); let b = ''; wahl.querySelector('.kzahl').textContent = l.length === 1 ? 'eine Person' : l.length + ' Personen';
      liste.replaceChildren(...(l.length ? l.flatMap((x) => { const z = (nach(x)[0] || '#').normalize('NFD')[0].toUpperCase(), kopf = z !== b && !W.q ? [h('h4', (b = z))] : []; return kopf.concat(h('div.kreihe.p-' + A.farbe(x.p) + (W.id === x.id ? '.an' : ''), h('button.kname', { type: 'button', 'aria-current': W.id === x.id ? 'true' : null, 'data-fk': 'k' + x.id, onclick: () => waehle(x.id) }, h('span.av', { 'aria-hidden': 'true' }, zeichen(x.n)), h('span', h('b', x.n), h('small', x.r || x.wo || A.pname(x.p)))), A.kanaele(x).slice(0, 2).map((k) => h('a.ik', { href: k.u, title: k.t + ': ' + k.wert, 'aria-label': k.t + ', ' + x.n, onclick: auf(k) }, ic(k.icon))))); }) : [A.leer(W.q ? 'Niemand passt dazu.' : 'Hier steht noch niemand.', c.fest ? '' : W.q ? '„' + W.q + '“ anlegen' : 'Person anlegen', () => A.personFrage(null, { n: W.q, p: W.p || s.id }))]));
    };
    const malR = () => { const x = A.z.leute[W.id]; kiste.classList.toggle('offen', !!x); rechts.replaceChildren(x ? person(x, c.fest, () => waehle('')) : h('div.leerseite', A.perle(s.farbe), h('p', 'Wähl links jemanden aus. Hier stehen dann nächster Schritt, Kanäle und deine Notiz.'))); };
    kiste.append(h('div.klinks', h('div.kkopf', h('label.such', ic('search'), ein), c.fest ? '' : h('button.pill.ic', { type: 'button', 'aria-label': 'Kontakt scannen', title: 'Kontakt scannen', onclick: () => A.scanAuf(W.p || s.id !== 'kont' ? { p: W.p || s.id } : null) }, ic('qr-code')), c.fest ? '' : h('button.pill.ic', { type: 'button', 'aria-label': 'Neue Person', title: 'Neue Person', onclick: () => A.personFrage(null, { p: W.p || s.id }) }, ic('plus'))), wahl, liste), rechts);
    kiste.neu = () => { if (ein.value !== W.q) ein.value = W.q; malC(); malL(); const e = rechts.querySelector('.nedit'), x = A.z.leute[W.id]; if (e && x && e.contains(document.activeElement)) e.nz.lade(x.notiz); else malR(); }; kiste.neu(); return kiste;
  };
  A.bereich('kontakte', { name: 'Alle Kontakte', icon: 'contact', info: 'Alle Kontakte mit Suche, Projekten und Notizen', bleibt: true, zeichne: baue, frisch: (s, wo) => wo.querySelector('.buch').neu(), hin: (s, teil) => { if (teil !== null) W.id = teil; }, teil: () => W.id, zurueck: () => { if (!W.id) return false; W.id = ''; A.male(); A.ortMerken(); return true; } });
})();
