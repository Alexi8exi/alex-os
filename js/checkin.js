/* Alex OS: der Check-in. Morgens kurz sehen, was ansteht, abends, was offen blieb, und dann einfach erzählen.
   Daraus werden Vorschläge. Erst „Passt so“ trägt sie ein, und ein einziges Rückgängig nimmt alles wieder zurück. */
'use strict';
(() => {
  const STD = { m: '07:30', a: '20:30' }, C = () => A.z.x.einst.checkin || {}, stunde = () => new Date().getHours(), minute = () => stunde() * 60 + new Date().getMinutes();
  // Nachts um eins gehört der Check-in noch zum Abend davor, und „morgen“ ist dann heute
  const nacht = () => stunde() < 5, abend = () => (nacht() ? A.plus(A.heute(), -1) : A.heute()), folgetag = () => A.plus(abend(), 1), war = (was) => C()[was] === (was === 'a' ? abend() : A.heute());
  const uhr = (z) => String(z).replace(/^0/, ''), tagwort = (d) => (d === A.heute() ? 'heute' : A.diff(d) === 1 ? 'morgen' : A.dat(d)), gross = (t) => t.replace(/^./, (x) => x.toUpperCase()), zahl = (n, eins, viele) => n + ' ' + (n === 1 ? eins : viele);
  const rest = () => A.fuerHeute().filter((t) => !nacht() || t.d !== A.heute()); // was heute dran war und noch offen ist

  /* ---------- Wann er dran ist ---------- */

  A.checkinZeit = (was) => { const c = (A.z.x.einst.erinnern || {}).ci || {}; return c[was] == null ? STD[was] : c[was]; }; // '' heißt aus
  A.checkinWar = (was, d) => C()[was] === d;
  const jetzt = () => { const s = stunde(); return s >= 5 && s < 15 ? (war('m') ? 'frei' : 'm') : s >= 17 || s < 5 ? (war('a') ? 'frei' : 'a') : 'frei'; };
  A.checkinDran = () => {
    const c = C(), n = minute(), ab = (w) => A.checkinZeit(w) && n >= A.min(A.checkinZeit(w)), w = n < 720 && ab('m') ? 'm' : n >= 900 && ab('a') ? 'a' : '';
    return w && !war(w) && c.weg !== A.heute() + w && (c.nein || 0) < 3 ? w : '';
  };
  // Dreimal hintereinander weggeklickt: Dann bleibt der Hinweis auf Home weg, bis du wieder einen Check-in machst
  A.checkinBand = () => {
    const w = A.checkinDran(); if (!w || A.u.ansicht !== 'heute') return null;
    return h('div.band.neu', ic(w === 'm' ? 'sun' : 'moon'), h('p', h('b', w === 'm' ? 'Guten Morgen' : 'Wie war dein Tag?'), h('span', 'Erzähl kurz, der Rest sortiert sich.')), h('button.mini', { type: 'button', 'data-fk': 'ciauf', onclick: () => A.checkinAuf(w) }, ic('mic'), 'Check-in'),
      h('button.ik', { type: 'button', 'aria-label': 'Heute nicht', title: 'Heute nicht', onclick: () => A.tu('Check-in ausgelassen', (z) => { z.x.einst.checkin = Object.assign({}, C(), { weg: A.heute() + w, nein: (C().nein || 0) + 1 }); }) }, ic('x')));
  };
  // Titel und Text der Nachricht. Für kommende Tage steht nur darin, was heute schon feststeht.
  A.checkinText = (was, d, gew) => {
    if (was === 'a') return ['Wie war dein Tag?', gew.length ? 'Erzähl kurz. Noch offen: ' + gew.map((g) => g.n).join(', ') : 'Erzähl kurz, was war und was morgen kommt.'];
    const e = A.alleTermine().filter((t) => t.d === d && A.lebt(t.p) && !A.zeitraum(t) && !A.abgegeben(t)).length, n = A.offeneTodos().filter((t) => t.d === d || (d === A.heute() && t.st && !(t.sa > d))).length;
    return ['Guten Morgen', (e || n ? [e ? zahl(e, 'Termin', 'Termine') : '', n ? zahl(n, 'To-do', 'To-dos') : ''].filter(Boolean).join(' und ') + ' heute. ' : '') + 'Was kommt dazu? Sag es einfach.'];
  };

  /* ---------- Das Fenster ---------- */

  const ART = { todo: ['To-do', 'circle-check'], termin: ['Termin', 'calendar'], idee: ['Gedanke', 'sticky-note'], geschafft: ['Schon erledigt', 'check'] };
  const WAS = { erledigt: ['Erledigt', 'check'], heute: ['Heute', 'star'], verschieben: ['', 'calendar'], spaeter: ['Später', 'clock'], streichen: ['Ins Archiv', 'archive'], notiz: ['In die Notiz', 'notebook-pen'], '': ['Bleibt, wie es ist', 'minus'] };
  const GRUND = { netz: 'Ohne Internet, deshalb nur grob sortiert.', kivoll: 'Das kostenlose Kontingent für heute ist aufgebraucht, deshalb nur grob sortiert.', ki: 'Das Sprachmodell hat gerade nicht geantwortet, deshalb nur grob sortiert.' };
  let da = null; A.checkinLaeuft = () => !!da;

  // sprich: hört sofort zu
  A.checkinAuf = (was, text, sprich) => {
    if (da) { da(text, sprich); return; } // läuft schon, vielleicht mitten in einer Aufnahme
    A.schliesse(); A.sagAus(); was = was || jetzt();
    const ziel = was === 'a' ? folgetag() : was === 'm' ? A.heute() : '', kiste = h('div.cinhalt'), unten = h('div.cunten'), info = h('p.cinfo', { role: 'status' });
    const nicht = new Set(), wahl = new Map(), denk = new Map(); // morgens abgewählte To-dos, abends von Hand verteilte To-dos und Gedanken
    let phase = 'reden', ohr = null, R = null, gesagt = '', leerTag = ziel, restAn = true, planAn = true, alleOffen = false, alleDenk = false, ordnet = false, zu = false, passt = false, davor = '', wartet = null, uhrT = '';

    /* ---------- Der Überblick ---------- */

    const mehr = (l, n) => (l.length > n ? h('p.x.cmehr', 'und ' + (l.length - n) + ' weitere') : ''), abschnitt = (t, neben, ...k) => h('section', h('h3', t, neben ? h('span', neben) : ''), ...k);
    const terminZeile = (t) => h('button.zl.p-' + A.farbe(t.p), { type: 'button', onclick: () => A.terminFrage(t.id) }, h('i.dot'), h('span', h('b', t.t), t.ort ? h('small', t.ort) : ''), h('small', t.z ? uhr(t.z) : 'ganztags'));
    // Der Stern wählt den Fokus von heute. Nimmst du ein viertes To-do dazu, fällt der letzte Vorschlag heraus.
    const sternKnopf = (t, an) => h('button.play.stern', { type: 'button', 'aria-pressed': String(an), 'aria-label': (an ? 'Heute nicht: ' : 'Heute angehen: ') + t.t, title: an ? 'Heute nicht' : 'Heute angehen', 'data-fk': 's' + t.id, onclick: () => { if (an) nicht.add(t.id); else nicht.delete(t.id); if (an ? t.st : true) A.tu(an ? 'Stern entfernt' : 'Für heute', () => A.stern(t, !an)); mal(); } }, ic('star'));
    const zeitFrage = (b) => A.frage({ titel: 'Wann?', werte: { z: A.uhr(b.von).padStart(5, '0') }, felder: [{ k: 'z', l: 'Beginn', t: 'zeit' }], okT: 'Übernehmen', ok: (n) => { if (!n.z) return; const v = A.min(n.z); A.tu('Tagesplan geändert', () => A.legeFest([Object.assign({}, b, { von: v, bis: v + b.bis - b.von })])); mal(); } });
    const tagZeile = (b, F) => {
      const t = A.z.todos[b.id], zeit = b.art === 'ohne' ? h('time', '–') : b.art === 'termin' ? h('time', A.uhr(b.von)) : h('button.ctzeit' + (b.art === 'vorschlag' ? '.v' : ''), { type: 'button', 'aria-label': A.uhr(b.von) + ', Uhrzeit ändern', title: 'Uhrzeit ändern', 'data-fk': 'cz' + b.id, onclick: () => zeitFrage(b) }, A.uhr(b.von));
      if (b.art === 'termin') return h('div.ctag', zeit, h('button.zl.p-' + A.farbe(b.p), { type: 'button', onclick: () => A.terminFrage(b.id) }, h('i.dot'), h('span', h('b', b.t), h('small', A.dataliste(['bis ' + A.uhr(b.bis), b.ort])))));
      if (b.id === 'klein') return h('div.ctag', zeit, h('button.zl', { type: 'button', onclick: () => A.quickWins(b.ids) }, ic('zap'), h('span', h('b', 'Quick Wins'), h('small', b.ids.map((i) => (A.z.todos[i] || {}).t).filter(Boolean).join(', ')))));
      return t ? h('div.ctag', zeit, A.todoZeile(t, { projekt: true, rechts: F.includes(t) ? sternKnopf(t, true) : h('span') })) : '';
    };
    const morgens = () => {
      const ganz = A.termine().filter((t) => !t.z && t.d <= A.heute() && !(A.zeitraum(t) && t.d < A.heute())), F = A.fokusVorschlag(nicht), P = A.plan(F), l = P.l.filter((b) => b.bis > P.jetzt), drin = new Set(l.map((b) => b.id).concat(F.map((t) => t.id)));
      const mehrDa = A.offeneTodos().filter((t) => !drin.has(t.id) && !(t.min > 0 && t.min <= 5) && !(t.ruht > A.heute()) && t.d && A.diff(t.d) <= 7).sort((a, b) => Math.abs(A.diff(a.d)) - Math.abs(A.diff(b.d))), ohneZeit = F.filter((t) => !l.some((b) => b.id === t.id));
      return [ganz.length ? abschnitt('Ganztags', '', ganz.slice(0, 3).map(terminZeile), mehr(ganz, 3)) : '', l.length || ohneZeit.length ? abschnitt('Dein Tag', l.some((b) => b.art === 'vorschlag') ? 'Vorschlag' : '', l.map((b) => tagZeile(b, F)), ohneZeit.map((t) => tagZeile({ id: t.id, art: 'ohne' }, F))) : '',
        mehrDa.length ? abschnitt(F.length ? 'Lieber etwas anderes?' : 'Bald fällig', '', mehrDa.slice(0, 3).map((t) => A.todoZeile(t, { projekt: true, rechts: sternKnopf(t, false) })), mehr(mehrDa, 3)) : '', !ganz.length && !l.length && !F.length && !mehrDa.length ? h('p.s.cleer', 'Heute ist noch nichts geplant.') : ''];
    };
    // Abends kommt jeder neue Gedanke ohne Projekt einmal dran. Wer nichts wählt, behält ihn.
    const denkL = () => (was === 'a' ? A.gedanken('').filter((e) => e.am > (C().g || 0)) : []), knapp = (t, n) => (t.length > n ? t.slice(0, n - 1).trim() + ' …' : t);
    const denkWort = (e, w) => { if (!w) return 'Behalten'; if (w.was === 'todo') { const d = A.todoAus(e.t, '', e.am).d || w.d; return 'To-do' + (d ? ', ' + tagwort(d) : ''); } return w.was === 'an' ? 'An „' + knapp(w.ziel.t || '', 22) + '“' : w.was === 'notiz' ? 'Eigene Notiz' : w.was === 'p' ? A.pname(w.p || 'home') : 'Ins Archiv'; };
    const gedankenTeil = () => {
      const l = denkL(); if (!l.length) return '';
      return abschnitt('Gedanken', '', l.slice(0, alleDenk ? 200 : 5).map((e, i) => { const w = denk.get(e.id); return h('div.cgd' + (w && w.was === 'weg' ? '.aus' : ''), ic('sticky-note'), h('p', e.t), chip('chevron-down', denkWort(e, w), (x) => A.gedankeMenue(x.currentTarget, e, (n) => { denk.set(e.id, n); mal(); }, { morgen: folgetag(), abends: true, dazu: ['-', { icon: 'sticky-note', t: 'Behalten', tu: () => { denk.delete(e.id); mal(); } }] }), '.wohin' + (w ? '' : '.offen'), 'cn' + i)); }),
        l.length > 5 && !alleDenk ? h('button.lnk.cmehr', { type: 'button', 'data-fk': 'cdalle', onclick: () => { alleDenk = true; mal(); } }, l.length === 6 ? 'Noch einen zeigen' : 'Alle ' + l.length + ' zeigen') : '');
    };
    const abends = () => {
      const T = abend(), ok = Object.values(A.z.todos).filter((t) => t.ok === T), offen = rest(), G = gewListe().filter((g) => g.ziel >= 7 || g.tage[T] || g.ziel > wocheZahl(g, T)), e = A.termine().filter((t) => t.d === folgetag() && t.z).sort((a, b) => a.z.localeCompare(b.z))[0];
      return [ok.length ? abschnitt('Geschafft', String(ok.length), h('p.s', ok.slice(0, 4).map((t) => t.t).join(', ') + (ok.length > 4 ? ' und ' + (ok.length - 4) + ' mehr' : ''))) : '',
        offen.length ? abschnitt('Noch offen', '', offen.slice(0, alleOffen ? 200 : 5).map((t, i) => A.todoZeile(t, { projekt: true, rechts: wohin(wahl.get(t.id) || { was: 'verschieben', d: ziel }, (w, d) => { if (w) wahl.set(t.id, { id: t.id, was: w, d: d || '' }); else wahl.delete(t.id); mal(); }, 'cw' + i) })),
          offen.length > 5 && !alleOffen ? h('button.lnk.cmehr', { type: 'button', 'data-fk': 'calle', onclick: () => { alleOffen = true; mal(); } }, offen.length === 6 ? 'Noch eins zeigen' : 'Alle ' + offen.length + ' zeigen') : '') : '', gedankenTeil(),
        G.length ? abschnitt('Gewohnheiten', '', h('div.chips', G.map((g) => h('button.chip.p-' + (g.farbe || 'home') + (g.tage[T] ? '.an' : '.offen'), { type: 'button', 'aria-pressed': String(!!g.tage[T]), 'data-fk': 'cg' + g.id, onclick: () => A.tu('Gewohnheit', () => { if (g.tage[T]) delete g.tage[T]; else g.tage[T] = 1; }) }, ic(g.tage[T] ? 'check' : 'plus'), g.n)))) : '',
        e ? abschnitt(gross(tagwort(folgetag())) + ' zuerst', '', terminZeile(e)) : '', !ok.length && !offen.length && !G.length && !denkL().length ? h('p.s.cleer', 'Für heute ist nichts mehr offen.') : ''];
    };
    const hinweise = () => {
      const l = [], weg = A.sprachWeg();
      if (wartet) l.push(h('div.band', ic('mic'), h('p', h('b', 'Aufnahme von ' + A.uhr(new Date(wartet.am).getHours() * 60 + new Date(wartet.am).getMinutes()) + ' Uhr'), h('span', 'wartet noch')), h('button.mini', { type: 'button', 'data-fk': 'cwart', onclick: () => { const x = wartet; wartet = null; verstehe(x.blob, x.k); } }, 'Einordnen'), h('button.ik', { type: 'button', 'aria-label': 'Aufnahme verwerfen', onclick: () => { A.tonWeg(wartet.k); wartet = null; mal(); } }, ic('x'))));
      if (was !== 'frei' && A.weckStand() === 'aus' && !A.breit() && !A.inChina() && !A.hier.lies('ciWeck')) l.push(h('div.band', ic('bell'), h('p', h('b', 'Soll es dafür klingeln?'), h('span', 'Um ' + [A.checkinZeit('m'), A.checkinZeit('a')].filter(Boolean).map(uhr).join(' und ') + ' Uhr')), h('button.mini', { type: 'button', onclick: () => A.erinnerBlatt(true) }, 'Ja'), h('button.ik', { type: 'button', 'aria-label': 'Nein, danke', onclick: () => { A.hier.merk('ciWeck', 1); mal(); } }, ic('x'))));
      if (weg !== 'speicher' && phase === 'reden') { const ohne = A.speicherFehlt() === 'aus', alt = !ohne && A.abgleich.wecker && !A.abgleich.wecker.ki; l.push(h('p.x.cohr', weg === 'browser' ? 'Hier hört dein Browser zu, bei Chrome über Google. ' : 'Hier sprichst du über das Mikrofon auf deiner Tastatur. ', ohne ? 'Mit deinem eigenen Speicher hört Alex OS selbst zu und ordnet genauer ein. ' : alt ? 'Dein Speicher ist eine ältere Fassung, die noch nicht zuhören kann.' : '', ohne ? h('button.lnk', { type: 'button', onclick: () => A.geraete() }, 'Einrichten') : '')); }
      return l;
    };

    /* ---------- Die Vorschläge ---------- */

    const tagVon = (e) => e.d || (e.frei ? '' : e.art === 'termin' ? leerTag || A.heute() : e.art === 'todo' ? leerTag : ''), restListe = () => (was === 'a' ? rest().filter((t) => !R.bekannt.some((b) => b.id === t.id && b.was !== 'notiz')) : []); // was du nennst oder von Hand verteilst, steht schon oben
    const waehle = (e, l) => A.menue(e.currentTarget, l), chip = (icon, t, tu, k, fk, sag) => h('button.chip' + (k || ''), { type: 'button', 'aria-haspopup': 'menu', 'aria-label': sag && !t ? sag : null, 'data-fk': fk, onclick: tu }, icon === '-' ? '' : icon ? ic(icon) : h('i.dot'), t);
    const tage = (nimm) => { const h0 = A.heute(), sa = A.plus(A.montag(h0), 5), l = [0, 1, 2, 3].map((n) => [gross(tagwort(A.plus(h0, n))), A.plus(h0, n)]); return l.concat([['Am Wochenende', sa > h0 ? sa : A.plus(sa, 7)], ['Nächsten Montag', A.plus(A.montag(h0), 7)]]).map((x) => ({ icon: 'calendar', t: x[0], tu: () => nimm(x[1]) })); };
    const datumFrage = (e, nimm) => A.frage({ titel: 'Wann?', werte: { d: e.d || ziel || A.heute(), z: e.z || '' }, felder: [{ k: 'd', l: 'Tag', t: 'datum' }].concat('z' in e ? [{ k: 'z', l: 'Uhrzeit', t: 'zeit' }] : []), okT: 'Übernehmen', ok: (n) => { nimm(n.d); if ('z' in e) e.z = n.z || ''; mal(); } });
    // Was dazukommt, lässt sich vor dem Eintragen noch ändern
    const notizFeld = (e, fk) => h('textarea.cnotiz', { rows: Math.min(6, e.notiz.split('\n').length), value: e.notiz, 'aria-label': 'Notiz', 'data-fk': fk, oninput: (x) => { e.notiz = x.target.value; } });
    // Ein To-do steht nur einmal da. Notizen sammeln sich, beim Stand zählt das Letzte.
    const zuBekannt = (b) => { const a = R.bekannt.find((x) => x.id === b.id); if (!a) { R.bekannt.push(b); return; } if (b.was !== 'notiz') { a.was = b.was; a.d = b.d; } const n = [a.notiz, b.notiz].filter(Boolean).join('\n'); if (n) a.notiz = n; };
    const dranHaengen = (e) => A.todoWahl({ text: e.t + ' ' + (e.notiz || ''), p: e.p, nimm: (id) => { R.neu = R.neu.filter((x) => x !== e); zuBekannt({ id: id, was: 'notiz', d: '', notiz: [e.t.trim() + (e.d ? ', ' + A.dat(e.d) + (e.z ? ', ' + uhr(e.z) + ' Uhr' : '') : ''), e.notiz].filter(Boolean).join('\n') }); mal(); } });
    const neuZeile = (e, i) => {
      const d = tagVon(e), idee = e.art === 'idee', um = (k, v) => { e[k] = v; if (k === 'd') e.frei = !v; mal(); };
      return h('article.cz.p-' + A.farbe(e.p) + (e.an ? '' : '.aus'), h('input', { type: 'checkbox', checked: e.an, 'aria-label': e.t + ' übernehmen', 'data-fk': 'ca' + i, onchange: (x) => um('an', x.target.checked) }),
        h('div', h('textarea.ctitel', { rows: 1, value: e.t, 'aria-label': 'Titel', enterkeyhint: 'done', 'data-fk': 'ct' + i, oninput: (x) => { e.t = x.target.value.replace(/\n/g, ' '); }, onkeydown: (x) => { if (x.key === 'Enter' && !x.isComposing) { x.preventDefault(); x.target.blur(); } } }), e.da ? h('p.x', 'Steht schon auf deiner Liste') : '', e.notiz ? notizFeld(e, 'cm' + i) : '',
          h('div.chips', chip('', A.pname(e.p), (x) => waehle(x, [{ icon: 'inbox', t: 'Inbox', tu: () => um('p', 'home') }].concat(A.tabs().filter((s) => s.id !== 'home').flatMap((s) => [s].concat(A.kinder(s.id).filter((k) => k.status === 'aktiv'))).map((s) => ({ icon: s.icon, t: s.name, tu: () => um('p', s.id) })))), e.p === 'home' ? '.offen' : '', 'cp' + i),
            idee || e.art === 'geschafft' ? '' : chip('-', d ? gross(tagwort(d)) + (e.z ? ', ' + uhr(e.z) : '') : 'Ohne Tag', (x) => waehle(x, tage((n) => um('d', n)).concat([{ icon: 'pencil', t: 'Anderer Tag oder Uhrzeit', tu: () => datumFrage(e, (n) => { e.d = n; e.frei = !n; }) }], e.art === 'todo' ? [{ icon: 'x', t: 'Ohne Tag', tu: () => { e.z = ''; um('d', ''); } }] : [])), e.d ? '' : '.offen', 'cd' + i),
            e.min && !idee ? h('span.chip', A.dauer(e.min)) : '', e.wdh && e.art === 'todo' ? h('span.chip', { tag: 'jeden Tag', woche: 'jede Woche', monat: 'jeden Monat' }[e.wdh]) : '', e.st && e.art === 'todo' ? h('button.chip.an', { type: 'button', 'aria-label': 'Wichtig, antippen zum Entfernen', onclick: () => um('st', false) }, ic('star'), 'Wichtig') : '',
            chip(e.art === 'todo' ? 'ellipsis' : ART[e.art][1], e.art === 'todo' ? '' : ART[e.art][0], (x) => waehle(x, Object.keys(ART).map((k) => ({ icon: ART[k][1], t: ART[k][0], tu: () => um('art', k) })).concat(['-', { icon: 'notebook-pen', t: 'An ein To-do hängen …', tu: () => dranHaengen(e) }], e.art === 'todo' && !e.st ? [{ icon: 'star', t: 'Wichtig', tu: () => um('st', true) }] : [])), '.offen' + (e.art === 'todo' ? '.nuri' : ''), 'ck' + i, 'Art ändern'))));
    };
    // Der Knopf, der sagt, wohin ein To-do geht. nimm('') heißt: bleibt, wie es ist.
    const wohin = (b, nimm, fk, mehr0, vor) => chip('chevron-down', b.was === 'verschieben' ? (vor || '') + (vor ? tagwort(b.d) : gross(tagwort(b.d))) : WAS[b.was][0], (x) => waehle(x, (mehr0 || []).concat(tage((d) => nimm(d === A.heute() ? 'heute' : 'verschieben', d)), [{ icon: 'clock', t: 'Später', tu: () => nimm('spaeter') }, { icon: 'archive', t: 'Ins Archiv', tu: () => nimm('streichen') }], mehr0 ? [{ icon: 'minus', t: 'Bleibt, wie es ist', tu: () => nimm('') }] : [])), '.wohin', fk);
    const bekanntZeile = (b, i) => {
      const t = A.z.todos[b.id]; if (!t) return ''; const um = (w, d) => { b.was = w; b.d = d || ''; mal(); }, hat = b.notiz != null, raus = () => { R.bekannt = R.bekannt.filter((x) => x !== b); };
      const alsNeu = (art) => { const l = b.notiz.trim().split('\n'); raus(); R.neu.push({ art: art, t: l[0], notiz: l.slice(1).join('\n'), p: t.p, d: '', z: '', min: 0, an: true }); mal(); };
      return h('article.cz.bek.p-' + A.farbe(t.p) + (hat ? '.mitn' : '') + (b.was ? '' : '.aus') + (b.was === 'erledigt' ? '.ok' : ''), h('i.czi', ic(WAS[b.was][1])), h('div', h('b', t.t), hat ? notizFeld(b, 'cq' + i) : '', h('div.chips', wohin(b, um, 'cb' + i, [{ icon: 'check', t: 'Erledigt', tu: () => um('erledigt') }, hat ? { icon: 'notebook-pen', t: 'Nur in die Notiz', tu: () => um('notiz') } : null], 'Auf '),
        hat ? chip('ellipsis', '', (x) => waehle(x, [{ icon: 'notebook-pen', t: 'Anderes To-do …', tu: () => A.todoWahl({ text: b.notiz, nimm: (id) => { raus(); zuBekannt(Object.assign({}, b, { id: id })); mal(); } }) }, { icon: 'circle-check', t: 'Als neues To-do', tu: () => alsNeu('todo') }, { icon: 'sticky-note', t: 'Als Gedanke', tu: () => alsNeu('idee') }]), '.offen.nuri', 'cj' + i, 'Gehört woandershin') : '')));
    };
    const vorschlaege = () => {
      const N = R.neu, B = R.bekannt, L = restListe(), F = was === 'm' ? A.fokusVorschlag(new Set([...nicht, ...B.filter((b) => b.was && !['heute', 'notiz'].includes(b.was)).map((b) => b.id)])) : [], ohne = N.some((e) => e.an && !e.d && !e.frei && ['todo', 'termin'].includes(e.art)), wahl = [['Heute', A.heute()], ['Morgen', A.plus(A.heute(), 1)], ['Offen lassen', '']];
      return [R.grund && GRUND[R.grund] ? h('p.x', GRUND[R.grund]) : '',
        B.length ? abschnitt('Von deiner Liste', '', B.map(bekanntZeile)) : '',
        N.length ? abschnitt('Neu', '', ohne ? h('div.cohne', h('span', 'Ohne Tag:'), h('div.seg', { role: 'group', 'aria-label': 'Tag für alles ohne Tag' }, wahl.map((x) => h('button', { type: 'button', 'aria-pressed': String(leerTag === x[1]), 'data-fk': 'co' + x[0], onclick: () => { leerTag = x[1]; mal(); } }, x[0])))) : '', N.map(neuZeile)) : '',
        L.length ? abschnitt('Der Rest von heute', '', h('label.cz', h('input', { type: 'checkbox', checked: restAn, 'data-fk': 'crest', onchange: (e) => { restAn = e.target.checked; mal(); } }), h('div', h('b', (L.length === 1 ? 'Kommt' : L.length + ' kommen') + ' auf ' + tagwort(ziel)), h('small', L.slice(0, 4).map((t) => t.t).join(', ') + (L.length > 4 ? ' und ' + (L.length - 4) + ' mehr' : ''))))) : '',
        F.length ? abschnitt('Dein Tag', '', h('label.cz', h('input', { type: 'checkbox', checked: planAn, 'data-fk': 'cplan', onchange: (e) => { planAn = e.target.checked; mal(); } }), h('div', h('b', 'Fokus und Zeiten festlegen'), h('small', F.map((t) => t.t).join(', '))))) : '', gedankenTeil(),
        !B.length && !N.length ? h('p.s.cleer', 'Darin habe ich nichts gefunden, das auf deine Liste gehört.') : '',
        h('details.cwort', h('summary', 'Was ich verstanden habe'), h('p', gesagt), h('button.lnk', { type: 'button', onclick: () => { feld.value = gesagt; gesagt = ''; R = null; lage('reden'); entwurf(); feld.focus(); } }, ic('pencil'), 'Text ändern und neu einordnen'))];
    };

    /* ---------- Sprechen und einordnen ---------- */

    const feld = h('textarea.cfeld', { rows: 1, 'aria-label': 'Oder tippen', placeholder: 'Oder tippen', 'data-fk': 'cfeld', oninput: () => { entwurf(); fussStand(); }, onkeydown: (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && A.breit()) { e.preventDefault(); ordne(); } } });
    const entwurf = () => { const t = (gesagt + '\n' + feld.value).trim(); A.hier.merk('checkinEntwurf', t ? { t: t, am: A.heute(), w: was, z: Date.now() } : null); }, lage = (p, t) => { phase = p; info.textContent = t || ''; mal(); }, hoch = () => { kiste.scrollTop = 0; };
    const FEHLT = { mikro: 'Das Mikrofon ist gesperrt. Erlaube es in den Einstellungen dieser Seite, oder tippe unten.', keinmikro: 'Ich finde kein Mikrofon. Du kannst unten tippen.', netz: 'Gerade kein Internet.', still: 'Ich habe nichts gehört. Versuch es noch einmal.' };
    const start = async () => {
      if (ohr) { ohr.stopp(); return; }
      if (A.sprachWeg() === 'tasten') { info.textContent = A.diktat(); feld.focus(); return; }
      const vorher = davor = feld.value.trim(); haltWach(true);
      try { ohr = await A.hoere({ pegel: (n) => perle.style.setProperty('--pegel', n.toFixed(2)), zeit: (s, max) => { uhrT = Math.floor(s / 60) + ':' + zwei(s % 60); const e = unten.querySelector('.czeit'); if (e) e.textContent = max - s < 30 ? 'noch ' + (max - s) + ' s' : uhrT; }, text: (t) => { feld.value = (vorher + ' ' + t).trim(); feld.scrollTop = feld.scrollHeight; } }); } catch (e) { haltWach(false); lage('reden', FEHLT[e.message] || FEHLT.keinmikro); return; }
      if (zu) { ohr.weg(); return; }
      A.tick(); uhrT = '0:00'; lage('hoert'); perle.focus({ preventScroll: true });
      const r = await ohr.ende; ohr = null; if (zu) return; haltWach(false); perle.style.setProperty('--pegel', 0);
      if (!r) { feld.value = vorher; lage('reden'); return; }
      if (r.blob) { if (r.still || !r.blob.size) { lage('reden', FEHLT.still); return; } await verstehe(r.blob); return; }
      feld.value = (vorher + ' ' + r.text).trim(); entwurf(); if (r.fehler || !r.text) { lage('reden', FEHLT[r.fehler || 'still']); return; } if (!zu) await ordne();
    };
    // Die Aufnahme liegt auf dem Gerät, bis der Text da ist. Ohne Netz geht sie so nicht verloren.
    const verstehe = async (blob, alt) => {
      const am = Date.now(), k = alt || await A.tonMerken(blob, { art: was }); if (zu) return; lage('denkt', 'Schreibt mit …');
      try { const t = await A.tonSchreib(k, blob); if (zu) { bleibt(was === 'frei' ? '' : feld.value, t); return; } if (!t) { lage('reden', FEHLT.still); return; } feld.value = (feld.value.trim() + ' ' + t).trim(); entwurf(); await ordne(); } catch (e) { if (zu) return; wartet = { blob: blob, am: am, k: k }; lage('reden', e.message === 'netz' ? 'Kein Internet. Deine Aufnahme bleibt hier und wartet.' : A.serverWort(e)); }
    };
    const ordne = async () => {
      const t = feld.value.trim(); if (!t || ordnet) return; ordnet = true; feld.blur(); lage('denkt', 'Ordnet ein …');
      const r = await A.ordneEin(t, was), offen = new Map(A.offeneTodos().map((x) => [A.name2(x.t), x])); ordnet = false; if (zu) return;
      r.neu.forEach((e) => { e.da = offen.has(A.name2(e.t)); e.an = !e.da; });
      if (R) { r.bekannt.forEach(zuBekannt); R.neu = R.neu.concat(r.neu); R.grund = r.grund || R.grund; } else R = r;
      wahl.forEach((b, id) => { const a = R.bekannt.find((x) => x.id === id); if (!A.z.todos[id]) return; if (!a) R.bekannt.push(b); else if (a.was === 'notiz') { a.was = b.was; a.d = b.d; } }); wahl.clear();
      gesagt = (gesagt + '\n' + t).trim(); feld.value = ''; entwurf(); lage('pruefen'); A.tick(); hoch();
    };

    /* ---------- Eintragen ---------- */

    const fertig = (z) => { if (was !== 'frei') z.x.einst.checkin = Object.assign({}, C(), { [was]: was === 'a' ? abend() : A.heute(), nein: 0 }, was === 'a' ? { g: Date.now() } : {}); }; // g: bis hierher sind die Gedanken durchgesehen
    const eintragen = () => {
      const N = R ? R.neu.filter((e) => e.an && e.t.trim()) : [], B = (R ? R.bekannt : [...wahl.values()]).filter((b) => b.was && A.z.todos[b.id] && (!A.z.todos[b.id].ok || b.notiz)), L = !R ? (was === 'a' ? rest().filter((t) => !wahl.has(t.id)) : []) : restAn ? restListe() : [], ideen = N.filter((e) => e.art === 'idee'), G = denkL().filter((e) => denk.has(e.id)), dran = (b) => String(b.notiz || '').trim(), T = abend(); let steht = false; passt = true;
      const n = { neu: N.filter((e) => ['todo', 'termin'].includes(e.art)).length, ok: B.filter((b) => b.was === 'erledigt').length + N.filter((e) => e.art === 'geschafft').length, weiter: L.length + B.filter((b) => b.was === 'verschieben').length, dran: B.filter(dran).length, idee: ideen.length };
      const satz = [n.neu ? n.neu + ' neu' : '', n.ok ? n.ok + ' erledigt' : '', n.weiter ? n.weiter + (B.some((b) => b.was === 'verschieben' && b.d !== ziel) ? ' verschoben' : ' auf ' + tagwort(ziel || folgetag())) : '', n.dran ? n.dran + ' ergänzt' : '', n.idee ? zahl(n.idee, 'Gedanke', 'Gedanken') : '', G.length ? zahl(G.length, 'Gedanke', 'Gedanken') + ' einsortiert' : ''].filter(Boolean).join(', ');
      fenster.zu();
      if (!satz && !B.length && was === 'frei') { A.hier.merk('checkinEntwurf', null); if (!R || (!R.neu.length && !R.bekannt.length)) bleibt(gesagt); return; } // nichts erkannt: dann ist es ein Gedanke
      if (was !== 'frei' && !A.breit()) A.weckAngebot('Soll Alex OS dich morgens und abends daran erinnern?');
      A.tu('Check-in', (z) => {
        N.forEach((e, i) => {
          const d = tagVon(e), o = { t: e.t.trim(), p: A.seite(e.p) ? e.p : 'home' }; if (e.notiz && e.notiz.trim()) o.notiz = e.art === 'termin' ? e.notiz.trim() : A.nDran('', e.notiz.trim()); if (e.zone) o.zone = e.zone;
          if (e.art === 'idee') return; if (e.art === 'termin') { A.terminAus(Object.assign(o, { d: d, z: e.z, min: e.min, ort: e.ort })); return; }
          if (e.art === 'geschafft') { A.neuesTodo(Object.assign(o, { d: T, ok: T, nr: Date.now() + i })); return; }
          const id = A.neuesTodo(Object.assign(o, { d: d, z: d ? e.z : '', min: e.min || 0, wdh: e.wdh || '', st: !!e.st, nr: Date.now() + i })); if (d !== A.heute()) nicht.add(id); if (e.st && d > A.heute()) z.todos[id].sa = d; // ein Stern gilt ab dem Tag, für den er gedacht ist
        });
        A.denk(z, ideen.map((e, i) => ({ t: (e.t.trim() + '\n' + (e.notiz || '')).trim(), p: e.p, am: Date.now() + i })));
        B.forEach((b) => { const t = z.todos[b.id]; if (dran(b)) { t.notiz = A.nDran(t.notiz, dran(b)); t.na = Date.now(); } if (t.ok || b.was === 'notiz') return; if (b.was === 'erledigt') { A.erledige(t); if (nacht()) t.ok = T; } else if (b.was === 'heute') A.stern(t, true); else if (b.was === 'verschieben') { t.d = b.d; A.stern(t, false); if (t.z && b.d === A.heute()) t.z = ''; } else if (b.was === 'spaeter') { t.d = ''; t.z = ''; A.stern(t, false); t.ruht = A.plus(A.heute(), 28); } else t.ablage = A.heute(); });
        L.forEach((t) => A.schiebAuf(t, ziel)); G.forEach((e) => A.gedankeTu(z, e.id, denk.get(e.id)));
        if (was === 'm' && planAn) { B.forEach((b) => { if (!['heute', 'notiz'].includes(b.was)) nicht.add(b.id); }); const F = A.fokusVorschlag(nicht), vor = A.plan(F).l.filter((b) => b.art === 'vorschlag'); F.forEach((t) => A.stern(t, true)); A.legeFest(vor); steht = F.length > 0 || vor.length > 0; }
        fertig(z);
      }, { get sag() { return satz ? gross(satz) : was === 'a' ? 'Bis morgen' : steht ? 'Dein Tag steht. Guten Start' : 'Guten Start'; } }); // erst nach dem Eintragen steht fest, was zu sagen ist
      A.hier.merk('checkinEntwurf', null); if (was === 'a' && n.ok && !rest().length && !L.length) A.perlenSteigen();
    };

    /* ---------- Zeichnen ---------- */

    const perle = h('button.perle.gp.cperle.l-home', { type: 'button', 'data-erst': '1', onclick: () => start() }), fuss = h('div.cfuss'), links = h('span'), rechts = h('span'), nichtsK = h('button.lnk.cnichts', { type: 'button', 'data-fk': 'cnichts', onclick: eintragen });
    // Was schon richtig dasteht, bleibt stehen. Neu eingesetzt verlöre das Feld mitten im Wort den Cursor, und am Handy ginge die Tastatur zu.
    const setze = (el, l) => { if (l.length !== el.children.length || l.some((k, i) => el.children[i] !== k)) el.replaceChildren(...l); };
    let fussWar = '';
    const fussStand = () => {
      const hat = !!feld.value.trim(), uebrig = was === 'a' ? rest().filter((t) => !wahl.has(t.id)).length : 0, nichts = uebrig ? 'Nichts Neues, ' + (wahl.size || denk.size ? 'der Rest' : 'Rest') + ' auf ' + tagwort(ziel) : wahl.size || denk.size || (was === 'm' && A.fokusVorschlag(nicht).length) ? 'Nichts Neues, passt so' : 'Nichts Neues';
      perle.setAttribute('aria-label', phase === 'hoert' ? 'Aufnahme beenden' : 'Sprechen'); perle.disabled = phase === 'denkt'; perle.className = 'perle gp cperle l-home ' + phase; perle.replaceChildren(ic(phase === 'hoert' ? 'square' : 'mic'));
      feld.classList.toggle('still', phase === 'denkt' || (phase === 'hoert' && A.sprachWeg() === 'speicher')); feld.readOnly = phase !== 'reden'; // die Perle bleibt dabei an ihrem Platz
      const so = [phase, hat, !!R].join(), neu = so !== fussWar; fussWar = so;
      if (phase === 'pruefen') { if (neu) { fuss.className = 'cfuss pr'; fuss.replaceChildren(h('button.pill.ic', { type: 'button', 'aria-label': 'Noch etwas sagen', title: 'Noch etwas sagen', 'data-fk': 'cnoch', onclick: () => { lage('reden'); start(); } }, ic('mic')), h('button.pill.go.voll', { type: 'button', 'data-fk': 'cpasst', onclick: eintragen }, 'Passt so')); } setze(unten, [fuss]); return; }
      if (neu) {
        links.replaceChildren(phase === 'hoert' ? h('button.lnk', { type: 'button', onclick: () => ohr && ohr.weg() }, 'Verwerfen') : R && phase === 'reden' ? h('button.lnk', { type: 'button', onclick: () => lage('pruefen') }, ic('chevron-left'), 'Zurück') : '');
        rechts.replaceChildren(phase === 'hoert' ? h('b.czeit', uhrT) : phase === 'reden' && hat ? h('button.pill.go', { type: 'button', 'data-fk': 'cordne', onclick: ordne }, 'Einordnen') : '');
        fuss.className = 'cfuss'; setze(fuss, [links, perle, rechts]);
      }
      nichtsK.textContent = nichts; nichtsK.classList.toggle('still', phase !== 'reden' || hat);
      setze(unten, [info, fuss, feld].concat(!R && was !== 'frei' ? [nichtsK] : []));
    };
    const mal = () => {
      if (zu) return; const fk = document.activeElement && fenster && fenster.el.contains(document.activeElement) ? document.activeElement.dataset.fk : '', y = kiste.scrollTop;
      if (!info.textContent && phase !== 'pruefen') info.textContent = phase === 'hoert' ? 'Ich höre zu. Zum Beenden antippen.' : phase === 'reden' ? (was === 'a' ? 'Was war, und was kommt morgen?' : was === 'm' ? 'Was steht heute an?' : 'Erzähl einfach drauflos.') : '';
      kiste.replaceChildren(...(phase === 'pruefen' ? vorschlaege() : (R ? vorschlaege() : (was === 'm' ? morgens() : was === 'a' ? abends() : [h('p.s.cleer', 'Zum Beispiel: „Bis Freitag die Folien für die Uni. Und zum Umzug: Kartons und Klebeband besorgen.“'), h('p.x.cwie', 'Neues wird ein To-do, ein Termin oder ein Gedanke. Was zu einem To-do von deiner Liste gehört, kommt dort in die Notiz.')]).concat(hinweise()))).flat().filter(Boolean)); kiste.classList.toggle('blass', phase === 'denkt'); fussStand(); kiste.scrollTop = y;
      const e = fk && fenster.el.querySelector('[data-fk="' + fk + '"]'); if (e && document.activeElement !== e) e.focus({ preventScroll: true });
    };
    const neuMal = () => { if (phase !== 'pruefen' || !kiste.contains(document.activeElement)) mal(); };
    // Frei Erzähltes, das niemand bestätigt hat, bleibt als Gedanke. Morgens und abends wartet der Entwurf bis zum Ende des Tages.
    const bleibt = (...l) => { const t = l.map((x) => String(x || '').trim()).filter(Boolean).join('\n'); if (!t) return; if (was === 'frei') A.merkGedanke(t); else A.hier.merk('checkinEntwurf', { t: t, am: A.heute(), w: was }); };
    const nochOhr = async (o) => {
      o.stopp(); const r = await o.ende; if (!r) { bleibt(gesagt, davor); return; } if (r.text) { bleibt(gesagt, davor, r.text); return; } bleibt(gesagt, davor); if (!r.blob || r.still) return;
      const k = await A.tonMerken(r.blob, { art: was }); if (was !== 'frei') return;
      try { bleibt(await A.tonSchreib(k, r.blob)); } catch (e) { A.sag(e.message === 'netz' ? 'Kein Internet. Deine Aufnahme wird ein Gedanke, sobald es wieder geht.' : 'Deine Aufnahme wartet unter „Einsprechen“'); }
    };
    let fenster = null; mal();
    fenster = A.blatt({ titel: 'Check-in', klasse: 'checkb', kopf: (weg) => [h('h2', { m: 'Guten Morgen', a: 'Guten Abend', frei: 'Erzähl mal' }[was]), h('span.sp'), was === 'frei' ? '' : h('button.pill.ic', { type: 'button', 'aria-label': 'Zeiten und Erinnerungen', title: 'Zeiten und Erinnerungen', onclick: () => A.erinnerBlatt() }, ic('bell')), h('button.pill.ic', { type: 'button', 'aria-label': 'Schließen', onclick: weg }, ic('x'))], inhalt: [kiste, unten],
      beimZu: () => { zu = true; da = null; A.beiMale.delete(neuMal); haltWach(false); if (passt) return; if (was === 'frei') A.hier.merk('checkinEntwurf', null); if (ohr) nochOhr(ohr); else if (was === 'frei') bleibt(gesagt, feld.value); } });
    da = (t, s) => { if (t && phase === 'pruefen') lage('reden'); if (t && phase !== 'reden') A.merkGedanke(t); else if (t) { feld.value = (feld.value.trim() + '\n' + t).trim(); entwurf(); mal(); } if (s && !ohr && /reden|pruefen/.test(phase)) { lage('reden'); start(); } }; A.beiMale.add(neuMal);
    const alt = A.hier.lies('checkinEntwurf'); if (text || (alt && alt.am === A.heute())) { feld.value = text || alt.t; fussStand(); }
    const ton = A.toene((x) => !x.todo && !x.dok)[0]; if (ton) A.tonLies(ton.k).then((b) => { if (b && !zu && phase === 'reden' && !R) { wartet = { blob: b, am: ton.am, k: ton.k }; mal(); } });
    if (sprich) start();
  };
})();
