/* Alex OS: Widgets für Wissen, Menschen, Lernen, Spielen und die Seite selbst. */
'use strict';

/* ---------- Notizen und Wissen ---------- */

// Was in einem Notiz-Widget steht. Ältere Fassungen haben reinen Text in t.
A.notizVon = (w) => (w.d.n != null ? w.d.n : w.d.t || '');
A.def('notiz', {
  name: 'Notiz', g: 'wissen', icon: 'notebook-pen', info: 'Schreiben wie in Notion: Überschriften, Checkboxen, Listen, Bilder', b: 4, h: 3, mb: 2, fest: 220, demo: () => ({ d: { t: '## Fragen fürs Treffen\n- [x] Wer ist vor Ort?\n- [ ] Welche Partner fehlen noch?\n- [ ] Wer macht die Fotos?' } }),
  zeichne(w, c) {
    const setz = (l) => { w.d.n = l; delete w.d.t; w.d.na = Date.now(); };
    return { r: c.vor ? '' : h('button.ik.leise', { type: 'button', 'aria-label': 'Notiz groß öffnen', title: 'Groß öffnen', onclick: () => A.notizGross(w, c) }, ic('maximize-2')), el: h('div.rolle.nrolle', A.nEditor({ b: A.notizVon(w), key: w.id, klasse: 'klein', name: A.wname(w), fest: c.vor, seite: () => c.s.id, aus: () => 's_' + c.s.id + '/' + w.id, platz: 'Schreib los, / für Blöcke', merke: (l) => A.leise(w.id, () => setz(l)) })) };
  }
});
// Dieselbe Notiz mit viel Platz
A.notizGross = (w, c) => {
  const dok = 's_' + c.s.id + '/' + w.id; if (A.schonOffen(dok)) return;
  const f = () => { const g = A.findeW(w.id); return g ? g.w : null; }, ed = A.nEditor({ b: A.notizVon(w), key: w.id, name: A.wname(w), unten: true, seite: () => c.s.id, aus: () => dok, merke: (l) => A.leise(w.id, () => { const x = f(); if (x) { x.d.n = l; delete x.d.t; x.d.na = Date.now(); } }) }), leiste = A.sprechLeiste({ dok: dok }, () => ed.nz.fokus('ende'));
  const mit = () => { const x = f(); if (x) { ed.nz.lade(A.notizVon(x)); leiste.frisch(); } else b.zu(); }, b = A.blatt({ titel: A.wname(w), klasse: 'todob p-' + (w.o.farbe || c.s.farbe), inhalt: ed, fuss: [ed.nz.hand, A.anhangKnopf(ed), A.stiftKnopf(ed), leiste], beimZu: () => { A.beiMale.delete(mit); leiste.zu(); A.male(); }, kopf: (zu) => [h('h2', A.wname(w)), h('span.sp'), h('button.pill.ic', { type: 'button', 'aria-label': 'Mehr', 'aria-haspopup': 'menu', onclick: (e) => A.menue(e.currentTarget, [{ icon: 'copy', t: 'Als Text kopieren', tu: () => A.kopiere(A.nAlsText(A.notizVon(f())), 'Notiz') }, { icon: 'file-down', t: 'Als PDF sichern', tu: () => A.pdfNotiz(w.id) }, f() && !A.nLeer(A.notizVon(f())) && A.pinPunkt(dok), f() && f().lade && { icon: 'panel-right-open', t: 'Auf die Seite holen', tu: () => { b.zu(); A.inLade(w.id, false); } }, { icon: 'settings-2', t: 'Einstellungen', tu: () => { b.zu(); A.oeffneEinst(w.id); } }]) }, ic('ellipsis')), h('button.pill.ic', { type: 'button', 'aria-label': 'Schließen', onclick: zu }, ic('x'))] });
  b.el.dataset.dok = dok; A.beiMale.add(mit); A.faengt(b.el, ed); if (matchMedia('(pointer:coarse)').matches && !A.nLeer(A.notizVon(w))) { b.el.tabIndex = -1; b.el.focus({ preventScroll: true }); } else ed.nz.fokus(); // am Handy liest du erst, die Tastatur käme sonst über den Text
};

const linkFelder = [{ k: 't', l: 'Name' }, { k: 'u', l: 'Adresse oder Telefon', p: 'https://' }];
A.def('links', {
  name: 'Wichtige Links', g: 'wissen', icon: 'link', info: 'Als Zeile oben oder als Liste', b: 12, h: 1, mb: 3, mh: 1, o: { form: 'zeile' }, felder: [{ k: 'form', l: 'Form', t: 'seg', w: [['zeile', 'Zeile'], ['liste', 'Liste']] }], demo: () => ({ o: { form: 'liste' }, d: { l: [{ t: 'Canvas', u: 'https://example.org' }, { t: 'Stundenplan', u: 'https://example.org' }, { t: 'Drucker', u: '' }] } }),
  zeichne(w, c) {
    const l = w.d.l || [], los = (i) => A.frage({ titel: i == null ? 'Neuer Link' : 'Link', werte: i == null ? {} : l[i], felder: linkFelder, pflicht: 't', ok: (n) => c.tu('Link', () => { n.u = A.adresse(n.u); w.d.l = l; if (i == null) l.push(n); else l[i] = n; }), weg: i == null ? null : () => c.tu('Link entfernt', () => l.splice(i, 1)) });
    const e = (x, i) => (A.linkOk(x.u) || A.telOk(x.u) ? h('span.lk', A.telOk(x.u) ? h('a', { href: x.u, title: x.u.slice(4) }, x.t, ic('phone')) : h('a', { href: x.u, target: '_blank', rel: 'noopener noreferrer' }, x.t, ic('external-link')), h('button.ik.leise', { type: 'button', 'aria-label': x.t + ' ändern', onclick: () => los(i) }, ic('ellipsis'))) : h('button.lk.leer', { type: 'button', title: 'Adresse eintragen', onclick: () => los(i) }, x.t));
    if (w.o.form === 'liste') return { r: plus(() => los(), 'Link'), el: h('div.lliste.rolle', l.length ? l.map(e) : A.leer('Noch keine Links.', 'Link', () => los())) };
    return { flach: true, el: h('div.lreihe', l.map(e), h('button.ik.leise', { type: 'button', 'aria-label': 'Link hinzufügen', onclick: () => los() }, ic('plus'))) };
  }
});

