/* Alex OS: das Kontaktbuch. Eine Liste für alle Projekte, daneben die Person mit allem, was du über sie weißt. */
'use strict';

(() => {
  const W = { q: '', p: '', id: '' }; // Suche, Projekt, offene Person
  const nach = (x) => String(x.n || '').trim(), zeichen = (n) => n.split(/\s+/).map((x) => x[0]).join('').slice(0, 2).toUpperCase();
  const alle = () => Object.values(A.z.leute).sort((a, b) => nach(a).localeCompare(nach(b), 'de'));
  const passt = (x) => { const w = W.q.toLowerCase().split(/\s+/).filter(Boolean); if (W.p && !A.familie(W.p).includes(x.p)) return false; if (!w.length) return true; const t = [x.n, x.r, x.wo, x.ns, x.k, A.pname(x.p), A.nSuche(x.notiz)].join(' ').toLowerCase(); return w.every((y) => t.includes(y)); };
  // Öffnet das Kontaktbuch, auf Wunsch nur mit den Leuten eines Projekts
  A.buchSeite = () => A.aktive().find((s) => A.bereicheVon(s).includes('kontakte'));
  A.buchAuf = (p, id) => { const s = A.buchSeite(); if (!s) { if (id) A.personFrage(id); return; } W.q = ''; W.p = p || ''; W.id = id || ''; A.geh(s.id, 'kontakte'); };

  // Mail, Telefon und Profil aus dem, was bei „Kanäle“ und „Profil-Link“ steht
  A.kanaele = (x) => {
    const k = String(x.k || ''), mail = (/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/.exec(k) || [])[0], tel = (/(?:\+|\b0)\d[\d\s()/-]{6,}\d/.exec(k) || [])[0], u = A.linkOk(x.u) ? x.u : '';
    return [mail && { icon: 'mail', t: 'Mail', u: 'mailto:' + mail, wert: mail }, tel && { icon: 'phone', t: 'Anrufen', u: 'tel:' + tel.replace(/[^\d+]/g, ''), wert: tel }, u && { icon: 'external-link', t: /linkedin\.com/i.test(u) ? 'LinkedIn' : 'Profil', u: u, wert: u }].filter(Boolean);
  };
  const auf = (c) => (e) => { e.stopPropagation(); if (/^https?:/.test(c.u)) { e.preventDefault(); A.oeffne(c.u); } };
  const wann = (x) => { if (!x.zuletzt) return ''; const t = -A.diff(x.zuletzt); return t <= 0 ? 'heute gesprochen' : t === 1 ? 'gestern gesprochen' : 'zuletzt ' + A.datJ(x.zuletzt); };

  const person = (x, fest, zu) => {
    const K = A.kanaele(x), fakt = (n, w) => (w ? [h('dt', n), h('dd', w)] : ''), takt = { 5: 'alle 5 Tage', 7: 'jede Woche', 14: 'alle 2 Wochen', 28: 'alle 4 Wochen', 56: 'alle 8 Wochen', 180: 'zweimal im Jahr' }[x.takt];
    const rest = String(x.k || '').split(/\s*·\s*/).filter((t) => t && !K.some((c) => c.wert === t)).join(' · ');
    return h('article.kperson.p-' + A.farbe(x.p), h('header', h('button.pill.ic.kzu', { type: 'button', 'aria-label': 'Zurück zur Liste', onclick: zu }, ic('chevron-left')), h('span.av.gross', { 'aria-hidden': 'true' }, zeichen(x.n)), h('div', h('h2', x.n), x.r ? h('p', x.r) : ''), h('span.sp'), fest ? '' : h('button.pill', { type: 'button', onclick: () => A.personFrage(x.id) }, ic('pencil'), h('span', 'Ändern'))),
      h('div.reihe.kwege', K.map((c) => h('a.pill', { href: c.u, title: c.wert, onclick: auf(c) }, ic(c.icon), c.t)), fest ? '' : h('button.pill', { type: 'button', onclick: () => A.tu('Gesprochen', () => { A.z.leute[x.id].zuletzt = A.heute(); }, { sag: 'Notiert: heute gesprochen' }) }, ic('check'), 'Heute gesprochen'), fest ? '' : h('button.pill', { type: 'button', onclick: () => A.tu('To-do angelegt', () => A.neuesTodo({ t: (x.ns || 'Melden') + ' (' + x.n + ')', p: x.p, min: 10 }), { sag: 'To-do angelegt' }) }, ic('list-todo'), 'Als To-do')),
      h('dl.winfo', [fakt('Nächster Schritt', x.ns), fakt('Projekt', h('button.lnk', { type: 'button', onclick: () => A.geh(x.p) }, h('i.dot'), A.pname(x.p))), fakt('Woher', x.wo), fakt('Kontakt', A.dataliste([takt ? 'Melden ' + takt : '', wann(x)])), fakt('Geburtstag', A.tag(x.geb) ? (x.geb.startsWith('1900') ? A.dat(x.geb.replace('1900', A.heute().slice(0, 4))).replace(/^\S+\s/, '') : A.datJ(x.geb)) : ''), fakt('Weiteres', rest)]),
      h('h3', 'Notiz'), A.nEditor({ b: x.notiz, key: 'person' + x.id, name: 'Notiz', platz: 'Worüber habt ihr gesprochen?', fest: fest, klasse: 'wtext', seite: () => x.p, aus: () => 'l_' + x.id, merke: (l) => A.leise('notiz' + x.id, () => { const y = A.z.leute[x.id]; if (!y) return; if (l === '') delete y.notiz; else y.notiz = l; }) }));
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
