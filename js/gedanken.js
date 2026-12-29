/* Alex OS: Gedanken. Ein Ort für alles, was schnell aus dem Kopf muss. Tippen oder einsprechen, einsortiert wird später.
   Ein Gedanke ist ein Zettel auf dem Whiteboard „Braindump“ und trägt zusätzlich seine Zeit: {id, a: 'z', t, p, f, x, y, am}.
   Weggelegte liegen im selben Dokument daneben, in „weg“. Gelöscht wird hier nichts. */
'use strict';
(() => {
  const TAG = 864e5, einfach = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss');
  const bretter = () => Object.keys(A.z.x).filter((k) => /^tafel_braindump\d*$/.test(k) && A.z.x[k] && Array.isArray(A.z.x[k].e)).sort();
  const finde = (id) => { for (const k of bretter()) { const e = A.z.x[k].e.find((x) => x.id === id); if (e) return { b: A.z.x[k], e: e }; } return null; };
  const zuP = (e) => (e.p && e.p !== 'home' && A.seite(e.p) ? e.p : ''), erste = (t) => String(t || '').trim().split('\n')[0], kurz = (t, n) => (t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, '') + ' …' : t);
  const wann = (am) => { const d = new Date(am), t = A.iso(d); return t === A.heute() ? A.uhr(d.getHours() * 60 + d.getMinutes()) : A.wann(t); };

  /* ---------- Merken und einsortieren ---------- */

  // Offen ist, was weder To-do geworden noch weggelegt ist. Das Neueste zuerst, alte Zettel ohne Zeit am Ende. p: '' heißt ohne Projekt.
  A.gedanken = (p) => { const F = p ? new Set(A.familie(p)) : null; return bretter().flatMap((k) => A.z.x[k].e).filter((e) => e.a === 'z' && String(e.t || '').trim() && !(e.td && A.z.todos[e.td]) && (p == null || (F ? F.has(zuP(e)) : !zuP(e)))).sort((a, b) => (b.am || 0) - (a.am || 0)); };
  // l: {t, p, am, id}. Ist das Whiteboard voll, geht es auf dem nächsten weiter. Ist kein eigener Schritt, damit es sich mit anderem verbinden lässt.
  A.denk = (z, l) => {
    l = l.map((x) => Object.assign({}, x, { am: x.am || Date.now() })).filter((x) => { const f = x.id && finde(x.id); if (f) f.e.t = x.t; return !f; });
    if (l.length) for (let n = 1; n < 40; n += 1) if (A.zettelRein(z, 'braindump' + (n > 1 ? n : ''), n > 1 ? 'Braindump ' + n : '', l, '', true)) return true;
    return !l.length;
  };
  A.merkGedanke = (text, o) => {
    const t = String(text || '').trim(), id = (o || {}).id || A.neu(); if (!t) return;
    A.tu('Gedanke gemerkt', (z) => A.denk(z, [Object.assign({}, o, { t: t, id: id })]), (o || {}).still ? null : { get sag() { const f = finde(id), p = f && zuP(f.e); return 'Gedanke gemerkt' + (p ? ', bei ' + A.pname(p) : ''); } });
  };
  // Die erste Zeile wird der Titel, der Rest die Notiz. Tag, Uhrzeit und #Projekt werden erkannt.
  A.todoAus = (text, p, am) => {
    const l = String(text).trim().split('\n'), o = A.liesVon(l[0].replace(/^\s*(?:[-*•]|\d+[.)])\s+/, ''), p && A.seite(p) ? p : 'home', am); let rest = l.slice(1).join('\n').trim();
    if (o.t.length > 90) { const m = /^(.{8,90}?)[.!?]\s+(\S.*)$/.exec(o.t); rest = (m ? m[2] : o.t) + (rest ? '\n' + rest : ''); o.t = m ? m[1] : kurz(o.t, 80); }
    if (rest) o.notiz = A.nDran('', rest); return o;
  };
  // w.was: todo (d: Tag, st: für heute), an (todo: an welches To-do), p (zu welchem Projekt, leer heißt zu keinem), weg (ins Archiv)
  A.gedankeTu = (z, id, w) => {
    const f = finde(id); if (!f) return; const e = f.e;
    if (w.was === 'todo') { const o = A.todoAus(e.t, zuP(e), e.am); if (!o.d && w.d) o.d = w.d; if (!o.d && w.st) o.st = true; e.td = A.neuesTodo(o); }
    else if (w.was === 'an') { const t = z.todos[w.todo]; if (t) { t.notiz = A.nDran(t.notiz, e.t); e.td = t.id; } }
    else if (w.was === 'p') { if (w.p) e.p = w.p; else delete e.p; e.f = A.farbe(w.p); }
    else if (w.was === 'weg') { f.b.e = f.b.e.filter((x) => x !== e); f.b.weg = (f.b.weg || []).concat([Object.assign(e, { ablage: A.heute() })]); }
  };
  const satz = (w) => (w.was === 'todo' ? 'Ist jetzt ein To-do' : w.was === 'an' ? 'Steht jetzt in „' + kurz((A.z.todos[w.todo] || {}).t || '', 40) + '“' : w.was === 'p' ? (w.p ? 'Liegt bei ' + A.pname(w.p) : 'Liegt bei keinem Projekt') : 'Liegt im Archiv');
  A.gedankenWeg = () => bretter().flatMap((k) => A.z.x[k].weg || []).sort((a, b) => String(b.ablage).localeCompare(a.ablage) || (b.am || 0) - (a.am || 0));
  A.gedankeZurueck = (id) => A.tu('Gedanke zurückgeholt', (z) => bretter().forEach((k) => { const b = z.x[k], e = (b.weg || []).find((x) => x.id === id); if (!e) return; b.weg = b.weg.filter((x) => x !== e); delete e.ablage; if (!b.e.some((x) => x.id === id)) b.e.push(e); }), { sag: 'Steht wieder bei deinen Gedanken' });

  // Das Menü „Wohin damit?“. o.morgen: welcher Tag morgen heißt, o.abends: heute steht nicht mehr zur Wahl, o.dazu: weitere Punkte
  A.gedankeMenue = (knopf, e, nimm, o) => {
    o = o || {}; const x = A.liesVon(erste(e.t), 'home', e.am), morgen = o.morgen || A.plus(A.heute(), 1), p = zuP(e);
    const projekte = () => A.menue(knopf, (p ? [{ icon: 'inbox', t: 'Ohne Projekt', tu: () => nimm({ was: 'p', p: '' }) }] : []).concat(A.tabs().filter((s) => s.id !== 'home').flatMap((s) => [s].concat(A.kinder(s.id).filter((k) => k.status === 'aktiv'))).filter((s) => s.id !== p).map((s) => ({ icon: s.icon, t: s.name, tu: () => nimm({ was: 'p', p: s.id }) }))));
    A.menue(knopf, (x.d ? [{ icon: 'circle-check', t: 'To-do, ' + (A.diff(x.d) >= 0 && A.diff(x.d) < 2 ? A.wann(x.d) : A.dat(x.d)), tu: () => nimm({ was: 'todo' }) }] : [o.abends ? null : { icon: 'star', t: 'To-do für heute', tu: () => nimm({ was: 'todo', st: true }) }, { icon: 'calendar', t: 'To-do für ' + (morgen === A.heute() ? 'heute' : 'morgen'), tu: () => nimm({ was: 'todo', d: morgen }) }, { icon: 'circle-check', t: 'To-do ohne Tag', tu: () => nimm({ was: 'todo' }) }])
      .concat([{ icon: 'notebook-pen', t: 'An ein To-do hängen …', tu: () => A.todoWahl({ text: e.t, p: p, nimm: (id) => nimm({ was: 'an', todo: id }) }) }, A.tabs().length > 1 ? { icon: 'folder', t: p ? 'Anderes Projekt …' : 'Zum Projekt …', tu: projekte } : null, { icon: 'archive', t: 'Ins Archiv', tu: () => nimm({ was: 'weg' }) }], o.dazu || []));
  };
  // Ein vorhandenes To-do aussuchen. Was zum Text passt, steht oben. o: {text, p, titel, nimm(id)}
  A.todoWahl = (o) => {
    const K = new Set(A.kern(o.text || '')), heute = new Set(A.fuerHeute().map((t) => t.id)), wert = (t) => A.kern(t.t).filter((w) => K.has(w)).length * 10 + (o.p && t.p === o.p ? 3 : 0) + (heute.has(t.id) ? 2 : 0) + (t.d ? 1 : 0);
    const L = A.offeneTodos().map((t) => [wert(t), t]).sort((a, b) => b[0] - a[0]).map((x) => x[1]), liste = h('div.twl'), nimm = (t) => { b.zu(); o.nimm(t.id); };
    const treffer = () => { const w = einfach(feld.value).split(/\s+/).filter(Boolean); return L.filter((t) => { const x = einfach(t.t + ' ' + A.pname(t.p)); return w.every((y) => x.includes(y)); }); };
    const feld = h('input', { type: 'text', inputmode: 'search', enterkeyhint: 'done', placeholder: 'To-do suchen', 'aria-label': 'To-do suchen', autocomplete: 'off', oninput: () => mal(), onkeydown: (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); const t = treffer()[0]; if (t && feld.value.trim()) nimm(t); } } });
    const zeile = (t) => h('button.zl.p-' + A.farbe(t.p), { type: 'button', onclick: () => nimm(t) }, h('i.dot'), h('span', h('b', t.t), h('small', A.dataliste([A.pname(t.p), t.d ? A.bisWann(t) : '']))));
    const mal = () => { const l = treffer(); liste.replaceChildren(...(l.length ? l.slice(0, 40).map(zeile) : [h('p.s', L.length ? 'Kein offenes To-do gefunden.' : 'Gerade ist kein To-do offen.')])); };
    mal(); const b = A.blatt({ titel: o.titel || 'An welches To-do?', klasse: 'klein.twahlb', inhalt: [L.length > 6 ? h('label.such', ic('search'), feld) : '', liste] });
  };

  /* ---------- Auf Home und auf der Projektseite ---------- */

  // Home zeigt die letzten zwei ohne Projekt, höchstens eine Woche lang. Einsortiert heißt: hier weg.
  A.gedankenHeim = () => {
    const l = A.gedanken('').filter((e) => e.am > Date.now() - 7 * TAG); if (!l.length) return '';
    return h('div.gdh', { role: 'group', 'aria-label': 'Gedanken' }, l.slice(0, 2).map((e, i) => h('button', { type: 'button', 'data-fk': 'gh' + i, onclick: () => A.gedankenAuf({ id: e.id }) }, ic('sticky-note'), h('span', erste(e.t)), h('small', i && l.length > 2 ? l.length - 2 + ' weitere' : wann(e.am)))));
  };
  A.gedankenZeile = (s) => {
    const l = s.id === 'home' || s.status !== 'aktiv' ? [] : A.gedanken(s.id).filter((e) => e.am); if (!l.length) return '';
    const heute = A.iso(new Date(l[0].am)) === A.heute();
    return h('div.band.hierw', ic('sticky-note'), h('button.tdt', { type: 'button', 'data-fk': 'gdz', onclick: () => A.gedankenAuf({ p: s.id }) }, h('b', kurz(erste(l[0].t), 120)), h('small', (l.length === 1 ? 'Gedanke von ' : l.length + ' Gedanken, der letzte von ') + (heute ? 'heute' : wann(l[0].am)))));
  };

  /* ---------- Alle Gedanken ---------- */

  A.gedankenAuf = (o) => {
    o = o || {}; let ganz = false, war = false; const kiste = h('div.gdl'), hier = o.p && A.seite(o.p) ? o.p : null;
    const nimm = (e, w) => A.tu('Gedanke einsortiert', (z) => A.gedankeTu(z, e.id, w), { sag: satz(w) });
    const zeile = (e) => h('article.gd.p-' + A.farbe(zuP(e)) + (o.id === e.id ? '.ziel' : ''), h('textarea', { rows: 1, value: e.t, 'aria-label': 'Gedanke', 'data-fk': 'gt' + e.id, oninput: (x) => A.leise('gd' + e.id, () => { const f = finde(e.id); if (f) f.e.t = x.target.value; }) }),
      h('div', h('small', zuP(e) ? h('i.dot') : '', A.dataliste([zuP(e) ? A.pname(zuP(e)) : '', e.am ? wann(e.am) : ''])), h('button.lnk', { type: 'button', 'aria-haspopup': 'menu', 'aria-label': 'Einsortieren: ' + kurz(erste(e.t), 60), 'data-fk': 'gw' + e.id, onclick: (x) => A.gedankeMenue(x.currentTarget, e, (w) => nimm(e, w)) }, 'Einsortieren', ic('chevron-down'))));
    const mal = () => {
      const a = document.activeElement, fk = kiste.contains(a) ? a.dataset.fk : ''; if (fk && a.tagName === 'TEXTAREA') return; // mitten im Schreiben bleibt alles stehen
      const L = A.gedanken(hier), neu = L.filter((e) => e.am), alt = L.filter((e) => !e.am), max = ganz ? 1e4 : 30; war = war || L.length > 0;
      kiste.replaceChildren(...[L.length ? '' : h('p.s', war ? 'Alles einsortiert.' : 'Noch nichts da. Tippen, Enter, fertig. Einsortieren kannst du später.'), ...neu.slice(0, max).map(zeile), alt.length && max > neu.length ? h('h3', neu.length ? 'Älter, vom Whiteboard' : 'Vom Whiteboard') : '', ...alt.slice(0, Math.max(0, max - neu.length)).map(zeile), L.length > max ? h('button.lnk', { type: 'button', onclick: () => { ganz = true; mal(); } }, 'Alle ' + L.length + ' zeigen') : ''].filter(Boolean));
      const e = fk && kiste.querySelector('[data-fk="' + fk + '"]'); if (e) e.focus({ preventScroll: true });
    };
    // Wer einen Gedanken leer tippt, will ihn nicht mehr
    const leere = () => bretter().some((k) => A.z.x[k].e.some((e) => e.am && !String(e.t || '').trim()));
    const b = A.blatt({ titel: hier ? 'Gedanken zu ' + A.pname(hier) : 'Gedanken', klasse: 'gdb' + (hier ? '.p-' + A.farbe(hier) : ''), inhalt: [A.neuZeile('Gedanke notieren', (v) => A.merkGedanke(v, { p: hier || '', still: true }), 'gdneu'), kiste],
      fuss: [h('button.lnk', { type: 'button', onclick: () => { b.zu(); A.tafel(); } }, ic('sticky-notes'), 'Als Whiteboard'), h('span.sp'), h('button.pill', { type: 'button', onclick: () => { b.zu(); A.checkinAuf('frei', '', true); } }, ic('mic'), 'Einsprechen')],
      beimZu: () => { A.beiMale.delete(mal); if (leere()) A.tu('Leerer Gedanke entfernt', (z) => bretter().forEach((k) => { z.x[k].e = z.x[k].e.filter((e) => !e.am || String(e.t || '').trim()); })); else A.male(); } });
    A.beiMale.add(mal); mal(); const z = kiste.querySelector('.ziel'); if (z) z.scrollIntoView({ block: 'nearest' }); o.id = '';
  };

  /* ---------- Nichts geht verloren ---------- */

  // Hat das Handy die App mitten im Schreiben beendet, liegt der Text noch auf dem Gerät. Beim nächsten Start wird er ein Gedanke.
  A.entwurfRetten = () => {
    const n = A.hier.lies('neuEntwurf'), c = A.hier.lies('checkinEntwurf'), alt = c && c.t && (c.am !== A.heute() || c.w === 'frei'), l = [n && n.t ? n : null, alt ? { t: c.t, am: c.z || A.tag(c.am).getTime() } : null].filter(Boolean);
    if (l.length) A.tu('Gedanke gemerkt', (z) => A.denk(z, l), { male: false }); if (n) A.hier.merk('neuEntwurf', null); if (alt) A.hier.merk('checkinEntwurf', null);
    A.db.lies('meta', 'aufnahme').then((x) => (x && x.blob ? A.tonMerken(x.blob, { am: x.am, art: 'a' }).then((k) => (k ? A.db.merk('aufnahme') : 0)) : 0)).catch(() => {}); // lag bis zum 29.12.2026 an einem festen Platz
  };
})();