A.def('tabelle', {
  name: 'Tabelle', g: 'wissen', icon: 'table', info: 'Eigene Spalten wie in Notion, sortieren und summieren', b: 7, h: 5, mb: 4, mh: 3, o: { spalten: [{ n: 'Name', t: 'text' }, { n: 'Stand', t: 'wahl', o: 'offen, läuft, fertig' }] },
  mitziehen(w, karte) { (w.d.z || []).forEach((z) => { z.v = karte.map((k) => (z.v[k] == null ? '' : z.v[k])); }); w.d.s = null; },
  felder: [{ k: 'spalten', l: 'Spalten', t: 'liste', neu: 'Spalte', felder: [{ k: 'n', l: 'Name' }, { k: 't', l: 'Art', t: 'wahl', neu: true, v: 'text', w: [['text', 'Text'], ['zahl', 'Zahl'], ['datum', 'Datum'], ['wahl', 'Auswahl'], ['haken', 'Haken'], ['link', 'Link']] }, { k: 'o', l: 'Möglichkeiten, mit Komma', wenn: (e) => e.t === 'wahl' }] }, { k: 'summe', l: 'Zahlen summieren', t: 'schalter' }], demo: () => ({ o: { titel: 'Speaker', spalten: [{ n: 'Name', t: 'text' }, { n: 'Thema', t: 'text' }, { n: 'Stand', t: 'wahl', o: 'angefragt, zugesagt' }] }, d: { z: [{ id: 'a', v: ['Person A', 'Energie', 'zugesagt'] }, { id: 'b', v: ['Person B', 'Robotik', 'angefragt'] }] } }),
  zeichne(w, c) {
    const S = w.o.spalten || [], Z = w.d.z || [], s = w.d.s, r = Z.slice();
    if (s) r.sort((a, b) => { const x = a.v[s.i], y = b.v[s.i], t = (S[s.i] || {}).t; return (t === 'zahl' ? A.zahl(x) - A.zahl(y) : t === 'haken' ? (x ? 1 : 0) - (y ? 1 : 0) : String(x || '\uffff').localeCompare(String(y || '\uffff'), 'de')) * s.r; });
    const zelle = (z, i, sp) => {
      const v = z.v[i], k = z.id + '-' + i, m = (x) => A.leise(w.id + k, () => { z.v[i] = x; }), n = sp.n + ', Zeile';
      if (sp.t === 'haken') return h('input', { type: 'checkbox', 'aria-label': n, checked: !!v, 'data-fk': k, onchange: (e) => c.tu('Tabelle', () => { z.v[i] = e.target.checked; }) });
      if (sp.t === 'wahl') { const O = String(sp.o || '').split(',').map((x) => x.trim()).filter(Boolean); return h('select', { 'aria-label': n, 'data-fk': k, 'data-n': Math.max(0, O.indexOf(v) + 1), onchange: (e) => c.tu('Tabelle', () => { z.v[i] = e.target.value; }) }, [''].concat(O, v && !O.includes(v) ? [v] : []).map((o) => h('option', { value: o, selected: (v || '') === o }, o || '–'))); }
      if (sp.t === 'datum') return h('input', { type: 'date', 'aria-label': n, value: v || '', 'data-fk': k, onchange: (e) => m(e.target.value) });
      if (sp.t === 'link') return h('span.tl', h('input', { 'aria-label': n, value: v || '', placeholder: 'https://', 'data-fk': k, oninput: (e) => m(e.target.value) }), A.linkOk(v) ? h('a.ik', { href: v, target: '_blank', rel: 'noopener noreferrer', 'aria-label': 'Öffnen' }, ic('external-link')) : '');
      return h('input' + (sp.t === 'zahl' ? '.zr2' : ''), { 'aria-label': n, value: sp.t === 'zahl' && v !== '' && v != null ? A.nz(A.zahl(v)) : v || '', inputmode: sp.t === 'zahl' ? 'decimal' : null, 'data-fk': k, oninput: (e) => m(sp.t === 'zahl' ? (e.target.value.trim() ? A.zahl(e.target.value) : '') : e.target.value) });
    };
    return { r: Z.length ? String(Z.length) : '', el: h('div.rolle.tabw', h('table', h('thead', h('tr', S.map((sp, i) => h('th', { 'aria-sort': s && s.i === i ? (s.r > 0 ? 'ascending' : 'descending') : null }, h('button', { type: 'button', onclick: () => c.tu('Sortiert', () => { w.d.s = !s || s.i !== i ? { i: i, r: 1 } : s.r > 0 ? { i: i, r: -1 } : null; }) }, sp.n, s && s.i === i ? ic(s.r > 0 ? 'arrow-up' : 'arrow-down') : ''))), h('th'))), h('tbody', r.map((z) => h('tr', S.map((sp, i) => h('td', zelle(z, i, sp))), h('td.weg', h('button.ik.leise', { type: 'button', 'aria-label': 'Zeile entfernen', onclick: () => c.tu('Zeile entfernt', () => Z.splice(Z.indexOf(z), 1), { sag: 'Zeile entfernt' }) }, ic('x')))))), w.o.summe && Z.length ? h('tfoot', h('tr', S.map((sp, i) => h('td', sp.t === 'zahl' ? A.nz(Z.reduce((a, z) => a + A.zahl(z.v[i]), 0)) : i === 0 ? 'Summe' : '')), h('td'))) : ''),
      A.neuZeile('Neue Zeile', (v) => c.tu('Zeile angelegt', () => { w.d.z = Z.concat([{ id: A.neu(), v: S.map((_, i) => (i === 0 ? v : '')) }]); }))) };
  }
});

A.def('leseliste', {
  name: 'Leseliste', g: 'wissen', icon: 'book-open', info: 'Bücher, Artikel, Quellen, mit „Zieh eins“', b: 5, h: 4, mb: 3, mh: 3, demo: () => ({ d: { l: [{ t: 'The Mom Test', von: 'Rob Fitzpatrick', s: 'laeuft' }, { t: 'Zero to One', von: 'Peter Thiel', s: 'offen' }] } }),
  zeichne(w, c) {
    const l = w.d.l || [], ST = [['offen', 'offen'], ['laeuft', 'dran'], ['fertig', 'fertig']], F = [{ k: 't', l: 'Titel', breit: true }, { k: 'von', l: 'Von wem' }, { k: 's', l: 'Stand', t: 'seg', w: ST }, { k: 'u', l: 'Adresse', t: 'link', breit: true }, { k: 'n', l: 'Was ich mitnehme', t: 'lang', z: 3 }];
    const auf = l.filter((e) => e.s !== 'fertig').sort((a, b) => (b.s === 'laeuft' ? 1 : 0) - (a.s === 'laeuft' ? 1 : 0)), f = l.length - auf.length;
    return { r: h('span.reihe', f ? f + ' fertig' : '', auf.length > 2 ? h('button.mini', { type: 'button', onclick: () => { const x = auf.filter((e) => e.s !== 'laeuft'); const t = x[Math.floor(Math.random() * x.length)]; if (t) c.tu('Gezogen', () => { t.s = 'laeuft'; }, { sag: 'Jetzt dran: ' + t.t }); } }, ic('dices'), 'Zieh eins') : ''), el: h('div.rolle', auf.concat(l.filter((e) => e.s === 'fertig').slice(-3)).map((e) => h('div.zr' + (e.s === 'fertig' ? '.ok' : ''), h('button.tdt', { type: 'button', onclick: () => postenFrage(w, c, l.indexOf(e), F) }, h('b', e.t), h('small', A.dataliste([e.von, e.n ? 'mit Notiz' : '']))), A.linkOk(e.u) ? h('a.ik', { href: e.u, target: '_blank', rel: 'noopener noreferrer', 'aria-label': 'Öffnen' }, ic('external-link')) : '', h('button.mini' + (e.s === 'laeuft' ? '.an' : ''), { type: 'button', onclick: () => c.tu('Lesestand', () => { e.s = e.s === 'laeuft' ? 'fertig' : e.s === 'fertig' ? 'offen' : 'laeuft'; }) }, ST.find((x) => x[0] === (e.s || 'offen'))[1]))), A.neuZeile('Titel hinzufügen', (v) => c.tu('Titel angelegt', () => { w.d.l = l.concat([{ t: v, s: 'offen' }]); }))) };
  }
});

