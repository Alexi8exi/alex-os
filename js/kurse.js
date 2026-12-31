/* Alex OS: Kurse und Projekte einer Seite. Je Stück die Eckdaten, Aufgaben zum Abhaken und die Notizen dazu. */
'use strict';

(() => {
  // Kurse, Projekte und ihre Notizen sind Artikel (siehe wiki.js), damit Suche, PDF, Papierkorb und frühere Fassungen auch für sie gelten.
  // Ein Kurs hat zusätzlich kurs: {st: laeuft, offen, fertig oder halt, wer: [Kontakt], l: [[Name, Adresse]], pr: [{id, t, d, n: Note, p: Prozent}],
  //   td: [{id, t, ok, d: Tag, z: Beginn, bis: Ende, f: Frist, fz: Uhrzeit der Frist, a: Notiz, n: Hinweis}]}, k ist sein Semester.
  // Ein Projekt ist genauso gebaut, dazu art: 'projekt' sowie von und bis. k ist seine Gruppe, Prüfungen hat es keine.
  // Eine Notiz hat zusätzlich zu: Kurs oder Projekt, k ist dessen Name.
  const STAND = [['laeuft', 'Läuft'], ['offen', 'Kommt noch'], ['fertig', 'Abgeschlossen'], ['halt', 'Beiseitegelegt']], W = A.wikiTeile;
  // So reden die beiden Bereiche
  const ARTEN = {
    kurse: { ein: 'Kurs', viele: 'Kurse', icon: 'graduation-cap', info: 'Kurse mit Prüfungen, Stunden, Aufgaben und Notizen', neu: 'Neuer Kurs', erst: 'Ersten Kurs anlegen', satz: 'Je Kurs Prüfung, Stunden, Aufgaben und deine Notizen.', gruppe: 'Semester', ohne: 'Ohne Semester', bei: 'Bei', wer: 'Bei wem', aufgaben: 'Stunden und Aufgaben', aufgabe: 'Stunde oder Aufgabe', neueA: 'Neue Stunde oder Aufgabe', such: 'In Kursen suchen', nichts: 'Dazu steht in den Kursen noch nichts.' },
    projekte: { ein: 'Projekt', viele: 'Projekte', icon: 'briefcase', info: 'Projekte mit Zeitraum, Aufgaben und Notizen, auch die abgeschlossenen', neu: 'Neues Projekt', erst: 'Erstes Projekt anlegen', satz: 'Je Projekt Zeitraum, Aufgaben und deine Notizen.', gruppe: 'Gruppe', ohne: 'Ohne Gruppe', bei: 'Mit', wer: 'Mit wem', aufgaben: 'Aufgaben', aufgabe: 'Aufgabe', neueA: 'Neue Aufgabe', such: 'In Projekten suchen', nichts: 'Dazu steht in den Projekten noch nichts.' }
  };
  A.kursBereich = (a) => (a.kurs.art === 'projekt' ? 'projekte' : 'kurse');

  const vonId = (id) => A.z.x['wiki_' + id], notizen = (id) => A.wikiAlle().filter((a) => a.zu === id);
  const setze = (id, was, f, o) => A.tu(was, () => { const a = vonId(id); A.z.x['wiki_' + id] = Object.assign({}, a, { kurs: Object.assign({}, a.kurs, f(a.kurs)), stand: A.heute() }); }, o);
  const uhr = (z) => String(z || '').replace(/^0/, ''), datum = (d) => (d ? (d.slice(0, 4) === A.heute().slice(0, 4) ? A.dat(d) : A.datJ(d)) : ''), note = (n) => (typeof n === 'number' ? n.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : '');
  const noten = (a) => (a.kurs.pr || []).map((x) => x.n).filter((n) => typeof n === 'number');
  // Nach Tag. Was keinen hat, bleibt hinter dem, wonach es angelegt wurde.
  const sortiert = (l) => { let k = ''; return l.map((t, i) => { k = t.d || t.f ? (t.d || t.f) + (t.z || '') : k; return [t, k, i]; }).sort((x, y) => (x[1] < y[1] ? -1 : x[1] > y[1] ? 1 : x[2] - y[2])).map((x) => x[0]); };
  const wannT = (t) => [t.d ? datum(t.d) + (t.z ? ', ' + uhr(t.z) + (t.bis ? ' bis ' + uhr(t.bis) : '') + ' Uhr' : '') : '', t.f ? 'Frist ' + datum(t.f) + (t.fz ? ', ' + uhr(t.fz) + ' Uhr' : '') : ''].filter(Boolean).join(' · ');
  const pruefText = (x) => [x.t, x.d ? A.datJ(x.d) : '', typeof x.n === 'number' ? 'Note ' + note(x.n) : '', typeof x.p === 'number' ? A.nz(x.p) + ' %' : ''].filter(Boolean).join(', ');
  // „12. März 2024“, „März 2024“, „Februar bis April 2024“ oder „seit März 2026“
  const zeitraum = (K) => { const m = (d, jahr) => A.MO[+d.slice(5, 7) - 1] + (jahr ? ' ' + d.slice(0, 4) : ''), v = K.von, b = K.bis; return !v && !b ? '' : !b ? 'seit ' + m(v, true) : !v ? 'bis ' + m(b, true) : v === b ? A.datJ(b) : v.slice(0, 7) === b.slice(0, 7) ? m(b, true) : m(v, v.slice(0, 4) !== b.slice(0, 4)) + ' bis ' + m(b, true); };
  const eckdaten = (a) => { const K = a.kurs, P = (K.wer || []).map((i) => A.z.leute[i]).filter(Boolean), L = (K.l || []).filter((x) => A.linkOk(x[1])); return [['Status', (STAND.find((x) => x[0] === K.st) || STAND[1])[1]], ['Zeitraum', zeitraum(K)], P.length ? [ARTEN[A.kursBereich(a)].bei, P.map((p) => '[' + p.n + '](person:' + p.id + ')').join(', ')] : null, ...(K.pr || []).map((x) => ['Prüfung', pruefText(x)]), L.length ? ['Links', L.map((x) => '[' + (x[0] || 'Link') + '](' + x[1] + ')').join(', ')] : null].filter((x) => x && x[1]).concat(a.info || []); };
  // Als gewöhnlicher Artikel: für PDF und Text
  A.kursAlsArtikel = (a) => (a && a.kurs ? Object.assign({}, a, { info: eckdaten(a), b: (a.kurs.td.length ? [{ a: 'h2', t: ARTEN[A.kursBereich(a)].aufgaben }] : []).concat(sortiert(a.kurs.td).map((t) => ({ a: 'ck', ok: t.ok ? 1 : 0, t: [t.t, wannT(t), t.n].filter(Boolean).join(' · ') }))).map((b, i) => Object.assign({ i: 'k' + i }, b)) }) : a);
  // Alles, was darüber in Worten dasteht. Mit Suchwörtern nur die Stelle, die passt.
  A.kursText = (a, w) => { const l = [a.t, a.k, a.kurz].concat(eckdaten(a).map((x) => x[0] + ' ' + A.nKlar(x[1])), a.kurs.td.map((t) => [t.t, t.n].filter(Boolean).join(', '))).filter(Boolean); return w ? l.slice(1).find((x) => w.some((y) => x.toLowerCase().includes(y))) || a.k : l.join(' '); };

  const mach = (ID, T) => {
    const PROJEKT = ID === 'projekte', ort = {}, such = {}, alle = (s) => A.wikiAlle(s).filter((a) => a.kurs && A.kursBereich(a) === ID), gruppen = (l) => [...new Set(l.map((a) => a.k))], kopf = (k, l) => k || (gruppen(l).length > 1 ? T.ohne : '');

    /* ---------- Fragen ---------- */

    const frage = (s, a) => {
      const da = alle(s.id), K = a ? a.kurs : { st: 'laeuft', wer: [], l: [], pr: [] }, leute = () => [['', 'Niemand']].concat(A.menschen().map((p) => [p.id, p.n]).sort((x, y) => x[1].localeCompare(y[1], 'de')));
      A.frage({ titel: a ? T.ein + ' ändern' : T.neu, pflicht: 't', okT: a ? 'Fertig' : 'Anlegen', werte: { t: a ? a.t : '', k: a ? a.k : (da[0] || {}).k || '', st: K.st, von: K.von || '', bis: K.bis || '', wer: (K.wer || []).map((p) => ({ p: p })), pr: K.pr || [], l: (K.l || []).map((x) => ({ t: x[0], u: x[1] })), kurz: a ? a.kurz : '' },
        felder: [{ k: 't', l: 'Name', breit: true }, { k: 'k', l: T.gruppe, vor: gruppen(da).filter(Boolean) }, { k: 'st', l: 'Status', t: 'wahl', w: STAND.filter((x) => PROJEKT || x[0] !== 'halt' || K.st === 'halt') }, { k: 'kurz', l: 'In einem Satz', breit: true, p: 'Worum es geht' }].concat(PROJEKT ? [{ k: 'von', l: 'Beginn', t: 'datum' }, { k: 'bis', l: 'Ende', t: 'datum' }] : [], [{ k: 'wer', l: T.wer, t: 'liste', neu: 'Person', felder: [{ k: 'p', l: 'Kontakt', t: 'wahl', w: leute }] }],
          PROJEKT ? [] : [{ k: 'pr', l: 'Prüfungen', t: 'liste', neu: 'Prüfung', felder: [{ k: 't', l: 'Was', v: 'Klausur' }, { k: 'd', l: 'Tag', t: 'datum' }, { k: 'n', l: 'Note', t: 'zahl' }, { k: 'p', l: 'Prozent', t: 'zahl' }] }], [{ k: 'l', l: 'Links', t: 'liste', neu: 'Link', felder: [{ k: 't', l: 'Name' }, { k: 'u', l: 'Adresse', t: 'link' }] }]),
        ok: (n) => {
          const id = a ? a.id : A.neu(), nah = da.filter((x) => x.k === n.k.trim()), alt = a ? vonId(a.id) : { id: id, s: s.id, b: '', info: [], q: [], nr: nah.length ? Math.max(...nah.map((x) => x.nr || 0)) + 0.01 : Math.min(0, ...da.map((x) => x.nr || 0)) - 1, kurs: Object.assign({ td: [] }, PROJEKT ? { art: 'projekt' } : {}) }, l = n.l.filter((x) => x.u.trim()).map((x) => [x.t.trim() || 'Link', /^https?:/i.test(x.u.trim()) ? x.u.trim() : 'https://' + x.u.trim()]);
          const kurs = Object.assign({}, alt.kurs, { st: n.st, wer: n.wer.map((x) => x.p).filter(Boolean), pr: n.pr.map((x) => Object.assign({}, x, { id: x.id || A.neu() })), l: l }); if (PROJEKT) ['von', 'bis'].forEach((x) => { if (n[x]) kurs[x] = n[x]; else delete kurs[x]; });
          A.tu(T.ein + (a ? ' geändert' : ' angelegt'), () => {
            A.z.x['wiki_' + id] = Object.assign({}, alt, { t: n.t.trim(), k: n.k.trim() || (PROJEKT ? '' : T.ohne), kurz: n.kurz.trim(), stand: A.heute(), kurs: kurs });
            notizen(id).forEach((x) => { if (x.k !== n.t.trim()) A.z.x['wiki_' + x.id] = Object.assign({}, x, { k: n.t.trim() }); });
          }, { sag: T.ein + (a ? ' geändert' : ' angelegt'), male: !!a });
          if (!a) A.geh(s.id, ID, id);
        } });
    };
    const frageT = (a, t) => A.frage({ titel: t.id ? T.aufgabe : T.neueA, pflicht: 't', okT: t.id ? 'Fertig' : 'Anlegen', werte: Object.assign({ t: '', d: '', z: '', bis: '', f: '', fz: '', n: '' }, t),
      felder: [{ k: 't', l: 'Was', breit: true }, { k: 'd', l: 'Tag', t: 'datum' }, { k: 'f', l: 'Frist', t: 'datum' }, { k: 'z', l: 'Beginn', t: 'zeit' }, { k: 'bis', l: 'Ende', t: 'zeit' }, { k: 'n', l: 'Hinweis', t: 'lang', z: 3 }],
      ok: (n) => { Object.keys(n).forEach((k) => { if (n[k] === '') delete n[k]; }); if (!n.f) delete n.fz; const x = Object.assign(n, { id: t.id || A.neu(), ok: t.ok || 0 }); setze(a.id, t.id ? 'Geändert' : 'Angelegt', (K) => ({ td: t.id ? K.td.map((y) => (y.id === t.id ? x : y)) : K.td.concat([x]) })); } });
    const neueNotiz = (a, t) => {
      const id = A.neu(), x = { id: id, s: a.s, zu: a.id, k: a.t, t: t ? t.t : '', kurz: '', stand: A.heute(), b: '', info: [], q: [], nr: Math.max(0, ...notizen(a.id).map((n) => n.nr || 0)) + 1 };
      A.tu('Notiz angelegt', () => { A.z.x['wiki_' + id] = x; if (t) { const K = vonId(a.id); A.z.x['wiki_' + a.id] = Object.assign({}, K, { kurs: Object.assign({}, K.kurs, { td: K.kurs.td.map((y) => (y.id === t.id ? Object.assign({}, y, { a: id }) : y)) }) }); } }, { male: false });
      W.schreib(a.s, id); A.geh(a.s, ID, id);
    };
    const weg = (s, a) => { // die Notizen gehen mit in den Papierkorb, jede für sich
      const N = notizen(a.id);
      A.tu(T.ein + ' entfernt', () => { N.concat([a]).forEach((x) => { A.wegwerfen('wiki', x.t || 'Notiz', x); delete A.z.x['wiki_' + x.id]; }); }, { sag: N.length ? T.ein + ' mit ' + (N.length === 1 ? 'einer Notiz' : N.length + ' Notizen') + ' entfernt' : T.ein + ' entfernt', male: false }); A.geh(s.id, ID, '');
    };

    /* ---------- Die Teile einer Seite ---------- */

    // Hinten in der Zeile: die Noten, sonst ob es läuft. Bei Projekten steht in der Übersicht das Jahr.
    const marke = (a, jahr) => { const n = noten(a), d = a.kurs.bis || a.kurs.von; return n.length ? h('span.knote', { title: 'Note' }, n.map(note).join(', ')) : a.kurs.st === 'laeuft' ? h('span.knote.lauf', 'läuft') : jahr && d ? h('span.knote.jahr', A.MO[+d.slice(5, 7) - 1].slice(0, 3) + ' ' + d.slice(0, 4)) : ''; };
    const nav = (s, c, mal) => {
      const l = alle(s.id), auf = vonId(ort[s.id]), an = auf ? auf.zu || auf.id : '', P = l.flatMap((a) => a.kurs.pr || []), n = l.flatMap(noten), ok = PROJEKT ? l.flatMap((a) => a.kurs.td).filter((t) => t.ok).length : 0;
      const zahlen = [l.length === 1 ? 'Ein ' + T.ein : l.length + ' ' + T.viele, P.length ? (P.length === 1 ? 'eine Prüfung' : P.length + ' Prüfungen') : '', n.length > 1 ? 'Schnitt ' + A.nz(n.reduce((x, y) => x + y, 0) / n.length) + ' (ungewichtet)' : '', ok ? (ok === 1 ? 'eine Aufgabe' : ok + ' Aufgaben') + ' erledigt' : ''].filter(Boolean).join(', ');
      return h('nav.wnav', { 'aria-label': T.viele },
        h('div.wzeile', h('label.such', ic('search'), h('input', { type: 'search', placeholder: T.such, 'aria-label': T.viele + ' und Notizen suchen', value: such[s.id] || '', 'data-fk': 'ksuch', autocomplete: 'off', oninput: (e) => { such[s.id] = e.target.value; mal(); }, onkeydown: (e) => { if (e.key === 'Escape' && e.target.value) { e.stopPropagation(); e.target.value = ''; such[s.id] = ''; mal(); } else if (e.key === 'Enter') { const t = e.target.closest('.wiki').querySelector('.wtreffer button'); if (t) t.click(); } } })),
          h('p.s', zahlen), h('span.sp'), c.fest ? '' : h('button.lnk', { type: 'button', 'data-fk': 'kzn', onclick: () => frage(s) }, ic('plus'), T.neu)),
        h('div.wliste', gruppen(l).map((k) => h('section', kopf(k, l) ? h('h4', kopf(k, l)) : '', l.filter((a) => a.k === k).map((a) => h('button', { type: 'button', 'aria-current': an === a.id && !such[s.id] ? 'page' : null, 'data-fk': 'k' + a.id, onclick: () => A.geh(s.id, ID, a.id) }, h('span.kname1', a.t), marke(a))))), c.fest ? '' : h('section', h('button.wd', { type: 'button', onclick: () => frage(s) }, ic('plus'), T.neu))));
    };
    const start = (s, c) => {
      const l = alle(s.id);
      if (!l.length) return h('div.leerseite', A.perle(s.farbe), h('h2', 'Alle ' + T.viele + ' an einem Ort'), h('p', T.satz), c.fest ? '' : h('button.pill.go', { type: 'button', onclick: () => frage(s) }, ic('plus'), T.erst));
      return h('div.wstart', h('div.wkarten', gruppen(l).map((k) => h('section.wkarte', kopf(k, l) ? h('h3', kopf(k, l)) : '', l.filter((a) => a.k === k).map((a) => { const klein = PROJEKT ? A.dataliste([a.kurs.st === 'halt' ? 'Beiseitegelegt' : '', a.kurz]) : (a.kurs.wer || []).map((i) => (A.z.leute[i] || {}).n).filter(Boolean).join(', '); return h('button.kkurs', { type: 'button', onclick: () => A.wikiAuf(a.id) }, h('span', h('b', a.t), klein ? h('small', klein) : ''), marke(a, PROJEKT)); })))));
    };
    const treffer = (s, q) => {
      const w = q.toLowerCase().split(/\s+/).filter(Boolean), da = new Set(), l = alle(s.id).filter((a) => w.every((x) => A.kursText(a).toLowerCase().includes(x))).concat(A.wikiSuche(q, s.id).filter((a) => A.wikiBereich(a) === ID)).filter((a) => !da.has(a.id) && da.add(a.id));
      return h('div.wtreffer', l.length ? '' : h('p.s', T.nichts), l.map((a) => h('button', { type: 'button', onclick: () => { such[s.id] = ''; A.wikiAuf(a.id); } }, h('b', W.markiert(a.t || 'Ohne Titel', q)), h('small', a.zu ? [a.k, ' · ', W.markiert(W.stelle(a, q), q)] : W.markiert(A.kursText(a, w), q)))));
    };
    const zeileT = (a, t, c) => {
      const n = t.a && vonId(t.a), wann = wannT(t);
      return h('div.kz' + (t.ok ? '.ok' : ''), h('input', { type: 'checkbox', checked: !!t.ok, disabled: !!c.fest, 'aria-label': t.t + ' erledigt', 'data-fk': 'kt' + t.id, onchange: (e) => { const an = e.target.checked; setze(a.id, an ? 'Abgehakt' : 'Wieder offen', (K) => ({ td: K.td.map((y) => (y.id === t.id ? Object.assign({}, y, { ok: an ? 1 : 0 }) : y)) })); } }),
        h('button.kzt', { type: 'button', disabled: !n && !!c.fest, onclick: () => (n ? A.wikiAuf(n.id) : frageT(a, t)) }, h('b', t.t, n ? ic('notebook-pen') : ''), wann ? h('small', wann) : '', t.n ? h('small.kh', t.n) : ''),
        c.fest ? '' : h('button.ik', { type: 'button', 'aria-label': 'Mehr zu ' + t.t, 'aria-haspopup': 'menu', onclick: (e) => A.menue(e.currentTarget, [n ? { icon: 'notebook-pen', t: 'Notiz öffnen', tu: () => A.wikiAuf(n.id) } : { icon: 'notebook-pen', t: 'Notiz schreiben', tu: () => neueNotiz(a, t) }, { icon: 'pencil', t: 'Ändern', tu: () => frageT(a, t) }, '-', { icon: 'trash-2', t: 'Entfernen', rot: true, tu: () => setze(a.id, 'Entfernt', (K) => ({ td: K.td.filter((y) => y.id !== t.id) }), { sag: 'Entfernt' }) }]) }, ic('ellipsis')));
    };
    const einzeln = (s, c, a) => {
      const TD = sortiert(a.kurs.td), an = new Set(TD.map((t) => t.a).filter(Boolean)), N = notizen(a.id).filter((x) => !an.has(x.id)), ok = TD.filter((t) => t.ok).length, info = eckdaten(a);
      const el = h('article.wart.kurs', h('header.wkopf', h('button.lnk.wzur', { type: 'button', onclick: () => A.geh(s.id, ID, '') }, ic('chevron-left'), 'Alle ' + T.viele), a.k ? h('span.s.wkat', a.k) : '', h('span.sp'), c.fest ? '' : h('button.pill', { type: 'button', onclick: () => frage(s, a) }, ic('pencil'), h('span', 'Bearbeiten')),
        c.fest ? '' : h('button.pill.ic', { type: 'button', 'aria-label': 'Mehr zu diesem ' + T.ein, 'aria-haspopup': 'menu', onclick: (e) => A.menue(e.currentTarget, [{ icon: 'file-down', t: 'Als PDF sichern', tu: () => A.pdfArtikel(a.id) }, { icon: 'history', t: 'Frühere Fassungen', tu: () => A.versionen('x_wiki_' + a.id) }, '-', { icon: 'trash-2', t: 'In den Papierkorb', rot: true, tu: () => weg(s, a) }]) }, ic('ellipsis'))),
        h('div.wrumpf', h('div.whaupt', h('h2', a.t), a.kurz ? h('p.wkurz', a.kurz) : '', info.length ? h('dl.winfo', info.map((x) => [h('dt', x[0]), h('dd', W.mitLinks(x[1]))])) : '',
          N.length || !c.fest ? h('section.kteil', h('h3', 'Notizen'), N.map((x) => h('button.knotiz', { type: 'button', onclick: () => A.wikiAuf(x.id) }, ic('notebook-pen'), h('span', h('b', x.t || 'Ohne Titel'), x.kurz ? h('small', x.kurz) : ''))), c.fest ? '' : h('button.lnk.kneu', { type: 'button', onclick: () => neueNotiz(a) }, ic('plus'), 'Notiz')) : '', A.bibKurs(s, a, c.fest),
          TD.length || !c.fest ? h('section.kteil', h('h3', T.aufgaben, TD.length ? h('span.x', ok + ' von ' + TD.length) : ''), TD.map((t) => zeileT(a, t, c)), c.fest ? '' : h('button.lnk.kneu', { type: 'button', onclick: () => frageT(a, {}) }, ic('plus'), T.aufgabe)) : '')));
      if (!c.fest) A.faengtDatei(el, (l) => A.bibNimm(l, s.id, a.id)); return el;
    };

    const baue = (s, c) => {
      const kiste = h('div.wiki'), seite = h('div.wseite');
      const mal = () => {
        const q = (such[s.id] || '').trim(); let a = vonId(ort[s.id]); if (!a || a.s !== s.id || A.wikiBereich(a) !== ID) { a = null; ort[s.id] = ''; }
        kiste.classList.toggle('sucht', !!q); kiste.classList.toggle('offen', !!a && !q); kiste.classList.toggle('start', !a); kiste.arbeit = !q && a && !a.kurs && !c.fest && W.schreibt(s.id) === a.id ? a.id : '';
        const zu = a && a.zu && vonId(a.zu), o = { zur: zu ? zu.id : '', zurT: zu ? zu.t : 'Alle ' + T.viele, bereich: ID, name: 'Notiz' };
        seite.replaceChildren(q ? treffer(s, q) : !a ? start(s, c) : a.kurs ? einzeln(s, c, a) : kiste.arbeit ? W.arbeit(s, a, o) : W.artikel(s, c, a, o));
      };
      const navNeu = () => { W.navTausch(kiste, nav(s, c, mal)); };
      kiste.append(seite); kiste.neu = () => { mal(); navNeu(); }; kiste.neu(); return kiste;
    };
    A.bereich(ID, {
      name: T.viele, icon: T.icon, info: T.info, bleibt: true,
      zeichne: baue,
      frisch: (s, wo) => {
        const k = wo.querySelector('.wiki'); if (!k) return; const a = k.arbeit && vonId(k.arbeit);
        if (a && W.schreibt(s.id) === a.id && ort[s.id] === a.id && !W.oben()) { k.querySelector('.wart').nz.lade(a.b); return; }
        k.neu(); if (W.oben()) W.hoch(wo);
      },
      hin: (s, teil) => { if (ort[s.id] !== teil) { W.oben(true); if (W.schreibt(s.id) !== teil) W.schreib(s.id, ''); } ort[s.id] = teil; such[s.id] = ''; },
      teil: (s) => ort[s.id] || '',
      zurueck: (s) => { const a = vonId(ort[s.id]); if (!a && !such[s.id]) return false; A.geh(s.id, ID, (a && a.zu && vonId(a.zu) ? a.zu : '')); return true; }
    });
  };
  Object.keys(ARTEN).forEach((id) => mach(id, ARTEN[id]));
})();
