/* Alex OS: Dialoge, Menüs, Eingabefelder und Zeilen. */
'use strict';

/* ---------- Kurze Meldung unten ---------- */
let sagT = 0, meldung = null;
// Ein offener Dialog sperrt alles ausserhalb, deshalb wandert die Meldung in den obersten Dialog und wieder zurück
A.meldungHin = () => {
  if (!meldung) meldung = document.getElementById('meldung');
  const l = document.querySelectorAll('dialog:modal'), ziel = l.length ? l[l.length - 1] : document.getElementById('innen');
  if (meldung.parentNode === ziel) return;
  ziel.append(meldung);
  if (meldung.classList.contains('da') && meldung.showPopover) { try { meldung.showPopover(); } catch (e) { /* dann ohne */ } }
};
A.sag = (text, knopf) => {
  A.meldungHin();
  const k = meldung;
  clearTimeout(sagT);
  k.replaceChildren(h('span', text), knopf ? h('button.lnk', { type: 'button', onclick: () => { k.classList.remove('da'); knopf.tu(); } }, knopf.knopf) : '');
  if (k.showPopover) { try { k.hidePopover(); } catch (e) { /* war nicht offen */ } try { k.showPopover(); } catch (e) { /* dann ohne */ } }
  k.classList.add('da');
  sagT = setTimeout(() => k.classList.remove('da'), knopf ? knopf.ms || 7000 : 3000);
};
A.sagAus = () => { if (meldung) meldung.classList.remove('da'); };
// Ein Angebot danach. Es wartet, bis die Meldung mit „Rückgängig“ wieder weg ist.
A.sagDann = (ms, text, knopf) => { setTimeout(() => { if (meldung && meldung.classList.contains('da') && meldung.querySelector('button')) A.sagDann(700, text, knopf); else A.sag(text, knopf); }, ms); };
// Jeder Dialog geht über diesen Weg auf
A.zeige = (d) => { d.showModal(); A.meldungHin(); };
document.addEventListener('close', () => A.meldungHin(), true);

/* ---------- Dialog ---------- */
A.blatt = (o) => {
  const d = h('dialog.blatt.glas' + (o.klasse ? '.' + o.klasse : ''), { 'aria-label': o.titel });
  const zu = () => { if (d.open) d.close(); };
  d.append(h('header', o.kopf ? o.kopf(zu) : [h('h2', o.titel), h('button.pill.ic.sp-l', { type: 'button', 'aria-label': 'Schließen', onclick: zu }, ic('x'))]), h('div.blatt-in', o.inhalt), o.fuss ? h('footer', o.fuss) : '');
  d.addEventListener('close', () => { d.remove(); if (o.beimZu) o.beimZu(); });
  d.addEventListener('pointerdown', (e) => { if (e.target === d) { const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) zu(); } });
  A.wurzel().append(d);
  A.zeige(d);
  const erst = d.querySelector('[data-erst]') || (matchMedia('(pointer:fine)').matches ? d.querySelector('.blatt-in input:not([type=checkbox]),.blatt-in textarea') : null);
  if (erst) { erst.focus(); if (erst.type === 'text' && erst.scrollWidth > erst.clientWidth) { erst.setSelectionRange(0, 0); erst.scrollLeft = 0; } } // passt der Text nicht ins Feld, sieht man den Anfang
  return { el: d, zu: zu };
};
A.wurzel = () => document.getElementById('os');