A.def('ideen', {
  name: 'Ideenzettel', g: 'wissen', icon: 'lightbulb', info: 'Schnell notieren, später zum To-do machen', b: 5, h: 4, mb: 3, mh: 3, demo: () => ({ d: { l: [{ t: 'Podcast mit alten Freunden' }, { t: 'Fotos vom Sommer drucken' }, { t: 'Newsletter für das Team' }] } }),
  zeichne(w, c) {
    const l = w.d.l || [];
    return { r: l.length > 1 ? h('button.mini', { type: 'button', onclick: () => A.sag('Heute: ' + l[Math.floor(Math.random() * l.length)].t) }, ic('dices'), 'Zieh eine') : '', el: h('div.rolle', h('div.zettel', l.map((e, i) => h('div.z' + (i % 5), h('button.tdt', { type: 'button', onclick: () => A.frage({ titel: 'Idee', werte: e, felder: [{ k: 't', l: 'Idee', t: 'lang', z: 4 }], ok: (n) => c.tu('Idee', () => { e.t = n.t; }), weg: () => c.tu('Idee entfernt', () => l.splice(i, 1)) }) }, e.t), h('button.ik', { type: 'button', 'aria-label': 'Wird ein To-do', title: 'Wird ein To-do', onclick: () => c.tu('Idee wird To-do', () => { A.neuesTodo({ t: e.t, p: c.s.id }); l.splice(i, 1); }, { sag: 'Als To-do angelegt' }) }, ic('list-todo'))))), A.neuZeile('Idee notieren', (v) => c.tu('Idee', () => { w.d.l = [{ t: v }].concat(l); }))) };
  }
});

A.def('satz', {
  name: 'Satz des Tages', g: 'wissen', icon: 'quote', info: 'Eigene Sätze, jeden Tag ein anderer', b: 4, h: 2, mb: 3, o: { l: ['Fertig ist besser als perfekt.', 'Was ist der kleinste nächste Schritt?', 'Frag drei Leute, bevor du drei Tage baust.'] }, felder: [{ k: 'l', l: 'Sätze', t: 'liste', neu: 'Satz' }],
  zeichne(w, c) { const l = (w.o.l || []).filter(Boolean), i = l.length ? (Math.floor(A.tag(A.heute()) / 864e5) + (w.d.i || 0)) % l.length : 0; return h('button.satz', { type: 'button', title: 'Anderer Satz', 'data-fk': 's', onclick: () => c.tu('Anderer Satz', () => { w.d.i = (w.d.i || 0) + 1; }) }, l[i] || 'Trag in den Einstellungen deine Sätze ein.'); }
});

A.def('ablauf', {
  name: 'Dokumente und Fristen', g: 'wissen', icon: 'id-card', info: 'Pass, Visum, Verträge: Stand und Ablaufdatum', b: 4, h: 4, mb: 3, mh: 3, demo: () => ({ d: { l: [{ t: 'Pass', s: 'fertig', d: A.plus(A.heute(), 900) }, { t: 'Visum', s: 'fehlt', i: 'braucht die Einladung' }, { t: 'Versicherung', s: 'wartet' }] } }),
  zeichne(w, c) {
    const l = w.d.l || [], F = [{ k: 't', l: 'Was', breit: true }, { k: 's', l: 'Stand', t: 'wahl', w: ['fehlt', 'prüfen', 'wartet', 'fertig'] }, { k: 'd', l: 'Gültig bis', t: 'datum' }, { k: 'i', l: 'Notiz', breit: true }], n = l.filter((e) => e.s === 'fertig').length;
    return { r: h('span.reihe', l.length ? n + ' von ' + l.length + ' fertig' : '', plus(() => postenFrage(w, c, null, F, { s: 'fehlt' }), 'Dokument')), el: h('div.rolle', l.length ? l.map((e, i) => { const t = e.d ? A.diff(e.d) : null; return A.zeile({ class: 'dk', onclick: () => postenFrage(w, c, i, F) }, h('span', h('b', e.t), h('small' + (t != null && t < 60 ? '.rot' : ''), A.dataliste([e.d ? (t < 0 ? 'abgelaufen ' + A.wann(e.d) : 'bis ' + A.datJ(e.d)) : '', e.i]))), h('span.stand.st-' + ({ fertig: 'gut', wartet: 'mittel', 'prüfen': 'mittel' }[e.s] || 'offen'), e.s || 'fehlt')); }) : A.leer('Noch keine Dokumente.', 'Dokument', () => postenFrage(w, c, null, F, { s: 'fehlt' }))) };
  }
});

A.zeigGross = (gross, klein) => { const d = h('dialog.zeig', { 'aria-label': klein || gross, onclick: () => d.close() }, h('p.cn', { lang: 'zh', style: { '--zl': Math.max(...String(gross).split('\n').map((z) => z.length)) } }, gross), h('p', klein || ''), h('small', 'Tippen schließt')); d.addEventListener('close', () => d.remove()); A.wurzel().append(d); A.zeige(d); };
A.def('zeigen', {
  name: 'Zum Zeigen', g: 'wissen', icon: 'scan-text', info: 'Adresse oder Satz, ein Tipp füllt den Bildschirm', b: 4, h: 2, mb: 3, o: { gross: '我想去这里。', klein: 'Ich möchte hierhin.' }, felder: [{ k: 'gross', l: 'Großer Text', t: 'lang', z: 2 }, { k: 'klein', l: 'Darunter', breit: true }],
  zeichne(w) { return h('div.zeigk', h('button', { type: 'button', onclick: () => A.zeigGross(w.o.gross, w.o.klein) }, h('b.cn', { lang: 'zh' }, w.o.gross), h('small', w.o.klein)), A.kannReden() && /[\u4e00-\u9fff]/.test(w.o.gross || '') ? h('button.ik', { type: 'button', 'aria-label': 'Anhören', onclick: () => A.sprich(w.o.gross) }, ic('volume-2')) : ''); }
});

