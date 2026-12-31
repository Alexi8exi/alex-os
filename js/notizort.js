/* Alex OS: Der Ort „Notizen“. Alles Geschriebene an einer Stelle, das Neueste oben: freie Notizen, Meetings, To-dos mit Notiz, Gedanken und Notizen auf Seiten.
   Dazu die Suche bis in die PDFs, was in allen Notizen offen ist, alle Beschlüsse, alle PDFs und alle Blätter von Hand.
   Eine freie Notiz liegt in x.meeting_<Nummer>: {art: 'n', id, k: '', t, ta: 1, wenn der Titel aus dem Text kommt, d: Tag des Anlegens, z: '', p, b: Blöcke, am: zuletzt geändert}.
   Was oben angeheftet ist, steht in x.angeheftet: {Dokument: seit wann}. */
'use strict';
(() => {
  const DOK = 'meeting_', SEITE = 60, kuerze = (t, n) => (t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, '') + ' …' : t), glatt = (t) => String(t || '').replace(/\s+/g, ' ').trim();
  const zeit = (ms) => { const d = new Date(ms); return A.uhr(d.getHours() * 60 + d.getMinutes()); }, ms = (d, z) => (A.tag(d) ? A.tag(d).setHours(0, 0, 0, 0) + (z ? A.min(z) * 6e4 : 0) : 0), blatt = (u) => A.z.x['bild_' + u];
  const text = (b) => glatt(b.z ? b.z.map((r) => r.map(A.nKlar).join(' ')).join(' ') : A.nKlar(A.nEcht(b).t)), hand = (b) => b.a === 'bi' && b.v !== 'pdf' && A.istHand(blatt(b.u));

  /* ---------- Freie Notizen ---------- */

  // Ohne eigenen Titel heißt eine Notiz nach ihrer ersten Zeile, dem PDF oder dem Blatt darin
  const ausText = (m) => {
    for (const b of A.nb(m.b)) {
      const t = text(b); if (b.a === 'bi') return b.v === 'pdf' ? A.dateiName(b).replace(/\.pdf$/i, '') : t || (hand(b) ? 'Von Hand' : 'Foto') + ', ' + A.dat(m.d);
      if (t) return kuerze((/^.{12,70}?[.!?](?=\s|$)/.exec(t) || [t])[0].replace(/[.:]$/, ''), 70);
    }
    return '';
  };
  A.notizTitel = (m) => (m.ta ? '' : glatt(m.t)) || ausText(m) || 'Notiz';
  // Beides läuft in einem Schritt. Wer nur das Projekt wechselt, hat nicht daran geschrieben.
  const setz = (id, o) => {
    const alt = A.z.x[DOK + id], m = Object.assign({ art: 'n', id: id, k: '', t: '', d: A.heute(), z: '', p: 'home', b: [], am: Date.now() }, alt, o); if ('t' in o) delete m.ta;
    if (m.ta || !m.t.trim()) { m.ta = 1; m.t = ausText(m) || 'Notiz'; } if (!alt || 't' in o || 'b' in o) m.am = Date.now(); A.z.x[DOK + id] = m; return m;
  };
  A.notizNeu = (id, o) => { setz(id || (id = A.neu()), o || {}); return id; };

  // vor: {t, p, b: Zeilen, los: 'sprich' oder 'stift', dateien}. Ohne Inhalt wird eine neue Notiz erst beim ersten Zeichen angelegt, und bleibt sie leer, verschwindet sie wieder.
  A.notizAuf = (id, vor) => {
    const neu = !id, nr = id || A.neu(), dok = 'x_' + DOK + nr, M = () => A.z.x[DOK + nr], v = vor || {}; if (!neu && (!M() || A.schonOffen(dok))) return null;
    let E = neu ? { t: v.t || '', p: A.seite(v.p) ? v.p : 'home', b: v.b || [] } : null; const schreib = (was, o) => A.leise(was + nr, () => { if (!E && !M()) return; setz(nr, Object.assign({}, E, o)); E = null; });
    if (neu && (E.t || E.b.length)) { A.tu('Notiz angelegt', () => setz(nr, E), { male: false }); E = null; }
    const ganzNach = (b, Z) => { const m = M(), l = (m.ta ? [] : [{ i: A.neu(), a: 'h3', t: m.t }]).concat(A.nb(m.b)); b.zu(); A.tu('Notiz verschoben', () => { if (A.nHin(Z, l, dok)) delete A.z.x[DOK + nr]; }, { sag: 'Steht jetzt in ' + A.zielName(Z) }); };
    const b = A.notizSeite({
      ohne: true, frei: true, wort: neu ? 'Neue Notiz' : '', erst: neu && !v.los && !v.dateien, dok: () => dok, auf: () => A.notizAuf(nr), name: () => A.notizTitel(M() || Object.assign({ d: A.heute() }, E)),
      da: () => { const m = M(); return m ? Object.assign({}, m, { t: m.ta ? '' : m.t, notiz: m.b, z: '', d: A.heute() }) : E ? { id: nr, t: E.t, p: E.p, notiz: E.b, z: '', d: A.heute() } : null; }, // „bis morgen“ meint morgen, nicht den Tag nach dem Anlegen
      stand: () => { const m = M(), d = m && A.iso(new Date(m.am)); return !m ? 'Neue Notiz' : A.dataliste(['Notiz', d === A.heute() ? zeit(m.am) : Math.abs(A.diff(d)) < 2 ? A.wann(d) : A.dat(d)]); },
      setz: (k, o) => { if (E) Object.assign(E, o); else A.tu('Notiz geändert', () => setz(nr, o)); }, titel: (t) => schreib('mk', { t: t }), notiz: (l) => schreib('mt', { b: l }),
      punkte: (b) => [M() && { icon: 'arrow-right', t: 'An einen Termin oder ein To-do …', tu: () => A.wohin({ titel: 'Wohin mit der Notiz?', text: A.notizTitel(M()) + ' ' + A.nSuche(M().b), p: M().p, ohne: [dok], nimm: (Z) => ganzNach(b, Z) }) }],
      weg: () => { if (M()) A.tu('Notiz entfernt', () => { A.wegwerfen('meeting', A.notizTitel(M()), M()); delete A.z.x[DOK + nr]; }, { sag: 'Notiz entfernt' }); },
      zu: () => { const m = M(); if (!m || !m.ta || !A.nLeer(m.b)) return; if (neu) { delete A.z.x[DOK + nr]; A.sichern(); } else A.tu('Leere Notiz entfernt', () => { delete A.z.x[DOK + nr]; }, { male: false }); }
    });
    if (b && v.los === 'sprich') b.leiste.los(); if (b && v.los === 'stift') b.ed.nz.stift(); if (b && v.dateien) b.ed.nz.dateien(v.dateien, null); return b;
  };

  /* ---------- Oben anheften ---------- */

  A.angeheftet = (dok) => !!(A.z.x.angeheftet || {})[dok];
  A.hefte = (dok) => { const an = A.angeheftet(dok); A.tu(an ? 'Nicht mehr angeheftet' : 'Angeheftet', (z) => { const o = Object.assign({}, z.x.angeheftet); if (an) delete o[dok]; else o[dok] = Date.now(); Object.keys(o).forEach((k) => { if (!A.herkunft(k)) delete o[k]; }); z.x.angeheftet = o; }, { sag: an ? 'Nicht mehr angeheftet' : 'Steht jetzt oben in „Notizen“' }); };
  A.pinPunkt = (dok) => ({ icon: 'pin', t: A.angeheftet(dok) ? 'Nicht mehr oben anheften' : 'Oben in „Notizen“ anheften', tu: () => A.hefte(dok) });

  /* ---------- Alles Geschriebene ---------- */

  // {art: frei, meeting, todo, gedanke, seite oder person, icon, dok, t, am: wann, tag: ohne Uhrzeit, kommt: steht noch bevor, p, b, offen: Zeilen, auf}
  A.notizen = () => {
    const l = [], da = new Set(), z = A.z, rein = (x) => { x.b = A.nb(x.b); x.offen = x.art === 'gedanke' || x.fertig ? [] : A.nOffen(x.b).filter((b) => x.art !== 'todo' || b.a === 'fr'); l.push(x); };
    A.freieNotizen().forEach((m) => rein({ art: 'frei', icon: 'notebook-pen', dok: 'x_' + DOK + m.id, t: A.notizTitel(m), am: m.am, p: m.p, b: m.b, auf: () => A.notizAuf(m.id) }));
    A.alleTermine().forEach((e) => { if (!e.d || A.nLeer(e.notiz)) return; const o = A.oertlich(e), dok = e.nk ? 'x_' + DOK + e.nk : 'd_' + (e.nt || e.id); if (da.has(dok)) return; da.add(dok); rein({ art: 'meeting', icon: 'calendar-days', dok: dok, t: e.t || 'Termin', am: ms(o.d, o.z), tag: !o.z, kommt: !A.begonnen(o), p: e.p, b: e.notiz, auf: () => A.terminFrage(e.id) }); });
    A.meetingListe().filter((m) => m.frei && !da.has(m.dok)).forEach((m) => rein({ art: 'meeting', icon: 'calendar-days', dok: m.dok, t: m.t || 'Meeting', am: ms(m.d, m.z), tag: !m.z, p: m.p, b: m.b, auf: m.auf }));
    Object.values(z.todos).forEach((t) => { if (!t.ablage && !A.nLeer(t.notiz)) rein({ art: 'todo', icon: t.ok ? 'circle-check' : 'circle', fertig: !!t.ok, dok: 't_' + t.id, t: t.t || 'Ohne Titel', am: t.na || (t.nr > 1e12 ? t.nr : 0), p: t.p, b: t.notiz, auf: () => A.todoFrage(t.id) }); });
    A.gedanken().forEach((e) => { if (!e.am) return; const [t, ...r] = String(e.t).trim().split('\n'); rein({ art: 'gedanke', icon: 'sticky-note', dok: 'g_' + e.id, t: glatt(t), am: e.am, p: e.p && A.seite(e.p) ? e.p : 'home', b: r.join('\n').trim(), auf: () => A.gedankenAuf({ id: e.id }) }); });
    Object.values(z.seiten).forEach((s) => { if (s.status !== 'archiv') s.w.forEach((w) => { if (w.typ === 'notiz' && !A.nLeer(A.notizVon(w))) rein({ art: 'seite', icon: s.icon || 'file-text', dok: 's_' + s.id + '/' + w.id, t: /^Notiz(?:en)?$/.test(A.wname(w)) ? ausText({ b: A.notizVon(w), d: A.heute() }) || 'Notiz' : A.wname(w), am: w.d.na || 0, p: s.id, b: A.notizVon(w), auf: () => A.notizGross(w, { s: s }) }); }); });
    Object.values(z.leute).forEach((x) => { if (x.gam && !A.nLeer(x.notiz)) rein(vonPerson(x)); });
    return l.sort((a, b) => b.am - a.am);
  };
  // Ein festgehaltenes Gespräch hat seine Zeit (gam) und steht zwischen den anderen Notizen. Die Notizen zu allen übrigen Personen findet nur die Suche.
  // Bei Firmen aus einer Liste steht dort bloß, was die Liste wusste, die fehlen hier.
  const vonPerson = (x) => ({ art: 'person', icon: x.gam ? 'handshake' : 'user', dok: 'l_' + x.id, t: x.n, am: x.gam || 0, p: x.ap || x.p, b: A.nb(x.notiz), offen: [], auf: () => A.personAuf(x.id) });
  const personen = () => A.menschen().filter((x) => !x.gam && !A.nLeer(x.notiz)).map(vonPerson);

  // Was in den Zeilen steht, ohne Überschriften und ohne das, was schon der Titel sagt
  const auszug = (x) => { const l = [], T = A.name2(x.t); let n = 0; for (const b of A.nb(x.b)) { if (/^(?:h[123]|tr|ta|co)$/.test(b.a) || (b.a === 'bi' && b.v !== 'pdf')) continue; const t = b.a === 'bi' ? A.dateiName(b).replace(/\.pdf$/i, '') : text(b); if (!t || A.name2(t) === T) continue; l.push(/[.!?:;,…]$/.test(t) ? t : t + ','); n += t.length; if (n > 150) break; } if (l.length) return l.join(' ').replace(/,$/, ''); const p = A.nb(x.b).map((b) => A.istPdf(b.u)).find(Boolean); return p ? 'PDF, ' + A.pdfGroesse(p) : ''; };
  // Mal ein Bild: die erste Seite des PDFs, das Blatt oder das Foto. Sonst sagt ein Zeichen, was es ist.
  const vorn = (x) => { const b = x.art === 'gedanke' ? null : A.nb(x.b).find((y) => y.a === 'bi' && (hand(y) || A.nBildAdresse(y.u))); return b ? h('span.ntzb' + (hand(b) ? '.hand' : ''), hand(b) ? A.handBild(blatt(b.u)) : h('img', { src: A.nBildAdresse(b.u), alt: '', decoding: 'async' })) : h('span.ntzi', ic(x.icon)); };
  const wann = (x, lang) => { if (!x.am) return ''; const d = A.iso(new Date(x.am)), n = A.diff(d); return n === 0 ? (x.tag ? 'heute' : zeit(x.am)) : n === 1 ? 'morgen' : n === -1 && !lang && !x.tag ? zeit(x.am) : n < 0 && !lang && d >= A.montag(A.heute()) ? A.WT[A.tag(d).getDay()] : A.dat(d, lang) + (Math.abs(n) > 300 ? d.slice(2, 4) : ''); };
  const gruppe = (x) => { if (x.kommt) return 'Kommt noch'; if (!x.am) return 'Ohne Datum'; const d = A.iso(new Date(x.am)), n = A.diff(d); return n >= 0 ? 'Heute' : n === -1 ? 'Gestern' : d >= A.montag(A.heute()) ? 'Diese Woche' : A.MO[+d.slice(5, 7) - 1] + (d.slice(0, 4) === A.heute().slice(0, 4) ? '' : ' ' + d.slice(0, 4)); };

  /* ---------- Suchen ---------- */

  const markiert = (t, S) => {
    if (!S || !t) return [t]; const Z = [...t], wo = [], an = new Set(), l = []; let g = '', s = '', m = false; Z.forEach((c, i) => { const e = A.einfach(c); for (let k = 0; k < e.length; k += 1) wo.push(i); g += e; });
    S.w.forEach((w) => { for (let i = g.indexOf(w.x); i >= 0; i = g.indexOf(w.x, i + w.x.length)) for (let k = i; k < i + w.x.length; k += 1) an.add(wo[k]); });
    const ab = () => { if (s) l.push(m ? h('mark', s) : s); s = ''; }; Z.forEach((c, i) => { if (an.has(i) !== m) { ab(); m = !m; } s += c; }); ab(); return l;
  };
  // Der Text einer Notiz wird je Aufbau der Seite nur einmal gelesen, sonst stockt das Tippen bei vielen Notizen
  const gelesen = new WeakMap(), lies = (x) => { let l = gelesen.get(x); if (!l) { const z = x.b.map(text); l = { z: z, s: z.join(' '), e: null }; gelesen.set(x, l); } return l; };
  // Die Zeile einer Notiz, in der die meisten Wörter stehen: {nr, t}
  const stelle = (x, S) => { const l = lies(x); let k = null; if (!l.e) l.e = l.z.map(A.einfach); l.e.forEach((g, i) => { const n = g ? S.w.filter((w) => g.includes(w.x)).length : 0; if (n && (!k || n > k.n)) k = { nr: i, t: l.z[i], n: n }; }); return k; };
  const finde = (L, S) => L.map((x) => { const oben = A.suchPasst(S, x.t), drin = oben || A.suchPasst(S, x.t, () => lies(x).s); return { x: x, r: oben ? 2 : drin ? 1 : A.suchPasst(S, x.t, () => lies(x).s + ' ' + A.pname(x.p)) ? 0 : -1 }; }).filter((y) => y.r >= 0).sort((a, b) => b.r - a.r || b.x.am - a.x.am).map((y) => Object.assign({}, y.x, { fund: S.w.length ? stelle(y.x, S) : null }));
  // Auf welchen Seiten eines PDFs alle Wörter stehen. Was schon der Name sagt, muss dort nicht noch einmal stehen. Steht alles irgendwo am Stück, zählen nur diese Seiten.
  const merk = new WeakMap(), seiten = (D) => { let l = merk.get(D); if (!l) { l = String(D.x || '').split('\f').map((t) => [t, A.einfach(t).replace(/\s+/g, ' ')]); merk.set(D, l); } return l; };
  A.pdfSuche = (S) => A.pdfDateien().map((d) => { const n = A.einfach(d.n), w = S.w.filter((x) => !n.includes(x.x)), s = seiten(blatt(d.id)), alle = s.flatMap((x, i) => ((w.length ? w : S.w).every((y) => x[1].includes(y.x)) ? [i + 1] : [])), ganz = S.w.length > 1 ? alle.filter((i) => s[i - 1][1].includes(S.q)) : [], l = ganz.length ? ganz : alle; return !w.length || l.length ? { d: d, name: !w.length, l: l, ganz: ganz.length > 0, t: l.length ? seiten(blatt(d.id))[l[0] - 1][0] : '' } : null; }).filter(Boolean).sort((a, b) => (b.name ? 1 : 0) - (a.name ? 1 : 0) || (b.ganz ? 1 : 0) - (a.ganz ? 1 : 0) || b.l.length - a.l.length);
  A.pdfFund = (f, S) => A.dataliste([f.l.length ? 'S. ' + (A.druckSeite(f.d.id, f.l[0]) || f.l[0]) + (f.l.length > 1 ? ' und ' + (f.l.length - 1) + ' weitere' : '') : A.pdfGroesse(f.d), f.l.length ? A.suchStelle(f.t, S) : '']);
  // Öffnet eine Notiz und zeigt darin auf eine Zeile. Liegt sie in einem zugeklappten Teil, auf dessen Überschrift.
  const hin = (x, nr) => {
    x.auf(); if (nr == null) return; const d = [...document.querySelectorAll('dialog[open]')].pop(), l = d ? [...d.querySelectorAll('.nedit > .nliste > .nb')] : []; let i = nr; while (i > 0 && l[i] && l[i].hidden) i -= 1; const z = l[i]; if (!z) return;
    requestAnimationFrame(() => { z.scrollIntoView({ block: 'center' }); z.classList.add('hell-auf'); setTimeout(() => z.classList.remove('hell-auf'), 2600); });
  };

  /* ---------- Die Seite ---------- */

  // A.u.nz: {q: Suche, f: Filter, p: Projekt, von: von welcher Seite aus, max: so viele Zeilen, hier: gerade abgehakt, bleibt bis zum Weggehen stehen}
  const LEER = (o) => Object.assign({ q: '', f: '', p: '', max: SEITE, hier: new Set() }, o || {}), SICHT = [['', 'Alle'], ['offen', 'Offen'], ['be', 'Beschlüsse'], ['meeting', 'Meetings'], ['gedanke', 'Gedanken'], ['pdf', 'PDFs'], ['hand', 'Von Hand']];
  A.notizenAuf = (o) => { A.u.nz = LEER(o); A.geh('notizen'); };
  A.notizortKopf = () => h('header.top', h('h1', 'Notizen'), h('span.sp'), h('button.pill.find', { type: 'button', 'aria-label': 'Suchen oder eintippen', title: 'Suchen oder eintippen (Strg K)', 'data-fk': 'find', onclick: () => A.zeileAuf() }, ic('search'), h('span', 'Suchen oder eintippen'), h('kbd', A.mac ? '⌘ K' : 'Strg K')), A.fokusKnopf());

  // Was gerade läuft oder gleich anfängt, steht ganz oben: ein Tipp, und du schreibst mit
  const laeuft = () => A.alleTermine().filter((e) => { const o = A.oertlich(e); return o.d === A.heute() && o.z && !A.zeitraum(e) && A.lebt(e.p) && A.begonnen(o) && !A.vorbei(o); }).slice(0, 2).map((e) => h('button.zl.ntzj.p-' + A.farbe(e.p), { type: 'button', 'data-fk': 'nzj' + e.id, onclick: () => A.terminFrage(e.id) }, h('span.ntzi', ic('calendar-days')), h('span', h('b', e.t), h('small', A.terminStand(A.oertlich(e)))), h('span.pill', ic('notebook-pen'), A.nLeer(e.notiz) ? 'Mitschreiben' : 'Weiterschreiben')));
  const schnell = (u) => { const neu = (o) => A.notizAuf(null, Object.assign({ p: u.p }, o)), kn = (icon, t, tu, fk, k) => h('button.pill' + (k || ''), { type: 'button', 'aria-label': t, title: k ? null : t, 'data-fk': fk, onclick: tu }, ic(icon), h('span', t)); return h('div.ntzn', kn('plus', 'Neue Notiz', () => neu(), 'nzneu', '.go'), kn('mic', 'Einsprechen', () => neu({ los: 'sprich' }), 'nzspr'), matchMedia('(any-pointer: coarse)').matches ? kn('signature', 'Von Hand', () => neu({ los: 'stift' }), 'nzhand') : '', kn('paperclip', 'PDF oder Foto', () => A.dateiWahl((l) => neu({ dateien: l })), 'nzdat')); };

  A.notizort = () => {
    const u = A.u.nz = A.u.nz || LEER(), kiste = h('div.ntzk'), chips = h('div.chips.ntzc', { role: 'group', 'aria-label': 'Filter' }), F = u.p ? new Set(u.p === 'home' ? ['home'] : A.familie(u.p)) : null, alle = A.notizen(), L = F ? alle.filter((x) => F.has(A.seite(x.p) ? x.p : 'home')) : alle;
    const leeren = h('button.ik', { type: 'button', 'aria-label': 'Suche leeren', onclick: () => { feld.value = u.q = ''; mal(); feld.focus(); } }, ic('x')), feld = h('input', { type: 'text', inputmode: 'search', enterkeyhint: 'search', value: u.q, placeholder: 'Notizen durchsuchen, auch PDFs', 'aria-label': 'Notizen durchsuchen', autocomplete: 'off', 'data-fk': 'nzsuche', oninput: () => { u.q = feld.value; u.max = SEITE; mal(); }, onkeydown: (e) => { const k = e.key, z = kiste.querySelector('button'); if (e.isComposing) return; if (k === 'Escape' && feld.value) { e.preventDefault(); e.stopPropagation(); feld.value = u.q = ''; mal(); } else if (k === 'ArrowDown' && z) { e.preventDefault(); z.focus(); } else if (k === 'Enter') { e.preventDefault(); if (matchMedia('(pointer:coarse)').matches) feld.blur(); else if (u.q.trim() && z) z.click(); } } });

    const zeile = (x, S) => {
      const n = x.offen.length, f = S && x.fund, klein = f ? A.suchStelle(f.t, S) : auszug(x), hier = S && A.name2(f ? f.t : '') === A.name2(x.t);
      return h('button.zl.ntz.p-' + A.farbe(x.p) + (x.fertig ? '.fertig' : '') + (f ? '.fund' : ''), { type: 'button', 'data-fk': 'nz' + x.dok, onclick: () => hin(x, f && !hier ? f.nr : null), oncontextmenu: (e) => { if (/^[gl]_/.test(x.dok)) return; e.preventDefault(); A.menue(e.currentTarget, [A.pinPunkt(x.dok)]); } }, vorn(x),
        h('span.ntzt', h('b', markiert(x.t, S)), h('small', x.p !== 'home' && x.p !== u.p && A.seite(x.p) ? h('span.ntzp', h('i.dot'), A.pname(x.p)) : '', h('span', markiert(hier ? auszug(x) : klein, S)))), h('span.ntzr', n ? h('small.ntzo', n + ' offen') : '', h('time', wann(x, !!S))));
    };
    const kopf = (x) => h('button.ntzg.p-' + A.farbe(x.p), { type: 'button', 'data-fk': 'nzg' + x.dok, onclick: () => x.auf() }, h('i.dot'), h('b', x.t), h('small', x.am ? wann(x, true) : ''));
    const hake = (x, y) => { u.hier.add(x.dok + '/' + (y.b.i || y.nr)); A.tu(y.ok ? 'Wieder offen' : 'Erledigt', () => { const s = A.stelle({ dok: x.dok }); if (s) s.setz(A.nb(s.b).map((b, k) => ((y.b.i ? b.i === y.b.i : k === y.nr) ? Object.assign({}, b, { ok: y.ok ? 0 : 1 }) : b))); }); };
    // Eine offene Frage, eine Checkbox oder ein Beschluss, darüber steht die Notiz
    const punkt = (x, y, S) => h('div.offr' + (y.ok ? '.ok' : ''), y.b.a === 'be' ? h('span.offf', ic('scale')) : y.b.a === 'fr' ? h('button.offf', { type: 'button', 'aria-label': (y.ok ? 'Wieder offen: ' : 'Beantwortet: ') + y.t, 'aria-pressed': String(y.ok), 'data-fk': 'nzf' + x.dok + y.nr, onclick: () => hake(x, y) }, ic(y.ok ? 'circle-check' : 'circle-question-mark')) : h('input', { type: 'checkbox', checked: y.ok, 'aria-label': 'Erledigt: ' + y.t, 'data-fk': 'nzf' + x.dok + y.nr, onchange: () => hake(x, y) }), h('button.offt', { type: 'button', title: 'In der Notiz zeigen', 'data-fk': 'nzt' + x.dok + y.nr, onclick: () => hin(x, y.nr) }, markiert(y.t, S)));
    const punkte = (x, be, S) => { const O = new Set(x.offen); return A.nb(x.b).map((b, nr) => ({ b: b, nr: nr, t: text(b), ok: !be && (!!b.ok || !O.has(b)) })).filter((y) => y.t && (be ? y.b.a === 'be' : /^(?:fr|ck)$/.test(y.b.a) && (O.has(y.b) || u.hier.has(x.dok + '/' + (y.b.i || y.nr)))) && (!S || A.suchPasst(S, y.t, () => x.t + ' ' + A.pname(x.p)))); };

    const sichten = {
      liste: (S) => {
        const l = u.f ? L.filter((x) => x.art === u.f) : L; if (S) return gesucht(l, S);
        const oben = l.filter((x) => A.angeheftet(x.dok)), G = new Map(oben.length ? [['Angeheftet', oben]] : []), kommt = l.filter((x) => x.kommt && !oben.includes(x)).reverse(); if (kommt.length) G.set('Kommt noch', kommt);
        l.forEach((x) => { if (x.kommt || oben.includes(x)) return; const g = gruppe(x); if (!G.has(g)) G.set(g, []); G.get(g).push(x); });
        const aus = []; let n = 0; for (const [g, m] of G) { if (n >= u.max) break; const k = m.slice(0, u.max - n); n += k.length; aus.push(h('section', h('h2', g), k.map((x) => zeile(x)))); } return aus.concat(l.length > n ? [mehr()] : []);
      },
      offen: (S) => { const l = L.map((x) => [x, punkte(x, false, S)]).filter((y) => y[1].length); return l.slice(0, u.max).map(([x, m]) => h('section.ntzq', kopf(x), m.map((y) => punkt(x, y, S)))).concat(l.length > u.max ? [mehr()] : []); },
      be: (S) => { const l = L.map((x) => [x, punkte(x, true, S)]).filter((y) => y[1].length); return l.length ? [h('div.ntzu', h('button.lnk', { type: 'button', 'data-fk': 'nzkop', onclick: () => A.kopiere(l.map(([x, m]) => x.t + (x.am ? ', ' + A.datJ(A.iso(new Date(x.am))) : '') + '\n' + m.map((y) => '- ' + y.t).join('\n')).join('\n\n'), l.length === 1 && l[0][1].length === 1 ? 'Beschluss' : 'Beschlüsse') }, ic('copy'), 'Als Text kopieren'))].concat(l.slice(0, u.max).map(([x, m]) => h('section.ntzq', kopf(x), m.map((y) => punkt(x, y, S)))), l.length > u.max ? [mehr()] : []) : []; },
      pdf: (S) => { const P = S ? A.pdfSuche(S).filter((f) => pdfs.some((d) => d.id === f.d.id)) : pdfs.map((d) => ({ d: d, l: [] })), stand = h('p.ntzu', h('span', A.pdfPlatz().satz + ' belegt')); fehlt(stand); return P.length ? [stand, h('section', P.map((f) => pdfZeile(f, S)))] : []; },
      hand: (S) => { const l = blaetter.filter((y) => !S || A.suchPasst(S, y.x.t, () => y.t + ' ' + A.pname(y.x.p))); return l.length ? [h('div.ntzh', l.slice(0, u.max).map((y) => h('button.ntzhb.p-' + A.farbe(y.x.p), { type: 'button', 'data-fk': 'nzh' + y.b.u, onclick: () => hin(y.x, y.nr) }, h('span', A.handBild(blatt(y.b.u))), h('b', markiert(y.t || y.x.t, S)), h('small', A.dataliste([y.x.p !== 'home' && A.seite(y.x.p) ? A.pname(y.x.p) : '', /^Von Hand, /.test(y.t || y.x.t) ? '' : wann(y.x, true)])))))].concat(l.length > u.max ? [mehr()] : []) : []; }
    };
    const mehr = () => h('button.lnk.ntzm', { type: 'button', 'data-fk': 'nzmehr', onclick: () => { u.max += 100; mal(); } }, 'Weitere zeigen');
    const gesucht = (l, S, ueberall) => {
      const T = finde(u.f && !ueberall ? l : l.concat(F && !ueberall ? [] : personen()), S), P = u.f && !ueberall ? [] : A.pdfSuche(S).filter((f) => ueberall || !F || pdfs.some((d) => d.id === f.d.id));
      return [T.length ? h('section', P.length ? h('h2', 'Notizen') : '', T.slice(0, u.max).map((x) => zeile(x, S)), T.length > u.max ? mehr() : '') : '', P.length ? h('section', h('h2', 'In PDFs'), P.slice(0, 12).map((f) => pdfZeile(f, S))) : ''].filter(Boolean);
    };

    /* PDFs: lesen, umbenennen, woanders anhängen, löschen */
    let orte = null; const wo = (id) => { if (!orte) { orte = new Map(); const rein = (k, x) => { if (!orte.has(k)) orte.set(k, new Set()); orte.get(k).add(x); }; alle.concat(personen()).forEach((x) => { if (x.art !== 'gedanke') x.b.forEach((b) => { if (b.u) rein(b.u, x); if (typeof b.t !== 'string') A.nStuecke(b.t).forEach((s) => { const m = /^pdf:([^/]+)\//.exec(s[2] || ''); if (m) rein(m[1], x); }); }); }); const lit = A.thesis.seite(); A.quellen().forEach((q) => { if (q.datei) rein(q.datei, { art: 'quelle', id: q.id, t: A.quelleKurz(q), p: lit ? lit.id : 'home', b: [], auf: () => A.quelleAuf(q.id) }); }); A.mappen(true).forEach((m) => m.l.forEach((e, i) => { if (e.f) rein(e.f, { art: 'mappe', id: e.id, t: e.t, p: m.s.id, b: [], auf: () => A.zeigeZeile(m.s.id, m.w.id, i) }); })); } return [...(orte.get(id) || [])]; }, pdfs = A.pdfDateien().filter((d) => !F || wo(d.id).some((x) => F.has(A.seite(x.p) ? x.p : 'home')));
    const pdfZeile = (f, S) => {
      const d = f.d, W = wo(d.id), D = blatt(d.id), bild = A.nBildAdresse(d.id), auf = () => A.dateiAuf(d.id, S && f.l.length ? { seite: f.l[0], wort: u.q } : {});
      return h('div.zl.ntz.ntzd' + (S && f.l.length ? '.fund' : ''), h('button.ntzd1', { type: 'button', 'data-fk': 'nzd' + d.id, onclick: auf }, bild ? h('span.ntzb', h('img', { src: bild, alt: '' })) : h('span.ntzi', ic('file-text')), h('span.ntzt', h('b', markiert(d.n, S)), h('small', h('span', S ? markiert(A.pdfFund(f, S), f.l.length ? S : null) : A.dataliste([A.pdfGroesse(D), W.length ? ({ quelle: 'bei der Quelle „', mappe: 'in der Mappe als „' }[W[0].art] || 'in „') + W[0].t + '“' + (W.length > 1 ? ' und ' + (W.length - 1) + (W.length === 2 ? ' weiterer' : ' weiteren') : '') : 'in keiner Notiz']))))), h('button.ik', { type: 'button', 'aria-label': 'Mehr zu ' + d.n, title: 'Mehr', 'aria-haspopup': 'menu', 'data-fk': 'nzdm' + d.id, onclick: (e) => A.menue(e.currentTarget, pdfPunkte(d, W)) }, ic('ellipsis')));
    };
    const pdfPunkte = (d, W) => W.slice(0, 3).map((x) => (x.art === 'quelle' ? { icon: 'library', t: 'Quelle „' + kuerze(x.t, 28) + '“', tu: x.auf } : x.art === 'mappe' ? { icon: 'id-card', t: 'Mappe „' + kuerze(x.t, 28) + '“', tu: x.auf } : { icon: 'notebook-pen', t: 'Notiz „' + kuerze(x.t, 28) + '“', tu: () => hin(x, Math.max(0, A.nb(x.b).findIndex((b) => b.u === d.id))) })).concat(!W.some((x) => x.art === 'quelle') && A.thesisMit('literatur') ? [{ icon: 'library', t: 'In die Literatur', tu: () => A.quellenAus([d]) }] : [], [
      { icon: 'paperclip', t: 'An eine Notiz hängen …', tu: () => A.wohin({ neu: true, titel: 'An welche Notiz?', text: d.n, p: u.p, nimm: (Z) => A.tu('PDF angehängt', () => A.nHin(Z, [{ i: A.neu(), a: 'bi', v: 'pdf', u: d.id, t: d.n }]), { sag: 'Hängt jetzt an ' + A.zielName(Z) }) }) },
      { icon: 'pencil', t: 'Umbenennen', tu: () => A.dateiUm(d.id) }, { icon: 'download', t: 'Speichern', tu: async () => { const b = await A.pdfHol(d.id); if (b) A.ladeRunter(d.n, b, 'application/pdf'); else A.sag('Der Inhalt ist noch nicht auf diesem Gerät.'); } }, '-',
      { icon: 'trash-2', t: 'Löschen …', rot: true, tu: () => A.frage({ titel: 'PDF löschen?', text: '„' + d.n + '“ verschwindet auf allen Geräten' + (W.length ? ' und aus ' + (W.length > 1 ? W.length + (W.some((x) => x.art === 'quelle' || x.art === 'mappe') ? ' Stellen' : ' Notizen') : ({ quelle: 'der Quelle „', mappe: 'der Mappe, dort „' }[W[0].art] || 'der Notiz „') + W[0].t + '“') : '') + '. Das lässt sich nicht rückgängig machen. Zitate daraus bleiben stehen.', okT: 'Löschen', ok: async () => { W.forEach((x) => { if (x.art === 'quelle') { A.thesis.quelleStill(x.id, (q) => { delete q.datei; delete q.versatz; }); return; } if (x.art === 'mappe') { A.mappeZu(d.id).forEach((m) => { delete m.e.f; m.e.s = 'fehlt'; }); return; } const s = A.stelle({ dok: x.dok }); if (s && A.nb(s.b).some((b) => b.u === d.id)) s.setz(A.nb(s.b).filter((b) => b.u !== d.id)); }); await A.pdfWeg(d.id); A.male(); A.sag('Gelöscht. ' + A.pdfPlatz().satz + ' belegt'); } }) }]);
    // Nach dem Einspielen einer Sicherung fehlt der Inhalt der PDFs. Dieselben Dateien noch einmal ausgewählt, und er ist wieder da.
    const fehlt = async (el) => { const n = await A.pdfFehlt(); if (!n || !el.isConnected) return; el.append(' · ' + (n === 1 ? 'Eines ist' : n + ' sind') + ' nicht auf diesem Gerät. ', h('button.lnk', { type: 'button', onclick: () => A.dateiWahl(async (l) => { const m = await A.pdfWiederAlle(l); A.sag(m ? (m === 1 ? 'Ein PDF ist' : m + ' PDFs sind') + ' wieder da' : 'Keine dieser Dateien passt.'); A.male(); }) }, 'Dateien wählen')); };

    const blaetter = L.filter((x) => x.art !== 'gedanke').flatMap((x) => A.nb(x.b).map((b, nr) => ({ x: x, b: b, nr: nr, t: text(b) })).filter((y) => hand(y.b)));
    const mal = () => {
      const S = u.q.trim() ? A.suchwort(u.q) : null, offen = L.reduce((n, x) => n + x.offen.length, 0), da = { '': true, offen: offen || u.hier.size, be: L.some((x) => x.art !== 'gedanke' && A.nb(x.b).some((b) => b.a === 'be' && text(b))), meeting: L.some((x) => x.art === 'meeting'), gedanke: L.some((x) => x.art === 'gedanke'), pdf: pdfs.length, hand: blaetter.length };
      if (!da[u.f]) u.f = ''; leeren.hidden = !u.q; const W = SICHT.filter((x) => da[x[0]]), P = projekte();
      chips.replaceChildren(...(W.length > 1 ? W.map((x) => h('button.chip' + (u.f === x[0] ? '.an' : '.offen'), { type: 'button', 'aria-pressed': String(u.f === x[0]), 'data-fk': 'nzc' + x[0], onclick: () => { u.f = x[0]; u.max = SEITE; mal(); } }, x[1], x[0] === 'offen' && offen ? h('span', String(offen)) : '')) : []), P.length > 1 || u.p ? h('button.chip.ntzpr.p-' + A.farbe(u.p || 'home') + (u.p ? '.an' : '.offen'), { type: 'button', 'aria-haspopup': 'menu', 'data-fk': 'nzp', onclick: (e) => A.menue(e.currentTarget, (u.p ? [{ icon: 'x', t: 'Alle Projekte', tu: () => nurP('') }] : []).concat(P.filter((p) => p !== u.p).map((p) => ({ icon: p === 'home' ? 'inbox' : A.seite(p).icon, t: p === 'home' ? 'Ohne Projekt' : A.pname(p), tu: () => nurP(p) })))) }, u.p ? h('i.dot') : '', u.p === 'home' ? 'Ohne Projekt' : u.p ? A.pname(u.p) : 'Projekt', ic('chevron-down')) : '');
      requestAnimationFrame(() => { const e = chips.querySelector('.an'); if (e && chips.scrollWidth > chips.clientWidth) chips.scrollLeft = Math.max(0, e.offsetLeft - chips.offsetLeft - 60); });
      const fk = document.activeElement && kiste.contains(document.activeElement) ? document.activeElement.dataset.fk : ''; let l = (sichten[u.f] || sichten.liste)(S);
      // Die Suche findet hier nichts, aber anderswo: Dann steht das gleich darunter, ohne den Filter erst abzuwählen
      if (S && !l.length && (u.f || u.p)) { const g = gesucht(alle, S, true); if (g.length) l = [h('p.ntzu', 'Nichts in „' + A.dataliste([u.f ? SICHT.find((x) => x[0] === u.f)[1] : '', u.p === 'home' ? 'Ohne Projekt' : u.p ? A.pname(u.p) : '']) + '“. In allen Notizen:')].concat(g); }
      kiste.replaceChildren(...(l.length ? l : [h('p.s.ntzl', S ? 'Nichts gefunden.' : alle.length ? 'Hier steht noch nichts.' : 'Noch nichts geschrieben. Tipp auf „Neue Notiz“ oder sprich etwas ein. Was du an Terminen und To-dos notierst, steht auch hier.')]), S ? h('button.lnk.ntzm', { type: 'button', 'data-fk': 'nzall', onclick: () => A.zeileAuf(u.q) }, ic('search'), 'Überall suchen') : '');
      if (fk) { const e = [...kiste.querySelectorAll('[data-fk]')].find((x) => x.dataset.fk === fk); if (e) e.focus({ preventScroll: true }); }
    };
    const projekte = () => { const da = new Set(alle.map((x) => (A.seite(x.p) ? x.p : 'home'))), oben = A.seitenWahl().map((x) => x[0]).filter((p) => (p === 'home' ? da.has('home') : A.familie(p).some((q) => da.has(q)))); return oben.concat([...da].filter((p) => !oben.includes(p) && !oben.some((q) => q !== 'home' && A.familie(q).includes(p)))); }, nurP = (p) => { u.p = p; u.max = SEITE; A.male(); };
    mal(); const el = h('div.ntzs', laeuft(), h('div.ntza', schnell(u), h('label.such', ic('search'), feld, leeren)), chips, kiste); A.faengtDatei(el, (l) => A.notizAuf(null, { p: u.p, dateien: l })); return el;
  };

  /* ---------- Eine leise Zeile auf der Projektseite ---------- */

  // Drei Wochen lang steht dort die neueste Meeting-Notiz oder freie Notiz, danach helfen Suche und Filter
  A.notizZeile = (s) => {
    if (s.id === 'home') return ''; const F = new Set(A.familie(s.id)), l = A.notizen().filter((x) => /^(?:frei|meeting)$/.test(x.art) && !x.kommt && F.has(x.p)), n = l[0]; if (!n || Date.now() - n.am > 22 * 864e5) return '';
    const d = A.iso(new Date(n.am)); return A.leiseZeile('notebook-pen', l.length === 1 ? 'Notiz' : l.length + ' Notizen', n.t + ', ' + (Math.abs(A.diff(d)) < 2 ? A.wann(d) : A.dat(d).replace(/\.$/, '')), 'mtz', () => (l.length === 1 ? n.auf() : A.notizenAuf({ p: s.id, von: s.id })));
  };
})();
