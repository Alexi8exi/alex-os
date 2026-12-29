/* Alex OS: die Thesis, Teil 4. Der Vergleich der Fälle: Befunde nach Dimension und Fall, darunter die Interviews mit ihren Codes. */
'use strict';

(() => {
  // x_thesis hält faelle [{id, n: Name, k: Kürzel, land}], rollen (Vorschläge für Interviews), dim [{id, n: Name, i: worum es geht}], frage und ziel (Zahl der Interviews)
  // x_faelle: befunde [{id, t, fall, dim, st: 1 schwach bis 3 stark, q: [Quellen], i: [Interviews]}], interviews [{id, code, fall, rolle, d, st, ok: Einwilligung, notiz}]
  const T = A.thesis, D = () => A.z.x.thesis, F = () => A.z.x.faelle;
  const STAND = [['angefragt', 'Angefragt', 'circle-dashed'], ['zugesagt', 'Zugesagt', 'calendar-check'], ['gefuehrt', 'Geführt', 'mic'], ['ausgewertet', 'Ausgewertet', 'circle-check']];
  const stand = (i) => STAND.find((x) => x[0] === i.st) || STAND[0], war = (i) => i.st === 'gefuehrt' || i.st === 'ausgewertet';
  const fallN = (id) => (D().faelle.find((f) => f.id === id) || {}).n || '', dimN = (id) => (D().dim.find((f) => f.id === id) || {}).n || '';
  const belege = (b) => (b.q || []).map((id) => A.quelle(id)).filter(Boolean).map((q) => A.quelleKurz(q)).concat((b.i || []).map((id) => F().interviews.find((i) => i.id === id)).filter(Boolean).map((i) => i.code));
  const zahl = (n, eins, viele) => (n === 1 ? eins : n + ' ' + viele);

  /* ---------- Womit ist etwas belegt? Quellen und Interviews in einer Suche ---------- */

  const belegWahl = (w) => {
    const chips = h('div.chips'), liste = h('div.vtreffer'), feld = h('input.ein', { type: 'text', placeholder: 'Autor, Titel oder Interview-Code', 'aria-label': 'Beleg suchen', autocomplete: 'off', oninput: () => mal(), onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); const b = liste.querySelector('button'); if (b) b.click(); } } });
    const nimm = (k, id) => { w[k] = (w[k] || []).filter((x) => x !== id).concat([id]); feld.value = ''; mal(); feld.focus(); }, weg = (k, id) => { w[k] = w[k].filter((x) => x !== id); mal(); };
    const mal = () => {
      const s = feld.value.trim(), Q = s ? A.quellenSuche(s).filter((q) => !(w.q || []).includes(q.id)).slice(0, 5) : [], I = s ? F().interviews.filter((i) => i.code.toLowerCase().includes(s.toLowerCase()) && !(w.i || []).includes(i.id)).slice(0, 4) : [];
      chips.replaceChildren(...(w.q || []).map((id) => [id, A.quelle(id)]).filter((x) => x[1]).map((x) => h('button.chip', { type: 'button', title: 'Entfernen', onclick: () => weg('q', x[0]) }, A.quelleKurz(x[1]), ic('x'))), ...(w.i || []).map((id) => F().interviews.find((i) => i.id === id)).filter(Boolean).map((i) => h('button.chip', { type: 'button', title: 'Entfernen', onclick: () => weg('i', i.id) }, ic('mic'), i.code, ic('x'))));
      liste.replaceChildren(...I.map((i) => h('button', { type: 'button', onclick: () => nimm('i', i.id) }, h('b', i.code), h('small', A.dataliste([i.rolle, fallN(i.fall)])))), ...Q.map((q) => h('button', { type: 'button', onclick: () => nimm('q', q.id) }, h('b', A.quelleKurz(q)), h('small', q.title))), s && !Q.length && !I.length ? h('p.s', 'Nichts gefunden.') : '');
    };
    mal(); return h('div.feld.breit', h('label', 'Belegt durch'), chips, feld, liste);
  };
  const befundFrage = (b, vor) => {
    const w = Object.assign({ t: '', fall: '', dim: '', st: 2, q: [], i: [] }, A.klon(b || vor || {})), nr = 'fm' + A.neu(), form = h('form.form', { id: nr, onsubmit: (e) => { e.preventDefault(); if (!w.t.trim()) { A.sag('Bitte erst den Befund aufschreiben.'); return; } blatt.zu(); A.tu(b ? 'Befund geändert' : 'Befund notiert', () => { const l = F().befunde, n = Object.assign(w, { t: w.t.trim() }), da = b && l.find((x) => x.id === b.id); if (da) Object.assign(da, n); else l.push(Object.assign(n, { id: A.neu() })); }); } },
      A.feld({ k: 't', l: 'Was hast du herausgefunden?', t: 'lang', z: 3, p: 'Eine Aussage in ein, zwei Sätzen' }, w.t, (v) => { w.t = v; }), A.feld({ k: 'fall', l: 'Fall', t: 'wahl', w: [['', 'noch offen']].concat(D().faelle.map((f) => [f.id, f.n])) }, w.fall, (v) => { w.fall = v; }), A.feld({ k: 'dim', l: 'Dimension', t: 'wahl', w: [['', 'noch offen']].concat(D().dim.map((f) => [f.id, f.n])) }, w.dim, (v) => { w.dim = v; }),
      A.feld({ k: 'st', l: 'Wie gut belegt?', t: 'seg', w: [[1, 'schwach'], [2, 'mittel'], [3, 'stark']] }, w.st, (v) => { w.st = v; }), belegWahl(w));
    const blatt = A.blatt({ titel: b ? 'Befund' : 'Neuer Befund', klasse: 'klein', inhalt: form, fuss: [b ? h('button.lnk.rot', { type: 'button', onclick: () => { blatt.zu(); A.tu('Befund entfernt', () => { A.wegwerfen('befund', b.t.slice(0, 60), b); F().befunde = F().befunde.filter((x) => x.id !== b.id); }, { sag: 'Befund liegt im Papierkorb' }); } }, ic('trash-2'), 'Entfernen') : '', h('span.sp'), h('button.pill.go', { type: 'submit', form: nr }, b ? 'Fertig' : 'Notieren')] }); const t = form.querySelector('textarea'); if (t && !b) t.focus();
  };
  const naechsterCode = (fall) => { const f = D().faelle.find((x) => x.id === fall), k = (f && f.k) || 'INT', n = F().interviews.map((i) => new RegExp('^' + k.replace(/\W/g, '\\$&') + '-(\\d+)$').exec(i.code)).filter(Boolean).map((m) => +m[1]); return k + '-' + String(Math.max(0, ...n) + 1).padStart(2, '0'); };
  const interviewFrage = (i, vor) => A.frage({
    titel: i ? 'Interview ' + i.code : 'Neues Interview', text: 'In der Arbeit steht nur der Code. Schreib hier keine Namen auf.', pflicht: 'code', okT: i ? 'Fertig' : 'Anlegen', werte: Object.assign({ code: naechsterCode((vor || {}).fall), fall: '', rolle: '', d: '', st: 'angefragt', ok: false, notiz: '' }, vor, i),
    felder: [{ k: 'code', l: 'Code' }, { k: 'fall', l: 'Fall', t: 'wahl', w: [['', 'noch offen']].concat(D().faelle.map((f) => [f.id, f.n])) }, { k: 'rolle', l: 'Rolle', vor: [...new Set((D().rollen || []).concat(F().interviews.map((x) => x.rolle)).filter(Boolean))] }, { k: 'd', l: 'Tag', t: 'datum' }, { k: 'st', l: 'Stand', t: 'seg', w: STAND.map((x) => [x[0], x[1]]) }, { k: 'ok', l: 'Einwilligung unterschrieben', t: 'schalter' }, { k: 'notiz', l: 'Notiz', t: 'lang', z: 4, p: 'Was war wichtig? Ohne Namen.' }],
    ok: (n) => A.tu(i ? 'Interview geändert' : 'Interview angelegt', () => { n.code = n.code.trim(); const l = F().interviews, da = i && l.find((x) => x.id === i.id); if (da) Object.assign(da, n); else l.push(Object.assign(n, { id: A.neu() })); }),
    weg: i ? () => A.tu('Interview entfernt', () => { A.wegwerfen('interview', i.code, i); F().interviews = F().interviews.filter((x) => x.id !== i.id); }, { sag: i.code + ' liegt im Papierkorb' }) : null
  });
  const fallFrage = (f) => A.frage({ titel: f ? f.n : 'Neuer Fall', werte: f || { n: '', k: '' }, pflicht: 'n', okT: f ? 'Fertig' : 'Anlegen', felder: [{ k: 'n', l: 'Name', p: 'Stadt, Land oder Unternehmen' }, { k: 'k', l: 'Kürzel für Interviews', p: 'BER' }],
    ok: (n) => A.tu(f ? 'Fall geändert' : 'Fall angelegt', () => { n.k = String(n.k || n.n.slice(0, 3)).trim().toUpperCase(); if (f) Object.assign(D().faelle.find((x) => x.id === f.id), n); else D().faelle.push(Object.assign(n, { id: A.neu() })); }), weg: f ? () => A.tu('Fall entfernt', () => { D().faelle = D().faelle.filter((x) => x.id !== f.id); }, { sag: 'Fall entfernt, seine Befunde stehen jetzt unter „Noch nicht einsortiert“' }) : null });
  const dimFrage = (f) => A.frage({ titel: f ? f.n : 'Neue Dimension', werte: f || { n: '', i: '' }, pflicht: 'n', okT: f ? 'Fertig' : 'Anlegen', felder: [{ k: 'n', l: 'Name' }, { k: 'i', l: 'Worum geht es dabei?', breit: true }], ok: (n) => A.tu(f ? 'Dimension geändert' : 'Dimension angelegt', () => { if (f) Object.assign(D().dim.find((x) => x.id === f.id), n); else D().dim.push(Object.assign(n, { id: A.neu() })); }), weg: f ? () => A.tu('Dimension entfernt', () => { D().dim = D().dim.filter((x) => x.id !== f.id); }, { sag: 'Dimension entfernt, ihre Befunde stehen jetzt unter „Noch nicht einsortiert“' }) : null });

  /* ---------- Der Bereich ---------- */

  let fallAn = ''; // am Handy ist immer ein Fall zu sehen
  const staerke = (n) => h('span.vst', { title: { 1: 'schwach belegt', 2: 'mittel belegt', 3: 'stark belegt' }[n || 2] }, [1, 2, 3].map((i) => h('i' + (i <= (n || 2) ? '.voll' : ''))));
  const karte = (b, c) => { const l = belege(b); return h('button.vbef', { type: 'button', disabled: c.fest, 'data-fk': 'b' + b.id, onclick: () => befundFrage(b) }, h('span', b.t), h('small', staerke(b.st), l.length ? l.join(', ') : 'ohne Beleg')); };
  const baue = (s, c) => {
    const d = D(), f = F(), B = f.befunde, I = f.interviews, faelle = d.faelle, dim = d.dim; if (!faelle.some((x) => x.id === fallAn)) fallAn = (faelle[0] || {}).id || '';
    const frage = h('textarea.vfrage', { rows: 1, placeholder: 'Deine Forschungsfrage', 'aria-label': 'Forschungsfrage', value: d.frage || '', disabled: c.fest, 'data-fk': 'vfrage', oninput: () => { hoch(); A.leise('vfrage', () => { D().frage = frage.value.replace(/\n/g, ' '); }); }, onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); frage.blur(); } } }), hoch = () => { frage.style.height = 'auto'; frage.style.height = frage.scrollHeight + 'px'; }; requestAnimationFrame(hoch);
    if (!faelle.length) return h('div.verg', frage, h('div.leerseite', A.perle(s.farbe), h('h2', 'Was vergleichst du?'), h('p', 'Leg die Fälle an, zum Beispiel Städte, und die Dimensionen, nach denen du sie vergleichst. Daraus wird eine Tabelle, in der du jede Lücke siehst.'), c.fest ? '' : h('button.pill.go', { type: 'button', onclick: () => fallFrage() }, ic('plus'), 'Ersten Fall anlegen')));
    const lose = B.filter((b) => !faelle.some((x) => x.id === b.fall) || !dim.some((x) => x.id === b.dim)), felder = faelle.length * dim.length, voll = dim.reduce((n, y) => n + faelle.filter((x) => B.some((b) => b.fall === x.id && b.dim === y.id)).length, 0), gef = I.filter(war).length, je = Math.ceil((d.ziel || 0) / faelle.length), zu = (x) => (x.id === fallAn ? '' : '.nicht');
    const kopf = (n, i, tu, icon) => h('div.vkopf', c.fest ? h('b', n) : h('button', { type: 'button', title: 'Ändern', onclick: tu }, h('b', n)), i ? h('small', i) : '');
    return h('div.verg', frage, h('div.reihe.vzeile', h('div.seg.vwahl', { role: 'group', 'aria-label': 'Fall' }, faelle.map((x) => h('button', { type: 'button', 'aria-pressed': String(x.id === fallAn), onclick: () => { fallAn = x.id; A.male(); } }, x.n))), h('span.s', A.dataliste([felder ? voll + ' von ' + felder + ' Feldern belegt' : '', gef + ' von ' + (d.ziel || 0) + ' Interviews geführt'])), h('span.sp'), c.fest ? '' : h('button.pill', { type: 'button', onclick: () => A.menue(document.activeElement, [{ icon: 'plus', t: 'Fall', tu: () => fallFrage() }, { icon: 'plus', t: 'Dimension', tu: () => dimFrage() }, { icon: 'target', t: 'Zahl der Interviews', tu: () => A.frage({ titel: 'Wie viele Interviews willst du führen?', werte: { ziel: d.ziel }, felder: [{ k: 'ziel', l: 'Insgesamt', t: 'zahl' }], ok: (n) => A.tu('Ziel geändert', () => { D().ziel = Math.max(0, Math.round(+n.ziel || 0)); }) }) }]) }, ic('sliders-horizontal'), h('span', 'Tabelle')), c.fest ? '' : h('button.pill.go', { type: 'button', onclick: () => befundFrage(null, { fall: fallAn && innerWidth < 760 ? fallAn : '' }) }, ic('plus'), 'Befund')),
      h('div.vtab', { style: { '--n': faelle.length } }, h('div.vz.erste', h('div'), faelle.map((x) => h('div.vfall' + zu(x), kopf(x.n, '', () => fallFrage(x))))),
        dim.map((y) => h('div.vz', kopf(y.n, y.i, () => dimFrage(y)), faelle.map((x) => { const l = B.filter((b) => b.fall === x.id && b.dim === y.id).sort((a, b) => (b.st || 2) - (a.st || 2)), neu = () => befundFrage(null, { fall: x.id, dim: y.id }); return h('div.vfeld' + (l.length ? '' : '.leer') + zu(x), l.map((b) => karte(b, c)), c.fest ? '' : h('button.vneu', { type: 'button', 'aria-label': 'Befund zu ' + x.n + ', ' + y.n, onclick: neu }, ic('plus'), l.length ? '' : 'Noch offen')); }))),
        dim.length ? '' : h('div.vz', h('div'), h('p.s.vhin', 'Es fehlen noch die Dimensionen, nach denen du vergleichst. ', h('button.lnk', { type: 'button', onclick: () => dimFrage() }, 'Dimension anlegen'))),
        h('div.vz.vint', h('div.vkopf', h('b', 'Interviews'), h('small', 'nur mit Code, ohne Namen')), faelle.map((x) => { const l = I.filter((i) => i.fall === x.id).sort((a, b) => a.code.localeCompare(b.code)); return h('div.vfeld' + zu(x), h('div.vmeter', { title: l.filter(war).length + ' von ' + je + ' geführt' }, h('i', { style: { width: Math.min(100, je ? l.filter(war).length / je * 100 : 0) + '%' } })), h('small.vm', l.filter(war).length + ' von ' + je), l.map((i) => h('button.vi', { type: 'button', disabled: c.fest, onclick: () => interviewFrage(i) }, ic(stand(i)[2]), h('b', i.code), h('small', A.dataliste([i.rolle, stand(i)[1]])), war(i) && !i.ok ? h('span.lwarn', { title: 'Die Einwilligung fehlt' }, ic('triangle-alert')) : '')), c.fest ? '' : h('button.vneu', { type: 'button', 'aria-label': 'Interview in ' + x.n, onclick: () => interviewFrage(null, { fall: x.id, code: naechsterCode(x.id) }) }, ic('plus'), l.length ? '' : 'Interview')); }))),
      lose.length ? h('section.vlose', h('h3', 'Noch nicht einsortiert'), h('div', lose.map((b) => karte(b, c)))) : '');
  };
  A.bereich('vergleich', { name: 'Vergleich', icon: 'grid-3x3', info: 'Befunde je Fall und Dimension, dazu die Interviews', einzeln: true, zeichne: baue });

  /* ---------- Neben dem Text: die Befunde zum Kapitel ---------- */

  A.befundLeiste = (S, einfuegen) => {
    const x = T.teil(S.id), fall = x && x.k && x.k.f, l = F().befunde.filter((b) => !fall || b.fall === fall), nach = fall ? D().dim.map((y) => [y.id, y.n, 'dim']) : D().faelle.map((y) => [y.id, y.n, 'fall']), rest = l.filter((b) => !nach.some((n) => b[n[2]] === n[0]));
    const rein = (b) => { const it = (b.q || []).filter((id) => A.quelle(id)).concat((b.i || []).filter((id) => T.interviewKarte(id))).map((id) => ({ id: id })); einfuegen([{ type: 'text', text: b.t.replace(/[.\s]+$/, '') + (it.length ? ' ' : '. ') }].concat(it.length ? [{ type: 'citation', attrs: { items: it, mode: '' } }, { type: 'text', text: '. ' }] : [])); };
    const zeig = (b) => h('button.qzz', { type: 'button', title: 'An der Schreibmarke einfügen, mit Belegen', onmousedown: (e) => e.preventDefault(), onclick: () => rein(b) }, b.t, h('small', belege(b).join(', ') || 'ohne Beleg'));
    return [fall ? h('p.s.qkopf', 'Befunde zu ' + fallN(fall)) : '', !l.length ? h('p.s.qkopf', 'Noch keine Befunde. Sie entstehen im Vergleich oder gleich hier.') : '', nach.map((n) => { const m = l.filter((b) => b[n[2]] === n[0]); return m.length ? h('section', h('h4', n[1]), m.map(zeig)) : ''; }), rest.length ? h('section', h('h4', 'Ohne Zuordnung'), rest.map(zeig)) : '',
      S.c.fest ? '' : A.neuZeile('Befund notieren', (t) => A.tu('Befund notiert', () => { F().befunde.push({ id: A.neu(), t: t, fall: fall || '', dim: '', st: 1, q: [], i: [] }); }), 'befneu')].flat();
  };

  /* ---------- Widget für die Übersicht ---------- */

  A.def('befundstand', {
    name: 'Vergleich', g: 'thesis', icon: 'grid-3x3', info: 'Wo gibt es schon Befunde, wo fehlt noch etwas?', b: 6, h: 4, mb: 3, mh: 3, o: {}, felder: [],
    zeichne: () => {
      const d = D(), B = F().befunde, I = F().interviews, s = T.seite(), hin = (id) => () => { if (!s) return; if (id) fallAn = id; A.geh(s.id, 'vergleich', ''); };
      if (!d.faelle.length || !d.dim.length) return A.leer('Leg fest, was du nach welchen Dimensionen vergleichst.', 'Vergleich öffnen', hin(''));
      return { r: I.filter(war).length + ' von ' + d.ziel + ' Interviews', el: h('div.tverg', { style: { '--n': d.faelle.length } }, h('span'), d.faelle.map((f) => h('b', { title: f.n }, h('span.lang', f.n), h('span.kurz', f.k || f.n))), d.dim.map((y) => [h('span', y.n), d.faelle.map((f) => { const n = B.filter((b) => b.fall === f.id && b.dim === y.id).length; return h('button' + (n ? '.voll' : ''), { type: 'button', 'aria-label': f.n + ', ' + y.n + ': ' + zahl(n, 'ein Befund', 'Befunde'), onclick: hin(f.id) }, n ? String(n) : ''); })])) };
    }
  });
})();