/* ---------- Menü an einem Knopf ---------- */
A.menue = (knopf, punkte) => {
  const alt = document.querySelector('.menue'); if (alt) { alt.remove(); if (alt.von === knopf) return; }
  const m = h('div.menue.glas', { role: 'menu' });
  m.von = knopf;
  const zu = (fokus) => { m.remove(); document.removeEventListener('pointerdown', weg, true); document.removeEventListener('keydown', taste, true); knopf.setAttribute('aria-expanded', 'false'); if (fokus) knopf.focus(); };
  const weg = (e) => { if (!m.contains(e.target) && !knopf.contains(e.target)) zu(); };
  const taste = (e) => {
    const l = [...m.querySelectorAll('button')], i = l.indexOf(document.activeElement);
    if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); zu(true); }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); l[(i + (e.key === 'ArrowDown' ? 1 : -1) + l.length) % l.length].focus(); }
  };
  punkte.filter(Boolean).forEach((p) => m.append(p === '-' ? h('hr') : h('button' + (p.rot ? '.rot' : ''), { role: p.an == null ? 'menuitem' : 'menuitemradio', 'aria-checked': p.an == null ? null : String(p.an), type: 'button', onclick: () => { zu(); p.tu(); } }, p.el || ic(p.icon), h('span', p.t), p.k ? h('kbd', p.k) : '')));
  (knopf.closest('dialog[open]') || A.wurzel()).append(m); // über einem offenen Dialog liegt nur, was in ihm steht
  const r = knopf.getBoundingClientRect(), b = m.getBoundingClientRect(), ms = meldung && meldung.classList.contains('da') ? meldung.getBoundingClientRect() : null, unten = ms && ms.top > r.bottom ? ms.top : innerHeight; // die Meldung mit „Rückgängig“ bleibt frei
  m.style.left = Math.max(8, Math.min(innerWidth - b.width - 8, r.right - b.width)) + 'px';
  m.style.top = (r.bottom + b.height + 12 <= unten ? r.bottom + 8 : r.top - b.height - 8 >= 8 ? r.top - b.height - 8 : Math.max(8, unten - b.height - 8)) + 'px';
  knopf.setAttribute('aria-expanded', 'true');
  document.addEventListener('pointerdown', weg, true); document.addEventListener('keydown', taste, true);
  m.querySelector('button').focus({ preventScroll: true });
};

/* ---------- Eingabefelder ---------- */
// f: {k: Schlüssel, l: Beschriftung, t: Art, …}, setze(neuerWert, amEnde)
A.feld = (f, wert, setze) => {
  const id = 'f' + A.neu();
  const huelle = (inhalt, breit) => h('div.feld' + (breit ? '.breit' : ''), f.l ? h('label', { for: id }, f.l) : '', inhalt, f.i ? h('p.x', f.i) : '');
  const ein = (typ, mehr) => h('input.ein', Object.assign({ id: id, 'data-fk': 'f-' + f.k, type: typ, value: wert == null ? '' : wert, placeholder: f.p || '', autocomplete: 'off', 'data-erst': f.erst || null, oninput: (e) => setze(e.target.value, false), onchange: (e) => setze(e.target.value, true) }, mehr || {}));
  switch (f.t) {
    case 'lang': return huelle(h('textarea.ein.lang', { id: id, 'data-fk': 'f-' + f.k, rows: f.z || 3, value: wert || '', placeholder: f.p || '', oninput: (e) => setze(e.target.value, false), onchange: (e) => setze(e.target.value, true) }), true);
    case 'zahl': return huelle(ein('text', { inputmode: 'decimal', value: wert == null || wert === '' ? '' : String(wert).replace('.', ','), oninput: (e) => setze(e.target.value.trim() === '' ? '' : A.zahl(e.target.value), false), onchange: (e) => setze(e.target.value.trim() === '' ? '' : A.zahl(e.target.value), true) }));
    case 'datum': return huelle(ein('date'));
    case 'zeit': return huelle(ein('time'));
    case 'schalter': return h('div.feld.schalter', h('label', { for: id }, f.l, f.i ? h('span.x', f.i) : ''), h('input.kipp', { id: id, 'data-fk': 'f-' + f.k, type: 'checkbox', role: 'switch', checked: !!wert, onchange: (e) => setze(e.target.checked, true) }));
    case 'seite': case 'wahl': {
      let l = f.t === 'seite' ? A.seitenWahl(f.auch) : typeof f.w === 'function' ? f.w() : f.w;
      l = l.map((x) => (Array.isArray(x) ? x : [x, x]));
      const s = h('select.ein', { id: id, 'data-fk': 'f-' + f.k, onchange: (e) => setze(l[e.target.selectedIndex][0], true) }, l.map((x) => h('option', { selected: String(x[0]) === String(wert == null ? '' : wert) }, x[1])));
      return huelle(s);
    }
    case 'seg': {
      const s = h('div.seg', { role: 'group', 'aria-label': f.l || '' });
      f.w.forEach((x) => { const o = Array.isArray(x) ? x : [x, x]; s.append(h('button', { type: 'button', 'aria-pressed': String(o[0] === (wert == null ? f.w[0][0] : wert)), onclick: (e) => { s.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget))); setze(o[0], true); } }, o[1])); });
      return h('div.feld.breit', f.l ? h('label', f.l) : '', s, f.i ? h('p.x', f.i) : '');
    }
    case 'farbe': {
      const s = h('div.farben', { role: 'radiogroup', 'aria-label': f.l });
      const mal = (w) => s.replaceChildren(...(f.ohne ? [['', f.ohne]] : []).concat(A.FARBEN).map((x) => h('button', { type: 'button', role: 'radio', 'aria-checked': String((w || '') === x[0]), 'aria-label': x[1], title: x[1], onclick: () => { mal(x[0]); setze(x[0], true); } }, x[0] ? A.perle(x[0]) : ic('minus'))));
      mal(wert); return h('div.feld.breit', h('label', f.l), s);
    }
    case 'symbol': {
      const s = h('div.symbole', { role: 'radiogroup', 'aria-label': f.l });
      const mal = (w) => s.replaceChildren(...A.SYMBOLWAHL.map((x) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(w === x), 'aria-label': x, onclick: () => { mal(x); setze(x, true); } }, ic(x))));
      mal(wert); return h('div.feld.breit', h('label', f.l), s);
    }
    case 'liste': return A.feldListe(f, wert, setze);
    case 'notiz': return h('div.feld.breit', h('label', f.l), A.nEditor({ b: wert, klasse: 'kasten', name: f.l, platz: f.p || 'Schreib los, / für Blöcke', merke: (l) => setze(l, false) }), f.dazu || '');
    default: if (f.vor && f.vor.length) return huelle([ein('text', { list: id + 'v' }), h('datalist', { id: id + 'v' }, [...new Set(f.vor)].filter(Boolean).map((x) => h('option', { value: x })))], f.breit); return huelle(ein(f.t === 'link' ? 'url' : 'text', f.t === 'link' ? { inputmode: 'url', placeholder: f.p || 'https://' } : {}), f.breit);
  }
};

