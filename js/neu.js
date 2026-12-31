/* Alex OS: „Neu“. Tippen, einsprechen oder einfügen. Tag, Uhrzeit und Projekt werden erkannt, aus mehreren Zeilen werden mehrere To-dos.
   Sieht der Text nach einem Meeting aus, sind nur deine Aufgaben angekreuzt, und der ganze Text wird zur Notiz am Termin (js/meeting.js, js/mitschrift.js).
   Zuerst stehen nur To-do und Gedanke da, der Rest liegt hinter den drei Punkten. Wer das Fenster einfach schließt, verliert nichts: Der Text bleibt als Gedanke. */
'use strict';

A.inbox = () => A.offeneTodos().filter((t) => t.p === 'home' || !A.seite(t.p)).sort((a, b) => (b.nr || 0) - (a.nr || 0));
const WIEDER = { tag: 'jeden Tag', woche: 'jede Woche', monat: 'jeden Monat' };
A.terminAus = (o) => { const id = o.id || A.neu(), t = { id: id, t: o.t, p: o.p || 'home', d: o.d || A.heute(), z: o.z || '', bis: o.z && o.min ? A.uhr(Math.min(1439, A.min(o.z) + o.min)).padStart(5, '0') : '', ort: o.ort || '', g: 0.5, notiz: o.notiz || '' }; if (o.zone && o.z) t.zone = o.zone; if (o.aus) t.aus = o.aus; A.z.termine[id] = t; if (!A.blockAngebot(t) && t.z) A.weckAngebot(); return id; };
A.neuerTermin = (o) => A.tu('Termin angelegt', () => A.terminAus(o), { sag: '„' + o.t + '“ steht am ' + A.dat(o.d || A.heute()) });

