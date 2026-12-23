/* Alex OS: „Neu“. Tippen, diktieren oder einfügen. Tag, Uhrzeit und Projekt werden erkannt, aus mehreren Zeilen werden mehrere Einträge. */
'use strict';

A.inbox = () => A.offeneTodos().filter((t) => t.p === 'home' || !A.seite(t.p)).sort((a, b) => (b.nr || 0) - (a.nr || 0));
const WIEDER = { tag: 'jeden Tag', woche: 'jede Woche', monat: 'jeden Monat' };
A.terminAus = (o) => { const id = A.neu(), t = { id: id, t: o.t, p: o.p || 'home', d: o.d || A.heute(), z: o.z || '', bis: o.z && o.min ? A.uhr(Math.min(1439, A.min(o.z) + o.min)).padStart(5, '0') : '', ort: o.ort || '', g: 0.5, notiz: o.notiz || '' }; if (o.zone && o.z) t.zone = o.zone; A.z.termine[id] = t; if (!A.blockAngebot(t) && t.z) A.weckAngebot(); return id; };
A.neuerTermin = (o) => A.tu('Termin angelegt', () => A.terminAus(o), { sag: '„' + o.t + '“ steht am ' + A.dat(o.d || A.heute()) });

/* vor: text, link, art, p (Projekt) und geteilt. Was eine andere App teilt, bleibt erst einmal ein Eintrag. */
A.neuAuf = (vor) => {
  vor = vor || {};
  let art = vor.art || 'todo', teilen = !vor.geteilt; const fest = {}, wahl = new Map();
  const s0 = A.seite(vor.p || A.u.seite), hier = s0 && s0.id !== 'home' && s0.status === 'aktiv' ? s0.id : 'home';
  const feld = h('textarea.neutext', { rows: 3, 'aria-label': 'Was gibt es Neues?', placeholder: 'Tippen, diktieren oder einfügen', value: vor.text || '', 'data-erst': '1', oninput: () => mal(), onkeydown: (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && A.breit()) { e.preventDefault(); sichere(); } } });
  const teile = h('div.chips.nteile'), arten = h('div.seg', { role: 'group', 'aria-label': 'Art' }), liste = h('div.nliste'), knopf = h('button.pill.go.voll', { type: 'button', onclick: () => sichere() }, 'Speichern'), unten = h('section.ninbox');
  const eins = () => { const [erst, ...rest] = feld.value.trim().split('\n'), o = Object.assign(A.lies(erst || '', hier), fest); const n = [rest.join('\n').trim(), vor.link || ''].filter(Boolean).join('\n'); if (n) o.notiz = n; return o; };
  // Mehrere Zeilen: Überschriften und Abgehaktes sind dabei, aber nicht angekreuzt
  const lang = () => (['todo', 'termin'].includes(art) ? A.liesViele(feld.value, fest.p || hier) : []);
  const viele = () => { const l = teilen ? lang() : []; return l.length < 2 ? [] : l.map((o, i) => { if (!o.d && fest.d) o.d = fest.d; if (fest.st) o.st = true; o.nr = i + '|' + o.roh; o.an = wahl.has(o.nr) ? wahl.get(o.nr) : !(o.kopf || o.fertig); return o; }); };
  const chip = (t, tu, k) => h('button.chip' + (k || ''), { type: 'button', onclick: tu }, t);
  const lit = A.thesis.seite(), adr = () => (lit && lit.status === 'aktiv' && A.bereicheVon(lit).includes('literatur') ? A.quelleIn([vor.link, feld.value].filter(Boolean).join(' ')) : ''); // ein Link oder eine DOI kann eine Quelle werden
  if (!vor.art && A.hatDoi(adr())) art = 'quelle';
  const profil = () => A.profilIn([vor.link, feld.value].filter(Boolean).join(' ')); // ein geteiltes Profil aus LinkedIn wird eine Person
  if (!vor.art && profil()) art = 'kontakt';
  const wort = (n) => (art === 'termin' ? (n === 1 ? 'Termin' : 'Termine') : n === 1 ? 'To-do' : 'To-dos');
  const malListe = (V) => {
    const n = V.filter((o) => o.an).length, ganz = lang().length;
    liste.hidden = ganz < 2;
    liste.replaceChildren(...(ganz < 2 ? [] : [h('div.seg', { role: 'group', 'aria-label': 'Zeilen' }, [[true, ganz + ' ' + wort(ganz)], [false, 'Eins mit Notiz']].map((x) => h('button', { type: 'button', 'aria-pressed': String(teilen === x[0]), onclick: () => { teilen = x[0]; mal(); } }, x[1])))].concat(V.length ? [h('div.nzeilen', V.map((o) => h('label.zl.p-' + A.farbe(o.p) + (o.an ? '' : '.aus'), h('input', { type: 'checkbox', checked: o.an, onchange: (e) => { wahl.set(o.nr, e.target.checked); mal(); } }), h('span', h('b', o.t), h('small', o.kopf && !o.an ? 'Überschrift' : o.fertig && !o.an ? 'schon erledigt' : A.eintragText(o) + (o.notiz ? ' · mit Notiz' : ''))))))] : [])));
    knopf.textContent = V.length ? n + ' ' + wort(n) + ' anlegen' : 'Speichern'; knopf.disabled = V.length ? !n : !feld.value.trim() && art !== 'quelle' && !(art === 'kontakt' && profil());
  };
  const mal = () => {
    if (art === 'quelle' && !adr()) art = 'todo';
    const V = viele(), o = V.length ? Object.assign({ p: fest.p || hier, d: '', st: !!fest.st }, fest) : eins(), nur = { notiz: 'Landet als Zettel auf dem Whiteboard, jede Zeile als eigener.', kontakt: art === 'kontakt' && profil() ? profil().art + (profil().n ? ': ' + profil().n : '-Profil erkannt, der Name fehlt noch.') : 'Name genügt, der Rest hat Zeit.', quelle: 'Geht zur Literatur der Thesis. Autor, Jahr und Zeitschrift kommen von selbst.' }[art];
    feld.classList.toggle('viele', V.length > 0);
    arten.replaceChildren(...[['todo', 'To-do'], ['termin', 'Termin'], ['notiz', 'Notiz'], ['kontakt', 'Kontakt']].concat(adr() ? [['quelle', 'Quelle']] : []).map((x) => h('button', { type: 'button', 'aria-pressed': String(art === x[0]), onclick: () => { art = x[0]; mal(); } }, x[1])));
    const mo = A.montag(A.heute()), tage = (e) => A.menue(e.currentTarget, [['Heute', A.heute()], ['Morgen', A.plus(A.heute(), 1)], ['Am Wochenende', A.plus(mo, 5) > A.heute() ? A.plus(mo, 5) : A.plus(mo, 12)], ['Nächsten Montag', A.plus(mo, 7)]].map((x) => ({ icon: 'calendar', t: x[0], tu: () => { fest.d = x[1]; mal(); } })).concat(o.d ? [{ icon: 'x', t: 'Ohne Tag', tu: () => { fest.d = ''; fest.z = ''; mal(); } }] : []));
    teile.replaceChildren(...(nur ? [h('span.x', nur), art === 'kontakt' && !profil() ? h('button.chip', { type: 'button', onclick: () => { b.zu(); A.scanAuf(vor.p ? { p: vor.p } : null); } }, ic('qr-code'), 'Code scannen') : ''].filter(Boolean) : [
      chip(A.pname(o.p), (e) => A.menue(e.currentTarget, [{ icon: 'inbox', t: 'Inbox', tu: () => { fest.p = 'home'; mal(); } }].concat(A.tabs().filter((s) => s.id !== 'home').map((s) => ({ icon: s.icon, t: s.name, tu: () => { fest.p = s.id; mal(); } })))), '.p-' + A.farbe(o.p) + (o.p === 'home' ? '.offen' : '')),
      o.d || (art === 'termin' && !V.length) ? chip((o.d ? { heute: 'Heute', morgen: 'Morgen' }[A.wann(o.d)] || A.dat(o.d) : 'Heute') + (o.d && A.diff(o.d) === 1 ? ', ' + A.dat(o.d, true) : ''), tage) : chip(V.length ? 'Tag für alle' : 'Tag', tage, '.offen'),
      !V.length && o.z ? h('span.chip', A.uhrText(o)) : '', !V.length && o.min ? h('span.chip', A.dauer(o.min)) : '', !V.length && o.wdh ? h('span.chip', WIEDER[o.wdh]) : '',
      art === 'todo' ? chip([ic('star'), 'Heute'], () => { fest.st = !o.st; mal(); }, o.st ? '.an' : '.offen') : ''].filter(Boolean)));
    malListe(V);
    const inbox = V.length ? [] : A.inbox(), alt = V.length ? 0 : A.alte().length;
    unten.replaceChildren(...(inbox.length || alt ? [h('h2.zwh', 'Inbox', alt ? h('button.lnk', { type: 'button', onclick: () => { b.zu(); A.aufraeumen(); } }, alt + (alt === 1 ? ' altes' : ' alte') + ' aufräumen', ic('chevron-right')) : ''), h('div', inbox.slice(0, 4).map((t) => h('button.zl', { type: 'button', onclick: () => A.todoFrage(t.id) }, ic(/https?:\/\//.test(typeof t.notiz === 'string' ? t.notiz : A.nSuche(t.notiz)) ? 'link' : 'inbox'), h('span', h('b', t.t), h('small', t.nr > 1e12 ? A.wann(A.iso(new Date(t.nr))) : '')), ic('chevron-right', 'zr-r'))))] : []));
  };
  const rein = (o) => { const x = Object.assign({}, o); ['roh', 'fertig', 'kopf', 'an'].forEach((k) => delete x[k]); return x; };
  const sichere = () => {
    const V = viele().filter((o) => o.an), roh = feld.value.trim(), q = art === 'quelle' ? adr() : '', wer = art === 'kontakt' ? profil() : null; if (knopf.disabled || (!roh && !q && !wer)) return;
    b.zu();
    if (q) { A.sag('Holt die Angaben …'); A.nimmAuf(q).catch((e) => A.sag(e.message)); return; }
    if (art === 'notiz') { A.tafelZettel('braindump', '', roh.split('\n').map((x) => x.trim()).filter(Boolean)); return; }
    if (wer) { A.personAusCode(wer, vor.p ? { p: vor.p } : null); return; }
    if (art === 'kontakt') { A.personFrage(null, { n: roh.split('\n')[0], notiz: roh.split('\n').slice(1).join('\n') }); return; }
    if (V.length) { const wo = [...new Set(V.map((o) => o.p))], n = V.length + ' ' + wort(V.length); A.tu(n + ' angelegt', () => V.forEach((o, i) => (art === 'termin' ? A.terminAus(rein(o)) : A.neuesTodo(Object.assign(rein(o), { nr: Date.now() + i })))), { sag: n + ' angelegt' + (wo.length === 1 ? ', ' + (wo[0] === 'home' ? 'in der Inbox' : 'bei ' + A.pname(wo[0])) : '') }); return; }
    const o = eins();
    if (art === 'termin') { A.neuerTermin(o); return; }
    A.tu('To-do angelegt', () => A.neuesTodo(o), { sag: '„' + o.t + '“ liegt ' + (o.p === 'home' ? 'in der Inbox' : 'bei ' + A.pname(o.p)) });
  };
  const b = A.blatt({ titel: 'Neu', klasse: 'neub', kopf: (zu) => [h('h2', 'Neu'), h('span.sp'), h('button.pill.ic', { type: 'button', 'aria-label': 'Erzählen und einordnen lassen', title: 'Erzählen und einordnen lassen', onclick: () => { const t = feld.value; zu(); A.checkinAuf('frei', t); } }, ic('mic')), A.breit() ? '' : h('button.pill.ic', { type: 'button', 'aria-label': 'Kontakt scannen', title: 'Kontakt scannen', onclick: () => { zu(); A.scanAuf(vor.p ? { p: vor.p } : null); } }, ic('qr-code')), h('button.pill.ic', { type: 'button', 'aria-label': 'Schließen', onclick: zu }, ic('x'))], inhalt: [h('div.held', feld, teile), arten, liste, knopf, unten], beimZu: () => A.beiMale.delete(mal) });
  A.beiMale.add(mal); mal(); feld.focus();
};
