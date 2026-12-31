/* Alex OS: die Bibliothek. Jede Projektseite zeigt alle PDFs und Fotos aus ihren Notizen, To-dos und Meetings an einem Ort, bei Kursen je Kurs. Auf der Seite eines Kurses stehen nur seine.
   Einsortiert wird von selbst: Die Seite kommt von der Notiz, an der eine Datei hängt. Welcher Kurs es ist, steht im Titel des Termins, im Namen der Datei oder oben auf ihrer ersten Seite.
   Was du selbst bestimmst, steht an der Datei: bild_<Nummer> bekommt p: Seite und ku: Kurs oder Projekt, „-“ heißt ausdrücklich keiner. Mit p bleibt sie auch liegen, wenn sie an keiner Notiz hängt.
   nicht: die Stellen auf anderen Seiten, an denen sie hing, als du sie umsortiert hast. Dort zählt sie nicht mehr. Hängst du sie später noch woanders an, steht sie auch da. */
'use strict';
(() => {
  const TIPP = matchMedia('(any-pointer: coarse)'), NAME = new Intl.Collator('de', { numeric: true }), wiki = (id) => (id ? A.z.x['wiki_' + id] : null), ort = (p) => (A.seite(p) ? p : 'home'), kurz = (t, n) => (t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, '') + ' …' : t), ohneEnde = (n) => String(n || '').replace(/\.pdf$/i, '').replace(/_+/g, ' ').trim() || 'PDF';

  /* ---------- Wo eine Datei überall hängt ---------- */

  // Nummer der Datei → Stellen: {art: meeting, todo, frei, wiki, seite, person, quelle oder mappe, icon, dok, t, d: Tag, p, ku: Kurs, nr: Zeile, wort: Bildunterschrift, zitat: Dort steht nur ein Zitat daraus, b, auf}
  A.dateiOrte = () => {
    const M = new Map(), z = A.z, rein = (u, o) => { const l = M.get(u) || [], i = l.findIndex((x) => x.dok === o.dok); if (i < 0) l.push(o); else if (l[i].zitat && !o.zitat) l[i] = o; M.set(u, l); };
    const durch = (b, mach) => { if (!Array.isArray(b)) return; let o = null; const an = (u, mehr) => { o = o || Object.assign({ b: b }, mach()); o.p = ort(o.p); rein(u, Object.assign({}, o, mehr)); }; b.forEach((x, nr) => { if (x.a === 'bi') { if (x.u) an(x.u, { nr: nr, wort: x.t }); } else if (Array.isArray(x.t)) A.nStuecke(x.t).forEach((s) => { const m = /^pdf:([^/]+)\//.exec(s[2] || ''); if (m) an(m[1], { nr: nr, zitat: 1 }); }); }); };
    const E = new Map(); A.alleTermine().forEach((e) => { if (e.nk) E.set(e.nk, e); });
    Object.values(z.termine).forEach((t) => durch(t.notiz, () => ({ art: 'meeting', icon: 'calendar-days', dok: 'd_' + t.id, t: t.t || 'Termin', d: t.d, p: t.p, auf: () => A.terminFrage(t.id) })));
    Object.keys(z.x).forEach((k) => {
      const x = z.x[k]; if (!x || !/^(?:meeting|wiki)_/.test(k)) return;
      if (k[0] === 'w') durch(x.b, () => { const o = wiki(x.zu); return { art: 'wiki', icon: o ? 'notebook-pen' : 'file-text', dok: 'x_' + k, t: x.t || 'Ohne Titel', p: x.s, ku: x.kurs ? x.id : o && o.kurs ? o.id : '', auf: () => { A.schliesse(); A.wikiAuf(x.id); } }; });
      else if (x.art === 'n') durch(x.b, () => ({ art: 'frei', icon: 'notebook-pen', dok: 'x_' + k, t: A.notizTitel(x), p: x.p, auf: () => A.notizAuf(x.id) }));
      else durch(x.b, () => { const e = E.get(x.id); return { art: 'meeting', icon: 'calendar-days', dok: 'x_' + k, t: x.t || 'Meeting', d: x.d, p: e ? e.p : x.p, auf: () => (e ? A.terminFrage(e.id) : A.meetingAuf(x.id)) }; });
    });
    Object.values(z.todos).forEach((t) => durch(t.notiz, () => ({ art: 'todo', icon: t.ok ? 'circle-check' : 'circle', dok: 't_' + t.id, t: t.t || 'Ohne Titel', p: t.p, auf: () => A.todoFrage(t.id) })));
    Object.values(z.seiten).forEach((s) => s.w.forEach((w) => { if (w.typ === 'notiz') durch(A.notizVon(w), () => ({ art: 'seite', icon: s.icon || 'file-text', dok: 's_' + s.id + '/' + w.id, t: A.wname(w), p: s.id, auf: () => A.notizGross(w, { s: s }) })); }));
    Object.values(z.leute).forEach((x) => durch(x.notiz, () => ({ art: 'person', icon: 'user', dok: 'l_' + x.id, t: x.n, p: x.ap || x.p, auf: () => A.personAuf(x.id) })));
    const lit = A.thesis.seite(); A.quellen().forEach((q) => { if (q.datei) rein(q.datei, { art: 'quelle', icon: 'library', dok: 'x_quelle_' + q.id, id: q.id, t: A.quelleKurz(q), p: lit ? lit.id : 'home', auf: () => A.quelleAuf(q.id) }); });
    A.mappen(true).forEach((m) => m.l.forEach((e, i) => { if (e.f) rein(e.f, { art: 'mappe', icon: 'id-card', dok: 'm_' + e.id, id: e.id, t: e.t, p: m.s.id, auf: () => A.zeigeZeile(m.s.id, m.w.id, i) }); })); return M;
  };

  // Welche dieser Stellen für die Seiten in F zählen
  A.dateiHier = (D, W, F, zitate) => { const n = D.nicht ? D.nicht.split('\n') : []; return W.filter((o) => F.has(o.p) && (zitate || !o.zitat) && !n.includes(o.dok)); };

  /* ---------- Welcher Kurs, welches Projekt? ---------- */

  const FUELL = new Set('and und the der die das of for für in on to a an im am zur zum von with mit'.split(' ')), grund = (w) => (w.length > 3 ? w.replace(/s$/, '') : w), teile = (t) => A.einfach(String(t || '').replace(/(\p{Ll})(\p{Lu})/gu, '$1 $2')).match(/\p{L}+|\d+/gu) || [], kern = (t) => teile(t).filter((x) => !FUELL.has(x)).map(grund);
  // Kurse und Projekte dieser Seiten, dazu ihre Kürzel: „Service Design for Cities“ ist auch SDC und SDFC
  const namen = (F) => A.wikiAlle().filter((a) => a.kurs && F.has(a.s)).map((a) => { const w = String(a.t || '').match(/[\p{L}\d]+/gu) || [], e = (l) => l.map((x) => (/^\p{Lu}{2,4}$/u.test(x) ? x : x[0])).join('').toLowerCase(), k = kern(a.t), W = w.filter((x) => !FUELL.has(A.einfach(x))); return { a: a, w: k, satz: ' ' + k.join(' ') + ' ', kurz: W.length > 1 ? [e(W), e(w), W.map((x) => x[0]).join('').toLowerCase()].filter((x) => x.length > 2) : [], an: a.kurs.st === 'laeuft' ? 1 : 0 }; }).filter((x) => x.w.length);
  const bester = (l) => { l = l.filter((x) => x[0]).sort((x, y) => y[0] - x[0] || y[1].an - x[1].an); return l.length && !(l[1] && l[1][0] === l[0][0] && l[1][1].an === l[0][1].an) ? l[0][1].a.id : ''; };
  // In einem Titel oder Dateinamen genügen alle Wörter in beliebiger Folge oder das Kürzel. In einem Text muss der Name am Stück dastehen, und er hat mehr als ein Wort.
  const imTitel = (K, t) => { const r = new Set(teile(t)), w = new Set([...r].map(grund)); return bester(K.map((k) => [k.w.every((x) => w.has(x)) ? 10 + k.satz.length : k.kurz.some((x) => r.has(x)) ? 1 : 0, k])); };
  const imText = (K, t) => { const s = ' ' + kern(t).join(' ') + ' ', l = K.filter((k) => k.w.length > 1 && s.includes(k.satz)); return bester(l.filter((k) => !l.some((y) => y !== k && y.satz.length > k.satz.length && y.satz.includes(k.satz))).map((k) => [1, k])); };
  const kursVon = (D, hier, K) => hier.map((o) => o.ku).find(Boolean) || (K.length ? hier.map((o) => imTitel(K, o.t)).find(Boolean) || imTitel(K, ohneEnde(D.n)) || imText(K, String(D.x || '').split('\f')[0].slice(0, 260)) || hier.map((o) => (o.b ? imText(K, A.nSuche(o.b).slice(0, 4000)) : '')).find(Boolean) : '') || '';

  /* ---------- Was auf eine Seite gehört ---------- */

  // {l: Dateien, f: Fotos}, je {id, D, name, am, o: Stellen hier, w: alle Stellen, g: Kurs („k“ und Nummer), Unterseite („s“ und Nummer) oder „lit“}. Das Neueste steht vorn, vom selben Tag nach dem Namen.
  const bestand = (sid) => {
    const F = new Set(A.familie(sid)), O = A.dateiOrte(), K = namen(F), l = [], f = [];
    const gruppe = (D, hier) => { const a = D.ku && D.ku !== '-' ? wiki(D.ku) : null, k = a && a.kurs && F.has(a.s) ? a.id : D.ku === '-' ? '' : kursVon(D, hier, K); return k ? 'k' + k : hier.some((o) => o.art === 'quelle') ? 'lit' : 's' + (D.p && F.has(D.p) ? D.p : (hier[0] || {}).p); };
    A.pdfDateien().forEach((D) => { const w = O.get(D.id) || [], hier = A.dateiHier(D, w, F); if (!hier.length && !(D.p && F.has(D.p))) return; const q = hier.find((o) => o.art === 'quelle'), m = hier.find((o) => o.art === 'mappe'); l.push({ id: D.id, D: D, name: (q && (A.quelle(q.id) || {}).title) || (m && m.t) || ohneEnde(D.n), am: D.am || '', o: hier.length ? hier : w.filter((o) => !o.zitat), w: w, g: gruppe(D, hier) }); });
    O.forEach((w, id) => { const D = A.z.x['bild_' + id], hier = w.filter((o) => F.has(o.p)); if (!hier.length || !D || D.pdf || A.istHand(D) || !A.nBildAdresse(id)) return; f.push({ id: id, D: D, name: A.nKlar(hier[0].wort) || 'Foto', am: D.am || '', o: hier, w: w, g: gruppe(D, hier) }); });
    const neu = (a, b) => (a.am < b.am ? 1 : a.am > b.am ? -1 : NAME.compare(a.name, b.name)); return { l: l.sort(neu), f: f.sort(neu), K: K };
  };
  // Die Gruppen einer Seite. Was läuft, steht oben, was zu keinem Kurs gehört, dahinter. Eine einzige Gruppe braucht keine Überschrift, außer es gibt Kurse.
  const gruppen = (s, B) => {
    const G = new Map(), fam = A.familie(s.id), kurse = B.K.some((k) => k.a.s === s.id && k.a.kurs.art !== 'projekt'), setz = (g, x) => { const l = B.l.filter((d) => d.g === g); if (l.length) G.set(g, Object.assign({ g: g, l: l }, x)); };
    fam.forEach((p) => { B.K.filter((k) => k.a.s === p).sort((a, b) => b.an - a.an || (a.a.kurs.art === 'projekt') - (b.a.kurs.art === 'projekt')).forEach((k) => setz('k' + k.a.id, { t: k.a.t, ku: k.a.id, p: p, auf: () => A.wikiAuf(k.a.id) })); setz('s' + p, p === s.id ? { t: kurse ? 'Ohne Kurs' : fam.length > 1 || B.K.length ? s.name : 'Aus Notizen, To-dos und Meetings', p: p, ohne: kurse } : { t: A.pname(p), p: p, auf: () => A.geh(p, 'bibliothek', '') }); if (p === s.id) setz('lit', { t: 'Literatur', p: p, auf: () => A.geh(p, 'literatur', '') }); });
    const l = [...G.values()]; if (l.length === 1 && l[0].g === 's' + s.id && !kurse) l[0].t = ''; return l;
  };
  // Welche Seiten überhaupt etwas haben. Gilt nur, bis der laufende Durchgang fertig ist.
  let voll = null; const hatWas = (p) => { if (!voll) { voll = new Set(); queueMicrotask(() => { voll = null; }); const alle = new Set(Object.keys(A.z.seiten)); A.dateiOrte().forEach((l, id) => { const D = A.istPdf(id); if (D) A.dateiHier(D, l, alle).forEach((o) => voll.add(o.p)); }); A.pdfDateien().forEach((D) => { if (D.p) voll.add(D.p); }); } return voll.has(p); };
  // Jede Projektseite hat ihre Bibliothek, das Kontaktbuch nicht. Im Archiv steht der Reiter nur da, wenn etwas darin liegt.
  A.bibDa = (s) => s.id !== 'home' && ![].concat(s.ohne || []).includes('bibliothek') && !(s.bereiche || []).includes('kontakte') && (s.status !== 'archiv' || hatWas(s.id));

  /* ---------- Hineinlegen und einsortieren ---------- */

  const zielName = (p, ku) => (wiki(ku) || {}).t || A.pname(p), hatKurse = (p) => A.wikiAlle(p).some((a) => a.kurs && a.kurs.art !== 'projekt');
  // Eine Datei kommt ohne Notiz in die Bibliothek. Fotos werden zusammen ein PDF, wie in der Dokumentenmappe.
  A.bibNimm = async (dateien, p, ku) => {
    const fotos = dateien.filter((f) => /^image\//.test(f.type)), l = dateien.filter((f) => !fotos.includes(f)), neu = [], da = bestand(p).l; let fehler = '', schon = null; A.sag('Wird abgelegt …');
    if (fotos.length) try { const n = fotos.length === 1 ? A.fotoName(fotos[0].name) : ''; l.unshift(Object.assign(await A.fotosPdf(fotos, n || 'Foto vom ' + A.datJ(A.heute())), { foto: 1, ohne: !n })); } catch (e) { fehler = 'Dieses Bild lässt sich nicht lesen. Nimm JPG oder PNG.'; }
    for (const f of l) { const x = !f.foto && da.find((d) => d.D.g === f.size && d.D.n === f.name); if (x) { schon = x; continue; } try { let id = ''; await A.pdfNimm(f, (nr) => { id = nr; A.male(); }, Object.assign({ p: p }, ku ? { ku: ku } : {}, f.foto ? { foto: 1 } : {})); neu.push({ id: id, ohne: f.ohne }); } catch (e) { fehler = A.PDFWORT[e && e.message] || A.PDFWORT.nicht; } }
    if (fehler) A.male(); meld(neu, p, ku, fehler, schon); return neu.length;
  };
  // Sagt, wo es jetzt liegt. Wer nicht gerade dort ist, kommt mit einem Tipp hin.
  const meld = (neu, p, ku, fehler, schon) => {
    const n = neu.length, r = neu[0], name = (t) => '„' + kurz(t, 34) + '“'; if (fehler) { A.sag(fehler); return; } if (!n) { A.sag(schon ? name(schon.name) + ' liegt hier schon.' : 'Nichts abgelegt.'); return; }
    const hier = A.u.seite === p && (!!ku || A.imBereich(p) === 'bibliothek'), hin = { knopf: 'Öffnen', tu: () => (ku ? A.wikiAuf(ku) : A.geh(p, 'bibliothek', '')) }, d = bestand(p).l.find((x) => x.id === r.id), k = d && d.g[0] === 'k' ? d.g.slice(1) : '';
    if (r.ohne && n === 1) A.sag('Foto abgelegt', { knopf: 'Benennen', tu: () => A.dateiUm(r.id) });
    else if (n === 1 && !ku && hatKurse(p)) A.sag(k ? 'Einsortiert bei ' + name(zielName(p, k)) : 'Abgelegt. Zu welchem Kurs gehört es?', { knopf: k ? 'Ändern' : 'Wählen', tu: () => A.bibWahl({ id: r.id, p: p }) });
    else if (hier) A.sag(n === 1 ? name(d ? d.name : 'PDF') + ' abgelegt' : n + ' Dokumente abgelegt'); else A.sag(n === 1 ? 'Liegt jetzt bei ' + name(zielName(p, ku)) : n + ' Dokumente liegen jetzt bei ' + name(zielName(p, ku)), hin);
  };
  const waehle = (knopf, p, ku) => { const nimm = (l) => A.bibNimm(l, p, ku); if (!TIPP.matches) { A.dateiWahl(nimm); return; } A.menue(knopf, [{ icon: 'camera', t: 'Foto machen', tu: () => A.dateiWahl(nimm, 'foto') }, { icon: 'paperclip', t: 'PDF oder Bild wählen', tu: () => A.dateiWahl(nimm) }]); };

  // Zu welchem Kurs oder Projekt? o: {id: Datei, p: Seite, von der du kommst, titel, text: Name einer neuen Datei, nimm({p, ku}), danach, still: ohne Meldung, sonst(): nichts gewählt}
  // Oben steht, was der Name nahelegt, dann die Kurse dieser Seite, was läuft zuerst, dann alle Seiten. Bei vielen Kursen stehen nur die laufenden da. Die Kurse anderer Seiten findet die Suche.
  A.bibWahl = (o) => {
    const D = o.id ? A.istPdf(o.id) : null, S = A.aktive().filter((s) => s.id !== 'home' && !(s.bereiche || []).includes('kontakte')), K = namen(new Set(S.map((s) => s.id))), name = D ? ohneEnde(D.n) : o.text || '', lage = D && o.p ? (bestand(o.p).l.find((d) => d.id === o.id) || {}).g || '' : '', gleich = imTitel(K, name);
    const kurs = (k) => ({ t: k.a.t, w: A.pname(k.a.s), s: k.an ? 'Läuft' : k.a.k || '', p: k.a.s, ku: k.a.id, k: k, da: lage === 'k' + k.a.id }), seite = (s) => ({ t: s.name, w: s.eltern ? A.pname(s.eltern) : '', s: '', p: s.id, ku: hatKurse(s.id) ? '-' : '', da: lage === 's' + s.id }), alle = K.slice().sort((a, b) => b.an - a.an).map(kurs), hier = alle.filter((x) => x.p === o.p && x.ku !== gleich), nah = alle.filter((x) => x.ku === gleich), seiten = S.map(seite), frei = o.p && hatKurse(o.p) && lage[0] === 'k' ? [{ t: 'Ohne Kurs', w: A.pname(o.p), s: '', p: o.p, ku: '-' }] : [], viele = hier.length > 9 && hier.some((x) => x.k.an); let mehr = false, da = false;
    const nimm = (x) => { da = true; b.zu(); if (o.nimm) { o.nimm(x); return; } A.tu('Dokument einsortiert', () => { const n = Object.assign({}, A.istPdf(o.id), { p: x.p }), nicht = (A.dateiOrte().get(o.id) || []).filter((y) => y.p !== x.p && !y.zitat).map((y) => y.dok).join('\n'); if (x.ku) n.ku = x.ku; else delete n.ku; if (nicht) n.nicht = nicht; else delete n.nicht; A.z.x['bild_' + o.id] = n; }, { sag: o.still ? '' : x.ku === '-' && x.t === 'Ohne Kurs' ? 'Gehört jetzt zu keinem Kurs' : 'Liegt jetzt bei „' + kurz(x.t, 34) + '“' }); if (o.danach) o.danach(); };
    const zeile = (x, wo) => { const s = A.dataliste([wo ? x.w : '', x.s]); return h('button.zl.p-' + A.farbe(x.p), { type: 'button', 'aria-current': x.da ? 'true' : null, onclick: () => nimm(x) }, h('i.dot'), h('span', h('b', x.t), s ? h('small', s) : ''), x.da ? ic('check') : ''); }, liste = h('div.twl'), ab = (t, l, wo) => (l.length ? [h('h4', t)].concat(l.map((x) => zeile(x, wo))) : []);
    const mal = () => { const w = A.einfach(feld.value).split(/\s+/).filter(Boolean), f = alle.concat(seiten).filter((x) => { const y = A.einfach(x.t + ' ' + x.w + ' ' + x.s); return w.every((z) => y.includes(z)); }); liste.replaceChildren(...(w.length ? (f.length ? f.slice(0, 40).map((x) => zeile(x, true)) : [h('p.s', 'Nichts gefunden.')]) : ab('Passt zum Namen', nah, true).concat(o.p ? ab(A.pname(o.p), hier.length ? frei.concat(viele && !mehr ? hier.filter((x) => x.k.an || x.da) : hier) : []) : ab('Läuft gerade', alle.filter((x) => x.k.an && x.ku !== gleich), true), viele && !mehr ? h('button.lnk.ntzm', { type: 'button', onclick: () => { mehr = true; mal(); if (!TIPP.matches) feld.focus(); } }, 'Alle ' + (hier.length + nah.filter((x) => x.p === o.p).length) + ' zeigen') : [], ab('Projekte', seiten, true)))); };
    const feld = h('input', { type: 'text', inputmode: 'search', enterkeyhint: 'done', placeholder: 'Kurs oder Projekt suchen', 'aria-label': 'Kurs oder Projekt suchen', autocomplete: 'off', oninput: () => mal(), onkeydown: (e) => { if (e.key !== 'Enter' || e.isComposing) return; e.preventDefault(); const z = liste.querySelector('button'); if (feld.value.trim() && z) z.click(); } });
    // Worum es geht, mit der ersten Seite. Ein Tipp zeigt das ganze PDF.
    const bild = D && A.nBildAdresse(o.id), ort1 = D && (A.dateiOrte().get(o.id) || []).find((x) => !x.zitat), kopf = D ? h('button.zl.bibw', { type: 'button', title: 'PDF öffnen', onclick: () => A.dateiAuf(o.id) }, h('span.bibb.bibz', bild ? h('img', { src: bild, alt: '' }) : ic('file-text')), h('span', h('b', name), h('small', A.dataliste([ort1 ? ort1.t : '', A.pdfGroesse(D)])))) : '';
    mal(); const b = A.blatt({ titel: o.titel || 'Wohin gehört das?', klasse: 'klein.twahlb', inhalt: [kopf, h('label.such', ic('search'), feld), liste], beimZu: () => { if (!da && o.sonst) o.sonst(); } }); if (matchMedia('(pointer:coarse)').matches && document.activeElement) document.activeElement.blur();
  };
  const reihum = (l, p) => { const d = l.shift(); if (d) A.bibWahl({ id: d.id, p: p, still: l.length > 0, danach: () => reihum(l, p) }); };

  // Was sich mit einer Datei machen lässt. W: ihre Stellen, o: {p: Seite, von der du kommst, fest: nur ansehen, fremd: Der Name steht bei der Quelle oder in der Mappe}
  A.dateiPunkte = (d, W, o) => {
    const speichern = { icon: 'download', t: 'Speichern', tu: async () => { const b = await A.pdfHol(d.id); if (b) A.ladeRunter(d.n, b, 'application/pdf'); else A.sag('Der Inhalt ist noch nicht auf diesem Gerät.'); } };
    const hin = W.slice(0, 3).map((x) => (x.art === 'quelle' ? { icon: 'library', t: 'Quelle „' + kurz(x.t, 28) + '“', tu: x.auf } : x.art === 'mappe' ? { icon: 'id-card', t: 'Mappe „' + kurz(x.t, 28) + '“', tu: x.auf } : { icon: x.art === 'frei' || x.art === 'wiki' ? 'notebook-pen' : x.icon, t: ({ todo: 'To-do „', meeting: 'Termin „', person: 'Person „' }[x.art] || 'Notiz „') + kurz(x.t, 28) + '“', tu: () => A.notizHin(x, x.nr) })); if (o.fest) return hin.concat([speichern]);
    return hin.concat(!W.some((x) => x.art === 'quelle') && A.thesisMit('literatur') ? [{ icon: 'library', t: 'In die Literatur', tu: () => A.quellenAus([d]) }] : [], [
      { icon: 'paperclip', t: 'An eine Notiz hängen …', tu: () => A.wohin({ neu: true, titel: 'An welche Notiz?', text: d.n, p: o.p, nimm: (Z) => A.tu('PDF angehängt', () => A.nHin(Z, [{ i: A.neu(), a: 'bi', v: 'pdf', u: d.id, t: d.n }]), { sag: 'Hängt jetzt an ' + A.zielName(Z) }) }) },
      { icon: 'library-big', t: 'Gehört zu …', tu: () => A.bibWahl({ id: d.id, p: o.p && o.p !== 'home' ? o.p : '' }) }, !o.fremd && { icon: 'pencil', t: 'Umbenennen', tu: () => A.dateiUm(d.id) }, speichern, '-',
      { icon: 'trash-2', t: 'Löschen …', rot: true, tu: () => A.frage({ titel: 'PDF löschen?', text: '„' + d.n + '“ verschwindet auf allen Geräten' + (W.length ? ' und aus ' + (W.length > 1 ? W.length + (W.some((x) => x.art === 'quelle' || x.art === 'mappe') ? ' Stellen' : ' Notizen') : ({ quelle: 'der Quelle „', mappe: 'der Mappe, dort „' }[W[0].art] || 'der Notiz „') + W[0].t + '“') : '') + '. Das lässt sich nicht rückgängig machen. Zitate daraus bleiben stehen.', okT: 'Löschen', ok: async () => { W.forEach((x) => loese(x, d.id)); await A.pdfWeg(d.id); A.male(); A.sag('Gelöscht. ' + A.pdfPlatz().satz + ' belegt'); } }) }]);
  };
  // Nimmt die Datei aus einer Stelle heraus. Der Rest der Notiz bleibt.
  const loese = (x, id) => {
    if (x.art === 'quelle') { A.thesis.quelleStill(x.id, (q) => { delete q.datei; delete q.versatz; }); return; } if (x.art === 'mappe') { A.mappeZu(id).forEach((m) => { delete m.e.f; m.e.s = 'fehlt'; }); return; }
    if (x.art === 'wiki') { const k = x.dok.slice(2), a = A.z.x[k]; if (a && Array.isArray(a.b)) A.z.x[k] = Object.assign({}, a, { b: a.b.filter((b) => b.u !== id) }); return; } const s = A.stelle({ dok: x.dok }); if (s && A.nb(s.b).some((b) => b.u === id)) s.setz(A.nb(s.b).filter((b) => b.u !== id));
  };

  /* ---------- So sieht es aus ---------- */

  const U = (id) => { const u = A.u.bib = A.u.bib || {}; return u[id] || (u[id] = { q: '', auf: new Set() }); }, tag = (d) => (!d ? '' : A.dat(d, true) + (d.slice(0, 4) === A.heute().slice(0, 4) || A.diff(d) > -300 ? '' : d.slice(0, 4)));
  // Heißt der Termin wie der Kurs, sagt sein Titel nichts Neues, wohl aber sein Tag
  const woher = (d, K) => { const o = d.o[0]; if (!o) return ''; const k = d.g[0] === 'k' && o.art === 'meeting' && K.find((x) => x.a.id === d.g.slice(1)); return (o.art === 'mappe' ? 'Dokumentenmappe' : o.art === 'quelle' && A.einfach(o.t).slice(0, 12) === A.einfach(d.name).slice(0, 12) ? 'Quelle' : k && imTitel([k], o.t) ? 'Termin' + (o.d && o.d !== d.am ? ' am ' + A.dat(o.d, true) : '') : o.t); };
  const mehrKnopf = (d, s, fest) => h('button.ik.bibm', { type: 'button', 'aria-label': 'Mehr zu ' + d.name, title: 'Mehr', 'aria-haspopup': 'menu', 'data-fk': 'bbm' + d.id, onclick: (e) => A.menue(e.currentTarget, A.dateiPunkte(d.D, d.w, { p: s.id, fest: fest, fremd: d.o.some((o) => o.art === 'quelle' || o.art === 'mappe') })) }, ic('ellipsis'));
  // Ein Tipp öffnet das PDF, der Name darunter führt dorthin, wo es hängt. Am Handy ist dieselbe Karte eine Zeile.
  const karte = (d, s, B, fest) => {
    const bild = A.nBildAdresse(d.id), o = d.o[0], w = woher(d, B.K);
    return h('div.bibk', h('button.bibv', { type: 'button', title: A.dataliste([d.name, A.pdfGroesse(d.D)]), 'data-fk': 'bb' + d.id, onclick: () => A.dateiAuf(d.id) }, h('span.bibb', bild ? h('img', { src: bild, alt: '', decoding: 'async' }) : ic('file-text')), h('b', d.name)),
      h('p.bibu', o ? h('button', { type: 'button', title: 'Öffnen: ' + o.t, 'data-fk': 'bbo' + d.id, onclick: () => A.notizHin(o, o.nr) }, ic(o.icon), h('span', w), d.o.length > 1 ? h('small', '+' + (d.o.length - 1)) : '') : h('span', d.D.s ? (d.D.s === 1 ? '1 Seite' : d.D.s + ' Seiten') : 'PDF'), h('time', tag(d.am))), mehrKnopf(d, s, fest));
  };
  // l: Karten, höchstens so viele wie max. Den Rest holt ein Knopf dazu.
  const reihe = (l, s, B, fest, g, max, mal) => { const u = U(s.id), alle = u.auf.has(g) || l.length <= max + 2; return [h('div.bibr', (alle ? l : l.slice(0, max)).map((d) => karte(d, s, B, fest))), alle ? '' : h('button.lnk.ntzm', { type: 'button', 'data-fk': 'bbn' + g, onclick: () => { u.auf.add(g); mal(); } }, 'Alle ' + l.length + ' zeigen')]; };
  const fotoreihe = (f, g, s, mal) => { const u = U(s.id), max = A.breit() ? 14 : 8, alle = u.auf.has(g) || f.length <= max + 2; return [h('div.bibf', (alle ? f : f.slice(0, max)).map((d) => h('button', { type: 'button', title: A.dataliste([d.name, d.o[0].t, tag(d.am)]), 'aria-label': d.name + ', ' + d.o[0].t, 'data-fk': 'bbf' + d.id, onclick: () => A.notizHin(d.o[0], d.o[0].nr) }, h('img', { src: A.nBildAdresse(d.id), alt: '', decoding: 'async' })))), alle ? '' : h('button.lnk.ntzm', { type: 'button', 'data-fk': 'bbn' + g, onclick: () => { u.auf.add(g); mal(); } }, 'Alle ' + f.length + ' zeigen')]; };

  // Der Abschnitt auf der Seite eines Kurses oder Projekts
  A.bibKurs = (s, a, fest) => {
    const B = bestand(a.s), g = 'k' + a.id, l = B.l.filter((d) => d.g === g), f = B.f.filter((d) => d.g === g), mal = () => A.male(); if (fest && !l.length && !f.length) return '';
    return h('section.kteil.bibt', h('h3', 'Bibliothek', l.length ? h('span.x', String(l.length)) : ''), l.length ? reihe(l, s, B, fest, g, A.breit() ? 8 : 5, mal) : '', f.length ? fotoreihe(f, 'f' + g, s, mal) : '', fest ? '' : h('button.lnk.kneu', { type: 'button', 'aria-haspopup': TIPP.matches ? 'menu' : null, 'data-fk': 'bbneu', onclick: (e) => waehle(e.currentTarget, s.id, a.id) }, ic('plus'), 'PDF'));
  };

  const zeichne = (s, c) => {
    const u = U(s.id), B = bestand(s.id), fest = !!c.fest, neu = (k) => h('button.pill.go.bibneu', { type: 'button', 'aria-label': 'PDF oder Foto hinzufügen', 'aria-haspopup': TIPP.matches ? 'menu' : null, 'data-fk': 'bbneu', onclick: (e) => waehle(e.currentTarget, s.id) }, ic('plus'), h('span', k || 'Hinzufügen')), kiste = h('div.ntzk'), el = h('div.bib');
    if (!fest) A.faengtDatei(el, (l) => A.bibNimm(l, s.id));
    if (!B.l.length && !B.f.length) { el.append(h('div.leerseite', A.perle(s.farbe), h('h2', 'Alle Dokumente an einem Ort'), h('p', 'PDFs und Fotos aus Notizen, To-dos und Meetings von ' + s.name + ' stehen hier von selbst' + (hatKurse(s.id) ? ', sortiert nach Kurs.' : '.')), fest ? '' : neu('PDF hinzufügen'))); return el; }
    const viele = B.l.length > 6 || !!u.q, zahl = B.l.length === 1 ? 'Ein Dokument' : B.l.length + ' Dokumente', leeren = h('button.ik', { type: 'button', 'aria-label': 'Suche leeren', onclick: () => { feld.value = u.q = ''; mal(); feld.focus(); } }, ic('x'));
    const feld = h('input', { type: 'text', inputmode: 'search', enterkeyhint: 'search', value: u.q, placeholder: B.l.length + ' Dokumente durchsuchen', 'aria-label': 'Bibliothek durchsuchen, auch den Text der PDFs', autocomplete: 'off', 'data-fk': 'bbsuche', oninput: () => { u.q = feld.value; mal(); }, onkeydown: (e) => { const z = kiste.querySelector('button'); if (e.isComposing) return; if (e.key === 'Escape' && feld.value) { e.preventDefault(); e.stopPropagation(); feld.value = u.q = ''; mal(); } else if (e.key === 'ArrowDown' && z) { e.preventDefault(); z.focus(); } else if (e.key === 'Enter') { e.preventDefault(); if (matchMedia('(pointer:coarse)').matches) feld.blur(); else if (u.q.trim() && z) z.click(); } } });
    const G = gruppen(s, B), titel = new Map(G.map((g) => [g.g, g.t]));
    // Die Suche kennt den Namen, den Text jeder Seite, den Kurs und die Notiz, an der es hängt
    const treffer = (S) => { const da = new Map(B.l.map((d) => [d.id, d])), l = A.pdfSuche(S, (x) => { const d = da.get(x.id); return d ? A.dataliste([d.name, titel.get(d.g)].concat(d.o.map((o) => o.t))) : ''; }).filter((f) => da.has(f.d.id)); return l.map((f) => { const d = da.get(f.d.id), bild = A.nBildAdresse(d.id), z = f.l.length > 0; return h('div.zl.ntz.ntzd' + (z ? '.fund' : ''), h('button.ntzd1', { type: 'button', 'data-fk': 'bb' + d.id, onclick: () => A.dateiAuf(d.id, z ? { seite: f.l[0], wort: u.q } : {}) }, h('span.bibb.bibz', bild ? h('img', { src: bild, alt: '' }) : ic('file-text')), h('span.ntzt', h('b', A.suchMark(d.name, S)), h('small', h('span', A.suchMark(A.dataliste([G.length > 1 ? titel.get(d.g) : '', z ? A.pdfFund(f, S) : woher(d, B.K) || A.pdfGroesse(d.D)]), S))))), mehrKnopf(d, s, fest)); }); };
    const mal = () => {
      const S = u.q.trim() ? A.suchwort(u.q) : null; leeren.hidden = !u.q;
      if (S) { const l = treffer(S); kiste.replaceChildren(...(l.length ? [h('section', l)] : [h('p.s.ntzl', 'Nichts gefunden.')]), h('button.lnk.ntzm', { type: 'button', 'data-fk': 'bballe', onclick: () => A.notizenAuf({ q: u.q, von: s.id }) }, 'In allen Notizen suchen')); return; }
      const max = G.length > 1 ? (A.breit() ? 10 : 5) : 60;
      kiste.replaceChildren(...G.map((g) => { const x = h('section.bibs.p-' + A.farbe(g.p), g.t ? h('h2.bibg', g.auf ? h('button', { type: 'button', 'data-fk': 'bbg' + g.g, onclick: g.auf }, h('span', g.t), ic('chevron-right')) : h('span', g.t), h('small', String(g.l.length)), g.ohne && !fest ? h('button.lnk', { type: 'button', 'data-fk': 'bbz', onclick: () => reihum(g.l.slice(), s.id) }, 'Zuordnen') : '') : '', reihe(g.l, s, B, fest, g.g, max, mal)); if (!fest && (g.ku || g.p !== s.id)) A.faengtDatei(x, (l) => A.bibNimm(l, g.p, g.ku)); return x; }),
        B.f.length ? h('section.bibs', h('h2.bibg', h('span', 'Fotos'), h('small', String(B.f.length))), fotoreihe(B.f, 'fotos', s, mal)) : '');
    };
    mal(); el.append(h('div.biba', viele ? h('label.such', ic('search'), feld, leeren) : h('p.s', B.l.length ? zahl : ''), h('span.sp'), fest ? '' : neu()), kiste); return el;
  };
  A.bereich('bibliothek', { name: 'Bibliothek', icon: 'library-big', info: 'Alle PDFs und Fotos aus Notizen, To-dos und Meetings', zeichne: zeichne, hin: (s, teil) => { if (!teil) delete (A.u.bib || {})[s.id]; } });
})();
