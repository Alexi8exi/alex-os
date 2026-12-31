/* Alex OS: ein Nachschlagewerk je Seite. Artikel mit Verweisen, dazu die Dokumente, die anderswo liegen. */
'use strict';

(() => {
  // Ein Artikel liegt in x_wiki_<id>: {id, s: Seite, t: Titel, k: Kategorie, kurz, stand, b: Blöcke, info: [[Name, Wert]], q: [[Titel, Adresse]], nr}
  // Die Dokumente einer Seite in x_doku_<seite>: {l: [{id, t, u, w: wofür, o: Ordner, st: a aktuell, ä älter}]}
  // Kurse, Projekte und ihre Notizen (Felder kurs und zu) sind auch Artikel, sie stehen in den Bereichen „Kurse“ und „Projekte“, siehe kurse.js.
  // Zeigt zu auf einen gewöhnlichen Artikel, ist es ein Unterartikel: Er steht nicht in der Liste, sondern unter dem anderen bei „Dazu“, k ist dort seine Gruppe.
  // Beides wird immer ersetzt und nie an Ort und Stelle geändert.
  const DOKU = 'dokumente', ort = {}, such = {}, offen = {}; // je Seite: offener Artikel, Suchwort, Artikel in Arbeit
  let oben = false; // nach einem Ortswechsel steht die Seite wieder oben

  const vonId = (id) => A.z.x['wiki_' + id];
  A.wikiAlle = (s) => Object.keys(A.z.x).filter((k) => k.startsWith('wiki_')).map((k) => A.z.x[k]).filter((a) => a && a.id && (!s || a.s === s)).sort((a, b) => (a.nr || 0) - (b.nr || 0) || String(a.t).localeCompare(String(b.t), 'de'));
  const ober = (a) => (a.zu && vonId(a.zu)) || null, unter = (a) => { const o = ober(a); return !!o && !o.kurs && !o.zu && o.s === a.s; };
  // Hat die Seite keinen Bereich für Kurse oder Projekte, stehen sie hier zwischen den anderen Artikeln
  A.wikiBereich = (a) => { const o = a.kurs ? a : ober(a), da = A.bereicheVon(A.seite(a.s)); return [o && o.kurs ? A.kursBereich(o) : '', 'wiki', 'kurse', 'projekte'].find((b) => da.includes(b)) || 'wiki'; };
  A.wikiOber = (a) => (unter(a) ? ober(a) : null); A.wikiDazu = (a) => A.wikiAlle(a.s).filter((x) => x.zu === a.id && unter(x));
  const eigene = (s) => A.wikiAlle(s).filter((a) => A.wikiBereich(a) === 'wiki' && !unter(a));
  A.wikiAuf = (id) => { const a = vonId(id); if (!a || !A.seite(a.s)) { A.sag('Diesen Artikel gibt es nicht mehr.'); return; } A.geh(a.s, A.wikiBereich(a), id); };
  // Bei Älterem ist oft nur der Monat bekannt oder gar nichts
  A.wikiStand = (a) => (!a.stand ? '' : 'Stand ' + (a.stand.length > 7 ? A.datJ(a.stand) : A.MO[+a.stand.slice(5, 7) - 1] + ' ' + a.stand.slice(0, 4)));
  const dokumente = (s) => (A.z.x['doku_' + s] || {}).l || [];
  const arten = (l) => [...new Set(l.map((a) => a.k || 'Ohne Thema'))];
  const setzeA = (id, neu) => A.leise('wiki' + id, () => { const a = vonId(id); if (a) A.z.x['wiki_' + id] = Object.assign({}, a, neu, { stand: A.heute() }); });
  const setzeD = (s, was, f) => A.tu(was, () => { const l = dokumente(s).slice(); A.z.x['doku_' + s] = { l: f(l) || l }; }, { sag: was });

  /* ---------- Suche: jedes Wort muss vorkommen, Treffer im Titel stehen vorn ---------- */

  const volltext = new WeakMap(), textVon = (a) => { let t = volltext.get(a); if (!t) { t = [a.kurz, a.kurs && A.kursText ? A.kursText(a) : '', a.zu ? a.k : '', (a.info || []).map((x) => x.join(' ')).join(' '), A.nSuche(a.b)].join(' ').replace(/\s+/g, ' '); volltext.set(a, t); } return t; };
  A.wikiSuche = (q, s) => {
    const w = q.toLowerCase().split(/\s+/).filter(Boolean); if (!w.length) return [];
    return A.wikiAlle(s).map((a) => { const t = a.t.toLowerCase(), v = textVon(a).toLowerCase(); if (!w.every((x) => t.includes(x) || v.includes(x))) return null; return { a: a, n: (t.startsWith(w[0]) ? 4 : 0) + (w.every((x) => t.includes(x)) ? 3 : 0) + (w.every((x) => (a.kurz || '').toLowerCase().includes(x)) ? 1 : 0) }; }).filter(Boolean).sort((a, b) => b.n - a.n).map((x) => x.a);
  };
  A.dokuSuche = (q, s) => { const w = q.toLowerCase().split(/\s+/).filter(Boolean), S = s ? [s] : Object.keys(A.z.x).filter((k) => k.startsWith('doku_')).map((k) => k.slice(5)); return w.length ? S.flatMap(dokumente).filter((d) => { const t = [d.t, d.w, d.o].join(' ').toLowerCase(); return w.every((x) => t.includes(x)); }) : []; };
  const markiert = (t, q) => { const w = q.toLowerCase().split(/\s+/).filter(Boolean).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')); if (!w.length) return t; return t.split(new RegExp('(' + w.join('|') + ')', 'gi')).map((x, i) => (i % 2 ? h('mark', x) : x)); };
  const stelle = (a, q) => { const t = textVon(a), i = t.toLowerCase().indexOf(q.toLowerCase().split(/\s+/)[0]), v = Math.max(0, i - 60); return i < 0 ? a.kurz || t.slice(0, 150) : (v ? '… ' : '') + t.slice(v ? t.indexOf(' ', v) + 1 : 0, i + 110) + ' …'; };

  /* ---------- Die Teile einer Seite ---------- */

  const zeileD = (d, s, fest, q) => h('div.wdok' + (d.st === 'ä' ? '.alt' : ''), h('a', { href: A.linkOk(d.u) ? d.u : null, target: '_blank', rel: 'noopener noreferrer' }, h('b', markiert(d.t, q || '')), d.w ? h('small', markiert(d.w, q || '')) : ''), d.st === 'ä' ? h('span.marke', 'älter') : '',
    fest ? '' : h('button.ik', { type: 'button', 'aria-label': 'Mehr zu ' + d.t, 'aria-haspopup': 'menu', onclick: (e) => A.menue(e.currentTarget, [{ icon: 'pencil', t: 'Ändern', tu: () => frageD(s, d) }, { icon: d.st === 'ä' ? 'archive-restore' : 'archive', t: d.st === 'ä' ? 'Ist wieder aktuell' : 'Ist überholt', tu: () => setzeD(s, 'Dokument geändert', (l) => l.map((x) => (x.id === d.id ? Object.assign({}, x, { st: x.st === 'ä' ? 'a' : 'ä' }) : x))) }, { icon: 'link', t: 'Link kopieren', tu: () => A.kopiere(d.u, 'Link') }, '-', { icon: 'trash-2', t: 'Entfernen', rot: true, tu: () => setzeD(s, 'Dokument entfernt', (l) => l.filter((x) => x.id !== d.id)) }]) }, ic('ellipsis')));
  const frageD = (s, d, o) => A.frage({ titel: d ? 'Dokument ändern' : 'Neues Dokument', werte: d ? Object.assign({}, d, { alt: d.st === 'ä' }) : { t: '', u: '', w: '', o: o || '', alt: false }, pflicht: 't', okT: d ? 'Fertig' : 'Anlegen',
    felder: [{ k: 'u', l: 'Link', t: 'link', breit: true }, { k: 't', l: 'Titel', breit: true }, { k: 'w', l: 'Wofür', breit: true, p: 'Ein Satz, damit du es wiederfindest' }, { k: 'o', l: 'Ordner', vor: [...new Set(dokumente(s).map((x) => x.o))] }, { k: 'alt', l: 'Älterer Stand', t: 'schalter' }],
    ok: (n) => { const x = { id: d ? d.id : A.neu(), t: n.t.trim(), u: n.u.trim(), w: n.w.trim(), o: n.o.trim() || 'Sonstiges', st: n.alt ? 'ä' : 'a' }; if (x.u && !/^https?:/i.test(x.u)) x.u = 'https://' + x.u; setzeD(s, d ? 'Dokument geändert' : 'Dokument angelegt', (l) => (d ? l.map((y) => (y.id === d.id ? x : y)) : l.concat([x]))); } });
  const neuerArtikel = (s, zu) => { const l = zu ? A.wikiDazu(zu) : eigene(s.id), a = Object.assign({ id: A.neu(), s: s.id, t: '', k: zu ? (l[l.length - 1] || {}).k || '' : arten(l)[0] || 'Überblick', kurz: '', stand: A.heute(), b: '', info: [], q: [], nr: Math.max(0, ...l.map((x) => x.nr || 0)) + 1 }, zu ? { zu: zu.id } : {}); A.tu('Artikel angelegt', () => { A.z.x['wiki_' + a.id] = a; }, { male: false }); offen[s.id] = a.id; such[s.id] = ''; A.geh(s.id, 'wiki', a.id); };

  const nav = (s, c, mal) => {
    const l = eigene(s.id), D = dokumente(s.id), auf = vonId(ort[s.id]), an = auf && unter(auf) ? auf.zu : ort[s.id], hier = (id) => (an === id && !such[s.id] ? 'page' : null), geh = (id) => { such[s.id] = ''; A.geh(s.id, 'wiki', id); };
    const n = A.wikiAlle(s.id).filter((a) => A.wikiBereich(a) === 'wiki').length;
    return h('nav.wnav', { 'aria-label': 'Artikel' },
      h('div.wzeile', h('label.such', ic('search'), h('input', { type: 'search', placeholder: 'Artikel suchen', 'aria-label': 'Artikel und Dokumente suchen', value: such[s.id] || '', 'data-fk': 'wsuch', autocomplete: 'off', oninput: (e) => { such[s.id] = e.target.value; mal(); }, onkeydown: (e) => { if (e.key === 'Escape' && e.target.value) { e.stopPropagation(); e.target.value = ''; such[s.id] = ''; mal(); } else if (e.key === 'Enter') { const t = e.target.closest('.wiki').querySelector('.wtreffer button'); if (t) t.click(); } } })),
        h('p.s', n === 1 ? 'Ein Artikel' : n + ' Artikel'), h('span.sp'), D.length || !c.fest ? h('button.lnk', { type: 'button', 'data-fk': 'wzd', onclick: () => geh(DOKU) }, ic('folder'), 'Dokumente', D.length ? h('span.x', String(D.length)) : '') : '', c.fest ? '' : h('button.lnk', { type: 'button', 'data-fk': 'wzn', onclick: () => neuerArtikel(s) }, ic('plus'), 'Artikel schreiben')),
      h('div.wliste', arten(l).map((k) => h('section', h('h4', k), l.filter((a) => (a.k || 'Ohne Thema') === k).map((a) => h('button', { type: 'button', 'aria-current': hier(a.id), 'data-fk': 'w' + a.id, onclick: () => geh(a.id) }, a.t || 'Ohne Titel')))),
        h('section', D.length || !c.fest ? h('button.wd', { type: 'button', 'aria-current': hier(DOKU), onclick: () => geh(DOKU) }, ic('folder'), 'Dokumente', h('span', D.length || '')) : '', c.fest ? '' : h('button.wd', { type: 'button', onclick: () => neuerArtikel(s) }, ic('plus'), 'Artikel schreiben'))));
  };
  const start = (s, c) => {
    const l = eigene(s.id), D = dokumente(s.id);
    if (!l.length && !D.length) return h('div.leerseite', A.perle(s.farbe), h('h2', 'Alles Wichtige an einem Ort'), h('p', 'Schreib auf, was du immer wieder nachschlägst. Artikel verweisen mit @ aufeinander, Dokumente legst du als Link dazu.'), c.fest ? '' : h('div.reihe', h('button.pill.go', { type: 'button', onclick: () => neuerArtikel(s) }, ic('plus'), 'Ersten Artikel schreiben'), h('button.pill', { type: 'button', onclick: () => frageD(s.id) }, 'Dokument ablegen')));
    return h('div.wstart', h('div.wkarten', arten(l).map((k) => h('section.wkarte', h('h3', k), l.filter((a) => (a.k || 'Ohne Thema') === k).map((a) => h('button', { type: 'button', onclick: () => A.wikiAuf(a.id) }, h('b', a.t || 'Ohne Titel'), a.kurz ? h('small', a.kurz) : ''))))));
  };
  const treffer = (s, c, q) => {
    const l = A.wikiSuche(q, s.id).filter((a) => A.wikiBereich(a) === 'wiki'), D = A.dokuSuche(q, s.id);
    return h('div.wtreffer', !l.length && !D.length ? h('p.s', 'Dazu steht hier noch nichts.') : '', l.map((a) => h('button', { type: 'button', onclick: () => { such[s.id] = ''; A.wikiAuf(a.id); } }, h('b', markiert(a.t, q)), h('small', unter(a) ? ober(a).t + ' · ' : '', markiert(stelle(a, q), q)))), D.length ? h('h3', 'Dokumente') : '', D.slice(0, 30).map((d) => zeileD(d, s.id, true, q)));
  };
  const dokuSeite = (s, c) => {
    const D = dokumente(s.id), O = [...new Set(D.map((d) => d.o))], o = O.includes(such[s.id + '/o']) ? such[s.id + '/o'] : '', setz = (x) => { such[s.id + '/o'] = x; A.male(); };
    return h('div.wdoku', h('header.wkopf', h('h2', 'Dokumente'), h('span.sp'), c.fest ? '' : h('button.pill', { type: 'button', onclick: () => frageD(s.id, null, o) }, ic('plus'), 'Dokument')),
      O.length > 1 ? h('div.chips', h('button.chip', { type: 'button', 'aria-pressed': String(!o), onclick: () => setz('') }, 'Alle'), O.map((x) => h('button.chip', { type: 'button', 'aria-pressed': String(o === x), onclick: () => setz(x) }, x))) : '',
      !D.length ? A.leer('Hier liegen Links zu allem, was in Notion, Drive oder anderswo steht.') : O.filter((x) => !o || x === o).map((x) => h('section', h('h3', x), D.filter((d) => d.o === x).sort((a, b) => (a.st === 'ä' ? 1 : 0) - (b.st === 'ä' ? 1 : 0)).map((d) => zeileD(d, s.id, c.fest)))));
  };

  // Zitate sind im Nachschlagewerk meist Vorlagen für Nachrichten, deshalb lassen sie sich mit einem Klick kopieren
  const kopierbar = (el) => el.querySelectorAll('.n-zi').forEach((z) => { if (!z.querySelector('.wkopie')) z.append(h('button.mini.wkopie', { type: 'button', onclick: () => A.kopiere(z.querySelector('.ntext').innerText.trim(), 'Text') }, ic('copy'), 'Kopieren')); });
  const mitLinks = (t) => h('span', { onclick: (e) => { const a = e.target.closest('a[data-u]'); if (a) { e.preventDefault(); A.folgeLink(a.dataset.u); } } }, A.nZeile(t));
  const wohin = (a) => ({ zur: unter(a) ? a.zu : '', zurT: unter(a) ? ober(a).t : 'Alle Artikel', bereich: 'wiki', name: 'Artikel' }); // wohin es zurück geht und wie das Stück heißt
  // Die Unterartikel nach Gruppen. Sind es viele, klappt man die Gruppe auf, die man braucht.
  const aufgeklappt = {}, dazu = (s, c, a) => {
    const l = A.wikiDazu(a), G = [...new Set(l.map((x) => x.k || ''))], zeile = (x) => h('button.knotiz', { type: 'button', onclick: () => A.wikiAuf(x.id) }, ic('file-text'), h('span', h('b', x.t || 'Ohne Titel'), x.kurz ? h('small', x.kurz) : ''));
    return !l.length ? '' : h('section.kteil', h('h3', 'Dazu', h('span.x', String(l.length))), G.length < 2 ? l.map(zeile) : G.map((g) => { const m = l.filter((x) => (x.k || '') === g), key = a.id + '/' + g; return h('details.papier', { open: aufgeklappt[key] !== undefined ? aufgeklappt[key] : l.length < 13, ontoggle: (e) => { aufgeklappt[key] = e.target.open; } }, h('summary', g || 'Weiteres', h('span', String(m.length)), ic('chevron-down')), m.map(zeile)); }),
      c.fest ? '' : h('button.lnk.kneu', { type: 'button', onclick: () => neuerArtikel(s, a) }, ic('plus'), 'Artikel dazu'));
  };
  const artikel = (s, c, a0, o) => {
    const a = a0.kurs ? A.kursAlsArtikel(a0) : a0;
    const text = A.nEditor({ b: a.b, name: a.t, fest: true, hakbar: !c.fest && !a.kurs, klasse: 'wtext', merke: (l) => setzeA(a.id, { b: l, stand: a.stand }) }), H = A.nb(a.b).filter((b) => b.a === 'h2' || b.a === 'h1');
    const her = A.wikiAlle(s.id).filter((x) => x.id !== a.id && JSON.stringify(x.b || '').includes('"wiki:' + a.id + '"')); kopierbar(text);
    return h('article.wart', h('header.wkopf', h('button.lnk.wzur', { type: 'button', onclick: () => A.geh(s.id, o.bereich, o.zur) }, ic('chevron-left'), o.zurT), o.zur ? h('button.lnk.wkat.kzu2', { type: 'button', onclick: () => A.geh(s.id, o.bereich, o.zur) }, ic('chevron-left'), o.zurT) : h('span.s.wkat', a.k), h('span.sp'), c.fest || a.kurs || A.listeIn(a0).length < 2 ? '' : h('button.pill', { type: 'button', 'aria-label': 'Ansprechen', title: 'Die Liste aus diesem Artikel der Reihe nach anschreiben', onclick: () => A.ansprachDazu(s.id, { artikel: a.id }) }, ic('send'), h('span', 'Ansprechen')), c.fest || a.kurs ? '' : h('button.pill', { type: 'button', 'aria-label': 'Bearbeiten', onclick: () => { offen[s.id] = a.id; oben = true; A.male(); } }, ic('pencil'), h('span', 'Bearbeiten')),
      c.fest ? '' : h('button.pill.ic', { type: 'button', 'aria-label': 'Mehr dazu', 'aria-haspopup': 'menu', onclick: (e) => A.menue(e.currentTarget, [o.bereich === 'wiki' && !unter(a) && !ober(a) && !a.kurs ? { icon: 'plus', t: 'Artikel dazu schreiben', tu: () => neuerArtikel(s, a0) } : '', { icon: 'file-text', t: 'Als Text kopieren', tu: () => A.kopiere('# ' + a.t + '\n\n' + (a.kurz ? a.kurz + '\n\n' : '') + A.nAlsText(a.b), o.name) }, { icon: 'file-down', t: 'Als PDF sichern', tu: () => A.pdfArtikel(a.id) }, { icon: 'history', t: 'Frühere Fassungen', tu: () => A.versionen('x_wiki_' + a.id) }, '-', { icon: 'trash-2', t: 'In den Papierkorb', rot: true, tu: () => { A.tu(o.name + ' entfernt', () => { A.wegwerfen('wiki', a.t || o.name, a0); delete A.z.x['wiki_' + a.id]; }, { sag: o.name + ' entfernt', male: false }); A.geh(s.id, o.bereich, o.zur); } }].filter(Boolean)) }, ic('ellipsis'))),
      h('div.wrumpf', h('div.whaupt', h('h2', a.t || 'Ohne Titel'), a.kurz ? h('p.wkurz', a.kurz) : '', (a.info || []).length ? h('dl.winfo', a.info.map((x) => [h('dt', x[0]), h('dd', mitLinks(x[1]))])) : '', text, o.bereich === 'wiki' ? dazu(s, c, a) : '',
        (a.q || []).length ? h('section.wquellen', h('h3', 'Quellen'), h('ol', a.q.map((x) => h('li', A.linkOk(x[1]) ? h('a', { href: x[1], target: '_blank', rel: 'noopener noreferrer' }, x[0]) : x[0])))) : '',
        her.length ? h('section.wher', h('h3', 'Verlinkt von'), h('div.chips', her.map((x) => h('button.chip', { type: 'button', onclick: () => A.wikiAuf(x.id) }, x.t)))) : '', a.stand ? h('p.x', A.wikiStand(a)) : ''),
      H.length > 2 ? h('nav.winhalt', { 'aria-label': 'Auf dieser Seite' }, h('h4', 'Auf dieser Seite'), H.map((b) => h('button', { type: 'button', onclick: () => { const e = text.querySelector('.nb[data-i="' + b.i + '"]'); if (e) e.scrollIntoView({ block: 'start', behavior: A.ruhig && A.ruhig() ? 'auto' : 'smooth' }); } }, A.nKlar(b.t)))) : ''));
  };

  const zeilen = (l, t) => (l || []).map((x) => x.filter(Boolean).join(t)).join('\n');
  const arbeit = (s, a, o) => {
    const oa = ober(a), imWiki = o.bereich === 'wiki' && !(oa && oa.kurs), K = imWiki ? A.wikiDazu(a) : [], wahl = imWiki && !K.length && !a.kurs ? eigene(s.id).filter((x) => x.id !== a.id && !x.zu && !x.kurs) : [];
    const fertig = () => { delete offen[s.id]; const x = vonId(a.id); if (x && !x.t.trim() && A.nLeer(x.b)) { A.tu(o.name + ' verworfen', () => { delete A.z.x['wiki_' + a.id]; }, { male: false }); A.geh(s.id, o.bereich, o.zur); return; } oben = true; A.male(); };
    const titel = h('textarea.tdtitel', { rows: 1, placeholder: 'Titel', 'aria-label': 'Titel', value: a.t, oninput: (e) => { setzeA(a.id, { t: e.target.value.replace(/\n/g, ' ') }); hoch(); }, onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); ed.nz.fokus('anfang'); } } }), hoch = () => { titel.style.height = 'auto'; titel.style.height = titel.scrollHeight + 'px'; };
    const ed = A.nEditor({ b: a.b, key: 'wiki' + a.id, name: 'Text', platz: 'Schreib los. / für Überschrift, Tabelle und mehr, @ verweist auf einen anderen Artikel', klasse: 'wtext', seite: () => s.id, aus: () => 'x_wiki_' + a.id, merke: (l) => setzeA(a.id, { b: l }) });
    const el = h('article.wart.arbeit', h('header.wkopf', h('span.s', o.zur ? o.zurT : 'Du bearbeitest diesen Artikel'), h('span.sp'), A.anhangKnopf(ed), h('button.pill.go', { type: 'button', onclick: fertig }, ic('check'), 'Fertig')), h('div.wrumpf', h('div.whaupt', titel,
      h('div.form', !imWiki ? '' : A.feld({ k: 'k', l: unter(a) ? 'Gruppe' : 'Thema', vor: unter(a) ? [...new Set(A.wikiDazu(oa).map((x) => x.k).filter(Boolean))] : arten(eigene(s.id)) }, a.k, (v) => setzeA(a.id, { k: v.trim() })), A.feld({ k: 'kurz', l: 'In einem Satz', p: 'Worum es geht' }, a.kurz, (v) => setzeA(a.id, { kurz: v }))), ed,
      h('div.form', A.feld({ k: 'info', l: 'Kasten mit Eckdaten', t: 'lang', z: 4, p: 'Dauer: halber Tag', i: 'Eine Zeile je Angabe, mit Doppelpunkt.' }, zeilen(a.info, ': '), (v) => setzeA(a.id, { info: v.split('\n').map((x) => /^\s*([^:]+):\s*(.+)$/.exec(x)).filter(Boolean).map((m) => [m[1].trim(), m[2].trim()]) })),
        A.feld({ k: 'q', l: 'Quellen', t: 'lang', z: 3, p: 'Titel https://…', i: 'Eine Zeile je Quelle, der Link steht hinten.' }, zeilen(a.q, ' '), (v) => setzeA(a.id, { q: v.split('\n').map((x) => /^\s*(.*?)\s*(https?:\/\/\S+)?\s*$/.exec(x)).filter((m) => m && (m[1] || m[2])).map((m) => [m[1] || m[2], m[2] || '']) })),
        wahl.length ? A.feld({ k: 'zu', l: 'Gehört zu', t: 'wahl', w: [['', 'Steht für sich']].concat(wahl.map((x) => [x.id, x.t])) }, unter(a) ? a.zu : '', (v) => setzeA(a.id, { zu: v })) : ''))));
    requestAnimationFrame(() => { hoch(); if (!a.t) titel.focus(); }); A.faengt(el, ed); el.nz = ed.nz; return el;
  };

  // Die Liste links wird neu, bleibt aber, wo sie stand
  const navTausch = (kiste, n) => { const alt = kiste.querySelector('.wnav'); if (alt) { const r = alt.querySelector('.wliste').scrollTop, f = document.activeElement === alt.querySelector('.such input'); alt.replaceWith(n); n.querySelector('.wliste').scrollTop = r; if (f) { const i = n.querySelector('.such input'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); } } else kiste.prepend(n); const h2 = n.querySelector('[aria-current]'); if (h2 && h2.scrollIntoViewIfNeeded) h2.scrollIntoViewIfNeeded(false); };
  // Was sich die Bereiche „Kurse“ und „Projekte“ leihen
  A.wikiTeile = { artikel: artikel, arbeit: arbeit, mitLinks: mitLinks, markiert: markiert, stelle: stelle, navTausch: navTausch, schreibt: (s) => offen[s] || '', schreib: (s, id) => { if (id) offen[s] = id; else delete offen[s]; }, oben: (an) => { if (an) oben = true; return oben; }, hoch: (wo) => { const w = wo.querySelector('.wseite'); wo.scrollTop = 0; if (w) w.scrollTop = 0; oben = false; } };

  const baue = (s, c) => {
    const kiste = h('div.wiki'), seite = h('div.wseite');
    const mal = () => {
      const q = (such[s.id] || '').trim(), a = ort[s.id] && ort[s.id] !== DOKU ? vonId(ort[s.id]) : null; if (ort[s.id] && ort[s.id] !== DOKU && !(a && a.s === s.id)) ort[s.id] = '';
      kiste.classList.toggle('sucht', !!q); kiste.classList.toggle('offen', !!ort[s.id] && !q); kiste.classList.toggle('start', !ort[s.id]); kiste.arbeit = !q && a && !c.fest && offen[s.id] === a.id ? a.id : '';
      seite.replaceChildren(q ? treffer(s, c, q) : ort[s.id] === DOKU ? dokuSeite(s, c) : kiste.arbeit ? arbeit(s, a, wohin(a)) : a ? artikel(s, c, a, wohin(a)) : start(s, c));
    };
    const navNeu = () => navTausch(kiste, nav(s, c, mal));
    kiste.append(seite); kiste.neu = () => { mal(); navNeu(); }; kiste.neu(); return kiste;
  };
  A.bereich('wiki', {
    name: 'Wiki', icon: 'book-open', info: 'Nachschlagewerk mit Artikeln, Suche und Dokumenten', bleibt: true,
    zeichne: baue,
    frisch: (s, wo) => {
      const k = wo.querySelector('.wiki'); if (!k) return; const a = k.arbeit && vonId(k.arbeit);
      if (a && offen[s.id] === a.id && ort[s.id] === a.id && !oben) { k.querySelector('.wart').nz.lade(a.b); return; } // mitten im Schreiben bleibt alles stehen
      k.neu(); if (oben) { wo.scrollTop = 0; oben = false; }
    },
    hin: (s, teil) => { if (ort[s.id] !== teil) { oben = true; if (offen[s.id] !== teil) delete offen[s.id]; } ort[s.id] = teil; such[s.id] = ''; },
    teil: (s) => ort[s.id] || '',
    zurueck: (s) => { const a = vonId(ort[s.id]); if (!ort[s.id] && !such[s.id]) return false; A.geh(s.id, 'wiki', a && unter(a) ? a.zu : ''); return true; }
  });
})();
