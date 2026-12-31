/* Alex OS: Suchen. Seiten, To-dos, Termine, Menschen, Wissen und jede einzelne Zeile aus Wegen, Checklisten und Links.
   Alle Wörter müssen vorkommen, die Reihenfolge ist egal, und „prufung“ findet auch „Prüfung“. */
'use strict';
(() => {
  const G = new Map(); // lange Texte werden nur einmal vereinfacht
  const einfach = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss');
  const glatt = (t) => { t = String(t == null ? '' : t); if (t.length < 60) return einfach(t); let g = G.get(t); if (g == null) { if (G.size > 4000) G.clear(); g = einfach(t); G.set(t, g); } return g; };
  A.suchwort = (text) => { const q = glatt(text).trim().replace(/\s+/g, ' '); return { q: q, w: q.split(' ').filter(Boolean).map((x) => ({ x: x, a: new RegExp('(^|[^\\p{L}\\d])' + x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'u') })) }; };
  // Null heißt: passt nicht. Ein Wortanfang im Titel zählt mehr als die Wortmitte, der Titel mehr als der Text dahinter.
  // nurTitel: Mindestens ein Wort muss im Titel stehen, sonst brächte der Name einer Liste gleich alle ihre Zeilen mit.
  const passt = (S, titel, text, nurTitel) => {
    const t = glatt(titel); let r = null, n = 0, oben = 0;
    for (const w of S.w) {
      if (w.a.test(t)) { n += 3; oben += 1; } else if (S.q.length > 1 && t.includes(w.x)) { n += 2; oben += 1; }
      else { if (S.q.length < 2 || !text) return 0; if (r == null) r = glatt(text()); if (!r.includes(w.x)) return 0; n += 1; }
    }
    if (nurTitel && !oben) return 0;
    return n / S.w.length + (t === S.q ? 3 : t.startsWith(S.q) ? 1.5 : 0);
  };
  // Die Stelle im Text, an der die meisten gesuchten Wörter nah beieinanderstehen. Bei gleich vielen gewinnt die engste.
  const stelle = (text, S) => {
    const t = String(text || '').replace(/\s+/g, ' '), g = einfach(t), P = S.w.flatMap((w, n) => { const l = []; for (let j = g.indexOf(w.x); j >= 0 && l.length < 200; j = g.indexOf(w.x, j + 1)) l.push([j, n]); return l; }).sort((a, b) => a[0] - b[0]); let i = -1, m = 0;
    P.forEach((p, k) => { const s = new Set(); let eng = 0; for (let j = k; j < P.length && P[j][0] < p[0] + 64; j += 1) if (!s.has(P[j][1])) { s.add(P[j][1]); eng = P[j][0] - p[0]; } const n = s.size - eng / 100; if (n > m) { m = n; i = p[0]; } }); if (i < 0) return t.slice(0, 80); const v = i > 34 ? t.lastIndexOf(' ', i - 24) + 1 : 0; return (v ? '… ' : '') + t.slice(v, v + 84) + (t.length > v + 84 ? ' …' : '');
  };

  A.suchPasst = passt; A.suchStelle = stelle;

  /* ---------- Was in Notion schon erledigt war: nur zum Nachschlagen, je Zeile [Titel, Datum, Projekt] ---------- */

  let altVon = null, altL = [];
  A.altNotion = () => { const k = Object.keys(A.z.x).filter((x) => x.startsWith('notion_')).sort(), von = k.map((x) => A.z.x[x]); if (!altVon || von.length !== altVon.length || von.some((x, i) => x !== altVon[i])) { altVon = von; altL = von.flatMap((x) => (Array.isArray(x.l) ? x.l : [])); } return altL; };
  A.altAuf = (x) => { const s = A.seiteNach(x[2] || ''), b = A.blatt({ titel: x[0], klasse: 'klein', inhalt: h('p.s', A.dataliste(['Erledigt oder beiseitegelegt in Notion', x[1] ? A.datJ(x[1]) : '', x[2]])), fuss: [h('span.sp'), h('button.pill', { type: 'button', onclick: () => { b.zu(); A.tu('Wieder aufgenommen', () => A.neuesTodo({ t: x[0], p: s && s.status === 'aktiv' ? s.id : 'home' }), { sag: 'Steht wieder bei deinen To-dos' }); } }, ic('plus'), 'Wieder als To-do')] }); };

  A.treffer = (text, max) => {
    const S = A.suchwort(text), aus = []; if (!S.w.length) return [];
    const leg = (art, n, basis, x) => { if (n) aus.push(Object.assign({ art: art, n: n + basis }, x)); };
    Object.values(A.z.seiten).forEach((s) => {
      const zu = s.status === 'archiv';
      leg('seite', Math.max(passt(S, s.name, () => [s.frage].concat(s.auch || []).join(' ')), ...(s.auch || []).map((x) => passt(S, x))), zu ? 1 : 4, { f: s.farbe, t: s.name, s: A.dataliste([zu ? 'Archiv' : s.eltern ? A.pname(s.eltern) : 'Seite', s.frage]), tu: () => A.geh(s.id) });
      if (!zu) A.bereicheVon(s).forEach((b) => leg('bereich', passt(S, A.bereiche[b].name, () => s.name + ' ' + A.bereiche[b].info, true), s.id === A.u.seite ? 3.5 : 3, { i: A.bereiche[b].icon, t: A.bereiche[b].name, s: s.name, tu: () => A.geh(s.id, b, '') }));
      s.w.forEach((w) => {
        const name = A.wname(w), wo = A.dataliste([name, s.name]), f = w.o.farbe || s.farbe, basis = zu ? 0 : 2.5, rest = () => name + ' ' + s.name;
        (Array.isArray(w.d.l) ? w.d.l : []).forEach((e, i) => {
          const t = e && (e.t || e.f || e.n); if (!t || typeof t !== 'string') return;
          if (w.typ === 'links') leg('link', passt(S, t, () => rest() + ' ' + (e.u || ''), true), basis + 0.5, A.linkOk(e.u) || A.telOk(e.u) ? { i: A.telOk(e.u) ? 'phone' : 'external-link', t: t, s: wo, tu: () => A.oeffne(e.u) } : { i: 'link', t: t, s: wo, tu: () => A.zeigeZeile(s.id, w.id) });
          else if (w.typ === 'ablauf' && e.f) leg('zeile', passt(S, t, () => rest() + ' ' + (e.i || ''), true), basis + 1.5, { i: 'id-card', t: t, s: A.dataliste(['Dokument', e.d ? 'bis ' + A.datJ(e.d) : '', s.name]), tu: () => A.mappeZeig(w.id, e.id) });
          else leg('zeile', passt(S, t, () => rest() + ' ' + (typeof e.s === 'string' ? e.s : '') + ' ' + (typeof e.n === 'string' ? e.n : ''), true), e.ok ? 0.5 : basis, { f: f, t: t, s: A.dataliste([e.ok ? 'erledigt' : '', e.d ? 'bis ' + A.dat(e.d) : '', wo]), tu: () => A.zeigeZeile(s.id, w.id, i) });
        });
        const drin = () => (w.typ === 'notiz' ? A.nSuche(A.notizVon(w)) : w.d && !Array.isArray(w.d.l) ? JSON.stringify(w.d).replace(/"[a-z]\w*":/g, ' ') : ''), n = passt(S, name, drin);
        if (n && S.q.length > 2) leg('widget', n, zu ? 0 : 1, { f: f, t: name, s: A.dataliste([s.name, w.typ === 'notiz' && !passt(S, name) ? stelle(drin(), S) : '']), tu: () => A.zeigeZeile(s.id, w.id) });
      });
    });
    A.befehle().forEach((b) => leg('befehl', passt(S, b[1]) || (b[2].split(' ').some((x) => glatt(x).startsWith(S.q)) ? 1.5 : 0), 2.5, { i: b[0], t: b[1], tu: b[3] }));
    Object.values(A.z.todos).forEach((t) => {
      const n = passt(S, t.t, () => A.nSuche(t.notiz) + ' ' + A.pname(t.p)); if (!n || (!passt(S, t.t) && !passt(S, '', () => A.nSuche(t.notiz)) && !passt(S, t.t, () => A.pname(t.p), true))) return;
      const zu = t.ok || t.ablage;
      leg(zu ? 'fertig' : 'todo', n, zu ? 0 : 3, zu ? { i: t.ok ? 'check' : 'archive', t: t.t, s: A.dataliste([t.ok ? 'erledigt ' + A.wann(t.ok) : 'im Archiv', A.pname(t.p)]), tu: () => A.todoFrage(t.id) } : { f: A.farbe(t.p), t: t.t, s: A.dataliste(['To-do', A.pname(t.p), t.d ? A.dat(t.d) : '', A.vertritt(t), passt(S, t.t) || n >= 1.5 ? '' : stelle(A.nSuche(t.notiz), S)]), tu: () => A.todoFrage(t.id) });
    });
    // Was nur in der Notiz eines Termins steht, zeigt seine Stelle. Ein vergangenes Meeting rückt damit vor andere alte Termine.
    A.alleTermine().forEach((t) => { const alt = A.vorbei(t), notiz = t.notiz && !passt(S, t.t) ? passt(S, '', () => A.nSuche(t.notiz)) : 0; leg(alt ? 'war' : 'termin', notiz || passt(S, t.t, () => [t.ort, A.nSuche(t.notiz), A.pname(t.p)].join(' '), S.w.length > 1) || (S.w.length === 1 ? passt(S, t.ort || '') * 0.6 : 0), !alt ? 2.5 : notiz ? 1.5 : 0.3, { f: A.farbe(t.p), t: t.t, s: A.dataliste(['Termin', A.dat(t.d), notiz ? stelle(A.nSuche(t.notiz), S) : A.wann(t.d), notiz ? '' : t.ort, A.vertritt(t)]), tu: () => A.terminFrage(t.id) }); });
    A.meetingListe().filter((m) => m.frei).forEach((m) => { const oben = passt(S, m.t); leg('meeting', oben || passt(S, m.t, () => A.nSuche(m.b)), 1.5, { f: A.farbe(m.p), t: m.t, s: A.dataliste(['Meeting-Notiz', A.dat(m.d), oben ? '' : stelle(A.nSuche(m.b), S)]), tu: m.auf }); });
    A.freieNotizen().forEach((m) => { const t = A.notizTitel(m), oben = passt(S, t); leg('notiz', oben || passt(S, t, () => A.nSuche(m.b)), 1.8, { f: A.farbe(m.p), t: t, s: A.dataliste(['Notiz', A.wann(A.iso(new Date(m.am))), oben ? '' : stelle(A.nSuche(m.b), S)]), tu: () => A.notizAuf(m.id) }); });
    // Was in der Mappe liegt, heißt wie dort und kommt nicht doppelt
    if (S.q.length > 2) A.pdfSuche(S).map((f) => Object.assign(f, { m: A.mappeZu(f.d.id).filter((x) => A.lebt(x.s.id))[0] })).filter((f) => !f.m || !passt(S, f.m.e.t)).slice(0, 5).forEach((f) => leg('pdf', f.name ? passt(S, f.d.n) : 1, 1.6, { i: 'file-text', t: f.m ? f.m.e.t : A.quelleZu(f.d.id) ? A.quelleKurz(A.quelleZu(f.d.id)) : f.d.n, s: A.dataliste(['PDF', A.pdfFund(f, S)]), tu: () => A.dateiAuf(f.d.id, f.l.length ? { seite: f.l[0], wort: text } : {}) }));
    Object.values(A.z.leute).forEach((p) => leg('mensch', passt(S, p.n, () => [p.r, p.wo, p.k, p.ns, A.nSuche(p.notiz)].join(' ')), 3, { f: A.farbe(p.p), t: p.n, s: A.dataliste([p.fa ? 'Firma' : p.r, p.as ? A.ansprachSatz(p) : p.wo]), tu: () => (p.fa && p.as ? A.ansprachAuf(p.ap || p.p, p.id) : A.personAuf(p.id)) }));
    if (S.q.length > 1) {
      A.wikiSuche(text).slice(0, 6).forEach((a) => leg('wiki', passt(S, a.t, () => a.kurz + ' ' + (a.kurs ? A.kursText(a) : a.zu ? a.k : '') + ' ' + A.nSuche(a.b) + ' ' + (a.info || []).map((x) => x.join(' ')).join(' ')), 2.2, { f: A.farbe(a.s), t: a.t, s: A.dataliste([A.pname(a.s), a.kurz || (a.kurs || a.zu ? a.k : '')]), tu: () => A.wikiAuf(a.id) }));
      A.dokuSuche(text).slice(0, 5).forEach((x) => leg('doku', passt(S, x.t, () => [x.w, x.o].join(' ')), 2, { i: 'external-link', t: x.t, s: A.dataliste(['Dokument', x.w]), tu: () => A.oeffne(x.u) }));
      A.quellenSuche(text).slice(0, 5).forEach((x, i) => leg('quelle', 2 - i / 10, 2, { i: 'library', t: A.quelleKurz(x), s: x.title, tu: () => A.quelleAuf(x.id) }));
      if (A.thesisMit('schreiben')) A.thesis.vorab().concat(A.thesis.alle()).filter((x) => x.k || x.art === 'proposal').forEach((x) => { const o = passt(S, x.t), n = o || (S.q.length > 3 ? passt(S, x.t, () => A.thesis.klar((A.thesis.text(x.id) || {}).doc)) : 0); leg('text', n, o ? 2.4 : 0.8, { i: 'pen-line', t: (x.nr ? x.nr + '. ' : '') + x.t, s: o ? A.thesis.name(x) : 'steht im Text', tu: () => A.geh(A.thesis.seite().id, 'schreiben', x.id) }); });
    }
    if (S.q.length > 2) A.tafeln().forEach((b) => { leg('tafel', passt(S, b.n), 1, { i: 'sticky-notes', t: b.n, s: 'Whiteboard', tu: () => A.tafel(b.id) }); b.e.forEach((e) => { if (e.t) leg('zettel', passt(S, e.t), 0.6, { i: 'sticky-note', t: e.t, s: 'Whiteboard ' + b.n, tu: () => A.tafel(b.id, { zeige: e.id }) }); }); });
    const schon = S.q.length > 2 ? new Set(Object.values(A.z.todos).map((t) => t.t)) : null; // was schon als To-do dasteht, kommt nicht noch einmal aus Notion
    if (schon) A.altNotion().filter((x) => !schon.has(x[0])).forEach((x) => leg('frueher', passt(S, x[0]), -0.5, { i: 'history', t: x[0], s: A.dataliste(['Notion', x[2], x[1] ? A.datJ(x[1]) : '']), tu: () => A.altAuf(x) }));
    aus.sort((a, b) => b.n - a.n);
    // Von jeder Art zuerst höchstens vier, der Rest füllt auf, wenn Platz bleibt
    const n = {}, vorn = [], hinten = []; aus.forEach((x) => { n[x.art] = (n[x.art] || 0) + 1; (n[x.art] <= 4 ? vorn : hinten).push(x); });
    return vorn.concat(hinten).slice(0, max || 10);
  };
})();