// Liste mit eigenen Feldern je Zeile: hinzufügen, verschieben, entfernen.
// Beim Verschieben und Entfernen geht mit, welche Zeile vorher wo stand, damit Werte zu ihrem Teil passen.
A.feldListe = (f, wert, setze) => {
  const einfach = !f.felder;
  let l = A.klon(wert || []);
  const kiste = h('div.liste');
  const neu = () => (einfach ? '' : f.felder.reduce((a, x) => { a[x.k] = x.v !== undefined ? x.v : ''; return a; }, {}));
  const los = (ende, karte) => setze(A.klon(l), ende, karte), tausch = (f2) => { const k = l.map((_, n) => n); f2(l); f2(k); los(true, k); mal(); };
  const mal = (fokus) => {
    kiste.replaceChildren(...l.map((e, i) => h('div.lz' + (einfach ? '.einfach' : ''),
      h('div.lzf', einfach ? h('input.ein', { value: e, 'aria-label': f.l + ' ' + (i + 1), oninput: (x) => { l[i] = x.target.value; los(false); }, onchange: () => los(true) })
        : f.felder.filter((x) => !x.wenn || x.wenn(e)).map((x) => A.feld(x, e[x.k], (v, ende) => { l[i][x.k] = v; los(ende); if (x.neu && ende) mal(); }))),
      h('div.lzk', h('button.ik', { type: 'button', 'aria-label': 'Nach oben', disabled: i === 0, onclick: () => tausch((x) => x.splice(i - 1, 0, x.splice(i, 1)[0])) }, ic('arrow-up')), h('button.ik', { type: 'button', 'aria-label': 'Entfernen', onclick: () => tausch((x) => x.splice(i, 1)) }, ic('x'))))),
    h('button.mini', { type: 'button', onclick: () => { l.push(neu()); los(true); mal(true); } }, ic('plus'), f.neu || 'Eintrag'));
    if (fokus) { const e = kiste.querySelectorAll('.lz'); const x = e.length && e[e.length - 1].querySelector('input,select'); if (x) x.focus(); }
  };
  mal();
  return h('div.feld.breit', h('label', f.l), kiste, f.i ? h('p.x', f.i) : '');
};