/* vor: text, link, p (Projekt), geteilt (kommt aus einer anderen App, bleibt erst einmal ein Eintrag) und gedanke (die Eingabetaste merkt, statt ein To-do anzulegen) */
const NART = { meeting: ['notebook-pen', 'Notiz'], todo: ['circle-check', 'To-do'], gedanke: ['sticky-note', 'Gedanke'], kontakt: ['contact', 'Kontakt'], quelle: ['library', 'Quelle'] };
A.neuAuf = (vor) => {
  vor = vor || {};
  let weise = '', immer = false, fertig = ''; const fest = {}, wahl = new Map(), nr = A.neu(), seit = Date.now(); // weise: meeting, viele oder eins, sobald du selbst wählst. fertig: weg heißt gespeichert, weiter heißt, ein Formular hat übernommen
  let ort, von = null, gefragt = '', uhr = 0; const an = new Map(); // ort: der Termin zur Notiz, wenn du ihn selbst wählst, null heißt ohne
  const s0 = A.seite(vor.p || A.u.seite), hier = s0 && s0.id !== 'home' && s0.status === 'aktiv' ? s0.id : 'home';
  const feld = h('textarea.neutext', { rows: 3, 'aria-label': 'Was gibt es Neues?', placeholder: vor.gedanke ? 'Was geht dir durch den Kopf?' : 'Tippen, einsprechen oder einfügen', value: vor.text || '', 'data-erst': '1', oninput: () => { merke(); mal(); }, onkeydown: (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && A.breit() && !immer) { e.preventDefault(); if (!erst.disabled) sichere(haupt()); } } });
  const mik = h('button.nmik', { type: 'button', 'aria-label': 'Einsprechen', title: 'Einsprechen und einordnen lassen', onclick: () => { const t = ganz(); fertig = 'weg'; b.zu(); A.checkinAuf('frei', t, true); } }, ic('mic'));
  // Mit Finger oder Stift: Das Blatt geht gleich auf und liegt danach in einer eigenen Notiz, zusammen mit dem, was hier schon steht
  const alsNotiz = (los) => { const t = ganz(), l = t ? A.nAusText(t) : []; fertig = 'weg'; b.zu(); A.notizAuf(null, { p: proj() || 'home', b: l, los: los }); };
  const stift = A.breit() ? '' : h('button.nmik', { type: 'button', 'aria-label': 'Von Hand schreiben', title: 'Von Hand schreiben', onclick: () => alsNotiz('stift') }, ic('signature'));
  const teile = h('div.chips.nteile'), liste = h('div.nliste'), unten = h('section.ninbox');
  const mehr = h('button.pill.ic', { type: 'button', 'aria-label': 'Etwas anderes daraus machen', title: 'Termin, Kontakt und mehr', 'aria-haspopup': 'menu', onclick: () => A.menue(mehr, punkte()) }, ic('ellipsis')), zweit = h('button.pill', { type: 'button', onclick: () => sichere(neben()) }), erst = h('button.pill.go', { type: 'button', onclick: () => sichere(haupt()) });
  const ganz = () => [feld.value.trim(), vor.link || ''].filter(Boolean).join('\n'), anfang = ganz(), proj = () => { const p = fest.p || hier; return p === 'home' ? '' : p; };
  const eins = () => { const [z1, ...rest] = feld.value.trim().split('\n'), o = Object.assign(A.lies(z1 || '', hier), fest); const n = [rest.join('\n').trim(), vor.link || ''].filter(Boolean).join('\n'); if (n) o.notiz = n; return o; };
  // Jeder Buchstabe liegt sofort auf dem Gerät. Beendet das Handy die App, wird daraus beim nächsten Start ein Gedanke.
  const merke = () => A.hier.merk('neuEntwurf', feld.value.trim() || (vor.geteilt && ganz()) ? { id: nr, t: ganz(), p: proj(), am: seit } : null), behalte = (t, still) => A.merkGedanke(t, { id: nr, p: proj(), am: seit, still: still });
  // Ein Meeting: was du daraus tun willst, das Projekt und der Termin, an den die Notiz kommt. Eine Mitschrift ohne Gliederung liest das Sprachmodell, sobald du fertig getippt hast.
  const modell = (M) => { if (!M.mitschrift) return null; if (gefragt === M.text || !A.modellKann()) return A.meetingModell(M, fest.p || hier, frisch); clearTimeout(uhr); uhr = setTimeout(() => { gefragt = M.text; if (b.el.isConnected) frisch(); }, 900); return { stand: 'laeuft' }; };
  const lies = () => {
    const t = ganz(), k = JSON.stringify([t, fest.p, immer, ort === undefined ? 0 : ort && ort.id]); if (von && von.k === k) return von.M;
    const les = (p, d) => A.liesMeeting(t, p, { immer: immer, p: fest.p, d: d }); let M = t && (immer || t.includes('\n')) ? les(hier, ort && ort.d) : null;
    if (M) {
      const x = modell(M); A.meetingMit(M, x); const o = ort !== undefined ? ort : A.meetingTermin({ t: M.t, d: M.d, z: M.z, vage: M.vage, p: fest.p || M.p || (hier === 'home' ? '' : hier) }), p = fest.p || M.p || (o && o.p !== 'home' && A.seite(o.p) ? o.p : hier);
      if (p !== hier || (o && !M.d && o.d !== A.heute())) M = les(p, o && o.d) || M; Object.assign(A.meetingMit(M, x, p), { ort: o, wo: p, x: x }); // „bis Freitag“ zählt ab dem Tag des Meetings
    }
    von = { k: k, M: M }; return M;
  };
  const modus = () => (vor.gedanke && !weise ? 'eins' : weise === 'meeting' || !weise ? (lies() ? 'meeting' : vor.geteilt ? 'eins' : 'viele') : weise);
  // Mehrere Zeilen: Überschriften und Abgehaktes sind dabei, aber nicht angekreuzt
  const lang = () => (['kontakt', 'quelle'].includes(haupt()) ? [] : A.liesViele(feld.value, fest.p || hier));
  const viele = () => { const l = modus() === 'viele' && !vor.gedanke ? lang() : []; return l.length < 2 ? [] : l.map((o, i) => { if (!o.d && fest.d) o.d = fest.d; if (fest.st) o.st = true; o.nr = i + '|' + o.roh; o.an = wahl.has(o.nr) ? wahl.get(o.nr) : !(o.kopf || o.fertig); return o; }); };
  const chip = (t, tu, k) => h('button.chip' + (k || ''), { type: 'button', onclick: tu }, t);
  const lit = A.thesis.seite(), adr = () => (lit && lit.status === 'aktiv' && A.bereicheVon(lit).includes('literatur') ? A.quelleIn(ganz()) : ''); // ein Link oder eine DOI kann eine Quelle werden
  const profil = () => A.profilIn(ganz()); // ein geteiltes Profil aus LinkedIn wird eine Person
  const haupt = () => (modus() === 'meeting' ? 'meeting' : profil() ? 'kontakt' : A.hatDoi(adr()) ? 'quelle' : vor.gedanke ? 'gedanke' : 'todo'), neben = () => (haupt() === 'gedanke' ? 'todo' : 'gedanke');
  const malListe = (V, M) => {
    const m = lies(), alle = vor.gedanke || (m && m.mitschrift) ? 0 : lang().length, H = haupt(), W = M ? A.meetingWahl(M, an) : [], n = M ? W.filter((w) => w.an).length : V.filter((o) => o.an).length, zahl = n + (n === 1 ? ' To-do' : ' To-dos'), wort = (a) => (a === 'meeting' ? (n ? zahl + ' und Notiz' : 'Notiz ablegen') : a === 'todo' && V.length ? zahl : NART[a][1]), leer = !ganz();
    const S = [m ? ['meeting', 'Meeting'] : null, alle > 1 ? ['viele', alle + ' To-dos'] : null].filter(Boolean), jetzt = modus(), fk = liste.contains(document.activeElement) ? document.activeElement.dataset.fk : ''; if (S.length) S[vor.gedanke ? 'unshift' : 'push'](['eins', vor.gedanke ? 'Gedanke' : 'Eins mit Notiz']);
    liste.hidden = !S.length;
    liste.replaceChildren(...(!S.length ? [] : [h('div.seg', { role: 'group', 'aria-label': 'Was daraus wird' }, S.map((x) => h('button', { type: 'button', 'data-fk': 'ns' + x[0], 'aria-pressed': String(jetzt === x[0]), onclick: () => { weise = x[0]; mal(); } }, x[1])))].concat(M ? A.meetingZeilen(M, W, an, M.wo, mal) : V.length ? [h('div.nzeilen', V.map((o) => h('label.zl.p-' + A.farbe(o.p) + (o.an ? '' : '.aus'), h('input', { type: 'checkbox', checked: o.an, 'data-fk': 'nz' + o.nr, onchange: (e) => { wahl.set(o.nr, e.target.checked); mal(); } }), h('span', h('b', o.t), h('small', o.kopf && !o.an ? 'Überschrift' : o.fertig && !o.an ? 'schon erledigt' : A.eintragText(o) + (o.notiz ? ' · mit Notiz' : ''))))))] : [])));
    if (fk) { const e = [...liste.querySelectorAll('[data-fk]')].find((x) => x.dataset.fk === fk); if (e) e.focus({ preventScroll: true }); }
    zweit.hidden = !!M; [[erst, H], [zweit, neben()]].forEach(([k, a]) => { k.replaceChildren(ic(NART[a][0]), h('span', wort(a))); k.disabled = a === 'todo' ? (V.length ? !n : !feld.value.trim()) : leer; });
  };
  const mal = () => {
    const H = haupt(), M = H === 'meeting' ? lies() : null, V = viele(), o = M ? { p: M.wo } : V.length ? Object.assign({ p: fest.p || hier, d: '', st: !!fest.st }, fest) : eins(), nur = H === 'kontakt' ? profil().art + (profil().n ? ': ' + profil().n : '-Profil erkannt, der Name fehlt noch.') : H === 'quelle' ? 'Geht zur Literatur der Thesis. Autor, Jahr und Zeitschrift kommen von selbst.' : '';
    feld.classList.toggle('viele', V.length > 0 || !!M); feld.classList.toggle('mt', !!M);
    const mo = A.montag(A.heute()), tage = (e) => A.menue(e.currentTarget, [['Heute', A.heute()], ['Morgen', A.plus(A.heute(), 1)], ['Am Wochenende', A.plus(mo, 5) > A.heute() ? A.plus(mo, 5) : A.plus(mo, 12)], ['Nächsten Montag', A.plus(mo, 7)]].map((x) => ({ icon: 'calendar', t: x[0], tu: () => { fest.d = x[1]; mal(); } })).concat(o.d ? [{ icon: 'x', t: 'Ohne Tag', tu: () => { fest.d = ''; fest.z = ''; mal(); } }] : []));
    teile.replaceChildren(...(nur ? [h('span.x', nur)] : [
      chip(o.p === 'home' && H === 'gedanke' ? 'Ohne Projekt' : A.pname(o.p), (e) => A.menue(e.currentTarget, [{ icon: 'inbox', t: H === 'gedanke' ? 'Ohne Projekt' : 'Inbox', tu: () => { fest.p = 'home'; merke(); mal(); } }].concat(A.tabs().filter((s) => s.id !== 'home').map((s) => ({ icon: s.icon, t: s.name, tu: () => { fest.p = s.id; merke(); mal(); } })))), '.p-' + A.farbe(o.p) + (o.p === 'home' ? '.offen' : '')),
      M ? terminChip(M) : o.d ? chip(({ heute: 'Heute', morgen: 'Morgen' }[A.wann(o.d)] || A.dat(o.d)) + (A.diff(o.d) === 1 ? ', ' + A.dat(o.d, true) : ''), tage) : H === 'gedanke' ? '' : chip(V.length ? 'Tag für alle' : 'Tag', tage, '.offen'),
      !V.length && o.z ? h('span.chip', A.uhrText(o)) : '', !V.length && o.min ? h('span.chip', A.dauer(o.min)) : '', !V.length && o.wdh ? h('span.chip', WIEDER[o.wdh]) : '',
      M || H === 'gedanke' ? '' : chip([ic('star'), 'Heute'], () => { fest.st = !o.st; mal(); }, o.st ? '.an' : '.offen')].filter(Boolean)));
    malListe(V, M);
    // Darunter nur, was in den letzten zwei Wochen dazukam. Für das Alte genügt ein Link.
    const inbox = V.length || M || vor.gedanke ? [] : A.inbox().filter((t) => t.nr > Date.now() - 14 * 864e5), alt = V.length || M || vor.gedanke ? 0 : A.alte().length, auf = (t) => (alt ? h('button.lnk', { type: 'button', onclick: () => { b.zu(); A.aufraeumen(); } }, alt + (alt === 1 ? ' altes' : ' alte') + t + ' aufräumen', ic('chevron-right')) : '');
    unten.replaceChildren(...(!inbox.length ? [auf(alt === 1 ? ' To-do' : ' To-dos')].filter(Boolean) : [h('h2.zwh', 'Neu in der Inbox', auf('')), h('div', inbox.slice(0, 4).map((t) => h('button.zl', { type: 'button', onclick: () => A.todoFrage(t.id) }, ic(/https?:\/\//.test(typeof t.notiz === 'string' ? t.notiz : A.nSuche(t.notiz)) ? 'link' : 'inbox'), h('span', h('b', t.t), h('small', A.wann(A.iso(new Date(t.nr))))), ic('chevron-right', 'zr-r'))))]));
  };
  const frisch = () => { von = null; mal(); };
  // Wohin die Notiz kommt. Zur Wahl stehen die Termine, die passen, und alles, was an dem Tag schon war.
  const terminChip = (M) => { const l = A.meetingTermine({ t: M.t, d: M.d, z: M.z, vage: M.vage, p: M.wo }), t = M.ort, wann = (e) => (e.d === A.heute() ? (e.z ? A.uhrText(e) : 'heute') : A.dat(e.d)); if (!l.length && !t) return ''; return chip([ic('calendar'), h('span', t ? t.t + ', ' + wann(t) : 'Ohne Termin')], (e) => A.menue(e.currentTarget, l.map((x) => ({ icon: 'calendar', t: x.t + ', ' + wann(x), tu: () => { ort = x; mal(); } })).concat([{ icon: 'x', t: M.wo === 'home' ? 'Ohne Termin' : 'Ohne Termin, nur bei ' + A.pname(M.wo), tu: () => { ort = null; mal(); } }])), '.nort' + (t ? '' : '.offen')); };
  const rein = (o) => { const x = Object.assign({}, o); ['roh', 'fertig', 'kopf', 'an'].forEach((k) => delete x[k]); return x; };
  // Ein Formular oder das Netz übernimmt. Kommt es nicht zum Speichern, bleibt der Text als Gedanke.
  const weiter = (auf) => { const t = ganz(); fertig = 'weiter'; merke(); b.zu(); auf((ok) => { A.hier.merk('neuEntwurf', null); if (!ok) behalte(t); }); };
  const sichere = (a) => {
    const V = viele().filter((o) => o.an), t = ganz(), o = eins(), [z1, ...rest] = feld.value.trim().split('\n');
    if (a === 'gedanke') { fertig = 'weg'; b.zu(); behalte(t); return; }
    if (a === 'meeting' || a === 'notiz') { const M = lies(); if (M && A.meetingAblegen(M, M.ort, M.wo, a === 'notiz' ? [] : A.meetingWahl(M, an).filter((w) => w.an).map((w) => w.x.o))) { fertig = 'weg'; b.zu(); } return; }
    if (a === 'quelle') { const q = adr(); weiter((zu) => { A.sag('Holt die Angaben …'); A.nimmAuf(q).then(() => zu(true), (e) => { zu(true); behalte(t, true); A.sag(e.message + ' Der Link liegt bei deinen Gedanken.'); }); }); return; }
    if (a === 'kontakt') { const wer = profil(); weiter((zu) => (wer ? A.personAusCode(wer, vor.p ? { p: vor.p } : null, zu) : A.personFrage(null, { n: z1, notiz: rest.join('\n') }, { zu: zu }))); return; }
    if (a === 'termin' && !V.length && !(o.t && (o.d || o.z))) { weiter((zu) => A.terminFrage(null, Object.assign({ t: o.t, p: o.p }, o.notiz ? { notiz: o.notiz } : {}), zu)); return; }
    fertig = 'weg'; b.zu(); const T = a === 'termin';
    if (V.length) { const wo = [...new Set(V.map((x) => x.p))], n = V.length + ' ' + (T ? (V.length === 1 ? 'Termin' : 'Termine') : V.length === 1 ? 'To-do' : 'To-dos'); A.tu(n + ' angelegt', () => V.forEach((x, i) => (T ? A.terminAus(rein(x)) : A.neuesTodo(Object.assign(rein(x), { nr: Date.now() + i })))), { sag: n + ' angelegt' + (wo.length === 1 ? ', ' + (wo[0] === 'home' ? 'in der Inbox' : 'bei ' + A.pname(wo[0])) : '') }); return; }
    if (T) { A.neuerTermin(o); return; }
    A.tu('To-do angelegt', () => A.neuesTodo(o), { sag: '„' + o.t + '“ liegt ' + (o.p === 'home' ? 'in der Inbox' : 'bei ' + A.pname(o.p)) });
  };
  const anhaengen = () => A.wohin({ titel: 'Woran hängen?', text: ganz(), p: proj(), nimm: (Z) => { const t = ganz(); fertig = 'weg'; b.zu(); A.tu('Text angehängt', () => { const s = A.stelle(Z); if (s) s.setz(A.nDran(s.b, t)); }, { sag: 'Steht jetzt in ' + A.zielName(Z) }); } });
  const punkte = () => { const V = viele().filter((o) => o.an), H = haupt(), da = !!ganz(); if (H === 'meeting') return [A.meetingWahl(lies(), an).some((w) => w.an) ? { icon: 'notebook-pen', t: 'Nur Notiz', tu: () => sichere('notiz') } : null, { icon: 'sticky-note', t: 'Gedanke', tu: () => sichere('gedanke') }, { icon: 'paperclip', t: 'An ein To-do oder Meeting …', tu: anhaengen }]; return [da && !lies() ? { icon: 'notebook-pen', t: 'Meeting-Notiz', tu: () => { immer = true; weise = 'meeting'; frisch(); feld.focus(); } } : null, !['todo', 'gedanke'].includes(H) && da ? { icon: 'circle-check', t: 'To-do', tu: () => sichere('todo') } : null, { icon: 'notebook-pen', t: 'Notiz', tu: () => alsNotiz() }, { icon: 'calendar', t: V.length > 1 ? V.length + ' Termine' : 'Termin', tu: () => sichere('termin') }, H !== 'kontakt' ? { icon: 'contact', t: 'Kontakt', tu: () => sichere('kontakt') } : null, { icon: 'handshake', t: 'Gespräch', tu: () => { const t = ganz(); fertig = 'weg'; b.zu(); A.gespraechAuf(vor.p || hier, { text: t }); } }, H !== 'quelle' && adr() ? { icon: 'library', t: 'Quelle für die Thesis', tu: () => sichere('quelle') } : null, da ? { icon: 'paperclip', t: 'An ein To-do oder Meeting …', tu: anhaengen } : null]; };
  const b = A.blatt({ titel: vor.gedanke ? 'Gedanke' : 'Neu', klasse: 'neub', kopf: (zu) => [h('h2', vor.gedanke ? 'Gedanke' : 'Neu'), h('span.sp'), A.breit() ? '' : h('button.pill.ic', { type: 'button', 'aria-label': 'Kontakt scannen', title: 'Kontakt scannen', onclick: () => { zu(); A.scanAuf(vor.p ? { p: vor.p } : null); } }, ic('qr-code')), h('button.pill.ic', { type: 'button', 'aria-label': 'Schließen', onclick: zu }, ic('x'))], inhalt: [h('div.held', h('div.nfeld', feld, h('div.nmiks', stift, mik)), teile), liste, h('div.nknopf', mehr, zweit, erst), unten],
    beimZu: () => { A.beiMale.delete(frisch); clearTimeout(uhr); if (fertig === 'weiter') return; const t = ganz(); A.hier.merk('neuEntwurf', null); if (!fertig && t && (t !== anfang || vor.geteilt)) behalte(t); } });
  A.beiMale.add(frisch); if (vor.geteilt) merke(); mal(); feld.focus();
};