/* ---------- Menschen: ein Bestand für alle Seiten ---------- */

// Wie viele Tage jemand schon wartet. Ein fester Tag (nsd) geht vor dem Takt. Wer in einer Ansprache läuft, meldet sich über die, siehe ansprache.js.
const inAnsprache = (l) => ['offen', 'ges', 'raus', 'da'].includes(l.as);
const ueber = (l) => (inAnsprache(l) ? -9999 : l.nsd ? 1 - A.diff(l.nsd) : l.takt ? -A.diff(A.zuletzt(l) || A.heute()) - l.takt : -9999);
const leute = (p) => { const F = p ? new Set(A.familie(p)) : null; return A.menschen().filter((l) => !F || F.has(l.p)).sort((a, b) => ueber(b) - ueber(a)); };
const gesprochen = (id) => A.tu('Gesprochen', () => { const l = A.z.leute[id]; l.zuletzt = A.heute(); if (!inAnsprache(l)) delete l.nsd; else if (l.as !== 'da') A.ansprachSetze(l, 'ges'); }, { sag: 'Notiert: heute gesprochen' });
A.werktage = (n) => { let d = A.heute(); while (n > 0) { d = A.plus(d, 1); if (A.tag(d).getDay() % 6) n -= 1; } return d; };
// Was nach einem Kontakt passiert: gesprochen, geschrieben oder später. „Geschrieben“ meldet sich nach fünf Werktagen von selbst.
A.meldeMenue = (knopf, id, vorlage) => {
  const l = A.z.leute[id]; if (!l) return;
  A.menue(knopf, [{ icon: 'check', t: 'Heute gesprochen', tu: () => gesprochen(id) },
    { icon: 'send', t: 'Geschrieben, warte auf Antwort', tu: () => { const d = A.werktage(5); A.tu('Geschrieben', () => { if (l.as) { A.ansprachSetze(l, 'raus'); return; } l.zuletzt = A.heute(); l.nsd = d; if (!l.ns) l.ns = 'Nachfassen'; }, { sag: 'Kommt am ' + A.dat(d) + ' wieder, falls nichts kommt' }); } },
    { icon: 'clock', t: 'In einer Woche erinnern', tu: () => { const d = A.plus(A.heute(), 7); A.tu('Später melden', () => { l.nsd = d; }, { sag: 'Kommt am ' + A.dat(d) + ' wieder' }); } },
    l.ns ? { icon: 'circle-check', t: 'Nächster Schritt erledigt', tu: () => A.tu('Nächster Schritt erledigt', () => { l.zuletzt = A.heute(); l.ns = ''; delete l.nsd; }, { sag: 'Erledigt' }) } : null,
    A.seite(l.ap || l.p) && (l.ap || l.p) !== 'home' ? { icon: 'pencil', t: 'Nachricht schreiben', tu: () => A.ansprachAuf(l.ap || l.p, id) } : null,
    vorlage ? { icon: 'copy', t: 'Text zum Nachfassen kopieren', tu: () => A.kopiere(vorlage.replace(/\{name\}/gi, l.n.split(' ')[0]), 'Text') } : null].filter(Boolean));
};
const kuerzel = (n) => n.split(/\s+/).map((x) => x[0]).join('').slice(0, 2).toUpperCase();
A.def('dran', {
  name: 'Wer ist dran?', g: 'menschen', icon: 'user-round-search', info: 'Kontakte nach Dringlichkeit, aus einem Kontaktbuch', b: 4, h: 5, mb: 3, mh: 3, o: { alle: false }, felder: [{ k: 'alle', l: 'Alle Projekte zeigen', t: 'schalter' }, { k: 'vorlage', l: 'Text zum Nachfassen', t: 'lang', z: 4, p: 'Hallo {name}, …', i: '{name} wird zum Vornamen.' }],
  zeichne(w, c) {
    // Hier steht nur, bei wem etwas offen ist: ein nächster Schritt oder zu lange Funkstille. Alle anderen findet die Suche.
    const L = leute(w.o.alle ? null : c.s.id), l = L.filter((x) => (x.ns && !inAnsprache(x)) || ueber(x) > 0), n = l.filter((x) => ueber(x) > 0).length, mehr = L.filter((x) => !inAnsprache(x)).length - l.length, buch = A.buchSeite(), an = A.ansprachZeilen(w.o.alle ? null : c.s.id, c.s.id), start = !an.length && !w.o.alle && c.s.id !== 'home' && A.bereicheVon(c.s).indexOf('ansprache') < 0;
    return { r: h('span.reihe', n ? n + ' überfällig' : '', plus(() => A.personFrage(null, { p: c.s.id }), 'Person')), el: h('div.rolle', an, l.length ? l.map((x) => { const u = ueber(x), z = A.zuletzt(x), t = z ? -A.diff(z) : null; return h('div.zr.p-' + A.farbe(x.p), h('span.av', { 'aria-hidden': 'true' }, kuerzel(x.n)), h('button.tdt', { type: 'button', 'data-fk': 'p' + x.id, onclick: () => A.personAuf(x.id) }, h('b', x.n), h('small', x.ns || x.r)), h('small' + (u > 0 ? '.rot' : ''), t == null ? '' : t ? 'vor ' + (t < 14 ? A.tageT(t).replace('Tage', 'Tagen').replace('1 Tag', 'einem Tag') : Math.round(t / 7) + ' Wo.') : 'heute'), h('button.ik', { type: 'button', 'aria-label': 'Gesprochen oder geschrieben: ' + x.n, title: 'Gesprochen oder geschrieben', 'data-fk': 'm' + x.id, onclick: (e) => A.meldeMenue(e.currentTarget, x.id, w.o.vorlage) }, ic('check'))); }) : an.length ? '' : A.leer(mehr ? 'Bei niemandem ist gerade etwas offen.' : 'Noch niemand auf dieser Seite.', mehr ? '' : 'Person', () => A.personFrage(null, { p: c.s.id })), start ? h('button.lnk.nochl', { type: 'button', 'data-fk': 'anstart', onclick: () => A.ansprachAuf(c.s.id) }, 'Der Reihe nach anschreiben', ic('chevron-right')) : '', mehr && buch && !(buch.id === c.s.id && A.imBereich(buch.id)) ? h('button.lnk.nochl', { type: 'button', onclick: () => A.buchAuf(w.o.alle ? '' : c.s.id) }, mehr === 1 ? 'Eine weitere Person im Kontaktbuch' : mehr + ' weitere im Kontaktbuch', ic('chevron-right')) : '', A.neuZeile('Name, woher', (v) => { const t = v.split(',').map((x) => x.trim()); A.tu('Person angelegt', () => { const i = A.neu(); A.z.leute[i] = { id: i, n: t[0], r: t[1] || '', p: c.s.id, takt: 28, zuletzt: A.heute(), wo: t[1] || '', ns: '', k: '', geb: '' }; }); })) };
  }
});

