/* Alex OS: Aus einer Notiz wird eine fertige Mail oder Nachricht. Feste Regeln setzen sie zusammen, das geht auch ohne Netz:
   Beschlüsse, nächste Schritte mit Name und Tag, offene Fragen. Was sonst in der Notiz steht, bleibt erst einmal weg, es könnte nur für dich sein.
   Verschickt wird hier nichts. Die Knöpfe geben den Text nur weiter: an die Mail-App, an das Teilen-Menü oder in die Zwischenablage. */
'use strict';
(() => {
  const MERK = 'nachricht', TAG = 864e5, MAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/, um = (z) => String(z || '').replace(/^0/, '');

  /* ---------- Was in der Notiz steckt ---------- */

  const verabredet = (b) => A.nStuecke(b.t).filter((s) => /^termin:/.test(s[2] || '') && A.nWann(s[2])).map((s) => A.z.termine[s[2].slice(7)]);
  // „Nachfassen: Tom schickt das Angebot“ ist deine Erinnerung. Für die anderen heißt es: Tom schickt das Angebot. Der Tag dazu ist deiner, nicht seiner.
  const alsSchritt = (b) => { const T = A.nTodo(b), m = T && T.wer ? /^Nachfassen(?: bei [^:]+)?: (.+)$/.exec(T.t) : null; return m ? { wer: T.wer, t: m[1] } : { wer: T && T.wer ? T.wer : 'Alex', t: T ? T.t : A.nKlar(b.t), d: T && T.d, z: T && T.d && T.z }; };
  // Gibt {be: Beschlüsse, tun: [{wer, t, d, z}], fr: offene Fragen, te: verabredete Termine, l: die Zeilen ohne Mitschrift, rest: Es steht noch anderes da, bild: so viele Bilder und PDFs}
  A.ergebnisse = (t, x) => {
    const L = [], be = [], tun = [], fr = [], te = [], offen = new Set(A.nOffen(x).map((b) => b.i)), eigen = (b) => b.td || b.a === 'fr' || b.a === 'be' || verabredet(b).length > 0; let zu = -1, nr = 0, rest = false;
    A.nb(x).forEach((b) => { if (zu >= 0 && (b.e || 0) > zu) return; zu = b.a === 'au' && A.nKlar(b.t).trim() === 'Mitschrift' ? b.e || 0 : -1; if (zu < 0) L.push(b); else rest = true; });
    // Eine eigene Zeile lässt eine leere zurück. So lesen die Regeln nur den Rest, und die Reihenfolge der Notiz bleibt.
    const R = L.map((b) => (eigen(b) ? null : A.nEigen(b)) || { i: b.i, a: 'p', t: '', e: b.e }); if (L.some((b) => b.a === 'zi')) rest = true;
    L.forEach((b, k) => {
      const hier = nr, T = A.nTodo(b), text = () => A.nKlar(A.nAus(b).slice(1)).trim(); nr += A.nAlsText([R[k]]).split('\n').length;
      if (b.a === 'be') { if (text()) be.push([hier, text()]); } else if (b.a === 'fr') { if (offen.has(b.i)) fr.push(text()); } else if (T ? !T.ok && !T.ablage : b.td && !b.ok) tun.push(Object.assign({ nr: hier }, alsSchritt(b)));
      else if (!b.td) te.push(...verabredet(b));
    });
    const M = A.liesMeeting(A.nAlsText(R), t.p, { immer: true, d: t.d }); if (M && M.mitschrift) rest = true;
    if (M && !M.mitschrift) M.l.forEach((y) => { if (y.ok) return; if (y.art === 'fest') be.push([y.nr, y.t]); else if (y.o) tun.push({ nr: y.nr, wer: y.art === 'andere' ? y.wer : 'Alex' + (y.wer ? ', ' + y.wer : ''), t: y.t, d: y.o.d, z: y.o.d && y.o.z }); else rest = true; });
    return { be: be.sort((a, b) => a[0] - b[0]).map((y) => y[1]), tun: tun.sort((a, b) => (a.d || '9').localeCompare(b.d || '9') || a.nr - b.nr), fr: fr, te: te, l: L, rest: rest, bild: L.filter((b) => b.a === 'bi').length };
  };

  /* ---------- Der Text ---------- */

  const W = {
    de: { alle: 'Hallo zusammen,', leer: 'Hallo,', und: ' und ', be: 'Beschlossen:', tun: 'Nächste Schritte:', fr: 'Noch offen:', te: 'Nächster Termin: ', bis: 'bis ', uhr: ' Uhr', frage: 'Frage: ', beschluss: 'Beschluss: ', ok: ' (erledigt)', gruss: 'Viele Grüße\nAlex' },
    en: { alle: 'Hi all,', leer: 'Hi,', und: ' and ', be: 'Decided:', tun: 'Next steps:', fr: 'Still open:', te: 'Next meeting: ', bis: 'by ', uhr: '', frage: 'Question: ', beschluss: 'Decision: ', ok: ' (done)', gruss: 'Best,\nAlex' }
  };
  // Schreibt dieselbe Sprache wie die Notiz. Es zählen die kleinen Wörter, die in jedem Satz stehen.
  const englisch = A.englisch = (t) => { const n = (re) => (t.match(re) || []).length; return n(/\b(?:the|and|of|for|with|are|we|will|to|this|that|have|has|by|from|be|on|our)\b/gi) > n(/\b(?:der|die|das|und|mit|ist|sind|wir|wird|zu|im|am|ein|eine|nicht|auf|bis|den|dem|von|noch|ich|bei)\b|[äöüß]/gi); };
  const fmt = (d, o, en) => new Intl.DateTimeFormat(en ? 'en-GB' : 'de-DE', o).format(A.tag(d)).replace(/,/g, ''), tag = (d, en) => (en ? fmt(d, { weekday: 'short', day: 'numeric', month: 'short' }, true) : A.dat(d));
  const wann = (d, en) => { const n = A.diff(d), nah = { 0: ['heute', 'today'], 1: ['morgen', 'tomorrow'], '-1': ['gestern', 'yesterday'] }[n]; return nah ? nah[+en] : (en ? 'on ' : 'am ') + fmt(d, Math.abs(n) < 7 ? { weekday: 'long' } : { day: 'numeric', month: 'long' }, en); };
  const vorname = (n) => String(n || '').trim().split(/\s+/)[0], mitUhr = (d, z, en) => tag(d, en) + (z ? ', ' + um(z) + W[en ? 'en' : 'de'].uhr : '');
  // „Tom: Plakate drucken (bis Do 7.1.)“. Beginnt der Satz schon mit dem Namen, steht er nicht zweimal da.
  const schritt = (x, en) => '- ' + (x.wer && !x.t.startsWith(vorname(x.wer.split(',')[0])) ? x.wer.replace(/, ([^,]+)$/, W[en ? 'en' : 'de'].und + '$1') + ': ' : '') + x.t + (x.d ? ' (' + W[en ? 'en' : 'de'].bis + mitUhr(x.d, x.z, en) + ')' : '');
  // Die ganze Notiz ohne Zeichen für Fett und Überschriften. Bilder und PDFs hängen nicht im Text.
  const alles = (L, en) => {
    const w = W[en ? 'en' : 'de'], nr = A.nNummern(L), min = Math.min(...L.map((b) => b.e || 0), 9), aus = []; let liste = false;
    const inhalt = (b) => A.nAus(b).slice(/^(?:fr|be)$/.test(b.a) ? 1 : 0).map((s) => s[0] + (/^https?:/.test(s[2] || '') && !s[0].includes(s[2].replace(/^https?:\/\/(?:www\.)?|\/$/g, '')) ? ' (' + s[2] + ')' : '')).join('');
    L.forEach((b) => {
      if (b.a === 'bi') return; const T = A.nTodo(b), e = '  '.repeat((b.e || 0) - min), s = b.a === 'ta' ? b.z.map((r) => r.map((c) => A.nKlar(c).trim()).join(' | ')).join('\n') : T ? schritt(Object.assign(alsSchritt(b), T.ok ? { d: '' } : {}), en) + (T.ok ? w.ok : '') : inhalt(b).trim(), punkt = /^(?:li|nr|ck|au)$/.test(b.a) && !!s, kopf = /^h\d$/.test(b.a);
      if ((kopf || (liste && !punkt && !b.e)) && aus.length) aus.push(''); liste = punkt || (liste && !!b.e);
      aus.push(b.a === 'tr' ? '' : e + (T || !punkt ? (b.a === 'fr' ? w.frage : b.a === 'be' ? w.beschluss : '') + s : (b.a === 'nr' ? nr.get(b) + '. ' : '- ') + s + (b.a === 'ck' && b.ok ? w.ok : '')));
    });
    return aus.join('\n').replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim();
  };

  // S: {an: Empfänger, en: Englisch, kurz: nur die Ergebnisse}. art: meeting oder notiz
  const gruss = (S, art) => { const n = S.an.map((x) => vorname(x.n)).filter(Boolean), w = W[S.en ? 'en' : 'de']; return !n.length ? (art === 'meeting' ? w.alle : w.leer) : n.length > 2 ? w.alle : 'Hi ' + n.join(w.und) + ','; };
  const kommt = (t) => A.diff(t.d) > 0 || (A.diff(t.d) === 0 && !A.begonnen(t));
  const text = (t, E, S, art) => {
    const en = S.en, w = W[en ? 'en' : 'de'], M = art === 'meeting' && t.d, liste = (kopf, l) => (l.length ? kopf + '\n' + l.join('\n') : '');
    const dank = !M ? (S.kurz ? (en ? 'Here is a quick update:' : 'hier kurz der Stand:') : '') : kommt(t) ? (en ? 'Here are the points for our meeting ' : 'hier vorab die Punkte für unser Treffen ') + wann(t.d, en) + ':' : (en ? 'Thanks for your time ' + wann(t.d, en) + '. ' + (S.kurz ? 'Here is a short summary:' : 'Here are my notes:') : 'danke für das ' + (S.an.length === 1 ? 'Gespräch ' : 'Treffen ') + wann(t.d, en) + '. ' + (S.kurz ? 'Hier kurz, was wir festgehalten haben:' : 'Hier meine Notizen:'));
    const inhalt = S.kurz ? [liste(w.be, E.be.map((x) => '- ' + x)), liste(w.tun, E.tun.map((x) => schritt(x, en))), liste(w.fr, E.fr.map((x) => '- ' + x)), E.te.map((x) => { const o = A.oertlich(x); return w.te + x.t + ', ' + mitUhr(o.d, o.z, en); }).join('\n')] : [alles(E.l, en)];
    return [gruss(S, art), dank].concat(inhalt, w.gruss).filter(Boolean).join('\n\n');
  };
  const betreff = (t, E, S, art) => {
    if (art !== 'meeting' || !t.d) return t.t; const en = S.en, was = !S.kurz ? (kommt(t) ? ['Punkte vorab', 'agenda'] : ['Notizen', 'notes']) : E.tun.length ? (E.be.length ? ['Ergebnisse und nächste Schritte', 'decisions and next steps'] : ['nächste Schritte', 'next steps']) : E.be.length ? ['Ergebnisse', 'decisions'] : E.fr.length ? ['offene Fragen', 'open questions'] : ['Termin', 'date'];
    return t.t + (en ? ', ' + fmt(t.d, { day: 'numeric', month: 'short' }, true) : ' am ' + fmt(t.d, { day: 'numeric', month: 'numeric' })) + ': ' + was[+en];
  };

  /* ---------- Ausformulieren, mit dem Sprachmodell im eigenen Speicher ---------- */

  const AUFTRAG = (en) => `Du schreibst für Alex eine fertige Mail und antwortest nur mit JSON. Du bekommst Betreff und Rohtext.

betreff: kurz und konkret.
text: die ganze Mail. Anrede und Gruß bleiben wie im Rohtext. Freundlich, klar und kurz, per Du, außer der Rohtext ist förmlich.
Mach aus Stichpunkten ganze Sätze, wo es sich besser liest. Aufgaben mit Namen und Tag bleiben eine Liste, jede Zeile beginnt mit "- ".
Erfinde nichts dazu, auch keine Höflichkeiten über Dinge, die nicht dastehen. Namen, Zahlen, Tage, Uhrzeiten und Links bleiben genau gleich.
Keine Floskeln und keine Gedankenstriche. Schreib auf ${en ? 'Englisch' : 'Deutsch'}.`;
  const FORM = { type: 'object', properties: { betreff: { type: 'string' }, text: { type: 'string' } }, required: ['betreff', 'text'], additionalProperties: false };
  const ausformulieren = async (b, x, en) => {
    if (navigator.onLine === false) throw new Error('netz'); const wie = {}, r = await A.frageModell('mail', AUFTRAG(en), 'Betreff: ' + b + '\n\n' + x.slice(0, 16000), FORM, 2500, (o) => { const t = String(o.text || '').replace(/\\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim(); return t.length > 30 ? { x: t, b: String(o.betreff || '').replace(/\s+/g, ' ').trim() || b } : null; }, 60000, wie);
    if (!r) throw new Error(wie.grund || 'ki'); return r;
  };

  /* ---------- An wen ---------- */

  // Wer in der Notiz erwähnt ist, etwas tun soll oder im Titel steht. Eine Adresse gilt nur, wenn der ganze Name passt. Sonst fragt das Fenster nach.
  const empfaenger = (t, E) => {
    const l = [], P = A.post, person = (p) => ({ n: p.n, id: p.id, a: P.adresse(p), wahl: [] }), dazu = (x) => { if (x.n && !/^(?:alex|ich|alle)$/i.test(vorname(x.n)) && !l.some((y) => (x.id && y.id === x.id) || A.name2(y.n) === A.name2(x.n) || vorname(y.n) === x.n)) l.push(x); };
    E.l.forEach((b) => A.nStuecke(b.t).forEach((s) => { const p = /^person:/.test(s[2] || '') && A.z.leute[s[2].slice(7)]; if (p) dazu(person(p)); }));
    const titel = ' ' + String(t.t || '').toLowerCase().replace(/[^\p{L}\d]+/gu, ' ') + ' '; A.menschen().forEach((p) => { const n = String(p.n || '').toLowerCase().replace(/[^\p{L}\d]+/gu, ' ').trim(); if (n.length > 3 && titel.includes(' ' + n + ' ')) dazu(person(p)); });
    String(t.wer || '').split(/,| und | and /).concat(E.tun.flatMap((x) => x.wer.split(/,| und | and /))).map((x) => x.trim()).filter(Boolean).forEach((n) => { const w = P.wem(n)[0]; if (w) dazu({ n: w.id ? A.z.leute[w.id].n : w.n || w.x, id: w.id, a: w.a, wahl: w.wahl }); });
    return l.slice(0, 12);
  };
  // o: {titel, da: schon dabei, nimm, frei: Ein Name ohne Kontakt genügt, zuerst: Seiten, deren Leute oben stehen}
  A.werWaehlen = (o) => {
    A.sagAus(); // die Meldung läge am Handy über dem Feld
    const einfach = (s) => String(s || '').toLowerCase(), vorn = (p) => (o.zuerst && o.zuerst.has(p.p) ? 0 : 1), L = A.menschen().filter((p) => p.n && !o.da.some((x) => x.id === p.id)).map((p) => ({ n: p.n, id: p.id, a: A.post.adresse(p), p: p.p, r: p.r, v: vorn(p), wahl: [] })).sort((a, b) => a.v - b.v || (o.frei ? 0 : !a.a - !b.a) || a.n.localeCompare(b.n, 'de')), liste = h('div.twl'), nun = (x) => { b.zu(); o.nimm(x); }, wort = o.frei ? 'Name' : 'Name oder Mail-Adresse';
    const treffer = () => { const t = feld.value.trim(), m = MAIL.exec(t), w = einfach(t).split(/\s+/).filter(Boolean), l = L.filter((x) => w.every((y) => einfach(x.n + ' ' + x.a).includes(y))); return m && !l.length ? [{ n: t.replace(m[0], '').replace(/[<>()"]/g, '').trim(), a: m[0], wahl: [] }] : o.frei && t.length > 1 && !l.some((x) => einfach(x.n) === einfach(t)) ? l.concat([{ n: t, neu: 1, wahl: [] }]) : l; };
    const feld = h('input', { type: 'text', inputmode: o.frei ? null : 'email', enterkeyhint: 'done', placeholder: wort, 'aria-label': wort, autocomplete: 'off', 'data-erst': 1, oninput: () => mal(), onkeydown: (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); const x = treffer()[0]; if (x && feld.value.trim()) nun(x); } } });
    const mal = () => { const l = treffer(), neu = l.length && l[l.length - 1].neu ? l[l.length - 1] : null; liste.replaceChildren(...(l.length ? l.filter((x) => x !== neu).slice(0, 40).concat(neu || []).map((x) => h('button.zl.p-' + A.farbe(x.p || 'home'), { type: 'button', onclick: () => nun(x) }, ic(x.neu ? 'user-plus' : 'user'), h('span', h('b', x.n || x.a), h('small', x.neu ? 'Steht noch nicht im Kontaktbuch' : o.frei ? A.dataliste([x.r, x.p === 'home' ? '' : A.pname(x.p)]) : x.n ? x.a || 'ohne Mail-Adresse' : 'Diese Adresse nehmen')))) : [h('p.s', o.frei ? 'Tipp einen Namen ein.' : L.length ? 'Niemand gefunden. Tipp die Mail-Adresse ganz ein.' : 'Noch keine Kontakte. Tipp die Mail-Adresse ein.')])); };
    mal(); const b = A.blatt({ titel: o.titel || 'An wen?', klasse: 'klein.twahlb', inhalt: [h('label.such', ic('search'), feld), liste] });
  };
  const waehle = (da, nimm) => A.werWaehlen({ da: da, nimm: nimm });
  // Eine Notiz als einfacher Text, ohne die Mitschrift
  A.notizText = (x, en) => alles(A.ergebnisse({ t: '', p: 'home', d: '' }, x).l, en);

  /* ---------- Das Fenster ---------- */

  // Q: {art: meeting oder notiz, dok, da(): das Objekt mit {t, d, z, p, wer, notiz}, todo: seine Nummer, falls es ein To-do ist, zu(): schließt die Seite darunter}
  // Eine Übergabe bringt ihren Text selbst mit: {an, en, bau(S, Gruß): {b, x}, mit: Es gibt Notizen dazu, raus: {tu, sag} nach dem Abschicken}
  A.nachricht = (Q) => {
    const t = Q.da(), E = t && A.ergebnisse(t, t.notiz); if (!t) return null; const M = Q.art === 'meeting', etwas = E.be.length + E.tun.length + E.fr.length + E.te.length > 0, alt = A.hier.lies(MERK, null), da = alt && alt.dok === Q.dok && Date.now() - alt.am < TAG ? alt : null;
    const S = da ? { an: da.an, en: da.en, kurz: da.kurz, b: da.b, x: da.x, hand: true, raus: da.raus, am: da.am } : { an: Q.an || empfaenger(t, E), en: Q.bau ? !!Q.en : englisch(t.t + ' ' + A.nKlar(A.nAlsText(E.l))), kurz: Q.bau ? true : etwas && M && !(t.d && kommt(t)), b: '', x: '', hand: false }; if (!etwas && !Q.bau) S.kurz = false;
    const bau = () => { const r = Q.bau ? Q.bau(S, gruss(S, Q.art)) : null; S.b = r ? r.b : betreff(t, E, S, Q.art); S.x = r ? r.x : text(t, E, S, Q.art); S.hand = false; S.am = 0; S.pruef = null; }; if (!da) bau();
    // Was du selbst geändert hast, bleibt einen Tag auf diesem Gerät liegen. Das Handy darf die App beenden, während die Mail-App vorn ist.
    const merke = () => A.hier.merk(MERK, S.hand || S.raus ? { dok: Q.dok, am: Date.now(), an: S.an, en: S.en, kurz: S.kurz, b: S.b, x: S.x, raus: S.raus } : null); let uhr = 0; const bald = () => { S.hand = true; stell(); clearTimeout(uhr); uhr = setTimeout(merke, 300); };
    const neu = (f) => { const war = S.hand ? { b: S.b, x: S.x, en: S.en, kurz: S.kurz } : null; if (f) f(); bau(); merke(); mal(); if (war) A.sag('Neu zusammengestellt', { knopf: 'Zurück', tu: () => { Object.assign(S, war, { hand: true }); merke(); mal(); } }); };
    // Andere Empfänger, andere Anrede. Den Rest baut es nur neu, solange du nichts geändert hast.
    const an = (f) => { const g = gruss(S, Q.art); f(); if (!S.hand) bau(); else if (S.x.startsWith(g)) S.x = gruss(S, Q.art) + S.x.slice(g.length); merke(); mal(); };

    const seg = (name, l, wert, setz) => h('div.seg.kleinseg', { role: 'group', 'aria-label': name }, l.map(([w, t]) => h('button', { type: 'button', 'aria-pressed': String(w === wert), 'data-fk': 'na' + name + w, onclick: () => { if (w !== wert) neu(() => setz(w)); } }, t)));
    const kopf = h('div.nakopf'), wer = h('div.naan'), feldB = h('input.nab', { type: 'text', 'aria-label': 'Betreff', autocomplete: 'off', enterkeyhint: 'next', oninput: (e) => { S.b = e.target.value; bald(); }, onkeydown: (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); feldX.focus(); } } });
    const feldX = h('textarea.nax', { 'aria-label': 'Text', rows: 6, spellcheck: 'true', oninput: (e) => { S.x = e.target.value; bald(); hoch(); } }), unten = h('div.naunten'), frage = h('div.nar', { role: 'group', 'aria-label': 'Abgeschickt?', hidden: true });
    const hoch = () => { feldX.style.height = 'auto'; feldX.style.height = feldX.scrollHeight + 2 + 'px'; };
    const adresse = (x) => A.sagAus() || A.frage({ titel: 'Mail-Adresse von ' + x.n, werte: { a: '' }, felder: [{ k: 'a', l: 'Mail-Adresse', p: 'name@beispiel.de', breit: true }], okT: 'Übernehmen', ok: (w) => { const m = MAIL.exec(w.a); if (!m) { A.sag('Das sieht nicht nach einer Mail-Adresse aus.'); return; } an(() => { x.a = m[0]; }); if (x.id && A.z.leute[x.id]) A.tu('Adresse gemerkt', () => { const p = A.z.leute[x.id]; p.k = [p.k, m[0]].filter(Boolean).join(' · '); }, { sag: 'Steht jetzt auch bei ' + x.n }); } });
    const klaere = (x) => (e) => { const nimm = (p) => an(() => { Object.assign(x, { n: p.n, id: p.id, a: A.post.adresse(p), wahl: [] }); }); if (x.wahl.length === 1) nimm(x.wahl[0]); else if (x.wahl.length) A.menue(e.currentTarget, x.wahl.map((p) => ({ icon: 'user', t: p.n + ', ' + A.post.adresse(p), tu: () => nimm(p) }))); else adresse(x); };
    const malAn = () => A.prop.mal(wer, ...S.an.map((x, i) => h('span.nap' + (x.a ? '' : '.offen'), x.a ? h('span', { title: x.a }, x.n || x.a) : h('button', { type: 'button', 'data-fk': 'naw' + i, title: x.wahl.length === 1 ? 'Adresse übernehmen: ' + A.post.adresse(x.wahl[0]) : 'Adresse eintragen', onclick: klaere(x) }, x.wahl.length === 1 ? x.wahl[0].n + '?' : x.n, ' ', h('small', x.wahl.length > 1 ? 'wählen' : x.wahl.length ? '' : 'ohne Adresse')), h('button.napx', { type: 'button', 'aria-label': (x.n || x.a) + ' entfernen', 'data-fk': 'nax' + i, onclick: () => an(() => { S.an.splice(i, 1); }) }, ic('x')))), h('button.napp', { type: 'button', 'data-fk': 'nap+', 'aria-label': 'Empfänger hinzufügen', title: 'Empfänger hinzufügen', onclick: () => waehle(S.an, (x) => an(() => { S.an.push(x); })) }, ic('plus'), S.an.length ? '' : 'Empfänger'));
    // Danach fragt das Fenster einmal nach. Beim To-do geht es um das To-do selbst, beim Meeting um eine Erinnerung.
    const ab = () => { S.raus = 1; merke(); malU(); };
    const sprach = () => { const l = S.an.map((x) => x.id && A.z.leute[x.id]).filter((p) => p && (p.zuletzt || '') < A.heute()); return () => l.forEach((p) => { p.zuletzt = A.heute(); }); }, fertig = () => { A.hier.merk(MERK, null); B.zu(); };
    const erledigt = () => { const f = sprach(); fertig(); if (Q.todo) { if (Q.zu) Q.zu(); A.hake(Q.todo, f); } else A.tu('Nachricht verschickt', f); };
    const nachfassen = (d) => {
      if (!d) return; const f = sprach(), n = S.an.map((x) => x.n || x.a).slice(0, 3).join(', '), wieder = 'Kommt am ' + A.dat(d) + ' wieder'; fertig();
      if (Q.todo) { if (Q.zu) Q.zu(); A.tu('Nachfassen', () => { const x = A.z.todos[Q.todo]; f(); if (x) { x.d = d; x.z = ''; if (x.st) A.stern(x, false); } }, { sag: wieder }); } else A.tu('Nachfassen', () => { f(); A.neuesTodo({ t: 'Nachfassen' + (n ? ' bei ' + n : '') + ': ' + t.t, p: t.p, d: d, wer: n, aus: Q.dok }); }, { sag: wieder });
    };
    const spaeter = (e) => A.menue(e.currentTarget, [['In drei Werktagen', 3], ['In einer Woche', 5], ['In zwei Wochen', 10]].map(([x, n]) => { const d = A.werktage(n); return { icon: 'calendar', t: x + ', ' + A.dat(d), tu: () => nachfassen(d) }; }));
    const abgeschickt = () => { const f = sprach(); fertig(); A.tu('Übergabe geschrieben', () => { f(); Q.raus.tu(); }, { sag: Q.raus.sag }); };
    const malU = () => { frage.hidden = !S.raus || (!!Q.bau && !Q.raus); A.prop.mal(frage, ...(frage.hidden ? [] : Q.bau ? [h('b', 'Abgeschickt?'), h('button.pill', { type: 'button', 'data-fk': 'naok', onclick: abgeschickt }, ic('check'), 'Ja')] : S.raus ? [h('b', 'Abgeschickt?'), h('button.pill', { type: 'button', 'data-fk': 'naok', onclick: erledigt }, Q.todo ? 'Erledigt' : 'Fertig'), h('button.pill', { type: 'button', 'aria-haspopup': 'menu', 'data-fk': 'nanf', onclick: spaeter }, 'Nachfassen')] : [])); A.prop.mal(unten,
      S.pruef && S.pruef.length ? h('p.vsh', ic('circle-question-mark'), h('span', 'Bitte prüfen, das steht so nicht in der Notiz: ' + S.pruef.join(', '))) : '',
      S.hand && S.am ? h('p.s', 'So hattest du es ' + A.wann(A.iso(new Date(S.am))) + ' geändert. ', h('button.lnk', { type: 'button', 'data-fk': 'nane', onclick: () => neu() }, Q.bau ? 'Neu zusammenstellen' : 'Neu aus der Notiz')) : '', E.bild ? h('p.s', (E.bild === 1 ? 'Das Bild oder PDF aus der Notiz' : 'Die ' + E.bild + ' Bilder und PDFs aus der Notiz') + ' hängst du in der Mail selbst an.') : ''); };
    // Ausformuliert gilt als deine Fassung: Sie bleibt liegen, und „Zurück“ holt den Rohtext wieder
    let schreibt = false; const fein = async () => {
      const war = { b: S.b, x: S.x, en: S.en, kurz: S.kurz, hand: S.hand, pruef: S.pruef }; schreibt = true; feldX.readOnly = true; mal();
      try { const r = await ausformulieren(S.b, S.x, S.en); if (!B.el.open) return; Object.assign(S, r, { hand: true, am: 0, pruef: A.fakten(war.b + '\n' + war.x, r.b + '\n' + r.x) }); merke(); A.sag('Ausformuliert', { knopf: 'Zurück', tu: () => { Object.assign(S, war); merke(); mal(); } }); } catch (e) { if (B.el.open) A.sag(A.serverWort(e)); }
      schreibt = false; feldX.readOnly = false; if (B.el.open) mal();
    };
    const mal = () => { B.el.classList.toggle('schreibt', schreibt); A.prop.mal(kopf, Q.bau ? (Q.mit ? seg('Inhalt', [[true, 'Kurz'], [false, 'Mit Notizen']], S.kurz, (w) => { S.kurz = w; }) : '') : etwas ? seg('Inhalt', [[true, M ? 'Ergebnisse' : 'Kurz'], [false, 'Ganze Notiz']], S.kurz, (w) => { S.kurz = w; }) : '', seg('Sprache', [[false, 'Deutsch'], [true, 'Englisch']], S.en, (w) => { S.en = w; }), A.modellDa() ? h('button.lnk.naf', { type: 'button', 'data-fk': 'naf', disabled: schreibt, title: 'Das Sprachmodell macht aus den Stichpunkten eine flüssige Mail', onclick: fein }, ic('sparkles'), h('span', schreibt ? 'Schreibt …' : 'Ausformulieren')) : ''); malAn(); if (feldB.value !== S.b) feldB.value = S.b; if (feldX.value !== S.x) feldX.value = S.x; hoch(); malU(); stell(); };

    const ziel = h('a.pill.go', { onclick: () => { stell(); if (ziel.lang) A.kopiere(S.x, 'Der Text ist lang und deshalb'); setTimeout(ab, 50); } }, ic('mail'), h('span'));
    const stell = () => { const w = A.post.womit(), v = A.mailVerweis(w, S.an.map((x) => x.a).filter(Boolean), S.b, S.x); ziel.href = v.u; ziel.lang = v.lang; const wort = 'In ' + A.post.WEGE[w] + ' öffnen'; ziel.lastChild.textContent = teilen || !A.breit() ? A.post.WEGE[w] : wort; ziel.setAttribute('aria-label', wort); if (w === 'app') ziel.removeAttribute('target'); else { ziel.target = '_blank'; ziel.rel = 'noopener'; } };
    const teilen = navigator.share && matchMedia('(pointer:coarse)').matches ? h('button.pill', { type: 'button', onclick: () => navigator.share({ title: S.b, text: S.x }).then(ab, () => {}) }, ic('share-2'), 'Teilen') : '';
    const B = A.blatt({
      titel: 'Mail oder Nachricht', klasse: 'mittel.nachb.p-' + A.farbe(t.p), inhalt: [kopf, h('div.naz', h('span', 'An'), wer), h('label.naz', h('span', 'Betreff'), feldB), feldX, unten],
      fuss: [frage, h('button.pill' + (teilen ? '.ic' : ''), { type: 'button', 'aria-label': 'Text kopieren', title: 'Text kopieren', onclick: () => { A.kopiere(S.x, 'Text'); ab(); } }, ic('copy'), teilen ? '' : 'Kopieren'), h('span.sp'), h('button.pill.ic', { type: 'button', 'aria-label': 'Womit öffnen', 'aria-haspopup': 'menu', onclick: (e) => { const p = S.an.length === 1 && A.z.leute[S.an[0].id], nr = p && A.waNr(p); A.menue(e.currentTarget, A.post.wege(stell).concat(nr ? ['-', { icon: 'phone', t: 'WhatsApp an ' + vorname(p.n), tu: () => { A.oeffne('https://wa.me/' + nr + '?text=' + encodeURIComponent(S.x)); ab(); } }] : [])); } }, ic('ellipsis')), teilen, ziel],
      beimZu: () => { clearTimeout(uhr); if (S.hand && A.hier.lies(MERK, null)) merke(); }
    });
    mal(); if (matchMedia('(pointer:fine)').matches) { const n = S.x.indexOf('\n\n'); feldX.focus({ preventScroll: true }); feldX.setSelectionRange(n + 2, n + 2); } if (document.fonts && document.fonts.ready) document.fonts.ready.then(hoch);
    return B;
  };
})();
