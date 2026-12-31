/* Alex OS: die Thesis, Teil 2. Der Bereich „Schreiben“: links die Gliederung, in der Mitte das Papier im Format der Richtlinie. */
'use strict';

(() => {
  const T = A.thesis, D = () => A.z.x.thesis;
  // Je Gerät: offener Abschnitt, linke Spalte, wo in einem Text die Marke stand
  const hier = Object.assign({ id: '', links: 'gliederung' }, A.hier.lies('thesis', {})), merkHier = (n) => { Object.assign(hier, n); A.hier.merk('thesis', { id: hier.id, links: hier.links, schmal: hier.schmal }); };
  const stellen = {}, MITTEXT = ['kapitel', 'anhang', 'vorn', 'proposal']; // diese Abschnitte schreibst du selbst
  let U = null; // der offene Bereich: {s, c, kiste, id, ed, doc, offen}

  const still = (e) => e.preventDefault(); // ein Knopf in der Leiste nimmt dem Text die Marke nicht weg
  const knopf = (icon, name, tu, k, eig) => h('button.ik' + (k || ''), Object.assign({ type: 'button', title: name, 'aria-label': name, onmousedown: still, onclick: tu }, eig || {}), ic(icon));
  const mitEd = (f) => { if (U && U.ed && U.ed.isEditable) { f(U.ed.chain().focus()).run(); werkStand(); } };
  const spaeter = (f, ms) => { let t = 0; const g = () => { clearTimeout(t); t = setTimeout(f, ms); }; g.jetzt = () => { clearTimeout(t); f(); }; return g; };

  /* ---------- Sichern: kurz nach dem Tippen und immer, bevor der Text aus dem Blick geht ---------- */

  const sichere = () => { if (!U || !U.ed || !U.offen) return; U.offen = false; T.merke(U.id, U.doc = U.ed.getJSON()); const k = A.z.x['kapitel_' + U.id]; if (k) U.doc = k.doc; if (window.TC && TC.cite) TC.cite.invalidate(); links(); stand(); };
  const sichereBald = spaeter(() => sichere(), 700);
  A.vorSichern.add(() => sichere());
  // Seiten zählen am echten Satz, aber nur wenn der Text so breit steht wie auf A4
  // So hoch wie der Text selbst, nicht wie das leere Blatt darunter
  const miss = () => {
    if (!U || !U.ed || !U.kiste.isConnected) return; const t = U.kiste.querySelector('.ptext'), e = t && t.querySelector('.ms-prose'), cm = t ? parseFloat(getComputedStyle(t).fontSize) / 11 * 28.3465 : 0;
    if (!e || !e.lastElementChild || Math.abs(t.clientWidth / cm - 16) > 0.1) return;
    T.miss(U.id, (e.lastElementChild.getBoundingClientRect().bottom - e.getBoundingClientRect().top + ['.pkopf', '.pfuss:not([hidden])'].reduce((n, x) => n + (U.kiste.querySelector(x) || { offsetHeight: 0 }).offsetHeight, 0)) / (24.7 * cm)); stand();
  }, missBald = spaeter(miss, 1400);

  /* ---------- Links: Gliederung, Quellen, Befunde ---------- */

  const seitenVon = (x) => { const n = T.seiten(x.id); return n < 0.05 ? '' : T.seitenT(n); };
  const zeile = (x) => {
    const an = U.id === x.id, k = x.k, art = { titel: 'file-text', ki: 'bot', refs: 'library', vorn: 'text', proposal: 'flag' }[x.art], frueher = !k && MITTEXT.includes(x.art) && T.text(x.id);
    const el = h('div.gl' + (an ? '.an' : '') + (k ? '.zieh' : ''), { 'data-id': x.id }, h('button.glt', { type: 'button', 'aria-current': an ? 'true' : null, 'data-fk': 'gl' + x.id, onclick: () => A.geh(U.s.id, 'schreiben', x.id) },
      x.art === 'kapitel' ? A.ring(T.anteil(k), 13, x.nr) : x.art === 'anhang' ? h('span.gln', x.nr) : ic(art), h('span', x.t || 'Ohne Titel'), h('small', x.art === 'refs' ? String(T.zitiert().filter((q) => A.quelle(q)).length || '') : x.art === 'kapitel' ? (seitenVon(x) || '0') + '/' + (k.ziel || 5) : x.art === 'proposal' && (D().prop.d || '') >= A.heute() ? A.dat(D().prop.d) : seitenVon(x))),
      (k || frueher) && !U.c.fest ? h('button.ik.glm', { type: 'button', 'aria-label': 'Mehr zu ' + (x.t || 'diesem Abschnitt'), 'aria-haspopup': 'menu', onclick: (e) => (k ? teilMenue(e.currentTarget, x) : A.menue(e.currentTarget, [{ icon: 'history', t: 'Frühere Fassungen', tu: () => A.versionen('x_kapitel_' + x.id) }])) }, ic('ellipsis')) : '');
    if (k && !U.c.fest) el.addEventListener('pointerdown', (e) => zieh(e, el, x));
    return el;
  };
  const listeVon = (x) => (x.art === 'kapitel' ? D().kap : D().anh);
  const teilMenue = (kn, x) => {
    const l = listeVon(x), i = l.findIndex((y) => y.id === x.id), schieb = (r) => A.tu('Gliederung geändert', () => l.splice(i + r, 0, l.splice(i, 1)[0]));
    A.menue(kn, [{ icon: 'pencil', t: x.art === 'kapitel' ? 'Titel, Ziel und Fall' : 'Titel ändern', tu: () => teilFrage(x) }, i > 0 && { icon: 'arrow-up', t: 'Nach oben', tu: () => schieb(-1) }, i < l.length - 1 && { icon: 'arrow-down', t: 'Nach unten', tu: () => schieb(1) }, { icon: 'history', t: 'Frühere Fassungen', tu: () => A.versionen('x_kapitel_' + x.id) }, '-',
      { icon: 'trash-2', t: 'In den Papierkorb', rot: true, tu: () => { sichere(); A.tu('Abschnitt entfernt', () => { A.wegwerfen('kapitel', x.t || T.name(x), { art: x.art, k: x.k, nr: i, x: A.z.x['kapitel_' + x.id] || null }); l.splice(l.findIndex((y) => y.id === x.id), 1); delete A.z.x['kapitel_' + x.id]; }, { sag: '„' + (x.t || T.name(x)) + '“ liegt im Papierkorb', male: false }); A.geh(U.s.id, 'schreiben', U.id === x.id ? '' : U.id); } }]);
  };
  const teilFrage = (x) => A.frage({ titel: T.name(x), werte: Object.assign({ ziel: 5, f: '' }, x.k), pflicht: 't', felder: [{ k: 't', l: 'Titel, wie er in der Arbeit steht', breit: true }].concat(x.art === 'kapitel' ? [{ k: 'ziel', l: 'Ziel in Seiten', t: 'zahl' }, D().faelle.length ? { k: 'f', l: 'Behandelt den Fall', t: 'wahl', w: [['', 'keinen einzelnen']].concat(D().faelle.map((f) => [f.id, f.n])) } : null].filter(Boolean) : []), ok: (n) => A.tu('Abschnitt geändert', () => { const k = listeVon(x).find((y) => y.id === x.id); if (!k) return; k.t = n.t.trim(); if (x.art === 'kapitel') { k.ziel = Math.max(1, +n.ziel || 5); if (n.f) k.f = n.f; else delete k.f; } }) });
  const neuTeil = (art) => { const id = A.neu(), k = art === 'kapitel' ? { id: id, t: '', ziel: 5, st: 'gliederung' } : { id: id, t: '' }; A.tu(art === 'kapitel' ? 'Kapitel angelegt' : 'Anhang angelegt', () => (art === 'kapitel' ? D().kap : D().anh).push(k), { male: false }); A.geh(U.s.id, 'schreiben', id); };
  // Kapitel mit der Maus an eine andere Stelle ziehen
  const zieh = (e, el, x) => {
    if (e.button || e.pointerType !== 'mouse' || e.target.closest('.glm')) return;
    const l = [...el.parentNode.querySelectorAll('.gl.zieh')].filter((y) => listeVon(x).some((k) => k.id === y.dataset.id)), y0 = e.clientY, i0 = l.indexOf(el), hoch = el.offsetHeight; let an = false, ziel = i0;
    const geht = (f) => { const dy = f.clientY - y0; if (!an && Math.abs(dy) < 6) return; if (!an) { an = true; A.sperre(true); el.classList.add('hebt'); } ziel = grenze(i0 + Math.round(dy / hoch), 0, l.length - 1); el.style.transform = 'translateY(' + dy + 'px)'; l.forEach((y, i) => { if (y !== el) y.style.transform = i > i0 && i <= ziel ? 'translateY(' + -hoch + 'px)' : i < i0 && i >= ziel ? 'translateY(' + hoch + 'px)' : ''; }); };
    const los = () => { removeEventListener('pointermove', geht); removeEventListener('pointerup', los); removeEventListener('pointercancel', los); if (!an) return; addEventListener('click', (c) => { c.stopPropagation(); c.preventDefault(); }, { capture: true, once: true }); A.sperre(false); if (ziel !== i0) A.tu('Gliederung geändert', () => { const L = listeVon(x); L.splice(ziel, 0, L.splice(L.findIndex((k) => k.id === x.id), 1)[0]); }); else links(); };
    addEventListener('pointermove', geht); addEventListener('pointerup', los); addEventListener('pointercancel', los);
  };
  const koepfe = (x) => { // Überschriften des offenen Abschnitts, ein Klick springt hin
    const doc = U.ed ? U.ed.getJSON() : (T.text(x.id) || {}).doc, l = doc ? T.koepfe(doc) : []; if (!l.length) return ''; let a = 0, b = 0;
    return h('div.glk', l.map((k) => { if (k.e === 2) { a += 1; b = 0; } else { a = a || 1; b += 1; } return h('button' + (k.e === 3 ? '.tief' : ''), { type: 'button', onclick: () => { const z = U.ed && TC.msEditor.headingElements(U.ed)[k.i]; if (z) z.scrollIntoView({ block: 'start', behavior: A.ruhig() ? 'auto' : 'smooth' }); } }, x.art === 'kapitel' ? h('span', [x.nr, a, b].filter(Boolean).join('.')) : '', k.t || 'Überschrift'); }));
  };
  const gliederung = () => {
    const l = T.alle(), d = D(), n = T.rumpf(), g = (a) => l.filter((x) => a.includes(x.art)).flatMap((x) => [zeile(x), x.id === U.id && MITTEXT.includes(x.art) ? koepfe(x) : '']);
    return [h('div.glo', h('b', T.seitenT(n)), h('span', 'von ' + d.von + ' bis ' + d.bis + ' Seiten'), T.skala(n)), T.vorab().length ? h('div.glg', T.vorab().map(zeile)) : '', h('div.glg', g(['titel', 'vorn', 'ki'])), h('div.glg', h('h4', 'Kapitel'), g(['kapitel']), U.c.fest ? '' : h('button.glneu', { type: 'button', onclick: () => neuTeil('kapitel') }, ic('plus'), 'Kapitel')), h('div.glg', h('h4', 'Am Ende'), g(['refs', 'anhang']), U.c.fest ? '' : h('button.glneu', { type: 'button', onclick: () => neuTeil('anhang') }, ic('plus'), 'Anhang'))];
  };
  const kannText = () => U.ed && U.ed.isEditable;
  const REITER = [['gliederung', 'Gliederung'], ['quellen', 'Quellen'], ['befunde', 'Befunde']];
  let alteLinks = '', alteStelle = '';
  const links = () => {
    if (!U) return; const wo = U.kiste.querySelector('.slinks'), li = wo.querySelector('.sliste'), art = hier.links === 'befunde' && !A.bereicheVon(U.s).includes('vergleich') ? 'gliederung' : hier.links, r = li.scrollTop, f = wo.contains(document.activeElement) ? document.activeElement : null;
    if (f && f.matches('input') && art === 'quellen' && alteLinks === art) { U.quellenNeu(); return; } // mitten in der Suche bleibt das Feld stehen
    wo.querySelectorAll('.seg button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.w === art)));
    li.replaceChildren(...[].concat(art === 'quellen' ? A.quellenLeiste(U, einfuegen) : art === 'befunde' ? A.befundLeiste(U, einfuegenText) : gliederung()).filter(Boolean)); li.scrollTop = alteLinks === art ? r : 0; if (art === 'gliederung' && (alteLinks !== art || alteStelle !== U.id)) { const an = li.querySelector('.gl.an'), a = an && an.getBoundingClientRect(), b = li.getBoundingClientRect(); if (an && (a.bottom > b.bottom - 8 || a.top < b.top)) li.scrollTop += a.bottom > b.bottom - 8 ? a.bottom - b.bottom + 60 : a.top - b.top - 40; } alteLinks = art; alteStelle = U.id;
    if (f && f.dataset.fk) { const z = li.querySelector('[data-fk="' + f.dataset.fk + '"]'); if (z) z.focus({ preventScroll: true }); }
  };

  /* ---------- Die Leiste über dem Papier ---------- */

  const ABSATZ = [['p', 'Text'], ['h2', 'Überschrift'], ['h3', 'Unterüberschrift'], ['quote', 'Langes Zitat'], ['cap-table', 'Tabellentitel'], ['cap-figure', 'Abbildungstitel'], ['cap-note', 'Quellenangabe']];
  const setzeAbsatz = (v) => mitEd((c) => { const r = v !== 'quote' && U.ed.isActive('blockquote') ? c.lift('blockquote') : c; return v === 'h2' || v === 'h3' ? r.setNode('heading', { level: +v[1] }) : v === 'quote' ? (U.ed.isActive('blockquote') ? r : r.setParagraph().wrapIn('blockquote')) : v.startsWith('cap-') ? r.setNode('caption', { kind: v.slice(4) }) : r.setParagraph(); });
  const werk = () => h('div.swerk', { role: 'toolbar', 'aria-label': 'Text formatieren' },
    knopf('panel-left', 'Gliederung ein- und ausblenden', () => { const z = !U.kiste.classList.contains('schmal'); U.kiste.classList.toggle('schmal', z); merkHier({ schmal: z ? 1 : 0 }); }, '.wzu'),
    h('span.stext', h('select.sabs', { 'aria-label': 'Absatzformat', onchange: (e) => setzeAbsatz(e.target.value) }, ABSATZ.map((x) => h('option', { value: x[0] }, x[1]))),
      knopf('bold', 'Fett (Strg B)', () => mitEd((c) => c.toggleBold()), '.w-b'), knopf('italic', 'Kursiv (Strg I)', () => mitEd((c) => c.toggleItalic()), '.w-i'), h('i'),
      knopf('list', 'Aufzählung', () => mitEd((c) => c.toggleBulletList()), '.w-ul'), knopf('list-ordered', 'Nummerierte Liste', () => mitEd((c) => c.toggleOrderedList()), '.w-ol'), h('i'),
      h('button.mini.szit', { type: 'button', title: 'Zitieren: @ tippen oder Strg Alt C', onmousedown: still, onclick: () => zitiere() }, ic('text-quote'), h('span', 'Zitieren')),
      knopf('superscript', 'Fußnote (Strg Alt F)', () => fussNeu(), ''), knopf('table', 'Tabelle mit Titel und Quellenangabe', () => { if (kannText()) TC.msEditor.insertTable(U.ed, 3, 3); }, ''), knopf('image', 'Abbildung mit Titel und Quellenangabe', () => bildWahl(), ''), h('i.breit'),
      knopf('undo-2', 'Rückgängig (Strg Z)', () => mitEd((c) => c.undo()), '.w-u.breit'), knopf('redo-2', 'Wiederholen (Strg Y)', () => mitEd((c) => c.redo()), '.w-r.breit')),
    h('span.sp'), knopf('maximize-2', 'Nur der Text (Esc beendet)', () => { A.u.ruhe = !A.u.ruhe; A.male(); }, '.svoll'), h('button.mini.saus', { type: 'button', title: 'Prüfen und als PDF oder Word ausgeben', onclick: () => ausgabe() }, ic('file-check'), h('span', 'Prüfen', h('span.lang', ' und ausgeben'))));
  const werkStand = () => {
    if (!U) return; const w = U.kiste.querySelector('.swerk'), ed = U.ed, da = kannText(); w.classList.toggle('ohne', !da); if (!da) { tabellenLeiste(); return; }
    const cap = ed.isActive('caption') ? ed.getAttributes('caption').kind || 'table' : ''; w.querySelector('.sabs').value = ed.isActive('heading', { level: 2 }) ? 'h2' : ed.isActive('heading', { level: 3 }) ? 'h3' : cap ? 'cap-' + cap : ed.isActive('blockquote') ? 'quote' : 'p';
    [['.w-b', 'bold'], ['.w-i', 'italic'], ['.w-ul', 'bulletList'], ['.w-ol', 'orderedList']].forEach((x) => w.querySelector(x[0]).setAttribute('aria-pressed', String(ed.isActive(x[1])))); w.querySelector('.w-u').disabled = !ed.can().undo(); w.querySelector('.w-r').disabled = !ed.can().redo(); tabellenLeiste();
  };
  // Werkzeuge an der Tabelle, in der die Marke steht
  const tabellenLeiste = () => {
    const p = U.kiste.querySelector('.bogen'), alt = p && p.querySelector('.ptab'); if (!p) return; const n = kannText() && U.ed.isActive('table') ? U.ed.view.domAtPos(U.ed.state.selection.from).node : null, t = n && (n.nodeType === 1 ? n : n.parentElement).closest('.tableWrapper, table');
    if (!t) { if (alt) alt.remove(); return; }
    const el = alt || h('div.ptab', [['rows-2-plus-bottom', 'Zeile dazu', (c) => c.addRowAfter()], ['columns-2-plus-right', 'Spalte dazu', (c) => c.addColumnAfter()]].map((x) => knopf(x[0], x[1], () => mitEd(x[2]), '')), knopf('ellipsis', 'Mehr zur Tabelle', (e) => A.menue(e.currentTarget, [{ icon: 'minus', t: 'Zeile entfernen', tu: () => mitEd((c) => c.deleteRow()) }, { icon: 'minus', t: 'Spalte entfernen', tu: () => mitEd((c) => c.deleteColumn()) }, { icon: 'heading-1', t: 'Kopfzeile an oder aus', tu: () => mitEd((c) => c.toggleHeaderRow()) }, '-', { icon: 'trash-2', t: 'Tabelle entfernen', rot: true, tu: () => mitEd((c) => c.deleteTable()) }]), ''));
    if (!alt) p.append(el); const a = p.getBoundingClientRect(), b = t.getBoundingClientRect(), rand = a.right - b.right > 58; el.classList.toggle('hoch', rand); el.style.top = Math.round(rand ? b.top - a.top - 4 : b.bottom - a.top + 6) + 'px'; el.style.left = Math.round(rand ? b.right - a.left + 9 : b.left - a.left) + 'px'; // im Seitenrand, wenn dort Platz ist
  };

  /* ---------- Unten: Umfang und Stand ---------- */

  const stand = () => {
    if (!U) return; const el = U.kiste.querySelector('.sstand'), x = T.teil(U.id), k = x && T.text(x.id), text = x && MITTEXT.includes(x.art), n = x ? T.seiten(x.id) : 0, grenzeT = x && x.id === 'front-abstract' && n > 2.05;
    if (x && x.art === 'proposal') { // erlaubte Längen je Überschrift
      const P = D().prop, zu = P.s && n > P.s + 0.04;
      el.replaceChildren(...T.laengen((k && k.doc) || T.muster()).filter((y) => y[2]).map((y) => h('span' + (y[1] > y[2] ? '.rot' : ''), y[0] + ' ' + A.nz(y[1]) + ' von ' + A.nz(y[2]) + ' Wörtern')), h('span' + (zu ? '.rot' : ''), T.seitenT(n) + (P.s ? ' von ' + P.s : '') + (P.s === 1 ? ' Seite' : ' Seiten')), h('span.sp'), P.d ? h('span', 'fällig ' + A.dat(P.d)) : '');
      return;
    }
    el.replaceChildren(...(text ? [h('span', T.name(x)), h('span', A.nz((k || {}).w || 0) + ' Wörter'), h('span' + (grenzeT ? '.rot' : ''), T.seitenT(n) + (x.art === 'kapitel' ? ' von ' + (x.k.ziel || 5) : '') + ' Seiten' + (grenzeT ? ', erlaubt sind zwei' : '')), x.art === 'kapitel' ? h('select.sst', { 'aria-label': 'Stand des Kapitels', disabled: U.c.fest, onchange: (e) => A.tu('Stand geändert', () => { x.k.st = e.target.value; }) }, T.STAND.map((s) => h('option', { value: s[0], selected: (x.k.st || 'gliederung') === s[0] }, s[1]))) : ''] : [h('span', x ? x.t : '')]), h('span.sp'), h('span', 'heute ' + A.nz(T.heute()) + ' Wörter'));
  };

  /* ---------- Das Papier ---------- */

  const hochT = (t) => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; };
  const papierKopf = (x) => {
    const prop = x.art === 'proposal'; if (!x.k && !prop) return h('header.pkopf', h('h1', x.t)); // über dem Proposal steht der Titel der Arbeit
    const feld = h('textarea', { rows: 1, 'aria-label': 'Titel', placeholder: prop ? 'Working title of the thesis' : x.art === 'kapitel' ? 'Title of the chapter' : 'Title of the appendix', value: prop ? D().titel : x.t, lang: 'en-US', disabled: U.c.fest, 'data-fk': 'kt' + x.id, oninput: (e) => { const v = e.target.value.replace(/\n/g, ' '); hochT(e.target); A.leise('kt' + x.id, () => { if (prop) { D().titel = v; return; } const k = listeVon(x).find((y) => y.id === x.id); if (k) k.t = v; }); if (!prop) links(); }, onkeydown: (e) => { if (e.key === 'Enter' || (e.key === 'ArrowDown' && e.target.selectionStart === e.target.value.length)) { e.preventDefault(); if (U.ed) U.ed.commands.focus('start'); } } });
    return prop ? h('header.pkopf.mitname', feld, D().autor ? h('p', D().autor) : '') : h('header.pkopf', h('h1', x.art === 'kapitel' ? x.nr + '.' : 'Appendix ' + x.nr + ':'), feld);
  };
  const PLATZ = { kapitel: 'Schreib los. @ zitiert, Strg Alt F setzt eine Fußnote.', anhang: 'Interview guide, tables or other material.', vorn: '' };
  const papier = (x) => h('article.bogen.a-' + x.art, { style: { '--kap': '"' + (x.nr || '') + '."' }, 'data-id': x.id });
  const blaettern = (x) => { const l = T.alle(), i = l.findIndex((y) => y.id === x.id), k = (y, r) => (y ? h('button.' + r, { type: 'button', onclick: () => A.geh(U.s.id, 'schreiben', y.id) }, h('small', r === 'vor' ? 'Weiter' : 'Zurück'), h('span', (y.nr ? y.nr + '. ' : '') + (y.t || 'Ohne Titel'))) : h('span')); return h('nav.pblatt', { 'aria-label': 'Blättern' }, k(l[i - 1], 'zur'), k(l[i + 1], 'vor')); };

  const schliesse = () => { if (U && U.lese) { U.lese.destroy(); U.lese = null; } if (!U || !U.ed) return; sichere(); stellen[U.id] = { von: U.ed.state.selection.from, y: U.roll.scrollTop }; U.ed.destroy(); U.ed = null; };
  const oeffne = (id, fokus) => {
    schliesse(); const x = T.teil(id) || T.teil((D().kap[0] || {}).id) || T.alle()[0]; U.id = x.id; U.doc = null; merkHier({ id: x.id }); zitZu();
    const p = papier(x); U.roll.replaceChildren(p, blaettern(x)); U.roll.scrollTop = 0;
    if (x.art === 'titel') titelblatt(p); else if (x.art === 'ki') kiSeite(p, x); else if (x.art === 'refs') verzeichnis(p, x); else textSeite(p, x, fokus);
    links(); werkStand(); stand();
  };
  const textSeite = (p, x, fokus) => {
    const wo = h('div.ptext'), fuss = h('section.pfuss', { hidden: true }), k = T.text(x.id), vor = T.titelVor(x.id); p.append(papierKopf(x), wo, fuss); p.querySelectorAll('.pkopf textarea').forEach(hochT); p.style.setProperty('--tab0', vor.table); p.style.setProperty('--abb0', vor.figure);
    const E = TC.msEditor, muster = !k && x.art === 'proposal'; U.leer = x.art === 'proposal' ? T.muster() : T.LEER; U.doc = k ? k.doc : U.leer; U.offen = false;
    U.ed = E.create({ element: wo, doc: U.doc, editable: !U.c.fest, placeholder: x.i || PLATZ[x.art] || '', label: x.t || T.name(x),
      onUpdate: () => { U.offen = true; sichereBald(); werkStand(); fussnoten(); missBald(); }, onSelection: () => werkStand(), onBlur: () => { if (U && U.offen) sichereBald(); },
      onFootnoteClick: (pos) => fussHin(pos), onInsertFootnote: () => fussNeu(), onCitationClick: (pos, a) => zitiere(null, pos, a), onInsertCitation: () => zitiere(), onCiteTrigger: (pos) => zitiere(pos),
      onPaste: (e) => eingefuegt(e), onDrop: (e) => { const f = [...((e.dataTransfer || {}).files || [])].find((y) => /^image\//.test(y.type)); if (!f) return false; e.preventDefault(); bildRein(f); return true; },
      onContentError: (e) => { console.error(e); A.sag('Dieser Text stammt aus einer neueren Fassung. Lade die App neu, bevor du weiterschreibst.'); } });
    U.kiste.ed = U.ed; fussnoten(); missBald(); const s = stellen[x.id];
    if (s) { try { U.ed.commands.setTextSelection(Math.min(s.von, U.ed.state.doc.content.size - 1)); } catch (e) { /* der Text ist kürzer geworden */ } U.roll.scrollTop = s.y; }
    if (fokus && A.breit()) { if (x.k && !x.t) p.querySelector('.pkopf textarea').focus(); else if (muster) U.ed.commands.focus((U.ed.state.doc.firstChild || { nodeSize: 0 }).nodeSize + 1, { scrollIntoView: false }); else if (!s) U.ed.commands.focus('end', { scrollIntoView: false }); else U.ed.commands.focus(null, { scrollIntoView: false }); }
  };

  /* ---------- Fußnoten stehen unter dem Text und werden dort geschrieben ---------- */

  const fussnoten = () => {
    if (!U.ed) return; const l = TC.msEditor.footnotes(U.ed), el = U.kiste.querySelector('.pfuss'); el.hidden = !l.length; U.fuss = l; let ol = el.querySelector('ol'); if (!ol) { ol = h('ol'); el.append(ol); }
    while (ol.children.length > l.length) ol.lastChild.remove();
    l.forEach((f, i) => {
      let li = ol.children[i]; if (!li) { const t = h('textarea', { rows: 1, lang: 'en-US', 'aria-label': 'Fußnote ' + (i + 1), placeholder: 'Text der Fußnote', disabled: U.c.fest, oninput: () => { hochT(t); const y = U.fuss[i]; if (y) TC.msEditor.setFootnote(U.ed, y.pos, t.value.replace(/\n/g, ' ')); }, onkeydown: (e) => { if (e.key === 'Escape' || (e.key === 'Enter' && !e.shiftKey)) { e.preventDefault(); e.stopPropagation(); const y = U.fuss[i]; if (y) U.ed.chain().setTextSelection(y.pos + 1).focus().run(); } }, onblur: () => { const y = U && U.ed && U.fuss[i]; if (y && !t.value.trim()) TC.msEditor.setFootnote(U.ed, y.pos, null); } }); li = h('li', t); ol.append(li); }
      const t = li.firstChild; if (t !== document.activeElement && t.value !== f.text) t.value = f.text; hochT(t);
    });
  };
  const fussHin = (pos) => { const i = (U.fuss || []).findIndex((f) => f.pos === pos), t = U.kiste.querySelectorAll('.pfuss textarea')[i]; if (t) { t.focus(); t.scrollIntoView({ block: 'center', behavior: A.ruhig() ? 'auto' : 'smooth' }); } };
  const fussNeu = () => { if (!kannText()) return; const pos = TC.msEditor.insertFootnote(U.ed, ''); fussnoten(); fussHin(pos); };

  /* ---------- Bilder ---------- */

  const bildRein = async (datei) => { try { const b = await A.bildHoch(datei); if (kannText()) TC.msEditor.insertBild(U.ed, b.u, b.v); } catch (e) { console.error(e); A.sag('Dieses Bild ließ sich nicht lesen.'); } };
  const bildWahl = () => { if (!kannText()) return; const i = h('input', { type: 'file', accept: 'image/*', onchange: () => { if (i.files[0]) bildRein(i.files[0]); } }); i.click(); };
  // Ein eingefügter Link oder eine DOI kann gleich ein Zitat werden
  const eingefuegt = (e) => {
    const d = e.clipboardData; if (!d) return false; const bild = [...d.files].find((f) => /^image\//.test(f.type)); if (bild && !d.getData('text/plain')) { e.preventDefault(); bildRein(bild); return true; }
    const t = d.getData('text/plain').trim(); if (!U.ed.state.selection.empty || !(A.istDoi(t) || /^https?:\/\/\S+$/.test(t))) return false;
    e.preventDefault(); zitiere(null, null, null, t); return true;
  };

  /* ---------- Zitieren: ein kleines Fenster an der Schreibmarke ---------- */

  let zf = null; const zitZu = (zurueck) => { if (!zf) return; const z = zf; zf = null; z.el.remove(); document.removeEventListener('pointerdown', z.weg, true); if (zurueck && U && U.ed) U.ed.commands.focus(null, { scrollIntoView: false }); };
  const SEITE = /^(.*?)(?:\s*:\s*|(?:^|[\s,]+)(?:seite|page|pp|p|s)\.?\s+)(\d+(?:\s*[-–]\s*\d+)?)\s*$/i;
  const einfuegen = (items, narrativ, at) => { // steht direkt davor schon ein Zitat, kommt die Quelle in dieselbe Klammer
    if (!kannText()) { A.sag('Öffne zuerst ein Kapitel.'); return; }
    const ed = U.ed, st = ed.state, p = at == null ? st.selection.from : at, $p = st.doc.resolve(p); let q = p, n = $p.nodeBefore; if (n && n.isText && /^\s$/.test(n.text)) { q = p - 1; n = st.doc.resolve(q).nodeBefore; }
    if (n && n.type.name === 'citation' && !n.attrs.mode && !narrativ) { const pos = q - n.nodeSize, da = n.attrs.items.filter((x) => !items.some((y) => y.id === x.id)), ende = at == null ? p : p + 1, tr = st.tr.delete(q, ende).setNodeMarkup(pos, undefined, { items: da.concat(items), mode: '' }); ed.view.dispatch(tr.setSelection(TCV.TextSelection.create(tr.doc, q))); ed.view.focus(); return; }
    TC.msEditor.insertCitation(ed, { items: items, mode: narrativ ? 'narrative' : '' }, at == null ? undefined : at);
  };
  // Klebt die Schreibmarke an einem Wort, kommt davor und danach ein Leerzeichen
  const einfuegenText = (nodes) => { if (!kannText()) { A.sag('Öffne zuerst ein Kapitel.'); return; } const st = U.ed.state, z = (a, b) => st.doc.textBetween(Math.max(0, a), Math.min(st.doc.content.size, b), '', 'x'), leer = { type: 'text', text: ' ' }, vor = z(st.selection.from - 1, st.selection.from), nach = z(st.selection.to, st.selection.to + 1); U.ed.chain().focus().insertContent([].concat(vor && !/[\s([„“‚‘"'–—/-]/.test(vor) ? leer : [], nodes, /[\p{L}\d]/u.test(nach) ? leer : [])).run(); };
  // at: Stelle eines getippten @, pos und attrs: ein vorhandenes Zitat, text: womit die Suche beginnt
  const zitiere = (at, pos, attrs, text) => {
    if (!kannText()) return; zitZu(); const ed = U.ed, da = pos != null; let wahl = da ? A.klon(attrs.items) : [], narr = da && attrs.mode === 'narrative', mark = 0, netz = null, holt = '', treffer = [];
    const feld = h('input', { type: 'text', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Quelle suchen', placeholder: da ? 'Weitere Quelle dazu' : 'Autor, Titel, Jahr, DOI oder Link', value: text || '' }), chips = h('div.zwahl'), liste = h('div.ztreffer', { role: 'listbox' }), fuss = h('div.zfuss');
    const el = h('div.zfenster.glas', { role: 'dialog', 'aria-label': 'Zitieren' }, h('div.zin', chips, h('label.zsuch', ic(da ? 'plus' : 'search'), feld), liste, fuss));
    const lies = () => { const v = feld.value.trim(); if (A.istDoi(v) || /^https?:/i.test(v)) return { q: '', adr: v, seite: '' }; const m = SEITE.exec(v); return m ? { q: m[1].trim(), seite: m[2].replace(/\s*[-–]\s*/, '–') } : { q: v, seite: '' }; };
    const setz = () => { if (da) TC.msEditor.setCitation(ed, pos, wahl.length ? { items: A.klon(wahl), mode: narr && wahl.length === 1 ? 'narrative' : '' } : null); };
    const nimm = (id, mehr) => { const l = lies(), x = { id: id }; if (l.seite) x.locator = l.seite; if (da) { wahl = wahl.filter((y) => y.id !== id).concat([x]); setz(); feld.value = ''; mal(); return; } wahl = wahl.filter((y) => y.id !== id).concat([x]); if (mehr) { feld.value = ''; mark = 0; netz = null; mal(); feld.focus(); return; } fertig(); };
    const fertig = () => { if (!da && wahl.length) { zitZu(); einfuegen(wahl, narr && wahl.length === 1, at == null ? undefined : at); } else zitZu(true); };
    const hole = async (was) => { if (holt) return; holt = was; mal(); try { const r = await A.holeQuelle(was); if (!zf || zf.el !== el) return; holt = ''; const id = A.nimmQuelle(r); feld.value = ''; nimm(id, false); } catch (e) { holt = ''; netz = { fehler: e.message || 'Dazu ließ sich nichts finden.' }; if (zf && zf.el === el) mal(); } };
    const suche = async (q) => { netz = { laedt: true }; mal(); try { const l = await A.sucheImNetz(q); netz = { q: q, l: l }; } catch (e) { netz = { fehler: e.message }; } if (zf && zf.el === el) mal(); };
    const zeileQ = (o, i) => h('button', { type: 'button', role: 'option', 'aria-selected': String(i === mark), onmousedown: still, onmousemove: () => { if (mark !== i) { mark = i; liste.querySelectorAll('button').forEach((b, k) => b.setAttribute('aria-selected', String(k === i))); } }, onclick: (e) => o.tu(e.shiftKey) }, o.icon ? ic(o.icon) : '', h('span', h('b', o.t), o.s ? h('small', o.s) : ''), o.r ? h('em', o.r) : '');
    const mal = () => {
      const l = lies(), Q = l.adr ? [] : A.quellenSuche(l.q).filter((q) => !wahl.some((w) => w.id === q.id)), I = l.adr ? [] : (A.z.x.faelle.interviews || []).filter((i) => l.q && i.code.toLowerCase().startsWith(l.q.toLowerCase()));
      treffer = l.adr ? [{ icon: 'download', t: holt ? 'Wird geholt …' : 'Quelle holen und zitieren', s: l.adr, tu: () => hole(l.adr) }].concat(!A.istDoi(l.adr) ? [{ icon: 'link', t: 'Nur als Link einfügen', tu: () => { zitZu(); mitEd((c) => c.insertContent({ type: 'text', text: l.adr, marks: [{ type: 'link', attrs: { href: l.adr } }] })); } }] : []) : Q.slice(0, da && !l.q ? 0 : 30).map((q) => ({ t: TC.cite.shortLabel(q), s: q.title, r: l.seite ? 'S. ' + l.seite : '', tu: (m) => nimm(q.id, m) })).concat(I.map((i) => ({ icon: 'mic', t: 'Interview ' + i.code, s: i.rolle, tu: (m) => nimm(i.id, m) })));
      if (!l.adr && l.q.length > 2) { if (netz && netz.l && netz.q === l.q) treffer = treffer.concat(netz.l.map((n) => ({ icon: 'globe', t: n.kurz, s: n.title, tu: (m) => { nimm(A.nimmQuelle(n), m); } }))); else treffer.push({ icon: 'globe', t: netz && netz.laedt ? 'Sucht im Netz …' : 'Im Netz suchen', s: '„' + l.q + '“ bei Crossref nachschlagen', tu: () => suche(l.q) }); }
      mark = grenze(mark, 0, Math.max(0, treffer.length - 1));
      liste.replaceChildren(...treffer.map(zeileQ), netz && netz.fehler ? h('p.x', netz.fehler) : netz && netz.l && !netz.l.length ? h('p.x', 'Auch im Netz gibt es dazu nichts Passendes.') : '', !treffer.length && !da ? h('p.x', 'Noch keine Quellen. Füg eine DOI oder einen Link ein.') : '');
      const s = liste.querySelectorAll('button')[mark]; if (s) s.scrollIntoView({ block: 'nearest' });
      chips.replaceChildren(...wahl.map((w, i) => { const q = TC.store.get(w.id); return h('div.zchip', h('button.zname', { type: 'button', title: 'In der Literatur öffnen', onclick: () => { if (A.quelle(w.id)) { zitZu(); A.quelleAuf(w.id); } } }, q ? TC.cite.shortLabel(q) : 'Quelle fehlt'), h('input', { type: 'text', value: w.locator || '', placeholder: 'Seite', 'aria-label': 'Seite', oninput: (e) => { const v = e.target.value.replace(/^(s|p|pp)\.?\s*/i, '').trim(); if (v) w.locator = v; else delete w.locator; setz(); }, onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); fertig(); } } }), knopf('x', 'Entfernen', () => { wahl.splice(i, 1); setz(); if (da && !wahl.length) zitZu(true); else mal(); }, '')); }));
      fuss.replaceChildren(...(da ? [wahl.length === 1 && A.quelle(wahl[0].id) ? h('div.seg.kleinseg', [['(Name Jahr)', false], ['Name (Jahr)', true]].map((x) => h('button', { type: 'button', 'aria-pressed': String(narr === x[1]), onclick: () => { narr = x[1]; setz(); mal(); } }, x[0]))) : '', h('input.zvor', { type: 'text', placeholder: 'davor, z. B. see', 'aria-label': 'Text vor dem Zitat', value: (wahl[0] || {}).prefix || '', oninput: (e) => { const v = e.target.value.trim(); if (v) wahl[0].prefix = v; else delete wahl[0].prefix; setz(); } }), h('span.sp'), h('button.mini', { type: 'button', onclick: () => zitZu(true) }, 'Fertig')]
        : [h('span.x', wahl.length ? 'Eingabetaste fügt ein' : ':45 setzt die Seite, Umschalt und Eingabe sammelt mehrere'), h('span.sp'), wahl.length ? h('button.mini', { type: 'button', onclick: fertig }, 'Einfügen') : '']));
    };
    feld.addEventListener('input', () => { mark = 0; if (netz && !netz.laedt) netz = null; mal(); });
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); zitZu(true); return; } if (e.target !== feld) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); mark = (mark + (e.key === 'ArrowDown' ? 1 : -1) + treffer.length) % (treffer.length || 1); mal(); } else if (e.key === 'Enter') { e.preventDefault(); if (treffer[mark] && (feld.value.trim() || !wahl.length)) treffer[mark].tu(e.shiftKey); else fertig(); } else if (e.key === 'Backspace' && !feld.value && wahl.length && !da) { wahl.pop(); mal(); }
    });
    const weg = (e) => { if (!el.contains(e.target)) zitZu(); }; zf = { el: el, weg: weg }; A.wurzel().append(el); mal();
    const r = da ? (ed.view.nodeDOM(pos) || ed.view.dom).getBoundingClientRect() : ed.view.coordsAtPos(ed.state.selection.from), breite = Math.min(430, innerWidth - 16), oben = r.bottom + 380 > innerHeight && r.top > innerHeight / 2;
    el.style.width = breite + 'px'; el.style.left = grenze(r.left - 20, 8, innerWidth - breite - 8) + 'px'; if (oben) el.style.bottom = innerHeight - r.top + 8 + 'px'; else el.style.top = r.bottom + 8 + 'px'; el.classList.toggle('oben', oben);
    document.addEventListener('pointerdown', weg, true); feld.focus(); if (text) hole(text);
  };
  // Aus der Literatur heraus: an die Stelle, an der du zuletzt geschrieben hast
  const anLetzterStelle = (tu) => {
    const z = T.teil(hier.id), x = z && MITTEXT.includes(z.art) ? z : T.teil(((T.zuletzt() || {}).k || D().kap[0] || {}).id), s = T.seite(); if (!x || !s) { A.sag('Leg zuerst ein Kapitel an.'); return; }
    A.geh(s.id, 'schreiben', x.id); const los = (n) => { if (U && U.ed && U.id === x.id) { tu(); A.sag('Eingefügt in ' + T.name(x)); } else if (n) setTimeout(() => los(n - 1), 120); }; los(50);
  };
  T.zitiereZuletzt = (items) => anLetzterStelle(() => einfuegen(items)); T.textZuletzt = (nodes) => anLetzterStelle(() => einfuegenText(nodes)); T.textHier = einfuegenText;

  /* ---------- Titelblatt ---------- */

  const logoLesen = (f) => new Promise((ja, nein) => { const u = URL.createObjectURL(f), b = new Image(); b.onerror = () => nein(new Error('Bild')); b.onload = () => { const m = Math.min(1, 1000 / Math.max(b.width, b.height)), c = h('canvas'); c.width = Math.round(b.width * m); c.height = Math.round(b.height * m); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ja({ data: c.toDataURL('image/png'), w: c.width, h: c.height }); }; b.src = u; });
  const titelblatt = (p) => {
    const d = D(), setz = (k, w) => (e) => { const v = e.target.value.replace(/\n/g, ' '); if (e.target.matches('textarea')) hochT(e.target); A.leise('ti' + k, () => { D()[k] = w ? w(v) : v; }); };
    const feld = (k, platz, kl) => h('textarea.' + kl, { rows: 1, placeholder: platz, 'aria-label': platz, value: d[k] || '', lang: 'en-US', disabled: U.c.fest, 'data-fk': 'ti' + k, oninput: setz(k) });
    const datei = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/svg+xml', hidden: true, onchange: async () => { const f = datei.files[0]; if (!f) return; try { const l = await logoLesen(f); A.tu('Logo gesetzt', () => { D().logo = l; }, { male: false }); oeffne('titel'); } catch (e) { A.sag('Dieses Bild ließ sich nicht lesen.'); } } });
    p.append(h('div.tlogo', datei, d.logo ? h('button', { type: 'button', title: 'Logo tauschen oder entfernen', onclick: (e) => A.menue(e.currentTarget, [{ icon: 'image', t: 'Anderes Logo', tu: () => datei.click() }, { icon: 'trash-2', t: 'Logo entfernen', rot: true, tu: () => { A.tu('Logo entfernt', () => { D().logo = null; }, { male: false }); oeffne('titel'); } }]) }, h('img', { src: d.logo.data, alt: 'Logo' })) : h('button.tlogoneu', { type: 'button', onclick: () => datei.click() }, ic('image'), 'Logo der Hochschule')),
      h('div.tblatt', feld('titel', 'Title of the thesis', 'ttitel'), feld('autor', 'Full legal name', 'tautor'), feld('satz', 'A thesis submitted in partial fulfillment of the requirements for the degree of …', 'tsatzl'), h('label.tjahr', 'Jahr der Abgabe', h('input', { type: 'text', inputmode: 'numeric', value: d.jahr || new Date().getFullYear(), 'data-fk': 'tijahr', disabled: U.c.fest, oninput: setz('jahr', (v) => +v.replace(/\D/g, '').slice(0, 4) || 0) }))));
    p.querySelectorAll('textarea').forEach(hochT);
  };

  /* ---------- KI-Erklärung ---------- */

  const kiFrage = (k) => A.frage({ titel: k ? 'Eintrag ändern' : 'KI genutzt', text: 'Auf Englisch, so steht es in der Arbeit.', werte: Object.assign({ d: A.heute(), tool: '', t: '', kap: '', pruef: '' }, k || {}), pflicht: 'tool', okT: k ? 'Fertig' : 'Eintragen', felder: [{ k: 'tool', l: 'Werkzeug', p: 'ChatGPT, Claude, DeepL', vor: [...new Set(D().ki.map((x) => x.tool))] }, { k: 'd', l: 'Tag', t: 'datum' }, { k: 't', l: 'Wofür', breit: true, p: 'Language editing of my own text' }, { k: 'kap', l: 'Wo', breit: true, p: 'Chapter 2', vor: D().kap.map((x, i) => 'Chapter ' + (i + 1)) }, { k: 'pruef', l: 'Wie geprüft', breit: true, p: 'Checked every sentence against the source' }],
    ok: (n) => { A.tu('KI-Protokoll geändert', () => { const l = D().ki; if (k) Object.assign(l.find((x) => x.id === k.id), n); else l.push(Object.assign(n, { id: A.neu() })); }, { male: false }); if (U && U.id === 'front-ai') oeffne('front-ai'); }, weg: k ? () => { A.tu('Eintrag entfernt', () => { D().ki = D().ki.filter((x) => x.id !== k.id); }, { male: false }); if (U && U.id === 'front-ai') oeffne('front-ai'); } : null });
  const kiSeite = (p, x) => {
    const l = D().ki.slice().sort((a, b) => (b.d || '').localeCompare(a.d || '')), wo = h('div.ptext'); p.append(papierKopf(x), wo);
    U.lese = TC.msEditor.create({ element: wo, doc: T.text('front-ai').doc, editable: false, label: x.t });
    p.after(h('section.pneben', h('header', h('h3', 'KI-Protokoll'), h('p.s', 'Daraus entsteht die Erklärung oben. Was du in Alex OS mit KI machst, trägt sich selbst ein.'), U.c.fest ? '' : h('button.mini', { type: 'button', onclick: () => kiFrage() }, ic('plus'), 'Eintrag')), l.map((k) => h('button.kieintrag', { type: 'button', onclick: () => kiFrage(k) }, h('b', k.tool), h('span', k.t || 'Wofür fehlt noch'), h('small', A.dataliste([A.dat(k.d), k.kap, k.pruef ? '' : 'Prüfung fehlt']))))));
  };

  /* ---------- Literaturverzeichnis ---------- */

  const verzeichnis = (p, x) => {
    const C = TC.cite; C.resetPending(); const b = C.bibliography(), st = h('select.ein', { 'aria-label': 'Zitierstil', onchange: (e) => { A.tu('Zitierstil geändert', () => { D().stil = e.target.value; }, { male: false }); C.invalidate(); oeffne('refs'); } }, C.STYLES.map((s) => h('option', { value: s.id, selected: s.id === C.styleId() }, s.label)));
    p.append(papierKopf(x), b.entries.length ? h('div.plit' + (b.hanging ? '.haengt' : ''), b.entries.map((e) => h('button', { type: 'button', title: 'In der Literatur öffnen', onclick: () => A.quelleAuf(e.id) }, C.runsToDom(e.runs)))) : h('p.pleer', 'Das Verzeichnis füllt sich von selbst, sobald du im Text etwas zitierst.'));
    p.after(h('section.pneben', h('header', h('h3', 'Stil'), h('p.s', 'Gilt für alle Zitate und das Verzeichnis.'), st), h('p.x', h('a', { href: 'https://citationstyles.org/', target: '_blank', rel: 'noopener noreferrer' }, 'Citations by CSL (citeproc-js)'))));
  };

  /* ---------- Prüfen und ausgeben ---------- */

  // Alles, was vor der Abgabe noch fehlt: [wie schlimm, Text, wohin]
  T.pruefe = () => {
    const d = D(), l = [], C = TC.cite, n = T.rumpf(), auf = (id) => () => A.geh(T.seite().id, 'schreiben', id), w = (a) => T.woerter() > 0 || a;
    if (!d.titel || !d.autor) l.push([2, 'Auf dem Titelblatt fehlt ' + [!d.titel && 'der Titel', !d.autor && 'dein Name'].filter(Boolean).join(' und '), auf('titel')]); if (!d.logo) l.push([1, 'Auf dem Titelblatt fehlt das Logo der Hochschule', auf('titel')]);
    d.kap.forEach((k, i) => { if (!((T.text(k.id) || {}).w > 20)) l.push([2, 'Kapitel ' + (i + 1) + ' ist noch leer: ' + (k.t || 'ohne Titel'), auf(k.id)]); });
    if (n > d.bis) l.push([2, 'Der Hauptteil hat ' + T.seitenT(n) + ' Seiten, erlaubt sind höchstens ' + d.bis]); else if (n < d.von && w()) l.push([1, 'Der Hauptteil hat ' + T.seitenT(n) + ' Seiten, nötig sind mindestens ' + d.von]);
    const ab = T.seiten('front-abstract'); if (ab > 2.05) l.push([2, 'Der Abstract ist länger als zwei Seiten', auf('front-abstract')]); else if (!ab) l.push([1, 'Der Abstract fehlt noch', auf('front-abstract')]);
    const z = T.zitiert(); z.map((id) => A.quelle(id)).filter((q) => q && C.missingFields(q).length).forEach((q) => l.push([2, C.shortLabel(q) + ': es fehlt ' + C.missingFields(q).join(', '), () => A.quelleAuf(q.id)]));
    T.alle().forEach((x) => { const k = T.text(x.id); if (!k) return; const m = T.zitateIn(k.doc).filter((id) => !TC.store.get(id)).length, s = C.quoteIssuesOf(k.doc); if (m) l.push([2, T.name(x) + ': ' + (m === 1 ? 'eine zitierte Quelle gibt' : m + ' zitierte Quellen geben') + ' es nicht mehr', auf(x.id)]); if (s) l.push([2, T.name(x) + ': ' + (s === 1 ? 'ein wörtliches Zitat' : s + ' wörtliche Zitate') + ' ohne Seitenzahl', auf(x.id)]); });
    (A.z.x.faelle.interviews || []).filter((i) => z.includes(i.id) && !i.ok).forEach((i) => l.push([2, 'Interview ' + i.code + ' ist zitiert, aber die Einwilligung fehlt', () => A.geh(T.seite().id, 'vergleich', '')]));
    d.ki.filter((k) => !k.pruef || !k.t).forEach((k) => l.push([1, 'KI-Protokoll: bei „' + k.tool + '“ fehlt ' + (k.t ? 'die Prüfung' : 'der Zweck'), auf('front-ai')])); return l.sort((a, b) => b[0] - a[0]);
  };
  T.pruefeVorab = () => {
    const d = D(), P = d.prop, k = T.text('proposal'), l = [], C = TC.cite, L = T.laengen(k && k.doc), n = T.seiten('proposal'), z = k ? T.zitateIn(k.doc) : [];
    if (!d.titel) l.push([2, 'Der Titel fehlt noch', null]);
    P.teile.forEach((g) => { const x = L.find((y) => y[0].toLowerCase() === g[0].toLowerCase()); if (!x) l.push([1, 'Der Abschnitt „' + g[0] + '“ fehlt', null]); else if (!x[1]) l.push([1, '„' + g[0] + '“ ist noch leer', null]); else if (g[1] && x[1] > g[1]) l.push([2, '„' + g[0] + '“ hat ' + A.nz(x[1]) + ' Wörter, erlaubt sind ' + A.nz(g[1]), null]); });
    if (P.s && n > P.s + 0.04) l.push([2, 'Der Text ist ' + T.seitenT(n) + ' Seiten lang, erlaubt ist ' + (P.s === 1 ? 'eine' : P.s) + '. Das Verzeichnis kommt danach auf eine eigene Seite.', null]);
    z.map((id) => A.quelle(id)).filter((q) => q && C.missingFields(q).length).forEach((q) => l.push([2, C.shortLabel(q) + ': es fehlt ' + C.missingFields(q).join(', '), () => A.quelleAuf(q.id)]));
    const weg = z.filter((id) => !TC.store.get(id)).length; if (weg) l.push([2, weg === 1 ? 'Eine zitierte Quelle gibt es nicht mehr' : weg + ' zitierte Quellen gibt es nicht mehr', null]); return l.sort((a, b) => b[0] - a[0]);
  };
  // Word kennt kein WebP: alle Bilder vorher als PNG oder JPEG bereitlegen
  const bilderBereit = async (m) => { const ids = []; (function w(x) { if (Array.isArray(x)) x.forEach(w); else if (x && typeof x === 'object') { if (x.t === 'bild') ids.push(x.u); else Object.values(x).forEach(w); } })(m.parts); m.bilder = {}; for (const id of new Set(ids)) { const u = A.nBildAdresse(id); if (!u) continue; if (/^data:image\/(png|jpeg)/.test(u)) { m.bilder[id] = u; continue; } const b = new Image(); await new Promise((ja) => { b.onload = b.onerror = ja; b.src = u; }); if (!b.width) continue; const c = h('canvas'); c.width = b.width; c.height = b.height; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0); m.bilder[id] = c.toDataURL('image/png'); } return m; };
  T.modell = (nur) => {
    sichere(); T.fuer = nur === 'proposal' ? nur : ''; TC.cite.invalidate(); TC.cite.resetPending(); let m; // das Proposal hat sein eigenes Verzeichnis
    try { m = TC.thesis.build({ only: nur || null, skipEmpty: !nur, titel: T.fuer ? D().titel || T.vorab()[0].t : '' }); } finally { T.fuer = ''; TC.cite.invalidate(); } return bilderBereit(m);
  };
  T.alsWord = async (nur, m) => { m = m || (await T.modell(nur)); const u = URL.createObjectURL(new Blob([TC.docx.build(m)], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' })), a = h('a', { href: u, download: TC.thesis.fileName('docx', m) }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); };
  T.alsDruck = async (nur) => { const m = await T.modell(nur); return TC.print.open({ model: m, onWord: () => T.alsWord(nur, m) }); };
  const ausgabe = () => A.ladeThesis().then(() => {
    sichere(); miss(); const x = U && T.teil(U.id), prop = !!x && x.art === 'proposal', l = prop ? T.pruefeVorab() : T.pruefe(), einzeln = !prop && x && MITTEXT.includes(x.art) ? x : null; let nur = prop ? x.id : '';
    const b = A.blatt({ titel: prop ? x.t + ' ausgeben' : 'Prüfen und ausgeben', klasse: 'mittel', inhalt: h('div.taus', einzeln ? h('div.seg', { role: 'group', 'aria-label': 'Umfang' }, [['', 'Ganze Arbeit'], [einzeln.id, 'Nur ' + T.name(einzeln)]].map((o) => h('button', { type: 'button', 'aria-pressed': String(o[0] === ''), onclick: (e) => { nur = o[0]; e.currentTarget.parentNode.querySelectorAll('button').forEach((k) => k.setAttribute('aria-pressed', String(k === e.currentTarget))); } }, o[1]))) : '',
      l.length ? [h('p.s', l.length === 1 ? 'Eine Sache ist noch offen:' : l.length + ' Dinge sind noch offen:'), h('div.tliste', l.map((y) => h('button' + (y[0] > 1 ? '.ernst' : ''), { type: 'button', disabled: !y[2], onclick: () => { b.zu(); y[2](); } }, ic(y[0] > 1 ? 'triangle-alert' : 'info'), h('span', y[1]), y[2] ? ic('chevron-right') : '')))] : h('p.tgut', ic('circle-check'), 'Alles vollständig. ' + (prop ? 'Das Proposal' : 'Die Arbeit') + ' kann raus.'), h('p.x', prop ? 'Gesetzt wie die Arbeit, aber einzeilig, damit die erlaubten Wörter auf die Seite passen.' : 'Beide Dateien folgen der Richtlinie: A4, 2,5 cm Rand, Calibri 11, anderthalb Zeilen, Verzeichnisse und Seitenzahlen von selbst.')), fuss: [h('span.sp'), h('button.pill', { type: 'button', onclick: () => T.alsWord(nur) }, ic('file-text'), 'Word-Datei'), h('button.pill.go', { type: 'button', onclick: () => { b.zu(); T.alsDruck(nur); } }, ic('printer'), 'PDF')] });
  }, () => A.sag('Der Schreibteil ließ sich nicht laden.'));

  /* ---------- Aus der alten Thesis-App übernehmen. Dort wird nur gelesen ---------- */

  const alteApp = () => new Promise((ja) => {
    let r; try { r = indexedDB.open('thesis-cockpit'); } catch (e) { ja(null); return; } r.onerror = () => ja(null); r.onupgradeneeded = () => { try { r.transaction.abort(); } catch (e) { /* gab es nicht */ } }; // nichts anlegen
    r.onsuccess = async () => { const db = r.result, alle = (k) => new Promise((ok) => { if (!db.objectStoreNames.contains(k)) { ok([]); return; } const q = db.transaction(k).objectStore(k).getAll(); q.onsuccess = () => ok(q.result); q.onerror = () => ok([]); }); try { const [cards, sections, meta] = await Promise.all([alle('cards'), alle('sections'), alle('meta')]); db.close(); ja({ cards: cards.filter((c) => !c.deletedAt), sections: sections.filter((s) => !s.deletedAt), einst: (meta.find((m) => m.key === 'settings') || {}).value || {} }); } catch (e) { ja(null); } };
  });
  T.alteApp = alteApp;
  T.uebernimm = (o) => {
    const Q = o.cards.filter((c) => c.type === 'quelle' && !A.quelle(c.id)), I = o.cards.filter((c) => c.type === 'interview'), B = o.cards.filter((c) => c.type === 'befund'), K = o.cards.filter((c) => c.type === 'kapitel').sort((a, b) => (a.fields.nummer || 0) - (b.fields.nummer || 0)), S = new Map(o.sections.map((s) => [s.id, s])), e = o.einst || {}, seite = (T.seite() || {}).id || 'home', da = new Set(Object.values(A.z.todos).map((t) => t.t)); let n = 0, m = 0;
    const OFFEN = o.cards.filter((c) => (c.type === 'aufgabe' && c.status !== 'erledigt') || (c.type === 'frage' && c.status !== 'beantwortet')).map((c) => ({ t: (c.type === 'frage' ? 'Klären: ' : '') + c.title, d: c.fields.faellig || '', notiz: [c.fields.notiz, c.fields.wartetAuf && 'Wartet auf: ' + c.fields.wartetAuf].filter(Boolean).join('\n') })).filter((t) => t.t && !da.has(t.t));
    A.tu('Aus der Thesis-App übernommen', () => {
      const fall = (n) => (n && D().faelle.find((f) => f.n === n || f.land === n) || {}).id || '';
      Q.forEach((c) => { const f = Object.assign({}, c.fields); if (f.kernaussage && !f.notiz) f.notiz = f.kernaussage; if (!f.fall && fall(f.land)) f.fall = fall(f.land); A.z.x['quelle_' + c.id] = { id: c.id, type: 'quelle', title: c.title, status: c.status === 'zu_lesen' ? 'zu_lesen' : 'gelesen', fields: f, createdAt: c.createdAt, updatedAt: c.updatedAt }; });
      const rein = (id, s) => { if (!s || !s.doc || !T.zaehle(T.klar(s.doc)) || ((A.z.x['kapitel_' + id] || {}).w || 0) > 0) return; A.z.x['kapitel_' + id] = { doc: s.doc, w: T.zaehle(T.klar(s.doc)), am: s.updatedAt }; n += 1; };
      ['front-ack', 'front-abstract'].forEach((id) => rein(id, S.get(id)));
      K.forEach((c) => { const s = S.get('ch-' + c.id); let k = D().kap.find((x) => x.t.trim().toLowerCase() === c.title.trim().toLowerCase()); if (!k && s && s.words) { k = { id: A.neu(), t: c.title, ziel: +c.fields.zielSeiten || 5, st: 'gliederung' }; D().kap.push(k); } if (!k) return; if (c.status && T.STAND.some((x) => x[0] === c.status)) k.st = c.status; rein(k.id, s); });
      o.sections.filter((s) => s.kind === 'appendix' && s.words).forEach((s) => { const k = { id: A.neu(), t: s.title || '' }; D().anh.push(k); rein(k.id, s); });
      const F = A.z.x.faelle, IST = { zugesagt: 'zugesagt', gefuehrt: 'gefuehrt', transkribiert: 'gefuehrt', codiert: 'ausgewertet' };
      I.forEach((c) => { if (!F.interviews.some((i) => i.id === c.id || i.code === c.title)) F.interviews.push({ id: c.id, code: c.title, fall: fall(c.fields.stadt), rolle: c.fields.rolle || '', d: c.fields.datum || '', st: IST[c.status] || 'angefragt', ok: !!c.fields.consent, notiz: c.fields.notiz || '' }); });
      B.forEach((c) => { if (!F.befunde.some((b) => b.id === c.id)) F.befunde.push({ id: c.id, t: c.title, fall: fall(c.fields.stadt), dim: (D().dim.find((y) => y.n === c.fields.dimension) || {}).id || '', st: { stark: 3, schwach: 1 }[c.fields.evidenz] || 2, q: [], i: [] }); });
      [['titel', e.arbeitTitel], ['autor', e.autorName], ['jahr', +e.abgabeJahr], ['frage', e.forschungsfrage], ['logo', e.titelLogo]].forEach((x) => { if (x[1] && !D()[x[0]]) D()[x[0]] = x[1]; });
      o.cards.filter((c) => c.type === 'ki').forEach((c) => { if (!D().ki.some((k) => k.id === c.id)) D().ki.push({ id: c.id, d: c.fields.datum || '', tool: c.fields.tool || '', t: c.title, kap: c.fields.kapitelRef || '', pruef: c.fields.pruefung || '' }); });
      OFFEN.forEach((t) => { if (!t.notiz) delete t.notiz; A.neuesTodo(Object.assign(t, { p: seite })); m += 1; });
      D().alt = 1;
    }, { male: false });
    A.male(); A.sag('Übernommen: ' + A.dataliste([n + (n === 1 ? ' Text' : ' Texte'), Q.length + (Q.length === 1 ? ' Quelle' : ' Quellen'), I.length && I.length + (I.length === 1 ? ' Interview' : ' Interviews'), m && m + (m === 1 ? ' To-do' : ' To-dos')]));
  };
  let gefragt = false;
  const fragAlt = () => { if (gefragt || D().alt || U.c.fest) return; gefragt = true; alteApp().then((o) => { if (!o || !U) return; const t = o.sections.filter((s) => s.words > 0).length, q = o.cards.filter((c) => c.type === 'quelle').length; if (!t && !q) return; const b = h('div.band.taltb', ic('download'), h('p', h('b', 'In deiner Thesis-App liegen schon ' + A.dataliste([t ? t + (t === 1 ? ' Text' : ' Texte') : '', q ? q + (q === 1 ? ' Quelle' : ' Quellen') : ''])), h('span', 'Sie bleiben dort und kommen zusätzlich hierher.')), h('button.mini', { type: 'button', onclick: () => { b.remove(); T.uebernimm(o); oeffne(U.id); } }, 'Übernehmen'), knopf('x', 'Nicht mehr fragen', () => { b.remove(); A.tu('Hinweis ausgeblendet', () => { D().alt = 1; }, { male: false }); }, '')); U.kiste.before(b); }); };

  /* ---------- Der Bereich ---------- */

  const baue = (s, c) => {
    if (U) schliesse();
    const roll = h('div.sroll'), kiste = h('div.schreib' + (hier.schmal ? '.schmal' : '')); U = { s: s, c: c, kiste: kiste, roll: roll, id: '', ed: null, quellenNeu: () => {} };
    kiste.append(h('aside.slinks', h('div.seg.kleinseg', { role: 'group', 'aria-label': 'Linke Spalte' }, REITER.filter((x) => x[0] !== 'befunde' || A.bereicheVon(s).includes('vergleich')).map((x) => h('button', { type: 'button', 'data-w': x[0], 'aria-pressed': 'false', onclick: () => { merkHier({ links: x[0] }); links(); } }, x[1]))), h('div.sliste')), h('div.smitte', werk(), roll, h('footer.sstand')));
    roll.addEventListener('scroll', () => zitZu(), { passive: true });
    U.id = T.teil(ziel) ? ziel : T.teil(hier.id) ? hier.id : (T.vorab().find(() => (D().prop.d || '9') >= A.heute()) || D().kap[0] || { id: 'titel' }).id; kiste.classList.toggle('offen', !!ziel || A.breit()); links(); stand();
    requestAnimationFrame(() => A.mitThesis(roll, () => { if (!U || U.kiste !== kiste) return; if (!hoert) { hoert = true; TC.cite.subscribe(() => { if (U && U.ed) TC.msEditor.refreshCitations(U.ed); }); } oeffne(U.id, true); fragAlt(); }));
    return kiste;
  };
  let ziel = '', hoert = false;
  A.bereich('schreiben', {
    name: 'Schreiben', icon: 'pen-line', info: 'Die Arbeit selbst: Gliederung, Papier nach Richtlinie, Zitate, Word und PDF', bleibt: true, einzeln: true,
    zeichne: baue,
    frisch: (s, wo) => {
      if (!U || !wo.contains(U.kiste)) return; U.s = s; U.kiste.classList.toggle('offen', !!ziel || A.breit());
      const will = T.teil(ziel) ? ziel : U.id; if (!(window.TC && TC.print)) { U.id = will; links(); stand(); return; } if (!T.teil(U.id) || will !== U.id) { oeffne(will, true); return; }
      const x = T.teil(U.id), prop = x.art === 'proposal', k = T.text(U.id), soll = k ? k.doc : U.leer; if (U.ed && !U.offen && soll !== U.doc) { U.doc = soll; const v = U.ed.state.selection.from; U.ed.commands.setContent(soll, { emitUpdate: false }); try { U.ed.commands.setTextSelection(Math.min(v, U.ed.state.doc.content.size - 1)); } catch (e) { /* der Text ist kürzer */ } fussnoten(); } // vom anderen Gerät oder aus einer früheren Fassung
      const t = U.kiste.querySelector('.bogen .pkopf textarea'), p = U.kiste.querySelector('.bogen'), tt = prop ? D().titel : x.t; if (t && t !== document.activeElement && t.value !== tt) { t.value = tt; hochT(t); }
      if (p && x.nr) { p.style.setProperty('--kap', '"' + x.nr + '."'); const n = p.querySelector('.pkopf h1'); if (x.k && n) n.textContent = x.art === 'kapitel' ? x.nr + '.' : 'Appendix ' + x.nr + ':'; }
      links(); stand();
    },
    hin: (s, teil) => { ziel = teil; }, teil: () => ziel,
    zurueck: (s) => { if (A.breit() || !ziel) return false; A.geh(s.id, 'schreiben', ''); return true; }
  });
})();
