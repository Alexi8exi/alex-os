/* Alex OS: Wo Meeting-Notizen liegen. Bei einem eigenen Termin im Termin selbst, bei einem aus Google daneben in x.meeting_…, ohne Termin beim Projekt.
   x.meeting_…: {id, k: Nummer des Termins im Kalender, t, d, z, p, b: Blöcke, am}. Jede Änderung legt ein neues Objekt an.
   Dazu die Liste zum Ankreuzen, der Knopf „3 To-dos daraus“, die letzte Notiz und die Zeile auf der Projektseite. */
'use strict';
(() => {
  const DOK = 'meeting_', LANG = 150000, jetzt = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); }, um = (z) => String(z || '').replace(/^0/, '');
  const alle = () => Object.keys(A.z.x).filter((k) => k.startsWith(DOK) && A.z.x[k] && A.z.x[k].id).map((k) => A.z.x[k]), kopien = () => Object.values(A.z.termine).filter((t) => t.kopie && t.notiz);
  A.meetingNotizen = alle;
  const am = (d) => (Math.abs(A.diff(d)) < 2 ? A.wann(d) : A.dat(d)), schluss = (d) => am(d).replace(/\.$/, ''); // am Ende eines Satzes ohne den Punkt des Datums
  // Ab einer Viertelstunde vorher ist ein Termin dran
  A.begonnen = (t) => t.d < A.heute() || (t.d === A.heute() && (!t.z || A.min(t.z) - 15 <= jetzt()));

  /* ---------- Welche Notiz gehört zu welchem Termin? ---------- */

  // Woran der Kalender merkt, dass sich an den Notizen etwas geändert hat. Jede Änderung ist ein neues Objekt, auch eine vom anderen Gerät, deren Zeit älter sein kann.
  const nummern = new WeakMap(); let nr = 0; const nummer = (m) => { if (!nummern.has(m)) nummern.set(m, nr += 1); return nummern.get(m); };
  A.meetingStempel = () => [alle().map(nummer), kopien().map((t) => [t.id, t.d, t.t, t.notiz])];
  // Zuerst zählt die Nummer im Kalender, sonst Tag und Titel. Eine Kopie aus der Startdatei gibt ihre Notiz an den echten Termin weiter.
  A.meetingFinder = (l) => {
    const da = new Set(l.map((e) => e.k).filter(Boolean)), M = alle(), such = (t) => t.d + '|' + A.terminArt(t.t), K = new Map(M.filter((m) => m.k).map((m) => [m.k, m])), T = new Map(M.filter((m) => !da.has(m.k)).map((m) => [such(m), m])), E = new Map(kopien().map((t) => [such(t), t]));
    return (e) => { const m = (e.k && K.get(e.k)) || T.get(such(e)), t = m ? null : E.get(such(e)); return m ? { notiz: m.b, nk: m.id } : t ? { notiz: t.notiz, nt: t.id } : null; };
  };
  // Schreibt die Notiz eines Termins, gleich ob eigener oder aus dem Kalender. Läuft in A.tu oder A.leise.
  A.notizAn = (t, b) => {
    const e = A.z.termine[t.nt || t.id], leer = A.nLeer(b); if (e) { if (leer) delete e.notiz; else e.notiz = b; if (!leer && A.begonnen(A.oertlich(e))) e.mn = 1; return; } // mn: eine Notiz aus dem Meeting, nicht nur eine Bemerkung davor
    const id = t.nk || (t.nk = t.k || A.neu()), p = (A.termin(t.id) || t).p; if (leer) delete A.z.x[DOK + id]; else A.z.x[DOK + id] = Object.assign({}, A.z.x[DOK + id], { id: id, k: t.k || '', t: t.t, d: t.d, z: t.z || '', p: p, b: b, am: Date.now() });
  };
  const notizVon = (t) => { const e = A.z.termine[t.nt || t.id]; return e ? e.notiz || '' : (A.z.x[DOK + (t.nk || t.k)] || {}).b || t.notiz || ''; };

  // Alle Meeting-Notizen, die neueste zuerst: {t, d, z, p, b, auf}
  A.meetingListe = (p) => {
    const F = p ? new Set(A.familie(p)) : null, da = new Set(), l = [];
    A.alleTermine().forEach((e) => { if (e.nk) da.add(e.nk); if (e.notiz && (e.nk || e.mn || (A.z.termine[e.nt] || {}).mn) && !A.nLeer(e.notiz)) l.push({ t: e.t, d: e.d, z: e.z, p: e.p, b: e.notiz, auf: () => A.terminFrage(e.id) }); });
    alle().forEach((m) => { if (!da.has(m.id)) l.push({ t: m.t, d: m.d, z: m.z, p: m.p, b: m.b, frei: m.id, auf: () => A.meetingAuf(m.id) }); });
    return l.filter((x) => !F || F.has(x.p)).sort((a, b) => (b.d + (b.z || '')).localeCompare(a.d + (a.z || '')));
  };

  /* ---------- Welcher Termin war es? ---------- */

  const LEER = new Set('meeting treffen termin besprechung call sync weekly daily team runde notizen notiz protokoll mit und the der die das für zum zur von with and for'.split(' '));
  const worte = (t) => [...new Set((String(t || '').toLowerCase().match(/[\p{L}\d]{3,}/gu) || []).filter((w) => !LEER.has(w)))], gleichT = (a, b) => { const x = A.name2(a), y = A.name2(b); return !x || !y ? 0 : x === y ? 100 : (x.length > 5 && y.includes(x)) || (y.length > 5 && x.includes(y)) ? 60 : 0; };
  const titelPunkte = (t, M) => { if (!M.t) return 0; const w = worte(M.t), v = worte(t.t); return Math.max(gleichT(t.t, M.t), Math.min(75, w.filter((x) => v.includes(x)).length * 25)); };
  const punkte = (t, M) => {
    const n = A.diff(t.d); if ((n > 0 && t.d !== M.d) || A.zeitraum(t)) return 0; const s = titelPunkte(t, M); if (M.d ? t.d !== M.d : n < -7) return 0; let x = s + (M.p && M.p === t.p ? 12 : 0) + (M.z && t.z && Math.abs(A.min(M.z) - A.min(t.z)) < 31 ? 30 : 0) + (t.z ? 0 : -25) + n * 4;
    if (!s && !M.vage && worte(M.t).length) x -= 20; if (n === 0 && t.z) { const j = jetzt(), a = A.min(t.z), e = t.bis ? A.min(t.bis) : a + 60; x += j < a - 15 ? -30 : j <= e + 90 ? 35 : 10; } return x;
  };
  const passende = (M) => A.alleTermine().map((t) => [punkte(t, M), t]).filter((x) => x[0] > 0).sort((a, b) => b[0] - a[0]);
  // M: {t, d, z, p, vage}. streng: Der Titel muss passen, nur dass gerade ein Termin war, genügt nicht.
  A.meetingTermin = (M, streng) => { const b = passende(M)[0]; return b && (streng ? titelPunkte(b[1], M) >= 50 : b[0] >= 30) ? b[1] : null; };
  // Zur Wahl stehen die passenden und alles, was an diesem Tag schon war
  A.meetingTermine = (M) => { const l = passende(M).map((x) => x[1]), d = M.d || A.heute(); return [...new Map(l.concat(A.alleTermine().filter((t) => t.d === d && t.z && A.begonnen(t))).map((t) => [t.id, t])).values()].slice(0, 7); };

  /* ---------- Aus dem Text wird die Notiz ---------- */

  const block = (a, t, mehr) => Object.assign({ i: A.neu(), a: a, t: t }, mehr || {});
  // Ein Gespräch Wort für Wort steht zugeklappt unter dem, was daraus folgt
  const mitschrift = (zeilen) => { const n = Math.ceil(zeilen.length / 400), l = []; for (let i = 0; i < zeilen.length; i += n) l.push(block('p', zeilen.slice(i, i + n).join('\n'), { e: 1 })); return [block('au', 'Mitschrift', { zu: 1 })].concat(l); };
  const mitTabelle = (l) => l.flatMap((z, i) => { const tab = (x) => /\S\t+\S/.test(x || ''), n = (x) => x.split('\t').length; if (!tab(z) || PUNKTE.test(z) || !(tab(l[i - 1]) || tab(l[i + 1]))) return [z]; const r = '| ' + z.trim().split('\t').map((x) => x.trim().replace(/\|/g, '/')).join(' | ') + ' |'; return tab(l[i - 1]) ? [r] : [r, '|' + ' --- |'.repeat(n(z.trim()))]; }), PUNKTE = /^\s*(?:[-*+•–—·●○]|\d{1,2}[.)])\s/;
  // titel: So heißt der Termin schon, dann fällt die Titelzeile weg. Aus Kästchen werden Punkte, abgehakt wird auf der To-do-Liste.
  const bloecke = (M, titel) => {
    const weg = new Set(!M.t || titel === true || gleichT(titel, M.t) ? M.weg : []), K = new Set(M.koepfe), l = M.text.replace(/\r/g, '').split('\n');
    if (M.mitschrift) { const t = [M.kurz || ''].concat((M.gelesen || []).some((x) => x.art === 'fest') ? ['### Beschlossen'].concat(M.gelesen.filter((x) => x.art === 'fest').map((x) => '- ' + x.t)) : [], (M.gelesen || []).some((x) => x.o) ? ['### Aufgaben'].concat(M.gelesen.filter((x) => x.o).map((x) => '- ' + (x.wer ? x.wer + ': ' : '') + x.t + (x.o.d ? ' (' + A.dat(x.o.d) + ')' : ''))) : []); return A.nAusText(t.join('\n')).concat(mitschrift(l.filter((z, i) => z.trim() && !weg.has(i)))); }
    let t = mitTabelle(l.map((z, i) => (weg.has(i) ? '' : K.has(i) && z.trim().length < 90 && !/^\s*\||\t/.test(z) ? '### ' + z.trim().replace(/^#+\s*/, '').replace(/^\*\*(.*?)\*\*:?$/, '$1').replace(/^[-*+•]\s+/, '').replace(/:$/, '') : z.replace(/^(\s*)[-*+•]?\s*\\?\[([ xX]?)\\?\]\s+/, (a, e, x) => e + '- ' + (/x/i.test(x) ? '✓ ' : '')).replace(/^(\s*)[☐🔲⬜]\s*/u, '$1- '))));
    if (t.filter((z) => z.trim()).length > 700) { const n = Math.ceil(t.length / 600), k = []; for (let i = 0; i < t.length; i += n) k.push(block('p', t.slice(i, i + n).join('\n').trim())); return k.filter((b) => b.t); }
    t = t.join('\n').replace(/^\s+/, ''); return A.nAusText(t);
  };
  // Hängt an, was noch nicht dasteht. Wer dieselbe Notiz zweimal einfügt, bekommt sie nicht doppelt.
  // Eine Überschrift oder ein Aufklapper kommt nur mit, wenn darunter etwas Neues steht.
  const dazu = (alt, neu) => {
    const l = A.nb(alt), k = (b) => A.name2(b.z ? JSON.stringify(b.z) : A.nKlar(b.t)), S = new Set(l.map(k).filter((x) => x.length > 3)), stufe = (b) => (b.a === 'au' ? 4 : /^h\d$/.test(b.a) ? +b.a[1] : 0), aus = []; let offen = [];
    if (A.nLeer(l)) return neu; neu.forEach((b) => { const s = stufe(b), t = k(b); if (!b.e) offen = offen.filter((x) => (s ? stufe(x) < s : stufe(x) < 4)); if (s) { offen.push(b); return; } if (!t || S.has(t)) return; aus.push(...offen, b); offen = []; }); return aus.length ? l.concat(aus) : l;
  };

  // Legt alles in einem Schritt ab: die Notiz an den Termin, sonst zum Projekt, sonst zu den Gedanken, dazu die angekreuzten To-dos
  A.meetingAblegen = (M, t, p, todos) => {
    if (M.text.length > LANG) { A.sag('Das ist zu lang für eine Notiz. Füg es in zwei Teilen ein.'); return false; }
    const zuP = p && p !== 'home' ? p : '', tag = M.d || A.heute(), n = todos.length, art = (x) => A.terminArt(x.t) + x.d + x.p; let wo = '';
    A.tu('Meeting abgelegt', (z) => {
      todos.forEach((o, i) => A.neuesTodo(Object.assign({}, o, { nr: Date.now() + i })));
      if (t) { A.notizAn(t, dazu(notizVon(t), bloecke(M, t.t))); if (A.z.termine[t.nt || t.id]) A.z.termine[t.nt || t.id].mn = 1; wo = 'am Termin'; return; }
      if (!zuP) { A.denk(z, [{ t: M.text.trim() }]); wo = 'bei deinen Gedanken'; return; }
      const neu = { id: A.neu(), k: '', t: M.t || 'Meeting', d: tag, z: M.z || '', p: zuP }, alt = alle().find((m) => !m.k && art(m) === art(neu)), m = alt || neu; z.x[DOK + m.id] = Object.assign({}, m, { b: dazu(m.b, bloecke(M, true)), am: Date.now() }); wo = 'bei ' + A.pname(zuP);
    }, { get sag() { return (n ? zahl(n) + ' angelegt, die' : 'Die') + ' Notiz liegt ' + wo; } });
    return true;
  };
  const zahl = (n) => n + (n === 1 ? ' To-do' : ' To-dos');

  /* ---------- Eine Mitschrift ohne Gliederung liest das Sprachmodell im eigenen Speicher ---------- */

  const AUFTRAG = `Du liest die Mitschrift eines Meetings und antwortest nur mit JSON. Du liest für Alex. "ich" ist immer die Person, die gerade spricht.

- titel: worum es ging, höchstens fünf Wörter. Leer, wenn es nicht klar ist.
- kurz: zwei kurze Sätze, was besprochen wurde.
- beschluesse: was am Ende feststand, je ein kurzer Satz. Vorschläge, die niemand bestätigt hat, gehören nicht dazu.
- aufgaben: was jemand nach dem Meeting tun soll. Was schon erledigt ist, gehört nicht dazu.
  - wer: der Vorname der Person, die es tut. "Alex", wenn Alex es zugesagt hat oder alle gemeint sind. Leer, wenn niemand genannt ist.
  - was: höchstens acht Wörter, am Ende ein Verb, ohne Namen der Person und ohne Tag.
  - wann: die Worte für Tag und Uhrzeit genau so, wie sie gesagt wurden, sonst leer.

Erfinde nichts dazu. Schreib in der Sprache des Meetings.

Beispiel
Mia: Dann nehmen wir den kleinen Saal. Alex: Gut, ich rufe morgen den Hausmeister an. Tom: Und ich mach die Plakate.
Antwort: {"titel":"Saal und Plakate","kurz":"Es ging um den Saal für die Feier. Die Aufgaben sind verteilt.","beschluesse":["Gefeiert wird im kleinen Saal"],"aufgaben":[{"wer":"Alex","was":"Hausmeister anrufen","wann":"morgen"},{"wer":"Tom","was":"Plakate machen","wann":""}]}`;
  const wort = { type: 'string' }, ding = (p) => ({ type: 'object', properties: p, required: Object.keys(p), additionalProperties: false }), FORM = ding({ titel: wort, kurz: wort, beschluesse: { type: 'array', items: wort }, aufgaben: { type: 'array', items: ding({ wer: wort, was: wort, wann: wort }) } });
  const gelesen = new Map(); let fragen = 0;
  // Gibt den Stand zurück: laeuft, da (mit l, t, kurz), leer oder aus (kein Netz, kein Speicher). Was im Text gar nicht vorkommt, zählt nicht.
  A.meetingModell = (M, p, fertig) => {
    const da = gelesen.get(M.text); if (da && (da.stand !== 'leer' || Date.now() - da.am < 6e4)) { if (da.stand === 'laeuft') da.sag.add(fertig); return da; } if (!A.modellKann() || fragen > 11) return { stand: 'aus' };
    const x = { stand: 'laeuft', p: p, sag: new Set([fertig]) }, tag = M.d ? A.tag(M.d).getTime() : 0, K = new Set(A.kern(M.text)), echt = (s) => { const w = A.kern(s); return !w.length || w.filter((y) => K.has(y)).length * 2 >= w.length; }; gelesen.set(M.text, x);
    const teile = [[]]; let n = 0; M.text.split('\n').forEach((z) => { if (n + z.length > 24000) { teile.push([]); n = 0; } teile[teile.length - 1].push(z); n += z.length + 1; });
    (async () => {
      const aus = []; for (const l of teile.slice(0, 7)) { fragen += 1; const o = await A.frageModell('meeting', AUFTRAG, l.join('\n'), FORM, 3000, (o) => (Array.isArray(o.aufgaben) ? o : null), 90000); if (o) aus.push(o); }
      if (!aus.length) throw new Error('leer'); const da = new Set(), neu = (s) => { const k = A.name2(s); if (!k || da.has(k)) return false; da.add(k); return true; }, s = (t) => String(t || '').replace(/\s+/g, ' ').trim();
      x.t = s(aus[0].titel).slice(0, 80); x.kurz = aus.map((o) => s(o.kurz)).filter(Boolean).join(' ').slice(0, 900);
      x.l = aus.flatMap((o) => (o.aufgaben || []).map((a) => [s(a && a.wer), s(a && a.was).slice(0, 160), s(a && a.wann)])).filter((a) => a[1] && echt(a[1]) && neu(a[1])).map((a) => A.meetingEintrag(a[0], a[1] + (a[2] ? ' ' + a[2] : ''), p, tag)).concat(aus.flatMap((o) => (Array.isArray(o.beschluesse) ? o.beschluesse : []).map((b) => s(b).slice(0, 240))).filter((b) => b && echt(b) && neu(b)).map((b) => ({ art: 'fest', t: b, unter: [] })));
      x.stand = 'da';
    })().catch(() => { x.stand = 'leer'; x.am = Date.now(); }).then(() => { const l = [...x.sag]; x.sag.clear(); l.forEach((f) => f(x)); }); return x;
  };
  // Nimmt auf, was das Modell gefunden hat. p: Wählst du danach ein anderes Projekt, gehen die Aufgaben mit.
  A.meetingMit = (M, x, p) => { if (x && x.stand === 'da') { M.l = M.gelesen = x.l.map((y) => (y.o && p && y.o.p === x.p ? Object.assign({}, y, { o: Object.assign({}, y.o, { p: p }) }) : y)); M.kurz = x.kurz; if (!M.t) { M.t = x.t; M.vage = true; } } return M; }; // vage: Diesen Titel hat sich das Modell ausgedacht, er spricht nicht gegen einen Termin

  /* ---------- Die Liste zum Ankreuzen ---------- */

  // an: Map mit dem, was du umgeschaltet hast. p: Das Projekt steht oben schon, hier nur, wenn es ein anderes ist.
  A.meetingWahl = (M, an) => M.l.filter((x) => x.o).map((x, i) => { const nr = i + '|' + x.t; return { x: x, nr: nr, an: an.has(nr) ? an.get(nr) : x.art === 'tun' && !x.da && !x.ok }; });
  A.meetingZeilen = (M, W, an, p, mal, kurz) => {
    const zeile = (w) => { const o = w.x.o, wer = w.x.wer && !(w.x.art === 'andere' && w.x.t.startsWith(w.x.wer.split(',')[0])) ? (w.x.art === 'tun' ? 'mit ' : '') + w.x.wer : ''; return h('label.zl.p-' + A.farbe(o.p) + (w.an ? '' : '.aus'), h('input', { type: 'checkbox', checked: w.an, 'data-fk': 'mt' + w.nr, onchange: (e) => { an.set(w.nr, e.target.checked); mal(); } }), h('span', h('b', w.x.t), h('small', A.dataliste([wer, o.d ? am(o.d) : '', o.z ? A.uhrText(o) + ' Uhr' : '', o.p !== p ? A.pname(o.p) : '', w.x.ok ? 'schon erledigt' : w.x.da ? 'steht schon auf deiner Liste' : '', o.notiz ? 'mit Notiz' : ''])))); };
    const ich = W.filter((w) => w.x.art === 'tun'), sie = W.filter((w) => w.x.art === 'andere'), B = M.l.filter((x) => x.art === 'fest'), n = M.l.length - W.length - B.length, was = [B.length ? B.length + (B.length === 1 ? ' Beschluss' : ' Beschlüsse') : '', n ? n + (n === 1 ? ' weitere Zeile' : ' weitere Zeilen') : ''].filter(Boolean).join(' und ');
    return [lage(M), ich.length ? h('div.mtg', { role: 'group', 'aria-label': 'Für dich' }, ich.map(zeile)) : '', sie.length ? h('h3.mtk', 'Für andere') : '', sie.length ? h('div.mtg', { role: 'group', 'aria-label': 'Für andere' }, sie.map(zeile)) : '', !kurz && M.gelesen && B.length ? h('h3.mtk', 'Beschlossen') : '', !kurz && M.gelesen && B.length ? h('ul.mtb', B.map((x) => h('li', x.t))) : '', !kurz && !M.mitschrift && was ? h('p.mtl', was + (B.length + n === 1 ? ' steht' : ' stehen') + ' in der Notiz.') : ''].filter(Boolean);
  };
  // Was das Sprachmodell gerade tut, oder dass für dich nichts dabei ist
  const LAGE = { laeuft: 'Das Sprachmodell liest die Mitschrift …', aus: 'Aufgaben in einer Mitschrift findet nur das Sprachmodell, und das ist gerade nicht erreichbar. Die Notiz geht trotzdem.', leer: 'Das Sprachmodell hat gerade nicht geantwortet. Die Notiz geht trotzdem.', da: 'Für dich ist keine Aufgabe dabei.' };
  const lage = (M) => { const s = M.mitschrift && M.x ? M.x.stand : 'da'; return s !== 'da' || !M.l.some((y) => y.art === 'tun') ? h('p.mtl', { role: 'status' }, LAGE[s]) : ''; };

  /* ---------- Unter einer Notiz: To-dos daraus ---------- */

  // Trennt eine zugeklappte Mitschrift vom Rest, sonst würde jeder Satz daraus gelesen
  const ohneMitschrift = (b) => { const l = [], m = []; let in1 = -1; A.nb(b).forEach((x) => { if (in1 >= 0 && (x.e || 0) > in1) { m.push(A.nKlar(x.t)); return; } in1 = x.a === 'au' && A.nKlar(x.t) === 'Mitschrift' ? x.e || 0 : -1; if (in1 < 0) l.push(x); }); return [l, m.join('\n')]; };
  const lies = (t, b) => { const [l, m] = ohneMitschrift(b), M = A.nLeer(l) ? null : A.liesMeeting(A.nAlsText(l), t.p, { immer: true, d: t.d }); if (M && !M.mitschrift && (M.l.some((x) => x.o) || !m)) return M; const X = m ? A.liesMeeting(m, t.p, { immer: true, d: t.d }) : M; if (X) { X.mitschrift = true; X.l = []; } return X; };
  // Der Knopf steht nur da, wenn etwas für dich drinsteckt, das noch nicht auf der Liste ist
  A.meetingKnopf = (t, hole) => {
    let uhr = 0; const k = h('button.pill.mtd', { type: 'button', hidden: true, 'data-fk': 'mtd', onclick: () => A.meetingTodos(t, hole()) }, ic('list-checks'), h('span'));
    const schau = () => { const b = hole(), M = A.nLeer(b) ? null : lies(t, b), n = M ? M.l.filter((x) => x.art === 'tun' && !x.da && !x.ok).length : 0; k.hidden = !n && !(M && M.mitschrift && A.modellKann()); k.lastChild.textContent = n ? zahl(n) + ' daraus' : 'To-dos suchen'; };
    k.frisch = () => { clearTimeout(uhr); uhr = setTimeout(schau, 400); }; schau(); return k;
  };
  A.meetingTodos = (t, b) => {
    const M = lies(t, b), an = new Map(), kiste = h('div.nliste.mtliste'); if (!M) return;
    const mal = () => { M.x = M.mitschrift ? A.meetingModell(M, t.p, mal) : null; A.meetingMit(M, M.x); const W = A.meetingWahl(M, an), n = W.filter((w) => w.an).length, fk = kiste.contains(document.activeElement) ? document.activeElement.dataset.fk : ''; kiste.replaceChildren(...A.meetingZeilen(M, W, an, t.p, mal, true)); if (fk) { const e = [...kiste.querySelectorAll('[data-fk]')].find((q) => q.dataset.fk === fk); if (e) e.focus({ preventScroll: true }); } go.disabled = !n; go.lastChild.textContent = n ? zahl(n) + ' anlegen' : 'Anlegen'; go.W = W; };
    const go = h('button.pill.go', { type: 'button', onclick: () => { const l = go.W.filter((w) => w.an).map((w) => w.x.o); B.zu(); A.tu(zahl(l.length) + ' angelegt', () => l.forEach((o, i) => A.neuesTodo(Object.assign({}, o, { nr: Date.now() + i }))), { sag: zahl(l.length) + ' angelegt' }); } }, ic('circle-check'), h('span'));
    const B = A.blatt({ titel: 'To-dos aus der Notiz', klasse: 'klein.mttb', inhalt: kiste, fuss: [h('span.sp'), go], beimZu: () => A.beiMale.delete(mal) }); A.beiMale.add(mal); mal();
  };

  /* ---------- Im Fenster des Termins ---------- */

  // Bei Terminen, die sich wiederholen: ein Tipp zu dem, was letztes Mal war
  A.letzteNotiz = (t) => { const v = A.meetingListe().find((x) => x.d < t.d && A.terminArt(x.t) === A.terminArt(t.t)); return v ? h('button.lnk.mtv', { type: 'button', onclick: v.auf }, ic('history'), 'Letzte Notiz, ' + am(v.d)) : ''; };
  // Eine Notiz ohne Termin, oder der Termin steht nicht mehr im Kalender
  A.meetingAuf = (id) => {
    const M = () => A.z.x[DOK + id], m = M(); if (!m) return; const setz = (o) => { if (M()) A.z.x[DOK + id] = Object.assign({}, M(), o, { am: Date.now() }); }, knopf = A.meetingKnopf(m, () => (M() || m).b);
    const b = A.frage({ titel: 'Meeting-Notiz', werte: { t: m.t, d: m.d, p: m.p, notiz: m.b }, pflicht: 't', felder: [{ k: 't', l: 'Meeting', breit: true, erst: false }, { k: 'd', l: 'Tag', t: 'datum' }, { k: 'p', l: 'Projekt', t: 'seite' }, { k: 'notiz', l: 'Notiz', t: 'notiz', leise: (l) => { A.leise('mt' + id, () => { if (A.nLeer(l)) return; setz({ b: l }); }); knopf.frisch(); } }], mehr: () => knopf,
      ok: (n) => A.tu('Notiz geändert', () => setz({ t: n.t.trim(), d: n.d || m.d, p: n.p })), weg: () => A.tu('Notiz entfernt', () => { A.wegwerfen('meeting', m.t, M()); delete A.z.x[DOK + id]; }, { sag: 'Notiz entfernt' }), zu: () => A.beiMale.delete(mit) }), ed = b.el.querySelector('.nedit'), mit = () => { if (!M()) { b.zu(); return; } ed.nz.lade(M().b); knopf.frisch(); }; A.beiMale.add(mit);
  };
  A.meetingListeAuf = (p) => {
    const kiste = h('div'), mal = () => { const l = A.meetingListe(p); kiste.replaceChildren(...(l.length ? l.slice(0, 200).map((x) => A.zeile({ class: 'p-' + A.farbe(x.p), onclick: x.auf }, ic('notebook-pen'), h('span', h('b', x.t), h('small', A.dataliste([am(x.d) + (x.z ? ', ' + um(x.z) : ''), p || x.p === 'home' ? '' : A.pname(x.p), A.nKurz(x.b)]))), ic('chevron-right', 'zr-r'))) : [h('p.s', 'Noch keine. Füg deine Notizen unter „Neu“ ein, oder schreib sie direkt in den Termin.')])); };
    mal(); A.beiMale.add(mal); A.blatt({ titel: 'Meeting-Notizen' + (p ? ': ' + A.pname(p) : ''), klasse: 'klein.mtlb', inhalt: kiste, beimZu: () => A.beiMale.delete(mal) });
  };
  // Drei Wochen lang eine leise Zeile auf der Projektseite, danach helfen Suche und Liste
  A.meetingZeile = (s) => { const l = s.id === 'home' ? [] : A.meetingListe(s.id); return l.length && A.diff(l[0].d) > -22 ? A.leiseZeile('notebook-pen', l.length === 1 ? 'Meeting-Notiz' : l.length + ' Meeting-Notizen', l[0].t + ', ' + schluss(l[0].d), 'mtz', () => (l.length === 1 ? l[0].auf() : A.meetingListeAuf(s.id))) : ''; };
})();
