/* Alex OS: Wen ansprechen? Firmen und Personen kommen aus einem Artikel, aus eingefügtem Text oder aus dem Kontaktbuch in die Ansprache einer Seite.
   Vorher steht alles als Liste da: Haken heißt dabei, ein Tipp auf das Zeichen macht aus einer Firma eine Person und umgekehrt. */
'use strict';

(() => {
  const STAND = { raus: 'geschrieben', da: 'Antwort da', ja: 'zugesagt', nein: 'abgesagt' }, seite = (x) => x.ap || x.p, zeichen = (n) => n.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  // Was in der Liste noch neben dem Namen stand, wird zur Notiz. Steht es dort schon, kommt es nicht noch einmal.
  const notiz = (e, alt) => { const da = A.nSuche(alt), l = (e.notiz || []).filter(([, t]) => !da.includes(t)); return l.length ? A.nb(alt).concat(l.map(([k, t]) => ({ i: A.neu(), a: 'p', t: k ? [[k + ':', 'b'], [' ' + t, '']] : t }))) : null; };

  // Trägt Einträge in die Ansprache der Seite p ein, innerhalb eines Schritts. l: [{e: Eintrag, da: Kontakt, fa}]
  const eintragen = (p, l, woher) => {
    const S = A.seite(p); if (!A.bereicheVon(S).includes('ansprache')) S.bereiche = (S.bereiche || []).concat(['ansprache']);
    let nr = Math.max(0, ...Object.values(A.z.leute).filter((x) => x.as && seite(x) === p).map((x) => x.anp || 0));
    l.forEach((z) => {
      const e = z.e; let x = z.da ? A.z.leute[z.da.id] : null;
      if (!x) { const i = A.neu(); x = A.z.leute[i] = { id: i, n: e.n, r: z.fa ? '' : e.r || '', p: p, takt: 0, zuletzt: '', wo: woher || '', ns: '', k: e.k || '', geb: '', u: e.u || '' }; if (z.fa) x.fa = 1; } else ['k', 'u', 'r'].forEach((k) => { if (!x[k] && e[k]) x[k] = e[k]; });
      const n = notiz(e, x.notiz), st = e.as || 'offen'; if (n) x.notiz = n; x.as = st; x.ap = p; x.anp = nr += 1;
      if (st === 'raus') { x.nsd = A.werktage(5); x.ns = x.ns || 'Nachfassen'; } else if (st === 'da') x.ns = x.ns || 'Antworten';
    });
  };

  // o: {artikel: seine Liste steht gleich da, weg: 'text' oder 'buch', text}
  A.ansprachDazu = (p, o) => {
    const s = A.seite(p); if (!s) return null; o = o || {}; const alleA = A.wikiAlle ? A.wikiAlle() : [], L = A.listenVon(p), S = { weg: o.weg || (o.artikel || (L.length && o.text == null) ? 'artikel' : 'text'), art: o.artikel || (L[0] ? L[0].a.id : ''), l: [], an: {}, fa: {}, q: '' }, F = new Set(A.familie(p));
    if (S.art && !L.some((x) => x.a.id === S.art)) { const a = alleA.find((x) => x.id === S.art); if (a) L.unshift({ a: a, l: A.listeIn(a) }); }
    const buch = () => { const w = A.einfach(S.q).split(/\s+/).filter(Boolean); return Object.values(A.z.leute).filter((x) => (w.length ? w.every((y) => A.einfach([x.n, x.r, x.wo, A.pname(x.p)].join(' ')).includes(y)) : F.has(x.p) && !x.as)).sort((a, b) => F.has(b.p) - F.has(a.p) || a.n.localeCompare(b.n, 'de')).slice(0, 300).map((x) => ({ n: x.n, r: x.r || x.wo, fa: x.fa, id: x.id })); };
    const eintraege = () => (S.weg === 'artikel' ? (L.find((x) => x.a.id === S.art) || { l: [] }).l : S.weg === 'text' ? S.l : buch());
    // {k, e, da: steht im Kontaktbuch, laeuft: ist schon in einer Ansprache, fa, an}
    const zeilen = () => eintraege().map((e) => { const k = S.weg + '|' + (e.id || A.name2(e.n) + '|' + A.name2(e.r)), da = e.id ? A.z.leute[e.id] : A.leuteDa(e), laeuft = !!(da && da.as), fa = da ? !!da.fa : k in S.fa ? S.fa[k] : !!e.fa; return { k: k, e: e, da: da, laeuft: laeuft, fa: fa, an: !laeuft && (k in S.an ? S.an[k] : S.weg !== 'buch') }; });
    const wahl = h('div.anweg'), quelle = h('div.anquelle'), liste = h('div.anliste'), gut = h('button.pill.go', { type: 'button', onclick: () => nimm() }), setz = (l, an) => { l.forEach((z) => { if (!z.laeuft) S.an[z.k] = an; }); malL(); };
    const zeile = (z, i) => {
      const e = z.e, unter = [z.fa ? '' : e.r].concat(e.id ? [] : (e.notiz || []).map((x) => x[1])).filter(Boolean).join(' · '), wort = z.laeuft ? (F.has(seite(z.da)) ? 'schon dabei' : 'läuft bei ' + A.pname(seite(z.da))) : STAND[e.as] || (z.da && S.weg !== 'buch' ? 'im Kontaktbuch' : '');
      return h('div.anz' + (z.an ? '' : '.aus'), h('input', { type: 'checkbox', id: 'anz' + i, checked: z.an, disabled: z.laeuft, 'data-fk': 'anz' + i, onchange: (ev) => { S.an[z.k] = ev.target.checked; malL(); } }),
        z.da ? h('span.av' + (z.fa ? '.avf' : ''), { 'aria-hidden': 'true' }, z.fa ? ic('building-2') : zeichen(e.n)) : h('button.av' + (z.fa ? '.avf' : ''), { type: 'button', 'data-fk': 'anf' + i, title: z.fa ? 'Eine Firma. Tippen, wenn es eine Person ist' : 'Eine Person. Tippen, wenn es eine Firma ist', 'aria-label': e.n + (z.fa ? ' ist eine Firma, zur Person machen' : ' ist eine Person, zur Firma machen'), onclick: () => { S.fa[z.k] = !z.fa; malL(); } }, z.fa ? ic('building-2') : zeichen(e.n)),
        h('label', { for: 'anz' + i }, h('b', e.n), unter ? h('small', unter) : ''), wort ? h('small.anr', wort) : '');
    };
    const malL = () => {
      const Z = zeilen(), n = Z.filter((z) => z.an).length, frei = Z.filter((z) => !z.laeuft), G = new Map(); Z.forEach((z) => { const g = z.e.g || ''; if (!G.has(g)) G.set(g, []); G.get(g).push(z); }); let i = 0;
      const kopf = (g, l) => { const f = l.filter((z) => !z.laeuft), alle = f.length && f.every((z) => z.an); return h('div.angr', h('h4', g, h('span.x', String(l.length))), f.length ? h('button.lnk', { type: 'button', 'data-fk': 'angr' + g, 'aria-label': (alle ? 'Niemanden aus ' : 'Alle aus ') + (g || 'der Liste') + ' nehmen', onclick: () => setz(f, !alle) }, alle ? 'Keine' : 'Alle') : ''); };
      gut.disabled = !n; gut.textContent = n ? (n === 1 ? 'Eintrag' : n + ' Einträge') + ' übernehmen' : 'Übernehmen';
      A.prop.mal(liste, ...(Z.length ? [...G.entries()].flatMap(([g, l]) => [kopf(g || (S.weg === 'buch' ? (S.q ? 'Gefunden' : 'Auf dieser Seite') : A.anzahlWort(l)), l)].concat(l.map((z) => zeile(z, i++)))) : [S.weg === 'text' ? (feld.value.trim() ? h('p.s', 'Darin steht weder ein Name noch eine Firma.') : '') : S.weg === 'buch' ? h('p.s', S.q ? 'Niemand gefunden.' : 'Hier ist niemand mehr übrig. Die Suche geht durch das ganze Kontaktbuch.') : h('p.s', 'In diesem Artikel steht keine Liste mit Firmen oder Personen.')])); if (!frei.length && Z.length) gut.textContent = 'Alle sind schon dabei';
    };
    // Eine Tabelle aus Excel oder Notion bringt beim Einfügen Spalten und Links mit. Ändert sich der Text danach, zählt der Text.
    const lies = () => { S.l = A.leuteAus(feld.value); malL(); }, feld = h('textarea.anein', { rows: 4, value: o.text || '', placeholder: 'Eine Firma oder Person je Zeile, oder eine ganze Tabelle', 'aria-label': 'Liste einfügen', spellcheck: 'false', autocomplete: 'off', oninput: lies, onpaste: (e) => { const html = e.clipboardData ? e.clipboardData.getData('text/html') : ''; if (/<(?:table|a|li)\b/i.test(html)) setTimeout(() => { const l = A.leuteAus(A.nAusHtml(html)); if (l.length && (l.length >= S.l.length * 0.8 || (l.length > 1 && l.length === S.l.length - 1)) && feld.value.length < html.length) { S.l = l; malL(); } }, 0); } });
    const such = h('input', { type: 'search', placeholder: 'Name, Firma, Projekt', 'aria-label': 'Im Kontaktbuch suchen', autocomplete: 'off', oninput: () => { S.q = such.value; malL(); } });
    const malQ = () => {
      const W = [L.length && ['artikel', 'Artikel'], ['text', 'Einfügen'], ['buch', 'Kontaktbuch']].filter(Boolean), a = L.find((x) => x.a.id === S.art); A.prop.mal(wahl, h('div.seg', { role: 'group', 'aria-label': 'Woher' }, W.map(([k, t]) => h('button', { type: 'button', 'aria-pressed': String(S.weg === k), 'data-fk': 'anw' + k, onclick: () => { S.weg = k; malQ(); malL(); const f = k === 'text' ? feld : k === 'buch' ? such : null; if (f && matchMedia('(pointer:fine)').matches) f.focus(); } }, t))));
      quelle.replaceChildren(...(S.weg === 'text' ? [feld] : S.weg === 'buch' ? [h('label.such', ic('search'), such)] : a ? [L.length > 1 ? h('button.chip', { type: 'button', 'aria-haspopup': 'menu', onclick: (e) => A.menue(e.currentTarget, L.map((x) => ({ icon: 'book-open', t: x.a.t, k: String(x.l.length), an: x.a.id === S.art, tu: () => { S.art = x.a.id; malQ(); malL(); } }))) }, ic('book-open'), h('span', a.a.t), ic('chevron-down')) : h('p.s', 'Aus dem Artikel „' + a.a.t + '“')] : []));
    };
    const nimm = () => { const Z = zeilen().filter((z) => z.an), a = L.find((x) => x.a.id === S.art); if (!Z.length) return; b.zu(); A.tu('In der Ansprache', () => eintragen(p, Z, S.weg === 'artikel' && a ? a.a.t : ''), { male: false }); A.ansprachAuf(p); A.sag(A.anzahlWort(Z) + (Z.length === 1 ? ' ist dabei' : ' sind dabei'), { knopf: 'Rückgängig', tu: A.zurueck }); };
    const b = A.blatt({ titel: 'Wen ansprechen?', klasse: 'anholb', inhalt: [wahl, quelle, liste], fuss: [h('span.s.anwo.p-' + A.farbe(p), h('i.dot'), s.name), h('span.sp'), gut] }); if (S.weg === 'text' && feld.value) lies(); malQ(); malL(); const f = S.weg === 'text' ? feld : S.weg === 'buch' ? such : null; if (f && matchMedia('(pointer:fine)').matches) f.focus(); return b;
  };
})();