A.def('person', {
  name: 'Wen treffe ich?', g: 'menschen', icon: 'coffee', info: 'Eine Person groß, mit nächstem Schritt. Der Würfel wählt.', b: 5, h: 4, mb: 3, mh: 3, o: { id: '' }, felder: [{ k: 'id', l: 'Person', t: 'wahl', w: () => [['', 'wer am längsten wartet']].concat(leute().map((l) => [l.id, l.n])) }],
  zeichne(w, c) {
    const l = leute(), x = A.z.leute[w.d.id] || A.z.leute[w.o.id] || l[0]; if (!x) return A.leer('Noch keine Kontakte.', 'Person', () => A.personFrage());
    return { r: h('button.mini', { type: 'button', onclick: () => c.tu('Andere Person', () => { const a = l.filter((y) => y.id !== x.id); if (a.length) w.d.id = a[Math.floor(Math.random() * a.length)].id; }) }, ic('dices'), 'Würfeln'), el: h('div.person.p-' + A.farbe(x.p), h('div', h('span.av.gross', { 'aria-hidden': 'true' }, kuerzel(x.n)), h('button.tdt', { type: 'button', onclick: () => A.personAuf(x.id) }, h('b', x.n), h('small', x.r))), h('p.ns', x.ns || 'Kein nächster Schritt.'), h('p.s', A.dataliste([x.wo, A.zuletzt(x) ? 'zuletzt ' + A.wann(A.zuletzt(x)) : '', x.k])), h('div.reihe', h('button.pill.go', { type: 'button', onclick: (e) => A.meldeMenue(e.currentTarget, x.id) }, 'Gesprochen'), h('button.pill', { type: 'button', onclick: () => A.tu('To-do angelegt', () => A.neuesTodo({ t: (x.ns || 'Melden') + ' (' + x.n + ')', p: x.p, min: 10 }), { sag: 'To-do angelegt' }) }, 'Als To-do'), A.linkOk(x.u) ? h('button.pill.ic', { type: 'button', 'aria-label': 'Profil von ' + x.n + ' öffnen', title: 'Profil öffnen', onclick: () => A.oeffne(x.u) }, ic('external-link')) : '')) };
  }
});

A.def('geburtstage', {
  name: 'Geburtstage', g: 'menschen', icon: 'cake', info: 'Aus dem Kontaktbuch, die nächsten zuerst', b: 4, h: 3, mb: 3,
  zeichne() {
    const j = A.heute(), l = Object.values(A.z.leute).filter((x) => A.tag(x.geb)).map((x) => { let d = j.slice(0, 4) + x.geb.slice(4); if (d < j) d = (+j.slice(0, 4) + 1) + x.geb.slice(4); return { x: x, d: d, a: +d.slice(0, 4) - +x.geb.slice(0, 4) }; }).sort((a, b) => a.d.localeCompare(b.d));
    return h('div.rolle', l.length ? l.map((e) => A.zeile({ class: 'evr', onclick: () => A.personAuf(e.x.id) }, h('time', h('b', A.dat(e.d))), h('span', h('b', e.x.n), e.a > 0 && e.a < 110 ? h('small', 'wird ' + e.a) : ''), h('small', A.wann(e.d)))) : A.leer('Trag bei einer Person den Geburtstag ein, dann steht sie hier.'));
  }
});

A.def('uebergabe', {
  name: 'Vertretung', g: 'menschen', icon: 'user-check', info: 'Wer übernimmt, solange du weg bist, mit einer fertigen Nachricht je Person', b: 5, h: 4, mb: 3, mh: 3, o: { an: '', art: 'weg' }, felder: [{ k: 'art', l: 'Zeigt', t: 'wahl', w: [['weg', 'Wer übernimmt, solange du weg bist'], ['stand', 'Zwischenstand als Nachricht'], ['abgabe', 'Übergabe als Nachricht']] }, { k: 'an', l: 'An', wenn: (o) => o.art !== 'weg' }],
  zeichne(w, c) {
    if (w.o.art === 'weg') return A.vertretungBlock(c.s.id);
    const t = A.termine(c.s.id)[0], l = A.offeneTodos(c.s.id), bald = l.slice(0, 6), da = Object.values(A.z.todos).filter((x) => x.ok && A.diff(x.ok) > -8 && A.familie(c.s.id).includes(x.p));
    const text = ['Hi' + (w.o.an ? ' ' + w.o.an : '') + ',', w.o.art === 'abgabe' ? 'magst du ' + c.s.name + ' vor Ort übernehmen?' : 'kurzer Stand zu ' + c.s.name + '.', t ? 'Nächster Termin: ' + A.dat(t.d) + (t.z ? ', ' + t.z.replace(/^0/, '') + ' Uhr' : '') + ', ' + t.t + '.' : '', da.length ? 'Geschafft: ' + da.map((x) => x.t).join(', ') + '.' : '', bald.length ? 'Offen: ' + bald.map((x) => x.t + (x.wer ? ' (' + x.wer + ')' : '')).join(', ') + '.' : 'Offen ist nichts.', w.o.art === 'abgabe' ? 'Ich bleibe erreichbar und schicke dir die Unterlagen.' : ''].filter(Boolean).join('\n\n');
    return { t: w.o.titel || (w.o.art === 'abgabe' ? 'Übergabe' : 'Zwischenstand'), r: h('button.mini', { type: 'button', onclick: () => A.kopiere(text, 'Nachricht') }, ic('copy'), 'Kopieren'), el: h('div.rolle', h('p.brief', text)) };
  }
});

/* ---------- Lernen und Spielen ---------- */