A.seitenWahl = (auch) => {
  const l = (auch || []).slice();
  A.tabs().forEach((s) => { l.push([s.id, s.name]); A.kinder(s.id).filter((k) => k.status === 'aktiv').forEach((k) => l.push([k.id, '– ' + k.name])); });
  return l;
};

/* ---------- Ein Formular als Dialog ---------- */
A.frage = (o) => {
  const w = A.klon(o.werte || {}), K = []; let gut = false; // o.zu(gut) meldet sich, wenn das Fenster zu ist, und sagt, ob gespeichert wurde
  // leise: gilt sofort, nicht erst mit „Fertig“. klapp: mehrere Felder hinter einer Zeile, die sagt, was darin steht.
  const setz = (f) => (v) => { w[f.k] = v; if (f.leise) f.leise(v); K.forEach((x) => x()); }, feld = (f, i) => { if (!f.klapp) return A.feld(Object.assign(i === 0 && !['schalter', 'seg', 'farbe', 'symbol', 'liste'].includes(f.t) ? { erst: true } : {}, f), w[f.k], setz(f)); const s = h('span'), m = () => { s.textContent = f.klapp(w); }; m(); K.push(m); return h('details.mehr.breit', h('summary', s, ic('chevron-down')), h('div.form', f.f.map((x) => feld(x)))); };
  const nr = 'fm' + A.neu(), form = h('form.form', { id: nr, novalidate: '', onsubmit: (e) => { e.preventDefault(); if (o.pflicht && !String(w[o.pflicht] || '').trim()) { A.sag('Bitte erst etwas eintragen.'); return; } gut = true; b.zu(); o.ok(w); } },
    o.text ? h('p.s.breit', o.text) : '', (o.felder || []).map(feld));
  // Die Knöpfe stehen im Fuß des Fensters: „Fertig“ bleibt zu sehen, auch wenn das Formular länger ist als der Bildschirm
  const b = A.blatt({ titel: o.titel, klasse: 'klein', inhalt: form, beimZu: () => { if (o.zu) o.zu(gut); }, fuss: [o.weg ? h('button.lnk.rot', { type: 'button', onclick: () => { b.zu(); o.weg(); } }, ic('trash-2'), o.wegT || 'Entfernen') : '', o.mehr ? o.mehr(() => b.zu(), w) : '', h('span.sp'), h('button.pill.go', { type: 'submit', form: nr }, o.okT || 'Fertig')] });
  return b;
};

