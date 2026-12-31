/* Alex OS: Vertretung. Was in deine Zeit unterwegs fällt, wer es übernimmt, und die fertige Nachricht an jede Person.
   Wann du weg bist, weiß die App aus den Terminen dort. Was jemand übernommen hat, steht nicht mehr in deinem Tag. Nach deiner Rückkehr kommt Offenes von selbst wieder.
   Verschickt wird hier nichts. */
'use strict';
(() => {
  // Am Eintrag steht vt: [Name, Nummer im Kontaktbuch, geschrieben am, zugesagt am], bei [„-“] braucht es niemanden.
  // Eine Liste, damit der Abgleich zweier Geräte nie den Stand der einen Person mit dem Namen der anderen mischt.
  const NIE = '-', LEER = ['', '', '', ''], wer = (t) => t.vt || LEER, mit = (t, i, tag) => { const l = LEER.map((x, k) => wer(t)[k] || x); l[i] = tag; t.vt = l; }, VORHER = 28, WARTEN = 7, AUTO = 'Vertretung: Antwort abwarten', um = (z) => String(z || '').replace(/^0/, '');

  /* ---------- Wann du weg bist ---------- */

  // Was du eingetragen hast, sonst der erste und der letzte Termin am Ort einer Seite mit eigener Uhrzeit, soweit er auf dieser Seite steht. {von, bis, ort}
  let fest; // Beim Zeichnen fragt jede Zeile danach, deshalb gilt die Antwort, bis der laufende Schritt vorbei ist
  A.fortNeu = () => { fest = undefined; }; A.fort = () => { if (fest === undefined) { fest = zeit(); queueMicrotask(A.fortNeu); } return fest; };
  const zeit = () => {
    const x = A.z.x.fort; if (x && x.von && x.bis) return x; let von = '', bis = '', ort = '';
    Object.values(A.z.seiten).forEach((s) => { if (!s.zone || s.zone === A.heimZone() || s.status !== 'aktiv') return; const o = A.zoneName(s.zone), n = o.toLowerCase(), F = new Set(A.familie(s.id)); Object.values(A.z.termine).forEach((t) => { if (!t.d || !F.has(t.p) || !String(t.ort || '').toLowerCase().includes(n)) return; const e = t.de || t.d; if (!von || t.d < von) von = t.d; if (e > bis) bis = e; ort = o; }); });
    return von && A.diff(bis, von) > 6 ? { von: von, bis: bis, ort: ort } : null;
  };
  const vorname = (n) => A.rufname({ n: n }) || n, davor = (t, Z) => !!t.d && (t.de || t.d) < Z.von;
  // Mit Zusage ist es ab sofort nicht mehr deins, ohne Zusage ab dem Tag, an dem du weg bist. Was vorher liegt oder danach, bleibt bei dir.
  A.abgegeben = (t) => { if (!t.vt || t.vt[0] === NIE || !(t.vt[2] || t.vt[3])) return false; const Z = A.fort(), h0 = A.heute(); return !!Z && h0 <= Z.bis && !(t.d > Z.bis) && (h0 >= Z.von || (!!t.vt[3] && !davor(t, Z))); };
  A.vertritt = (t) => { if (!t.vt || t.vt[0] === NIE) return ''; const Z = A.fort(), n = vorname(t.vt[0]); return !Z || A.heute() > Z.bis ? '' : t.vt[3] ? (A.heute() < Z.von && davor(t, Z) ? 'ab ' + A.dat(Z.von) + ' ' + n : n + ' übernimmt') : t.vt[2] ? n + ' ist gefragt' : 'geplant für ' + n; };

  /* ---------- Was in die Zeit fällt ---------- */

  const oberste = (p) => { let s = A.seite(p); while (s && s.eltern && A.seite(s.eltern)) s = A.seite(s.eltern); return s ? s.id : ''; };
  const mitBlock = () => A.tabs().filter((s) => A.familie(s.id).some((id) => A.seite(id).w.some((w) => w.typ === 'uebergabe')));
  // Erst die Seite, von der du kommst, dann alle Bereiche, auf denen der Block „Vertretung“ liegt
  const reihe = (p) => [...new Set((p && p !== 'home' && A.seite(p) ? A.familie(p).concat(A.familie(oberste(p))) : []).concat(mitBlock().flatMap((s) => A.familie(s.id))))].filter(A.lebt), nur = (p) => A.familie(p).filter(A.lebt);
  // Uhrzeiten gelten zu Hause, dort ist ja die Vertretung
  const daheim = (t) => { const H = A.heimZone(), G = A.hierZone(); if (H === G || !t.z) return t; const a = A.dort(A.augenblick(t.d, t.z, G), H), b = t.bis ? A.dort(A.augenblick(t.d, t.bis, G), H) : null; return Object.assign({}, t, { d: a.d, z: a.z, bis: b ? b.z : '' }); };
  // {k: Schlüssel, art, t, d, de, z, bis, ort, p, wdh, n: so viele Termine, tag: immer am selben Wochentag, notiz, o: hier steht, wer übernimmt, hol(): dasselbe zum Ändern, auf(): öffnet es}
  const sammle = (S) => {
    const Z = A.fort(), h0 = A.heute(); if (!Z || Z.bis < h0 || !S.length) return [];
    const F = new Set(S), weg = Z.von <= h0, von = weg ? h0 : Z.von, drin = (a, b) => a <= Z.bis && (b || a) >= von, L = [], K = new Map(), belegt = new Set(), V = A.z.x.vertreten || {};
    A.alleTermine().forEach((e) => {
      if (!e.d || !F.has(e.p)) return; const t = e.kal ? daheim(e) : A.z.termine[e.id] || e; if (!drin(t.d, t.de)) return; belegt.add(t.p + t.d);
      if (!e.kal) { L.push({ k: 'd' + t.id, art: 'termin', t: t.t, d: t.d, de: t.de, z: t.z, bis: t.bis, ort: t.ort, p: t.p, notiz: t.notiz, o: t, hol: () => A.z.termine[t.id], auf: () => A.terminFrage(t.id) }); return; }
      const k = t.p + '|' + A.terminArt(t.t); if (K.has(k)) K.get(k).l.push(t); else K.set(k, { l: [t], id: e.id });
    });
    // Aus einem abonnierten Kalender kommt dasselbe Treffen oft viele Male. Eine Zeile, eine Vertretung.
    K.forEach((x, k) => { const l = x.l.sort((a, b) => a.d.localeCompare(b.d)), t = l[0], n = l.length, gleich = (f) => l.every((y) => f(y) === f(t)), uhr = gleich((y) => y.z + y.bis); L.push({ k: 'k' + k, art: 'termin', t: gleich((y) => y.t) ? t.t : t.t.replace(/[\s#(]*\d+\)?$/, '') || t.t, d: t.d, de: t.de, z: uhr ? t.z : '', bis: uhr ? t.bis : '', ort: t.ort, p: t.p, n: n > 1 ? n : 0, tag: n > 1 && gleich((y) => A.tag(y.d).getDay()), o: V[k] || {}, hol: () => { const X = A.z.x.vertreten = A.z.x.vertreten || {}; return (X[k] = X[k] || {}); }, auf: () => A.terminFrage(x.id) }); });
    // Zählt eine Seite auf einen Tag, an dem sonst nichts steht, gehört auch der dazu
    S.forEach((id) => A.seite(id).w.forEach((w) => { if (w.typ === 'countdown' && w.o.datum && drin(w.o.datum) && !belegt.has(id + w.o.datum)) L.push({ k: 'c' + w.id, art: 'termin', t: String(w.o.titel || '').replace(/^(?:tage )?bis (?:zum|zur|zu|nach)\s+/i, '') || A.pname(id), d: w.o.datum, p: id, o: w.d, hol: () => { const f = A.findeW(w.id); return f ? f.w.d : {}; }, auf: () => { A.schliesse(); A.geh(id); } }); }));
    Object.values(A.z.todos).forEach((t) => { if (t.ok || t.ablage || !F.has(t.p) || (t.d && (t.d > Z.bis || (t.d < von && !weg && !t.wdh)))) return; L.push({ k: 't' + t.id, art: 'todo', t: t.t, d: t.d, z: t.z, p: t.p, wdh: t.wdh, notiz: t.notiz, o: t, hol: () => A.z.todos[t.id], auf: () => A.todoFrage(t.id) }); });
    return L.sort((a, b) => S.indexOf(a.p) - S.indexOf(b.p) || (a.d || '9').localeCompare(b.d || '9') || (a.z || '').localeCompare(b.z || '') || a.t.localeCompare(b.t, 'de'));
  };
  const frei = (x) => !x.o.vt;
  const leuteAus = (L) => { const M = new Map(); L.forEach((x) => { const [n, id] = wer(x.o), k = A.name2(n); if (!n || n === NIE) return; if (!M.has(k)) M.set(k, { k: k, n: n, id: '', l: [] }); const e = M.get(k); e.l.push(x); if (id && A.z.leute[id]) e.id = id; }); return [...M.values()].map((e) => Object.assign(e, { neu: e.l.filter((x) => !wer(x.o)[2] && !wer(x.o)[3]), raus: e.l.filter((x) => wer(x.o)[2] && !wer(x.o)[3]) })); };
  // Wer im Kontaktbuch steht, meldet sich von dort. Alle anderen zählen nach einer Woche ohne Antwort hier mit.
  const stand = (S) => { const L = sammle(S), P = leuteAus(L); return { L: L, P: P, n: L.length, offen: L.filter(frei).length, neu: P.filter((e) => e.neu.length).length, still: P.filter((e) => !e.id && !e.neu.length && e.raus.some((x) => A.diff(wer(x.o)[2]) <= -WARTEN)).length }; };
  A.vertretungStand = (p) => stand(p ? nur(p) : reihe());
  A.vertretungWort = (z) => (z.offen ? z.offen + ' ohne Vertretung' : z.neu ? (z.neu === 1 ? 'Eine Übergabe schreiben' : z.neu + ' Übergaben schreiben') : z.still ? (z.still === 1 ? 'Eine Zusage fehlt' : z.still + ' Zusagen fehlen') : z.n ? 'Alles verteilt' : '');

  /* ---------- Eintragen ---------- */

  const setz = (x, l) => { const o = x.hol(); if (!o) return; if (l) o.vt = l; else delete o.vt; };
  // w: {n, id}, null heißt: braucht niemanden, undefined: wieder offen. Wer es schon hat, behält seinen Stand.
  const gib = (X, w) => { const l = X.filter((x) => !w || A.name2(wer(x.o)[0]) !== A.name2(w.n)), n = l.length; if (n) A.tu('Vertretung', () => l.forEach((x) => setz(x, w === undefined ? null : w ? [w.n, w.id || '', '', ''] : [NIE])), n > 1 ? { sag: w ? vorname(w.n) + ' ist für ' + n + ' Punkte eingetragen' : w === null ? n + ' Punkte brauchen keine Vertretung' : n + ' Punkte sind wieder offen' } : {}); };
  const klaer = (id) => { const p = A.z.leute[id]; if (p && p.ns === AUTO) { p.ns = ''; delete p.nsd; } };
  const zugesagt = (e) => A.tu('Zugesagt', () => { e.raus.concat(e.neu).forEach((x) => mit(x.hol(), 3, A.heute())); klaer(e.id); }, { sag: vorname(e.n) + ' übernimmt ' + (e.l.length === 1 ? 'einen Punkt. Er steht' : e.l.length + ' Punkte. Sie stehen') + ' nicht mehr in deinem Tag.' });
  const abgesagt = (e) => A.tu('Sagt ab', () => { e.l.forEach((x) => setz(x, null)); klaer(e.id); }, { sag: 'Wieder offen: ' + (e.l.length === 1 ? e.l[0].t : e.l.length + ' Punkte') });

  /* ---------- Die Nachricht ---------- */

  const tagLang = (d, en) => new Intl.DateTimeFormat(en ? 'en-GB' : 'de-DE', { day: 'numeric', month: 'long' }).format(A.tag(d)), tag = (d, en) => (en ? new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).format(A.tag(d)).replace(',', '') : A.dat(d)), rund = (z) => um(z).replace(/:00$/, ''), online = (x) => /^https?:/i.test(x.ort || '');
  // „jeden Montag“, „jeden Monat am 8.“
  const immer = (x, en) => (!x.wdh ? '' : x.wdh === 'tag' ? (en ? 'every day' : 'jeden Tag') : x.wdh === 'monat' ? (en ? 'every month' : 'jeden Monat' + (x.d ? ' am ' + +x.d.slice(8) + '.' : '')) : !x.d ? (en ? 'every week' : 'jede Woche') : (en ? 'every ' : 'jeden ') + (en ? new Intl.DateTimeFormat('en-GB', { weekday: 'long' }).format(A.tag(x.d)) : A.WTL[A.tag(x.d).getDay()]));
  const uhrzeit = (x, en) => (!x.z ? '' : en ? ', ' + um(x.z) + (x.bis ? '–' + um(x.bis) : '') : ', ' + (x.bis ? rund(x.z) + ' bis ' + rund(x.bis) : um(x.z)) + ' Uhr');
  // „- Sa 27.2., 10 bis 22 Uhr: Festival, Aula“ und „- Rednerliste ausfüllen (bis Di 3.3.)“
  const punkt = (x, en, mit) => {
    const wt = A.tag(x.d || A.heute()).getDay(), n = mit && x.notiz && !A.nLeer(x.notiz) ? A.notizText(x.notiz, en) : '';
    const zeile = x.art === 'todo' ? x.t + (x.wdh ? ' (' + immer(x, en) + ')' : x.d ? ' (' + (en ? 'by ' : 'bis ') + tag(x.d, en) + ')' : '') : (x.tag ? (en ? new Intl.DateTimeFormat('en-GB', { weekday: 'long' }).format(A.tag(x.d)) + 's from ' : A.WTL[wt].toLowerCase() + 's ab ') : x.n ? (en ? 'from ' : 'ab ') : '') + (x.tag && !en ? A.dat(x.d, true) : tag(x.d, en)) + (x.de && x.de !== x.d ? (en ? ' to ' : ' bis ') + tag(x.de, en) : '') + uhrzeit(x, en) + ': ' + x.t + (!x.ort ? '' : online(x) ? ' (' + x.ort + ')' : ', ' + x.ort) + (x.n ? ' (' + x.n + (en ? ' dates)' : ' Termine)') : '');
    return '- ' + zeile + (n ? '\n' + n.split('\n').map((y) => (y ? '  ' + y : '')).join('\n') : '');
  };
  const text = (X, e, Z, S, gruss) => {
    const en = S.en, G = [...new Set(X.map((x) => x.p))], da = A.heute() >= Z.von, noch = e.neu.length && e.l.length > e.neu.length, dank = !e.neu.length, name = G.length === 1 ? A.pname(G[0]) : '';
    const wo = Z.ort ? 'in ' + Z.ort : en ? 'away' : 'nicht da', wann = en ? (da ? 'I am ' + wo + ' until ' + tagLang(Z.bis, en) + '.' : 'I will be ' + wo + ' from ' + tagLang(Z.von, en) + ' to ' + tagLang(Z.bis, en) + '.') : da ? 'bis ' + tagLang(Z.bis) + ' bin ich ' + wo + '.' : 'vom ' + tagLang(Z.von) + ' bis ' + tagLang(Z.bis) + ' bin ich ' + wo + '.';
    const bitte = dank ? (en ? 'Thanks for taking over while I am ' + wo + '. Here is everything in one place:' : 'danke, dass du übernimmst, solange ich ' + wo + ' bin. Hier steht noch einmal alles:') : wann + ' ' + (en ? 'Could you ' + (noch ? 'also ' : '') + 'take this over for me in the meantime' + (name ? ' at ' + name : '') + '?' : 'Kannst du in der Zeit ' + (noch ? 'auch noch ' : '') + 'das hier ' + (name ? 'bei ' + name + ' ' : '') + 'für mich übernehmen?');
    const inhalt = name ? X.map((x) => punkt(x, en, !S.kurz)).join('\n') : G.map((g) => A.pname(g) + '\n' + X.filter((x) => x.p === g).map((x) => punkt(x, en, !S.kurz)).join('\n')).join('\n\n');
    return [gruss, bitte, inhalt, dank ? '' : en ? 'Let me know if that works for you.' + (Z.ort ? ' You can still reach me from there.' : '') : 'Sag mir kurz, ob das für dich passt.' + (Z.ort ? ' Du erreichst mich auch von dort.' : ''), en ? 'Best,\nAlex' : 'Viele Grüße\nAlex'].filter(Boolean).join('\n\n');
  };
  const schreib = (e) => {
    A.sagAus(); const Z = A.fort(), X = e.neu.length ? e.neu : e.l, x0 = A.z.leute[e.id], G = [...new Set(X.map((x) => x.p))].map(A.pname); if (!Z || !X.length) return;
    A.nachricht({
      art: 'abgabe', dok: 'vt_' + e.k + X.map((x) => x.k + (x.d || '')).join(), da: () => ({ t: 'Vertretung', d: '', p: X[0].p, notiz: [] }), an: [{ n: e.n, id: e.id, a: x0 ? A.post.adresse(x0) : '', wahl: [] }], en: A.englisch(X.map((x) => x.t).join(' ')), mit: X.some((x) => x.notiz && !A.nLeer(x.notiz)),
      bau: (S, gruss) => ({ b: (S.en ? 'Taking over: ' : 'Vertretung: ') + (G.length > 2 ? G.slice(0, 2).join(', ') + (S.en ? ' and more' : ' und mehr') : G.join(S.en ? ' and ' : ' und ')), x: text(X, e, Z, S, gruss) }),
      // Kommt keine Antwort, meldet sich der Kontakt nach fünf Werktagen von selbst
      raus: !e.neu.length ? null : { tu: () => { X.forEach((x) => { const o = x.hol(); if (o) mit(o, 2, A.heute()); }); const l = A.z.leute[e.id]; if (l && !l.ns && !l.as) { l.ns = AUTO; l.nsd = A.werktage(5); } }, sag: 'Notiert. Kommt die Zusage, tipp auf „Zugesagt“.' }
    });
  };

  /* ---------- Das Fenster ---------- */

  const zeitraum = () => { const Z = A.fort() || {}; A.frage({ titel: 'Wann bist du weg?', werte: { von: Z.von || '', bis: Z.bis || '', ort: Z.ort || '' }, felder: [{ k: 'von', l: 'Von', t: 'datum' }, { k: 'bis', l: 'Bis', t: 'datum' }, { k: 'ort', l: 'Wo', breit: true }], ok: (w) => { if (!w.von || !w.bis || w.bis < w.von) { A.sag('Es braucht einen ersten und einen letzten Tag.'); return; } A.tu('Zeitraum geändert', (z) => { z.x.fort = { von: w.von, bis: w.bis, ort: w.ort.trim() }; }); }, weg: A.z.x.fort ? () => A.tu('Zeitraum entfernt', (z) => { delete z.x.fort; }, { sag: 'Zeitraum entfernt' }) : null }); };
  const zeichen = (e) => h('span.av', { 'aria-hidden': 'true' }, e.n.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase());
  const standVon = (e) => { const am = e.raus.map((x) => wer(x.o)[2]).sort().pop(); return (e.l.length === 1 ? 'ein Punkt' : e.l.length + ' Punkte') + (e.neu.length ? (e.neu.length < e.l.length ? ', davon ' + e.neu.length + ' neu' : '') : e.raus.length ? ', ' + (am === A.heute() ? 'heute' : 'am ' + A.dat(am)) + ' geschrieben' : ', zugesagt'); };
  A.vertretungAuf = (p) => {
    const S = () => reihe(p); let b = null; const oben = h('div.vrto'), kiste = h('div.vrtl'), menschen = h('div.vrtm'), links = h('span.s'), los = h('button.pill.go', { type: 'button', hidden: true });
    const waehle = (knopf, X) => {
      const P = leuteAus(sammle(S())).sort((x, y) => y.l.length - x.l.length), war = X.length === 1 ? wer(X[0].o)[0] : '', selbst = X.every((x) => x.art === 'todo');
      A.menue(knopf, P.slice(0, 6).map((e) => ({ icon: 'user', t: e.n, an: A.name2(war) === e.k, tu: () => gib(X, e) })).concat([{ icon: 'user-plus', t: P.length ? 'Jemand anderes' : 'Person wählen', tu: () => A.werWaehlen({ titel: 'Wer übernimmt?', da: [], frei: true, zuerst: new Set(S()), nimm: (w) => gib(X, w) }) }, '-', { icon: 'x', t: selbst ? (X.length > 1 ? 'Mache ich alle selbst' : 'Mache ich selbst') : 'Keine Vertretung nötig', an: war === NIE, tu: () => gib(X, null) }, war && { icon: 'undo-2', t: 'Wieder offen', tu: () => gib(X, undefined) }]));
    };
    const wann = (x) => (x.wdh ? [h('b', x.wdh === 'tag' ? 'täglich' : !x.d ? 'jede Woche' : x.wdh === 'woche' ? 'jeden ' + A.WT[A.tag(x.d).getDay()] : 'am ' + +x.d.slice(8) + '.'), x.wdh === 'monat' ? 'monatlich' : ''] : x.d ? [h('b', A.dat(x.d)), x.z ? um(x.z) : x.de && x.de !== x.d ? 'bis ' + A.dat(x.de, true) : ''] : 'ohne Tag');
    const zeile = (x) => { const [n, , , ja] = wer(x.o), nie = n === NIE, sub = A.dataliste([x.art === 'todo' ? 'To-do' : x.n ? x.n + ' Termine' + (x.tag ? ', immer ' + A.WTL[A.tag(x.d).getDay()].toLowerCase() + 's' : '') : '', online(x) ? 'online' : x.ort]); return h('div.vrtz.p-' + A.farbe(x.p) + (nie ? '.nie' : ''), h('time', wann(x)), h('button.tdt', { type: 'button', 'data-fk': 'vz' + x.k, onclick: x.auf }, h('b', x.t), sub ? h('small', sub) : ''), h('button.prop' + (!n ? '.offen' : ja ? '.ja' : ''), { type: 'button', 'aria-haspopup': 'menu', 'data-fk': 'vw' + x.k, 'aria-label': (nie ? 'Keine Vertretung nötig: ' : n ? n + ' übernimmt: ' : 'Wer übernimmt: ') + x.t, onclick: (e) => waehle(e.currentTarget, [x]) }, n && !nie ? [ic(ja ? 'check' : 'user'), h('span', vorname(n))] : h('span', nie ? (x.art === 'todo' ? 'ich selbst' : 'nicht nötig') : A.breit() ? 'Wer übernimmt?' : 'Wer?'))); };
    const person = (e) => h('div.vrtp.p-' + A.farbe(e.l[0].p), zeichen(e), h('button.tdt', { type: 'button', disabled: !e.id, 'data-fk': 'vp' + e.k, onclick: () => A.personAuf(e.id) }, h('b', e.n), h('small', standVon(e))), h('span.reihe', e.neu.length ? h('button.pill', { type: 'button', 'data-fk': 'vs' + e.k, onclick: () => schreib(e) }, ic('send'), h('span', 'Schreiben')) : e.raus.length ? h('button.pill', { type: 'button', 'data-fk': 'vj' + e.k, onclick: () => zugesagt(e) }, ic('check'), h('span', 'Zugesagt')) : '', h('button.ik', { type: 'button', 'aria-label': 'Mehr zu ' + e.n, 'aria-haspopup': 'menu', 'data-fk': 'vm' + e.k, onclick: (ev) => A.menue(ev.currentTarget, [e.neu.length ? { icon: 'check', t: 'Hat schon zugesagt', tu: () => zugesagt(e) } : { icon: 'send', t: e.raus.length ? 'Noch einmal schreiben' : 'Überblick schicken', tu: () => schreib(e) }, { icon: 'undo-2', t: 'Sagt ab, alles wieder offen', tu: () => abgesagt(e) }]) }, ic('ellipsis'))));
    const mal = () => {
      const Z = A.fort(), z = stand(S()), L = z.L, naechste = z.P.find((e) => e.neu.length);
      A.prop.mal(oben, Z ? h('button.prop', { type: 'button', 'data-fk': 'vzeit', title: 'Zeitraum ändern', onclick: zeitraum }, ic('plane'), h('span', A.dat(Z.von) + ' bis ' + A.dat(Z.bis) + (Z.ort ? ' in ' + Z.ort : ''))) : '');
      A.prop.mal(kiste, ...(!Z ? [A.leer('Wann bist du weg? Dann steht hier alles, was in die Zeit fällt und noch niemand übernimmt.', 'Zeitraum eintragen', zeitraum)] : !L.length ? [h('p.leerw', Z.bis < A.heute() ? 'Du bist wieder da. Was offen blieb, steht wieder bei dir.' : 'In diese Zeit fällt nichts, was jemand übernehmen müsste.')] : [...new Set(L.map((x) => x.p))].map((g) => {
        const l = L.filter((x) => x.p === g), o = l.filter(frei); return h('section.p-' + A.farbe(g), h('header', h('i.dot'), h('h3', A.pname(g)), h('span.sp'), l.length > 1 ? h('button.lnk', { type: 'button', 'aria-haspopup': 'menu', 'data-fk': 'va' + g, onclick: (e) => waehle(e.currentTarget, o.length ? o : l) }, o.length && o.length < l.length ? 'Rest an …' : 'Alles an …') : ''), l.map(zeile));
      })));
      A.prop.mal(menschen, ...(z.P.length ? [h('h3', 'Übergaben')].concat(z.P.map(person)) : []));
      links.textContent = A.vertretungWort(z); links.parentNode.hidden = !L.length; los.hidden = !naechste; if (naechste) { los.replaceChildren(ic('send'), h('span', 'An ' + vorname(naechste.n) + ' schreiben')); los.onclick = () => schreib(naechste); }
      b.el.style.setProperty('--mu', (L.length ? Math.round(innerHeight - los.parentNode.getBoundingClientRect().top + 8) : 24) + 'px'); // die Meldung liegt über der Leiste mit dem Knopf, nicht darauf
    };
    b = A.blatt({ titel: 'Vertretung', klasse: 'mittel.vrtb', inhalt: [oben, kiste, menschen], fuss: [links, h('span.sp'), los], beimZu: () => A.beiMale.delete(mal) });
    mal(); A.beiMale.add(mal); return b;
  };

  // Steht im Termin und im To-do, sobald jemand eingetragen ist. Liegt das Fenster „Vertretung“ schon darunter, geht es dorthin zurück.
  A.vertretungChip = (t) => { const w = A.vertritt(t); return w ? h('button.prop', { type: 'button', 'data-fk': 'prvt', title: 'Zur Vertretung', onclick: (e) => { const d = e.currentTarget.closest('dialog'); if (document.querySelector('dialog.vrtb')) d.close(); else A.vertretungAuf(t.p); } }, ic(t.vt[3] ? 'user-check' : 'user'), h('span', w)) : ''; };

  /* ---------- Auf der Seite und auf Home ---------- */

  // Der Block „Vertretung“: was noch offen ist und wer schon etwas übernimmt
  A.vertretungBlock = (p) => {
    const Z = A.fort(), z = stand(nur(p)), auf = () => A.vertretungAuf(p); if (!Z) return A.leer('Wann bist du weg? Dann steht hier, was noch niemand übernimmt.', 'Zeitraum eintragen', zeitraum);
    if (!z.n) return h('p.leerw', Z.bis < A.heute() ? 'Gerade braucht es keine Vertretung.' : 'Solange du ' + (Z.ort ? 'in ' + Z.ort : 'weg') + ' bist, steht hier nichts an.');
    const o = z.L.filter(frei); return { r: h('button.lnk', { type: 'button', 'data-fk': 'vauf', onclick: auf }, z.offen ? 'Verteilen' : 'Öffnen', ic('chevron-right')), el: h('div.rolle.vrtk', o.length ? A.zeile({ onclick: auf, 'data-fk': 'voffen' }, h('span.av.avf', { 'aria-hidden': 'true' }, ic('circle-dashed')), h('span', h('b', z.offen + ' ohne Vertretung'), h('small', o.slice(0, 3).map((x) => x.t).join(', ')))) : '', z.P.map((e) => A.zeile({ class: 'p-' + A.farbe(e.l[0].p), onclick: auf, 'data-fk': 'vk' + e.k }, zeichen(e), h('span', h('b', e.n), h('small', standVon(e)))))) };
  };
  // Ab vier Wochen vor dem Aufbruch eine Zeile, unterwegs nur noch, was in den nächsten zwei Wochen niemand übernimmt
  A.vertretungZeilen = (p, hier) => {
    const Z = A.fort(), h0 = A.heute(); if (!Z || Z.bis < h0 || A.diff(Z.von) > VORHER) return []; const T = mitBlock().filter((s) => !p || s.id === p), weg = Z.von <= h0; if (!T.length) return [];
    const z = stand(T.flatMap((s) => nur(s.id))), da = weg ? z.L.filter((x) => frei(x) && x.d && A.diff(x.d) <= 14) : z.L.filter((x) => frei(x) || (!z.offen && wer(x.o)[0] !== NIE && !wer(x.o)[3])), n = weg ? da.length : z.offen + z.neu + z.still; if (!n) return [];
    const W = T.filter((s) => s.id !== hier && da.some((x) => A.familie(s.id).includes(x.p)));
    return [h('div.td.nah.p-' + (W.length === 1 ? W[0].farbe : 'home'), h('span.kzi', ic('user-check')), h('button.tdt', { type: 'button', 'data-fk': 'kvt', onclick: () => A.vertretungAuf(p) }, h('b', weg ? n + ' ohne Vertretung' : A.vertretungWort(z)), h('small', h('span.wo', A.dataliste([weg ? 'in den nächsten zwei Wochen' : Z.ort || 'solange du weg bist', W.length > 2 ? W.length + ' Bereiche' : W.map((s) => s.name).join(', ')])))), h('small.in', weg ? '' : A.wann(Z.von)), ic('chevron-right', 'zr-r'))];
  };
})();