A.def('wort', {
  name: 'Wort des Tages', g: 'spiel', icon: 'languages', info: 'Chinesisch aus Business, Alltag und Slang, zum Anhören', b: 4, h: 4, mb: 3, mh: 3, o: { l: [] }, felder: [{ k: 'l', l: 'Eigene Wörter', t: 'liste', neu: 'Wort', felder: [{ k: 'z', l: 'Zeichen' }, { k: 'p', l: 'Pinyin' }, { k: 'd', l: 'Bedeutung' }, { k: 's', l: 'Satz' }] }],
  zeichne(w, c) {
    const l = A.WORTE.concat((w.o.l || []).filter((x) => x.z)), x = l[(Math.floor(A.tag(A.heute()) / 864e5) + (w.d.i || 0)) % l.length], auf = w.d.auf === A.heute() + x.z;
    return { r: x.a || 'eigenes', el: h('div.wort', h('b.cn', { lang: 'zh' }, x.z), auf ? [h('p', h('span', x.p), ' · ', x.d), x.s ? h('p.s', h('span.cn', { lang: 'zh' }, x.s), x.u ? h('br') : '', x.u || '') : ''] : h('button.mini', { type: 'button', 'data-fk': 'a', onclick: () => c.tu('Aufgedeckt', () => { w.d.auf = A.heute() + x.z; }) }, ic('eye'), 'Aufdecken'), h('div.reihe', A.kannReden() ? h('button.ik', { type: 'button', 'aria-label': 'Anhören', onclick: () => A.sprich(x.s || x.z) }, ic('volume-2')) : '', h('button.ik', { type: 'button', 'aria-label': 'Nächstes Wort', onclick: () => c.tu('Nächstes Wort', () => { w.d.i = (w.d.i || 0) + 1; }) }, ic('chevron-right')))) };
  }
});

const KASTEN = [0, 1, 3, 7, 16, 35];
A.def('karten', {
  name: 'Karteikarten', g: 'spiel', icon: 'layers', info: 'Was sitzt, kommt seltener wieder', b: 4, h: 4, mb: 3, mh: 3, o: { l: [] }, felder: [{ k: 'l', l: 'Karten', t: 'liste', neu: 'Karte', felder: [{ k: 'v', l: 'Vorne' }, { k: 'h', l: 'Hinten' }] }], demo: () => ({ o: { titel: 'Finance', l: [{ v: 'WACC', h: 'gewichtete Kapitalkosten' }, { v: 'NPV', h: 'Kapitalwert' }] } }),
  zeichne(w, c) {
    const l = (w.o.l || []).filter((x) => x.v), S = w.d.k || {}, st = (x) => S[x.v] || { f: 0, am: '' }, dran = l.filter((x) => { const s = st(x); return !s.am || A.diff(A.plus(s.am, KASTEN[s.f])) <= 0; }), x = dran[0];
    if (!l.length) return h('div.mitte', A.leer('Noch keine Karten.', 'Karten anlegen', () => A.oeffneEinst(w.id)));
    if (!x) return h('div.mitte', A.leer('Alles gelernt für heute. ' + l.length + ' Karten im Kasten.'));
    const gut = (ok) => c.tu('Karte', () => { w.d.k = w.d.k || {}; const s = st(x); w.d.k[x.v] = { f: ok ? Math.min(5, s.f + 1) : 0, am: ok ? A.heute() : '' }; w.d.auf = 0; if (!ok && w.o.l.length > 1) { const i = w.o.l.indexOf(x); w.o.l.push(w.o.l.splice(i, 1)[0]); } });
    return { r: dran.length + ' von ' + l.length + ' dran', el: h('div.karte', h('button.kflaeche', { type: 'button', 'data-fk': 'f', onclick: () => c.tu('Umgedreht', () => { w.d.auf = w.d.auf ? 0 : 1; }) }, h('b', x.v), w.d.auf ? h('span', x.h) : h('small', 'Tippen dreht um')), w.d.auf ? h('div.reihe', h('button.pill', { type: 'button', onclick: () => gut(false) }, 'Nochmal'), h('button.pill.go', { type: 'button', 'data-fk': 'g', onclick: () => gut(true) }, 'Kann ich')) : '') };
  }
});

A.def('wuerfel', {
  name: 'Entscheide für mich', g: 'spiel', icon: 'dices', info: 'Möglichkeiten rein, eine kommt raus', b: 3, h: 3, mb: 3, o: { l: ['Bibliothek', 'Café', 'Zuhause'] }, felder: [{ k: 'l', l: 'Möglichkeiten', t: 'liste', neu: 'Möglichkeit' }],
  zeichne(w) {
    const l = (w.o.l || []).filter(Boolean), b = h('b', w.d.w || '?'); let t = 0;
    return h('div.mitte', h('div.wurf', b), h('button.pill.go', { type: 'button', disabled: l.length < 2, onclick: () => { clearInterval(t); let i = 0; const n = A.ruhig() ? 1 : 14; t = setInterval(() => { i += 1; b.textContent = l[Math.floor(Math.random() * l.length)]; b.classList.toggle('fertig', i >= n); if (i >= n) { clearInterval(t); A.leise(w.id, () => { w.d.w = b.textContent; }); } }, 70); } }, ic('dices'), 'Würfeln'));
  }
});

A.def('mutprobe', {
  name: 'Mutprobe', g: 'spiel', icon: 'flag', info: 'Jeden Tag eine kleine Aufgabe außerhalb der Komfortzone', b: 4, h: 2, mb: 3, o: { l: ['Auf dem Markt zehn Yuan herunterhandeln', 'Jemandem in der Mensa eine Frage stellen', 'Heute auf Chinesisch bestellen', 'Eine Person anschreiben, die du bewunderst', 'Im Seminar als Erstes melden', 'Jemandem ein ehrliches Kompliment machen'] }, felder: [{ k: 'l', l: 'Mutproben', t: 'liste', neu: 'Mutprobe' }],
  zeichne(w, c) {
    const l = (w.o.l || []).filter(Boolean), x = l.length ? l[(Math.floor(A.tag(A.heute()) / 864e5) + (w.d.i || 0)) % l.length] : 'Trag deine erste Mutprobe ein.', da = w.d.am === A.heute(), n = w.d.n || 0;
    return { r: n ? n + ' geschafft' : '', el: h('div.mutp', h('p', x), h('div.reihe', h('button.mini' + (da ? '.an' : ''), { type: 'button', 'aria-pressed': String(da), onclick: () => c.tu('Mutprobe', () => { w.d.am = da ? '' : A.heute(); w.d.n = Math.max(0, n + (da ? -1 : 1)); }) }, ic('check'), da ? 'Geschafft' : 'Gemacht'), !da && l.length > 1 ? h('button.ik', { type: 'button', 'aria-label': 'Eine andere', title: 'Eine andere', onclick: () => c.tu('Andere Mutprobe', () => { w.d.i = (w.d.i || 0) + 1; }) }, ic('shuffle')) : '')) };
  }
});