/* ---------- Termin und Person bearbeiten. Das To-do ist eine eigene kleine Seite, siehe notizen.js ---------- */
A.terminFrage = (id, vor, zu) => {
  if (id && !A.z.termine[id]) { A.kalTermin(id); return; } // aus einem Kalender: nur ansehen
  const t = id ? A.z.termine[id] : null, g = (t || vor || {}).g || 0.5, zone = A.zonenFeld(t || vor || {}), wichtig = g >= 0.7; // wichtig ist ein Schalter. Wie groß ein Termin gezeichnet wird, bleibt bei alten Terminen, wie es war.
  // Läuft der Termin schon oder steht etwas in der Notiz, kommt sie gleich nach dem Titel, und Tag und Zeit rücken in eine Zeile. Was du hineinschreibst, gilt sofort, auch wenn das Handy die App beendet.
  const hier = id ? A.oertlich(t) : null, dran = !!id && (A.begonnen(hier) || !A.nLeer(t.notiz)), knopf = id ? A.meetingKnopf(hier, () => (A.z.termine[id] || {}).notiz) : null, notiz = Object.assign({ k: 'notiz', l: 'Notiz', t: 'notiz' }, id ? { dazu: A.letzteNotiz(hier), leise: (l) => { A.leise('dn' + id, () => { if (A.z.termine[id]) A.notizAn(A.z.termine[id], l); }); knopf.frisch(); } } : {});
  const mit = () => { if (!A.z.termine[id]) { b.zu(); return; } ed.nz.lade(A.z.termine[id].notiz); knopf.frisch(); };
  const wann = [{ k: 'd', l: 'Tag', t: 'datum' }, { k: 'p', l: 'Projekt', t: 'seite' }, { k: 'z', l: 'Beginn', t: 'zeit' }, { k: 'bis', l: 'Ende', t: 'zeit' }].concat(zone || [], [{ k: 'ort', l: 'Ort', breit: !zone }, { k: 'wi', l: 'Wichtig', t: 'schalter', i: 'Meldet sich 14 Tage vorher auf Home.' }]), b = A.frage({
    titel: id ? 'Termin' : 'Neuer Termin', zu: (gut) => { A.beiMale.delete(mit); if (id && !gut) A.male(); if (zu) zu(gut); }, mehr: id ? () => knopf : null, werte: Object.assign({ t: '', p: 'home', d: A.heute(), z: '', bis: '', de: '', ort: '' }, id ? {} : { zone: A.neueZone((vor || {}).p) }, t || vor || {}, { wi: wichtig }), pflicht: 't', okT: id ? 'Fertig' : 'Anlegen',
    felder: [Object.assign({ k: 't', l: 'Was', breit: true }, id ? { erst: false } : {})].concat(dran ? [{ klapp: (w) => A.dataliste([(w.d ? A.dat(w.d) : 'Ohne Tag') + (w.de ? ' bis ' + A.dat(w.de) : w.z ? ', ' + A.uhrText(w) + (w.bis ? ' bis ' + w.bis.replace(/^0/, '') : '') : ''), A.pname(w.p), w.ort]), f: wann }, notiz] : wann.concat(notiz)),
    ok: (n) => A.tu(id ? 'Termin geändert' : 'Termin angelegt', () => { n.g = n.wi === wichtig ? g : n.wi ? 1 : 0.5; delete n.wi; if (!n.zone) delete n.zone; if (id) delete n.notiz; if (id && A.z.termine[id] && !n.zone) delete A.z.termine[id].zone; if (id && A.z.termine[id]) Object.assign(A.z.termine[id], n); else { const i = A.neu(); A.z.termine[i] = Object.assign(n, { id: i }); if (!A.blockAngebot(n) && n.z) A.weckAngebot(); } }),
    weg: id ? () => A.tu('Termin entfernt', () => { A.wegwerfen('termin', t.t, t); delete A.z.termine[id]; }, { sag: 'Termin entfernt' }) : null
  }), ed = b.el.querySelector('.nedit');
  if (id) { A.beiMale.add(mit); if (dran && matchMedia('(pointer:fine)').matches) ed.nz.fokus(A.vorbei(hier) ? 'anfang' : 'ende'); } // danach liest du sie, von oben
};
A.oeffne = (u) => { if (!A.linkOk(u) && !A.telOk(u)) return; const x = h('a', A.telOk(u) ? { href: u } : { href: u, target: '_blank', rel: 'noopener noreferrer' }); document.body.append(x); x.click(); x.remove(); };
const KURZ = ['n', 'r', 'wo', 'ns', 'p', 'takt', 'k', 'u', 'notiz'];
A.personFrage = (id, vor, o) => {
  const t = id ? A.z.leute[id] : null;
  A.frage({
    titel: id ? t.n : 'Neue Person', zu: o && o.zu, text: o && o.aus && !(vor || {}).n ? 'Aus dem ' + (o.aus === 'Link' ? 'Link' : o.aus + '-Code') + '. Der Name steht nicht darin, trag ihn kurz ein.' : '', werte: Object.assign({ n: '', r: '', p: A.seite('kont') ? 'kont' : 'home', takt: 28, zuletzt: A.heute(), wo: '', ns: '', k: '', geb: '', u: '' }, t || vor || {}), pflicht: 'n', okT: id ? 'Fertig' : 'Anlegen',
    mehr: (zu, w) => (id ? (A.linkOk(w.u) ? h('button.lnk', { type: 'button', onclick: () => A.oeffne(w.u) }, ic('external-link'), 'Profil öffnen') : '') : ''),
    felder: [{ k: 'n', l: 'Name' }, { k: 'r', l: 'Rolle oder Firma' }, { k: 'p', l: 'Projekt', t: 'seite' }, { k: 'takt', l: 'Melden', t: 'wahl', w: [[5, 'alle 5 Tage'], [7, 'jede Woche'], [14, 'alle 2 Wochen'], [28, 'alle 4 Wochen'], [56, 'alle 8 Wochen'], [180, 'zweimal im Jahr'], [0, 'kein Takt']] }, { k: 'zuletzt', l: 'Zuletzt gesprochen', t: 'datum' }, { k: 'geb', l: 'Geburtstag', t: 'datum' }, { k: 'wo', l: 'Woher', breit: true }, { k: 'ns', l: 'Nächster Schritt', breit: true }, { k: 'nsd', l: 'Wieder melden am', t: 'datum', i: 'Ab diesem Tag steht die Person auf Home.' }, { k: 'k', l: 'Kanäle', breit: true }, { k: 'u', l: 'Profil-Link', t: 'link', breit: true }, { k: 'notiz', l: 'Notiz', t: 'notiz' }].filter((f) => !(o && o.aus) || !['zuletzt', 'geb', 'nsd'].includes(f.k)).sort((x, y) => (o && o.aus ? KURZ.indexOf(x.k) - KURZ.indexOf(y.k) : 0)),
    ok: (n) => { n.u = A.adresse(n.u); A.tu(id ? 'Person geändert' : 'Person angelegt', () => { n.takt = +n.takt; if (id && A.z.leute[id]) Object.assign(A.z.leute[id], n); else { const i = A.neu(); A.z.leute[i] = Object.assign(n, { id: i }); } }); if (o && o.aus && A.linkOk(n.u)) A.sag(n.n + ' steht im Kontaktbuch', { knopf: 'Profil öffnen', tu: () => A.oeffne(n.u) }); },
    weg: id ? () => A.tu('Person entfernt', () => { A.wegwerfen('person', t.n, t); delete A.z.leute[id]; }, { sag: 'Person entfernt' }) : null
  });
};