A.def('pitch', {
  name: 'Pitch-Timer', g: 'spiel', icon: 'mic', info: '1, 3 oder 5 Minuten, dazu eine harte Frage', b: 4, h: 3, mb: 3, mh: 3, o: { l: ['Warum gerade ihr?', 'Welches Problem löst ihr, in einem Satz?', 'Wer bezahlt dafür, und wie viel?', 'Warum baut das kein Großer einfach nach?', 'Was macht ihr, wenn es keiner will?', 'Was habt ihr zuletzt gelernt?', 'Woran seht ihr, dass es funktioniert?', 'Was würdet ihr mit der doppelten Zeit tun?'] }, felder: [{ k: 'l', l: 'Harte Fragen', t: 'liste', neu: 'Frage' }],
  zeichne(w) {
    const l = (w.o.l || []).filter(Boolean), z = h('b.big', '3:00'), f = h('p.s', 'Start stellt dir danach eine harte Frage.'); let min = 3, t = 0, bis = 0;
    const seg = h('div.seg', [1, 3, 5].map((m) => h('button', { type: 'button', 'aria-pressed': String(m === 3), onclick: (e) => { min = m; stop(); seg.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget))); } }, m + ' Min.')));
    const stop = () => { clearInterval(t); t = 0; z.textContent = min + ':00'; z.classList.remove('rot'); k.replaceChildren(ic('play'), 'Start'); };
    const k = h('button.pill.go', { type: 'button', onclick: () => { if (t) { stop(); return; } bis = Date.now() + min * 6e4; k.replaceChildren(ic('square'), 'Stopp'); f.textContent = 'Los. Schau in die Kamera.'; t = setInterval(() => { if (!z.isConnected) { clearInterval(t); return; } const r = Math.round((bis - Date.now()) / 1000); z.textContent = (r < 0 ? '−' : '') + Math.floor(Math.abs(r) / 60) + ':' + String(Math.abs(r) % 60).padStart(2, '0'); z.classList.toggle('rot', r < 0); if (r === 0) frag(); }, 250); } }, ic('play'), 'Start');
    const frag = () => { if (l.length) f.textContent = l[Math.floor(Math.random() * l.length)]; };
    return { r: h('button.ik', { type: 'button', 'aria-label': 'Harte Frage', title: 'Harte Frage', onclick: frag }, ic('dices')), el: h('div.pitch', h('div.reihe', z, f), h('div.reihe', seg, k)) };
  }
});

A.def('perle', {
  name: 'Seltene Perlen', g: 'spiel', icon: 'gem', info: 'Für echte Meilensteine, jede kann als große Perle leuchten', b: 4, h: 3, mb: 3, mh: 3, o: { l: [{ p: 'mond', t: 'Erster Entwurf' }, { p: 'jade', t: 'Erstes Ja' }, { p: 'koralle', t: 'Großes Event' }, { p: 'gold', t: 'Erster Auftrag' }, { p: 'tahiti', t: 'Neue Stadt' }, { p: 'nacht', t: 'Nachtschicht' }, { p: 'opal', t: 'Fertig' }] }, felder: [{ k: 'l', l: 'Perlen', t: 'liste', neu: 'Perle', felder: [{ k: 'p', l: 'Perle', t: 'wahl', v: 'mond', w: A.PERLEN.slice(1) }, { k: 't', l: 'Wofür' }] }],
  zeichne(w, c) {
    const D = w.d.da || {}, l = w.o.l || [], jetzt = A.z.x.look.perle;
    return { r: Object.values(D).filter(Boolean).length + ' von ' + l.length, el: h('div.selten', l.map((x, i) => h('button' + (D[i] ? '' : '.zu'), { type: 'button', 'aria-pressed': String(!!D[i] && jetzt === x.p), title: D[i] ? 'Auf Home legen' : 'Verdient?', 'data-fk': 's' + i, onclick: () => (D[i] ? A.tu('Perle gewechselt', (z) => { z.x.look.perle = jetzt === x.p ? '' : x.p; }) : c.tu('Perle verdient', () => { w.d.da = Object.assign({}, D); w.d.da[i] = A.heute(); }, { sag: 'Verdient: ' + ((A.PERLEN.find((p) => p[0] === x.p) || [])[1] || 'Perle') })) }, h('span.perle.l-home.f-' + x.p, { 'aria-hidden': 'true' }), h('small', x.t)))) };
  }
});

/* ---------- Seite und Eigenes ---------- */

A.def('unterseiten', {
  name: 'Unterseiten', g: 'bau', icon: 'layout-grid', info: 'Kurse, Clubs oder Events als Kacheln, jede eine eigene Seite', b: 7, h: 4, mb: 3, mh: 2,
  zeichne(w, c) {
    const k = A.kinder(c.s.id), auf = k.filter((s) => s.status !== 'archiv'), zu = k.filter((s) => s.status === 'archiv'), G = [...new Set(auf.map((s) => s.gruppe || ''))];
    const kachel = (s) => { const t = A.termine(s.id)[0], n = A.offeneTodos(s.id), x = n[0]; return h('button.tile.p-' + s.farbe + (s.status === 'pause' ? '.pause' : '') + (t || x ? '' : '.still'), { type: 'button', 'data-fk': 'u' + s.id, onclick: () => A.geh(s.id) }, h('span.tl', ic(s.icon), h('span', s.name)), t || x ? h('b', t ? A.wann(t.d) : A.nz(n.length) + ' offen') : '', h('small', s.status === 'pause' ? 'Pause' + (s.pauseBis ? ' bis ' + A.dat(s.pauseBis) : '') : t ? t.t : x ? x.t : 'nichts Offenes')); };
    return { r: h('span.reihe', zu.length ? h('button.lnk', { type: 'button', onclick: () => A.geh('archiv') }, zu.length + ' abgeschlossen') : '', plus(() => A.neueSeite({ eltern: c.s.id }), 'Unterseite')), el: h('div.rolle', auf.length ? G.map((g) => [g && G.length > 1 ? h('h4', g) : '', h('div.kacheln', auf.filter((s) => (s.gruppe || '') === g).map(kachel))]) : A.leer('Noch keine Unterseite.', 'Unterseite anlegen', () => A.neueSeite({ eltern: c.s.id }))) };
  }
});

A.def('titel', { name: 'Überschrift', g: 'bau', icon: 'type', info: 'Trennt eine lange Seite in Abschnitte', b: 12, h: 1, mb: 2, mh: 1, ohneKopf: true, o: { titel: 'Abschnitt', flaeche: 'ohne' }, zeichne(w) { return h('h3.trenner', w.o.titel || 'Abschnitt'); } });