/* ---------- Oft gebrauchte Teile in Widgets ---------- */

// Eine To-do-Zeile: Haken, Text, Zusatz, Fokus-Dreieck. o.rechts setzt etwas anderes ans Ende.
A.todoZeile = (t, o) => {
  o = o || {};
  const p = A.seite(t.p), sub = [o.projekt && p ? p.name : '', t.d ? (A.diff(t.d) < 0 ? 'seit ' + A.dat(t.d) : A.diff(t.d) < 2 ? A.wann(t.d) : A.dat(t.d)) + (t.z ? ', ' + A.uhrText(t) : '') : t.z ? t.z.replace(/^0/, '') : '', t.min ? A.dauer(t.min) : '', t.wer || '', A.entwurfWort(t)].filter(Boolean).join(' · '), nz = A.nZeichen(t.notiz, o.kurz);
  return h('div.td.p-' + A.farbe(t.p) + (t.ok ? '.ok' : ''),
    h('input', { type: 'checkbox', checked: !!t.ok, 'aria-label': t.t + ' erledigt', 'data-fk': 'c' + t.id, onchange: () => A.hake(t.id) }),
    h('button.tdt', { type: 'button', 'data-fk': 't' + t.id, onclick: () => A.todoFrage(t.id) }, h('b', t.t), sub || nz ? h('small' + (sub && nz ? '.mz' : ''), sub ? h('span' + (t.d && !t.ok && A.diff(t.d) < 0 ? '.rot' : ''), sub) : '', sub && nz ? h('i', '·') : '', nz) : ''),
    o.rechts ? o.rechts : o.stern && !t.ok ? h('button.play.stern', { type: 'button', 'aria-pressed': String(!!t.st), 'aria-label': (t.st ? 'Von Heute nehmen: ' : 'Auf Heute holen: ') + t.t, title: t.st ? 'Von Heute nehmen' : 'Auf Heute holen', 'data-fk': 's' + t.id, onclick: () => A.tu(t.st ? 'Stern entfernt' : 'Für heute', () => A.stern(t, !t.st)) }, ic('star')) : t.ok ? h('span') : h('button.play', { type: 'button', 'aria-label': 'Fokus: ' + t.t, title: 'Fokus starten', onclick: () => A.fokusStart(t.id) }, ic('play')));
};
// Die Zeile zum Anlegen am Ende einer Liste. Mehrere eingefügte Zeilen werden mehrere Einträge, wenn die Liste das kann (viele).
A.neuZeile = (platz, tu, key, viele) => h('form.neuz', { onsubmit: (e) => { e.preventDefault(); const i = e.target.querySelector('input'), v = i.value.trim(); if (!v) return; i.value = ''; tu(v); } },
  ic('plus'), h('input', { type: 'text', placeholder: platz, 'aria-label': platz, 'data-fk': key || 'neu', enterkeyhint: 'done', autocomplete: 'off', onpaste: viele ? (e) => { const l = A.zeilenAus(e); if (l) { e.preventDefault(); viele(l); } } : null }));