A.def('knopf', {
  name: 'Knopf', g: 'bau', icon: 'mouse-pointer-click', info: 'Ein Klick: Link, Seite, Fokus, To-do oder Text kopieren', b: 3, h: 1, mb: 2, mh: 1, ohneKopf: true, o: { titel: 'Los', art: 'fokus', wert: '', flaeche: 'ohne' }, felder: [{ k: 'art', l: 'Was passiert', t: 'wahl', neu: true, w: [['fokus', 'Fokus starten'], ['link', 'Link öffnen'], ['seite', 'Seite öffnen'], ['todo', 'To-do anlegen'], ['kopieren', 'Text kopieren']] }, { k: 'seite', l: 'Seite', t: 'seite', wenn: (o) => o.art === 'seite' }, { k: 'wert', l: 'Adresse, To-do oder Text', t: 'lang', z: 2, wenn: (o) => ['link', 'todo', 'kopieren'].includes(o.art) }],
  zeichne(w, c) {
    const t = w.o.titel || 'Los', a = w.o.art;
    if (a === 'link' && A.linkOk(w.o.wert)) return h('a.pill.go.gross', { href: w.o.wert, target: '_blank', rel: 'noopener noreferrer' }, t, ic('external-link'));
    return h('button.pill.go.gross', { type: 'button', onclick: () => { if (a === 'fokus') A.fokusStart(); else if (a === 'seite') A.geh(w.o.seite || 'home'); else if (a === 'todo' && w.o.wert) A.tu('To-do angelegt', () => A.neuesTodo(A.lies(w.o.wert, c.s.id)), { sag: 'Angelegt: ' + w.o.wert }); else if (a === 'kopieren' && w.o.wert) A.kopiere(w.o.wert); else A.oeffneEinst(w.id); } }, ic({ fokus: 'play', link: 'external-link', seite: 'chevron-right', todo: 'plus', kopieren: 'copy' }[a] || 'play'), t);
  }
});

/* ---------- Fertig eingestellte Fassungen für die Bibliothek ---------- */

A.FERTIG = [
  { id: 'f-rechner', name: 'Eigener Rechner', g: 'zahlen', icon: 'calculator', info: 'Zahlen, Regler und Formeln, etwa Menge mal Preis', typ: 'eigen', b: 4, h: 4, o: { titel: 'Rechner', teile: [{ art: 'regler', n: 'Menge', von: 0, bis: 50 }, { art: 'zahl', n: 'Preis', e: '€' }, { art: 'formel', n: 'Summe', f: 'menge * preis', e: '€' }, { art: 'formel', n: 'Mit 25 % Rabatt', f: 'menge * preis - 25%', e: '€' }] }, d: { v: { 0: 20, 1: 500 } } },
  { id: 'f-warum', name: 'Meeting-Notiz', g: 'wissen', icon: 'presentation', info: 'Ziel, Notizen und was daraus folgt', typ: 'eigen', b: 5, h: 5, o: { titel: 'Meeting', teile: [{ art: 'text', n: 'Ziel' }, { art: 'notiz', n: 'Notizen' }, { art: 'liste', n: 'Was folgt daraus' }] }, d: {} },
  { id: 'f-gaeste', name: 'Gästeliste', g: 'menschen', icon: 'users', info: 'Tabelle mit Zusage, Rolle und Essen', zeig: { z: [{ id: '0', v: ['Person A', 'Speaker', true, 'vegan'] }, { id: '1', v: ['Person B', 'Gast', true, 'alles'] }, { id: '2', v: ['Person C', 'Partner', false, ''] }] }, typ: 'tabelle', b: 7, h: 5, o: { titel: 'Gäste', spalten: [{ n: 'Name', t: 'text' }, { n: 'Rolle', t: 'wahl', o: 'Gast, Speaker, Partner, Team' }, { n: 'Zusage', t: 'haken' }, { n: 'Essen', t: 'wahl', o: 'alles, vegetarisch, vegan' }] }, d: {} },
  { id: 'f-firmen', name: 'Firmenliste', g: 'menschen', icon: 'building-2', info: 'Tabelle mit Stand und nächstem Schritt', zeig: { z: [{ id: '0', v: ['Firma A', 'HR', 'Gespräch', '2026-12-18'] }, { id: '1', v: ['Firma B', 'Recruiting', 'angeschrieben', '2026-12-10'] }, { id: '2', v: ['Firma C', '', 'Idee', ''] }] }, typ: 'tabelle', b: 8, h: 5, o: { titel: 'Firmen', spalten: [{ n: 'Firma', t: 'text' }, { n: 'Kontakt', t: 'text' }, { n: 'Stand', t: 'wahl', o: 'Idee, angeschrieben, Gespräch, Pilot' }, { n: 'Zuletzt', t: 'datum' }] }, d: {} },
  { id: 'f-pruefung', name: 'Prüfungsplan', g: 'wissen', icon: 'graduation-cap', info: 'Tabelle mit Datum, Gewicht und Stand', zeig: { z: [{ id: '0', v: ['Finance', '2027-01-29', 60, 'läuft'] }, { id: '1', v: ['Sales', '2027-02-05', 40, 'offen'] }] }, typ: 'tabelle', b: 7, h: 4, o: { titel: 'Prüfungen', summe: true, spalten: [{ n: 'Fach', t: 'text' }, { n: 'Tag', t: 'datum' }, { n: 'Prozent', t: 'zahl' }, { n: 'Stand', t: 'wahl', o: 'offen, läuft, fertig' }] }, d: {} },
  { id: 'f-abos', name: 'Abos', g: 'zahlen', icon: 'refresh-cw', info: 'Was monatlich abgeht und wann du kündigen kannst', zeig: { z: [{ id: '0', v: ['Musik', 11, '2027-01-31'] }, { id: '1', v: ['Cloud-Speicher', 3, ''] }, { id: '2', v: ['Gym', 30, '2027-02-01'] }] }, typ: 'tabelle', b: 6, h: 4, o: { titel: 'Abos', summe: true, spalten: [{ n: 'Was', t: 'text' }, { n: 'Im Monat', t: 'zahl' }, { n: 'Kündbar bis', t: 'datum' }] }, d: {} },
  { id: 'f-heute', name: 'Heute wichtig', g: 'aufgaben', icon: 'star', info: 'Drei To-dos mit Stern, aus allen Projekten', typ: 'todos', b: 5, h: 4, o: { titel: 'Heute', quelle: 'heute', max: 3 }, d: {} },
  { id: 'f-projekte', name: 'Alles nach Projekt', g: 'aufgaben', icon: 'layers', info: 'Alle offenen To-dos, nach Projekten sortiert', typ: 'todos', b: 5, h: 7, o: { titel: 'Alle To-dos', quelle: 'alle', gruppe: 'projekt' }, d: {} },
  { id: 'f-reachout', name: 'Trichter für Anfragen', g: 'menschen', icon: 'hand-coins', info: 'Kanban von der Idee bis zur Zusage', typ: 'kanban', b: 12, h: 5, o: { titel: 'Anfragen', spalten: ['Idee', 'Angeschrieben', 'Gespräch', 'Angebot', 'Zusage'] }, d: {} }
];