// Mehr als eine Zeile in der Zwischenablage? Dann die Zeilen ohne Aufzählungszeichen, sonst nichts.
// Eingerückte Zeilen bleiben bei ihrem Eintrag, sie stehen nach dem Zeilenumbruch.
A.zeilenAus = (e, roh) => { const t = e.clipboardData ? e.clipboardData.getData('text/plain') : ''; if (!/\S.*\n\s*\S/.test(t)) return null; return roh ? t : A.liesViele(t).map((o) => o.roh + (o.notiz ? '\n' + o.notiz : '')); };
A.todoNeu = (seite, vor) => { const f = A.neuZeile('To-do hinzufügen', (v) => A.tu('To-do angelegt', () => { const o = A.lies(v, seite); A.neuesTodo(Object.assign(o, vor && !o.d ? vor : {})); })), i = f.querySelector('input'); i.addEventListener('paste', (e) => { const t = A.zeilenAus(e, true); if (t) { e.preventDefault(); A.neuAuf({ text: t, p: seite, viele: true }); } }); return f; };
A.leer = (text, knopf, tu) => h('div.leerw', h('p', text), knopf ? h('button.mini', { type: 'button', onclick: tu }, knopf) : '');
A.zeile = (eig, ...k) => h('button.zl', Object.assign({ type: 'button' }, eig), ...k);
A.linkOk = (u) => /^https?:\/\/[^\s]+$/i.test(u || '');
A.telOk = (u) => /^tel:\+?\d[\d*#]+$/.test(u || '');
// Was in ein Adressfeld getippt wird: „example.org“ wird eine Webadresse, „+49 30 123“ eine Telefonnummer
A.adresse = (u) => { u = String(u || '').trim(); const n = u.replace(/^tel:/i, ''); if (/^\+?\d[\d\s()/.-]+$/.test(n)) return 'tel:' + n.replace(/[^\d+]/g, ''); return !u || /^[a-z][a-z\d+.-]*:/i.test(u) ? u : 'https://' + u.replace(/^\/+/, ''); };
// Der kleine Knopf hinter einer Zeile, die eine Adresse oder eine Nummer hat
A.hinZu = (u, was, fk) => (A.linkOk(u) ? h('a.ik.hinzu', { href: u, target: '_blank', rel: 'noopener noreferrer', 'aria-label': 'Öffnen: ' + was, title: 'Öffnen', 'data-fk': fk || null }, ic('external-link')) : A.telOk(u) ? h('a.ik.hinzu', { href: u, 'aria-label': 'Anrufen: ' + was, title: 'Anrufen', 'data-fk': fk || null }, ic('phone')) : null);
A.dataliste = (l) => l.filter(Boolean).join(' · ');
