/* Alex OS: Bibliothek, neue Seiten, Abschließen, Archiv und Vorlagen. */
'use strict';

/* ---------- Bibliothek: alle Widgets mit lebendiger Vorschau ---------- */

A.vorschau = (vor, seite) => {
  const def = A.widgets[vor.typ], demo = vor.o || vor.d ? {} : def.demo ? def.demo() : {}, w = { id: 'vor', typ: vor.typ, b: vor.b || def.b, h: vor.h || def.h, o: Object.assign(A.klon(def.o), demo.o || {}, vor.o || {}), d: A.klon(vor.zeig || demo.d || vor.d || {}) };
  if (w.typ === 'titel') w.o.flaeche = 'ohne';
  const el = A.baueW(w, seite, { vor: true }), B = Math.max(260, Math.min(w.b, 6) * 88 - 12), H = Math.max(84, Math.min(w.h, 6) * 82 - 12), k = h('div.vorb', { inert: true, 'aria-hidden': 'true' }, el);
  el.style.width = B + 'px'; el.style.height = H + 'px';
  const f = Math.min(1, 236 / B, 156 / H); el.style.transform = 'translate(-50%,-50%) scale(' + f.toFixed(3) + ')';
  return k;
};
A.bibliothek = () => {
  const s = A.seite(A.u.seite); if (!s || s.status === 'archiv') return;
  let gruppe = 'alle', q = '', b;
  const meine = () => Object.values(A.z.x.meine).map((m) => Object.assign({ g: 'meine', info: 'Von dir gemerkt', icon: (A.widgets[m.typ] || {}).icon }, m));
  const alle = () => meine().concat(Object.values(A.widgets).filter((d) => !d.nur || d.nur(s)).map((d) => ({ id: d.typ, typ: d.typ, name: d.name, g: d.g, icon: d.icon, info: d.info, b: d.b, h: d.h, neu: true })), A.FERTIG);
  const auge = new IntersectionObserver((l) => l.forEach((e) => { if (e.isIntersecting) { auge.unobserve(e.target); const v = e.target.von; try { e.target.replaceChildren(A.vorschau(v.neu ? { typ: v.typ } : v, s)); } catch (x) { console.error(v.name, x); } } }), { rootMargin: '300px' });
  const liste = h('div.bibl'), nimm = (v) => { b.zu(); A.hinzu(v.neu ? { typ: v.typ } : { typ: v.typ, o: v.o, d: v.d, b: v.b, h: v.h }); };
  const mal = () => {
    const w = q.toLowerCase().split(/\s+/).filter(Boolean), l = alle().filter((v) => (gruppe === 'alle' || v.g === gruppe) && w.every((x) => (v.name + ' ' + v.info + ' ' + ((A.GRUPPEN.find((g) => g[0] === v.g) || [])[1] || 'Meine')).toLowerCase().includes(x)));
    const G = [['meine', 'Meine', 'star']].concat(A.GRUPPEN).filter((g) => l.some((v) => v.g === g[0]));
    liste.replaceChildren(...(l.length ? G.map((g) => h('section', h('h3', ic(g[2]), g[1], h('span', String(l.filter((v) => v.g === g[0]).length))), h('div.karten', l.filter((v) => v.g === g[0]).map((v) => {
      const bild = h('div.bild'); bild.von = v; auge.observe(bild);
      return h('div.karteb', h('button', { type: 'button', 'aria-label': v.name + ' hinzufügen: ' + v.info, onclick: () => nimm(v) }, bild, h('b', v.name), h('small', v.info)), v.g === 'meine' ? h('button.ik', { type: 'button', 'aria-label': v.name + ' aus der Bibliothek nehmen', title: 'Aus der Bibliothek nehmen', onclick: () => { A.tu('Aus der Bibliothek genommen', (z) => { delete z.x.meine[v.id]; }); mal(); } }, ic('x')) : '');
    })))) : [h('p.leerw', 'Dafür gibt es noch kein fertiges Widget. Bau es dir mit „Eigenes Widget“ aus Zahlen, Reglern, Formeln und Listen.'), h('button.mini', { type: 'button', onclick: () => nimm({ typ: 'eigen', neu: true }) }, ic('puzzle'), 'Eigenes Widget')]));
  };
  const chips = h('div.chips', { role: 'group', 'aria-label': 'Gruppe' }), malC = () => chips.replaceChildren(...[['alle', 'Alle', 'layout-grid']].concat(Object.keys(A.z.x.meine).length ? [['meine', 'Meine', 'star']] : [], A.GRUPPEN).map((g) => h('button.chip', { type: 'button', 'aria-pressed': String(gruppe === g[0]), onclick: () => { gruppe = g[0]; malC(); mal(); liste.scrollTop = 0; } }, ic(g[2]), g[1])));
  malC(); mal();
  b = A.blatt({ titel: 'Widget hinzufügen', klasse: 'gross', beimZu: () => auge.disconnect(), inhalt: [h('div.biblk', h('label.such', ic('search'), h('input', { type: 'search', placeholder: 'Suchen, etwa „Geld“ oder „Wochen“', 'aria-label': 'Widget suchen', 'data-erst': 1, oninput: (e) => { q = e.target.value; gruppe = 'alle'; malC(); mal(); } })), chips), liste] });
};
A.merkeWidget = (w) => A.frage({ titel: 'In meine Bibliothek', werte: { name: A.wname(w), inhalt: false }, felder: [{ k: 'name', l: 'Name' }, { k: 'inhalt', l: 'Inhalt mitnehmen', t: 'schalter', i: 'sonst nur der Aufbau' }], pflicht: 'name', okT: 'Merken', ok: (n) => A.tu('Widget gemerkt', (z) => { const id = A.neu(), k = A.klon(w); z.x.meine[id] = { id: id, name: n.name, typ: w.typ, b: w.b, h: w.h, o: Object.assign(k.o, { titel: n.name }), d: n.inhalt ? k.d : A.geruest(k).d }; }, { sag: '„' + n.name + '“ liegt in deiner Bibliothek' }) });

/* ---------- Vorlagen ---------- */

// Der Aufbau ohne Erledigtes: Listen bleiben, Haken, Werte und Daten gehen
A.geruest = (w) => {
  const k = A.klon(w), l = (k.d && k.d.l) || null;
  if (['checkliste', 'schritte', 'fristen'].includes(k.typ)) k.d = { l: (l || []).map((e) => { delete e.ok; return e; }) };
  else if (['links', 'ablauf'].includes(k.typ)) k.d = { l: (l || []).map((e) => { delete e.d; if (k.typ === 'ablauf') { e.s = 'fehlt'; delete e.f; delete e.nr; } return e; }) };
  else if (k.typ === 'entscheidung') k.d = { l: (l || []).map((e) => ({ f: e.f, o: e.o, i: e.i, dann: e.dann })) };
  else k.d = {};
  ['datum', 'datum2', 'frist', 'start'].forEach((x) => { if (k.o && x in k.o) k.o[x] = ''; });
  delete k.nrh; return k;
};
A.alsVorlage = (id, name) => {
  const s = A.seite(id), mach = (n) => A.tu('Vorlage gemerkt', (z) => { const v = A.neu(); z.x.vorlagen[v] = { id: v, name: n, info: 'Deine Vorlage, ' + s.w.length + ' Widgets', frage: s.frage, icon: s.icon, farbe: s.farbe, w: s.w.map(A.geruest) }; }, { sag: 'Vorlage „' + n + '“ gemerkt' });
  if (name) mach(name); else A.frage({ titel: 'Als Vorlage merken', text: 'Der Aufbau und Listen wie Packliste oder Fristen bleiben. Inhalte und Haken bleiben draußen.', werte: { n: s.name }, felder: [{ k: 'n', l: 'Name der Vorlage' }], pflicht: 'n', okT: 'Merken', ok: (w) => mach(w.n) });
};
const minimap = (w) => { const l = w.filter((x) => !x.lade), n = Math.max(8, ...l.map((x) => (x.y || 0) + x.h)); return h('span.mini-map', { style: { '--n': n }, 'aria-hidden': 'true' }, l.map((x) => h('i', { style: { left: (x.x || 0) / 12 * 100 + '%', top: (x.y || 0) / n * 100 + '%', width: x.b / 12 * 100 + '%', height: x.h / n * 100 + '%' } }, h('u', ic((A.widgets[x.typ] || { icon: 'puzzle' }).icon))))); };

/* ---------- Neue Seite ---------- */

A.neueSeite = (vor) => {
  vor = vor || {};
  const frei = A.FARBEN.map((f) => f[0]).filter((f) => f !== 'home' && !A.tabs().some((s) => s.farbe === f)), eltern = vor.eltern && A.seite(vor.eltern);
  const w = { name: vor.name || '', vorlage: vor.vorlage || (eltern && eltern.kind) || 'event', farbe: eltern ? eltern.farbe : frei[0] || 'indigo', icon: '', frage: '', bis: '', eltern: vor.eltern || '', gruppe: '' };
  let b, eigenesSymbol = false;
  const alle = () => A.VORLAGEN.concat(Object.values(A.z.x.vorlagen)), V = () => A.vorlage(w.vorlage);
  const karten = h('div.vorlagen', { role: 'radiogroup', 'aria-label': 'Vorlage' }), rest = h('div.form');
  const malK = () => karten.replaceChildren(...alle().map((v) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(w.vorlage === v.id), onclick: (e) => { w.vorlage = v.id; if (v.farbe && !eltern) w.farbe = v.farbe; malK(); malR(); karten.querySelector('[aria-checked=true]').focus(); e.preventDefault(); } }, minimap(typeof v.w === 'function' ? v.w() : v.w || []), h('b', ic(v.icon || 'puzzle'), v.name), h('small', v.info))));
  const malR = () => rest.replaceChildren(A.feld({ k: 'farbe', l: 'Farbe', t: 'farbe' }, w.farbe, (v) => { w.farbe = v; }), A.feld({ k: 'icon', l: 'Symbol', t: 'symbol' }, w.icon || V().icon, (v) => { w.icon = v; eigenesSymbol = true; }), A.feld({ k: 'eltern', l: 'Liegt unter', t: 'wahl', w: [['', 'keiner, eigener Tab']].concat(A.tabs().filter((x) => x.id !== 'home').map((x) => [x.id, x.name])) }, w.eltern, (v) => { w.eltern = v; if (v) w.farbe = A.farbe(v); malR(); }), w.eltern ? A.feld({ k: 'gruppe', l: 'Gruppe', p: 'Term 5' }, w.gruppe, (v) => { w.gruppe = v; }) : '', A.feld({ k: 'bis', l: 'Endet am', t: 'datum', i: 'Hält Countdown und Fristen gleich mit bereit.' }, w.bis, (v) => { w.bis = v; }));
  const los = (e) => {
    if (e) e.preventDefault(); if (!w.name.trim()) { A.sag('Gib der Seite einen Namen.'); form.querySelector('input').focus(); return; }
    if (eltern) eltern.kind = w.vorlage; // die nächste Unterseite schlägt dieselbe Vorlage vor
    b.zu(); A.legeSeiteAn(Object.assign({}, w, { icon: eigenesSymbol ? w.icon : V().icon, frage: w.frage || V().frage || '', bereiche: typeof V().bereiche === 'function' ? V().bereiche() : [], w: A.vorlageWidgets(w.vorlage) }));
  };
  malK(); malR();
  const form = h('form.neus', { onsubmit: los }, h('div.neus-l', A.feld({ k: 'name', l: 'Name', p: 'Umzug, Bachelorarbeit, Sommerfest', erst: true, breit: true }, w.name, (v) => { w.name = v; }), A.feld({ k: 'frage', l: 'Welche Frage beantwortet die Seite?', p: 'Bin ich auf Kurs?', breit: true }, '', (v) => { w.frage = v; }), rest), h('div.neus-r', h('span.lbl', 'Vorlage'), karten));
  b = A.blatt({ titel: eltern ? 'Neue Unterseite von ' + eltern.name : 'Neue Seite', klasse: 'gross', inhalt: form, fuss: [h('span.sp'), h('button.pill.go', { type: 'button', onclick: () => los() }, ic('plus'), 'Seite anlegen')] });
};
A.legeSeiteAn = (o) => {
  const id = A.neu(), w = A.klon(o.w || []);
  w.forEach((x) => { x.id = A.neu(); x.o = x.o || {}; x.d = x.d || {}; if (o.bis && (x.typ === 'countdown' || x.typ === 'fristen') && !x.o.datum) x.o.datum = o.bis; if (o.bis && x.typ === 'tempo' && !x.o.frist) x.o.frist = o.bis; });
  A.tu('Seite angelegt', (z) => { z.seiten[id] = { id: id, name: o.name.trim(), frage: o.frage || '', farbe: o.farbe || 'indigo', icon: o.icon || 'puzzle', nr: Date.now(), status: 'aktiv', seit: A.heute(), w: w }; ['eltern', 'gruppe', 'bis'].forEach((k) => { if (o[k]) z.seiten[id][k] = o[k]; }); if ((o.bereiche || []).length) z.seiten[id].bereiche = o.bereiche.slice(); (o.todos || []).forEach((t) => A.neuesTodo(Object.assign(A.lies(t, id), { p: id }))); }, { male: false });
  A.geh(id); A.sag('„' + o.name.trim() + '“ ist da. Zieh dir alles zurecht.', { knopf: 'Bearbeiten', tu: () => A.bearbeite(true) });
  return id;
};
A.verdoppleSeite = (id) => { const s = A.seite(id), n = A.neu(); A.tu('Seite verdoppelt', (z) => { const k = A.klon(s); Object.assign(k, { id: n, name: s.name + ' 2', nr: (s.nr || 0) + 0.5, status: 'aktiv', seit: A.heute() }); delete k.fertig; if (k.bereiche) k.bereiche = k.bereiche.filter((b) => !(A.bereiche[b] || {}).einzeln); k.w.forEach((w) => { const alt = w.id; w.id = A.neu(); A.tafelKopie(z, alt, w.id); }); z.seiten[n] = k; }, { male: false }); A.geh(n); A.sag('Kopie angelegt'); };

/* ---------- Pausieren, Abschließen, Archiv ---------- */

A.pausiere = (id) => { const s = A.seite(id); A.frage({ titel: s.name + ' pausieren', text: 'Der Tab verschwindet, To-dos und Termine tauchen auf Home nicht mehr auf. Alles bleibt, wie es ist.', werte: { bis: '' }, felder: [{ k: 'bis', l: 'Kommt zurück am', t: 'datum', i: 'Leer heißt: bis du sie zurückholst.' }], okT: 'Pausieren', ok: (n) => { A.tu('Seite pausiert', () => { s.status = 'pause'; if (n.bis) s.pauseBis = n.bis; }, { male: false }); A.geh('home'); A.sag(s.name + ' macht Pause' + (n.bis ? ' bis ' + A.dat(n.bis) : ''), { knopf: 'Rückgängig', tu: A.zurueck }); } }); };
A.weiter = (id) => { A.tu('Seite läuft wieder', (z) => { const s = z.seiten[id]; s.status = 'aktiv'; delete s.pauseBis; }, { male: false }); A.geh(id); };

const nachkommen = (id) => A.kinder(id).flatMap((k) => [k.id].concat(nachkommen(k.id)));
A.bilanz = (id) => {
  const F = new Set([id].concat(nachkommen(id))), t = Object.values(A.z.todos).filter((x) => F.has(x.p)), min = [...F].reduce((a, k) => a + A.fokusMin(k), 0), s = A.seite(id);
  return { fertig: t.filter((x) => x.ok).length, offen: t.filter((x) => !x.ok), termine: Object.values(A.z.termine).filter((x) => F.has(x.p) && x.d >= A.heute()), min: min, tage: Math.max(1, -A.diff(s.seit || A.heute())), widgets: s.w.length };
};
A.abschliessen = (id) => {
  const s = A.seite(id), B = A.bilanz(id), w = { todos: 'mit', nach: s.eltern || 'home', bleibt: '', anders: '', vorlage: false, paket: false }, ziel = h('div'), kinder = A.kinder(id).filter((k) => k.status !== 'archiv');
  const wahl = A.seitenWahl().filter((x) => x[0] !== id && !kinder.some((k) => k.id === x[0]));
  const malZ = () => ziel.replaceChildren(w.todos === 'nach' ? A.feld({ k: 'nach', l: 'Wohin', t: 'wahl', w: wahl }, w.nach, (v) => { w.nach = v; }) : '');
  const zahl = (n, t) => h('div', h('b.big', n), h('span', t)); let b;
  b = A.blatt({
    titel: s.name + ' abschließen', klasse: 'mittel fertigb p-' + s.farbe, inhalt: h('div.form',
      h('div.bilanz.breit', A.perle(s.farbe), zahl(String(B.fertig), B.fertig === 1 ? 'To-do geschafft' : 'To-dos geschafft'), B.min ? zahl(A.nz(B.min / 60, 0), 'Stunden Fokus') : zahl(String(B.widgets), 'Widgets'), zahl(String(B.tage), B.tage === 1 ? 'Tag' : 'Tage dabei')),
      B.offen.length ? h('div.breit', A.feld({ k: 'todos', l: (B.offen.length === 1 ? 'Ein To-do ist' : B.offen.length + ' To-dos sind') + ' noch offen', t: 'seg', w: [['mit', 'mit ins Archiv'], ['nach', 'verschieben'], ['ok', 'erledigt']], i: B.offen.slice(0, 3).map((t) => t.t).join(', ') + (B.offen.length > 3 ? ' und ' + (B.offen.length - 3) + ' mehr' : '') }, w.todos, (v) => { w.todos = v; malZ(); }), ziel) : '',
      B.termine.length || kinder.length ? h('p.s.breit', A.dataliste([B.termine.length ? (B.termine.length === 1 ? 'Ein kommender Termin' : B.termine.length + ' kommende Termine') + ' verschwinden von Home und liegen im Archiv' : '', kinder.length ? (kinder.length === 1 ? 'eine Unterseite' : kinder.length + ' Unterseiten') + ' gehen mit' : '']) + '.') : '',
      A.feld({ k: 'bleibt', l: 'Was bleibt?', t: 'lang', z: 2, p: 'Ergebnis, Zahl, Link, ein Satz' }, '', (v) => { w.bleibt = v; }), A.feld({ k: 'anders', l: 'Nächstes Mal anders', t: 'lang', z: 2, p: 'Venue zwei Monate früher anfragen' }, '', (v) => { w.anders = v; }), h('div.breit', A.feld({ k: 'vorlage', l: 'Aufbau als Vorlage behalten', t: 'schalter', i: 'mit Fristen und Listen, ohne Inhalte' }, false, (v) => { w.vorlage = v; })), A.extra('paket') ? h('div.breit', A.feld({ k: 'paket', l: 'Paket für Nachfolger packen', t: 'schalter', i: 'Handbuch, neue Fristen und Tabellen in einer Datei' }, false, (v) => { w.paket = v; })) : ''),
    fuss: [h('p.x', 'Du kannst die Seite jederzeit wieder öffnen.'), h('span.sp'), h('button.pill.go', { type: 'button', 'data-erst': 1, onclick: () => { b.zu(); los(); } }, ic('package-check'), 'Abschließen')]
  });
  const los = () => {
    A.tu(s.name + ' abgeschlossen', (z) => {
      if (w.todos !== 'mit') B.offen.forEach((t) => { const x = z.todos[t.id]; if (w.todos === 'ok') x.ok = A.heute(); else x.p = w.nach; });
      const p = z.seiten[id]; p.status = 'archiv'; delete p.pauseBis; p.fertig = { am: A.heute(), bleibt: w.bleibt.trim(), anders: w.anders.trim(), todos: B.fertig, min: B.min };
      nachkommen(id).forEach((k) => { const x = z.seiten[k]; if (x.status !== 'archiv') { x.status = 'archiv'; x.mit = id; x.fertig = { am: A.heute(), bleibt: '', anders: '', todos: 0 }; } });
      if (w.vorlage) { const v = A.neu(); z.x.vorlagen[v] = { id: v, name: s.name, info: 'Deine Vorlage, ' + s.w.length + ' Widgets', frage: s.frage, icon: s.icon, farbe: s.farbe, w: s.w.map(A.geruest) }; }
    }, { male: false });
    A.frisch = id; A.geh('archiv'); A.frisch = null;
    if (w.paket) A.paketAuf(id);
    A.sag(s.name + ' ist abgeschlossen' + (w.vorlage ? ', die Vorlage auch' : ''), { knopf: 'Rückgängig', tu: () => { A.zurueck(); A.geh(id); } });
  };
};
A.wiederOeffnen = (id) => { A.tu('Seite wieder geöffnet', (z) => { const s = z.seiten[id]; s.status = 'aktiv'; delete s.fertig; delete s.mit; if (s.eltern && (z.seiten[s.eltern] || {}).status !== 'aktiv') delete s.eltern; Object.values(z.seiten).forEach((k) => { if (k.mit === id) { k.status = 'aktiv'; delete k.mit; delete k.fertig; } }); }, { male: false }); A.geh(id); A.sag('Willkommen zurück'); };
A.loescheSeite = (id) => {
  const s = A.seite(id), F = [id].concat(nachkommen(id)), z = A.z, T = Object.values(z.todos).filter((t) => F.includes(t.p)), D = Object.values(z.termine).filter((t) => F.includes(t.p));
  const b = A.blatt({ titel: s.name + ' löschen?', klasse: 'klein', inhalt: h('p', 'Die Seite geht mit ' + (T.length === 1 ? 'einem To-do' : T.length + ' To-dos') + ', ' + (D.length === 1 ? 'einem Termin' : D.length + ' Terminen') + (F.length > 1 ? ' und ' + (F.length - 1) + (F.length === 2 ? ' Unterseite' : ' Unterseiten') : '') + ' in den Papierkorb. Dort liegt sie 30 Tage.'),
    fuss: [h('button.pill', { type: 'button', onclick: () => b.zu() }, 'Behalten'), h('span.sp'), h('button.pill.go.gefahr', { type: 'button', onclick: () => { b.zu(); A.tu(s.name + ' gelöscht', (y) => { A.wegwerfen('seite', s.name, { s: F.map((k) => y.seiten[k]), t: T, d: D }); F.forEach((k) => delete y.seiten[k]); T.forEach((t) => delete y.todos[t.id]); D.forEach((t) => delete y.termine[t.id]); }, { male: false }); A.geh(A.u.seite === 'archiv' ? 'archiv' : 'home'); A.sag(s.name + ' liegt im Papierkorb', { knopf: 'Rückgängig', tu: A.zurueck }); } }, ic('trash-2'), 'In den Papierkorb')] });
};
const holZurueck = (k) => A.tu('Aus dem Papierkorb geholt', (z) => {
  const i = k.i;
  if (k.art === 'seite') { i.s.forEach((s) => { z.seiten[s.id] = s; if (s.eltern && !z.seiten[s.eltern] && !i.s.some((x) => x.id === s.eltern)) delete s.eltern; }); i.t.forEach((t) => { z.todos[t.id] = t; }); i.d.forEach((t) => { z.termine[t.id] = t; }); }
  else if (k.art === 'widget') { const s = z.seiten[i.seite] || z.seiten.home; if (!i.w.lade) Object.assign(i.w, A.freierPlatz(s, i.w.b, i.w.h)); s.w.push(i.w); }
  else if (k.art === 'wiki') { if (!z.seiten[i.s]) i.s = 'home'; z.x['wiki_' + i.id] = i; }
  else if (k.art === 'meeting') z.x['meeting_' + i.id] = i;
  else if (k.art === 'quelle') z.x['quelle_' + i.id] = i;
  else if (k.art === 'befund' || k.art === 'interview') { const l = z.x.faelle[k.art === 'befund' ? 'befunde' : 'interviews']; if (!l.some((y) => y.id === i.id)) l.push(i); }
  else if (k.art === 'kapitel') { const l = i.art === 'anhang' ? z.x.thesis.anh : z.x.thesis.kap; if (!l.some((y) => y.id === i.k.id)) l.splice(Math.min(i.nr, l.length), 0, i.k); if (i.x) z.x['kapitel_' + i.k.id] = i.x; }
  else if (k.art === 'tafel') z.x['tafel_' + (z.x['tafel_' + i.id] ? A.neu() : i.id)] = i.v;
  else { const O = { todo: 'todos', termin: 'termine', person: 'leute' }[k.art]; if (O) { if (i.p && !z.seiten[i.p]) i.p = O === 'leute' ? 'kont' : 'home'; z[O][i.id] = i; } }
  z.x.papier = z.x.papier.filter((x) => x.id !== k.id);
}, { sag: '„' + k.name + '“ ist wieder da' });

A.archivKopf = () => h('header.top', h('h1', 'Archiv', h('small', 'Was fertig ist, darf ruhen')), h('span.sp'), h('button.pill.find', { type: 'button', 'aria-label': 'Suchen oder eintippen', title: 'Suchen oder eintippen (Strg K)', onclick: () => A.zeileAuf() }, ic('search'), h('span', 'Suchen oder eintippen'), h('kbd', 'Strg K')), breit() ? '' : h('button.pill.ic', { type: 'button', 'aria-label': 'Menü', 'aria-haspopup': 'menu', onclick: (e) => A.appMenue(e.currentTarget) }, ic('ellipsis')));
// Zum Aufklappen. Der Inhalt entsteht erst, wenn jemand hineinschaut, und bleibt offen, solange die App offen ist.
const offenImArchiv = {};
const klapp = (key, icon, name, n, inhalt) => {
  const voll = () => { if (d.open && d.children.length < 2) d.append(...inhalt().flat().filter(Boolean)); }, d = h('details.papier', { ontoggle: () => { offenImArchiv[key] = d.open; voll(); } }, h('summary', icon ? ic(icon) : '', name, h('span', String(n)), ic('chevron-down')));
  d.open = !!offenImArchiv[key]; voll(); return d;
};
// Lange Listen fangen kurz an
const kurzL = (l, zeile, max) => l.slice(0, max).map(zeile).concat(l.length > max ? [h('button.lnk.kneu', { type: 'button', onclick: (e) => e.currentTarget.replaceWith(...l.slice(max).map(zeile)) }, 'Alle ' + l.length + ' zeigen')] : []);

A.archiv = () => {
  const S = Object.values(A.z.seiten), A1 = S.filter((s) => s.status === 'archiv' && !(s.eltern && (A.seite(s.eltern) || {}).status === 'archiv')).sort((a, b) => ((b.fertig || {}).am || '').localeCompare((a.fertig || {}).am || '') || (b.nr || 0) - (a.nr || 0)), P = S.filter((s) => s.status === 'pause'), V = Object.values(A.z.x.vorlagen), K = A.z.x.papier.filter((x) => A.diff(x.am) > -30);
  const alle = Object.values(A.z.todos), weg = alle.filter((t) => t.ablage && !t.ok).sort((a, b) => b.ablage.localeCompare(a.ablage)), fertig = alle.filter((t) => t.ok).sort((a, b) => b.ok.localeCompare(a.ok)), W = A.gedankenWeg();
  // Was in Notion erledigt wurde, nach Jahr und Monat
  const N = A.altNotion().slice().sort((a, b) => (b[1] || '').localeCompare(a[1] || '')), NJ = [...new Set(N.map((x) => (x[1] || '').slice(0, 4)))], monat = (x) => (x[1] || '').slice(0, 7);
  const zeileN = (x) => h('div.zr.p-' + A.farbe((A.seiteNach(x[2] || '') || {}).id), h('i.dot'), h('button.tdt', { type: 'button', onclick: () => A.altAuf(x) }, h('b', x[0]), h('small', A.dataliste([x[2], x[1] ? A.dat(x[1]) : '']))));
  const wann = (s) => { const d = (s.fertig || {}).am || ''; return s.eltern ? A.dataliste([A.pname(s.eltern), d.slice(0, 4)]) : d ? A.MO[+d.slice(5, 7) - 1] + ' ' + d.slice(0, 4) : ''; }, art = { seite: 'Seite', widget: 'Widget', todo: 'To-do', termin: 'Termin', person: 'Person', tafel: 'Whiteboard', wiki: 'Artikel', meeting: 'Meeting-Notiz', kapitel: 'Kapitel', quelle: 'Quelle', befund: 'Befund', interview: 'Interview' };
  return h('div.archiv', !A1.length ? h('div.leerseite', A.perle('home'), h('p', 'Noch nichts abgeschlossen. Wenn ein Projekt fertig ist, findest du „Abschließen“ im Menü der Seite.')) : h('section', h('div.brett', A1.map((s) => h('button.stueck.p-' + s.farbe + (A.frisch === s.id ? '.frisch' : ''), { type: 'button', title: (s.fertig || {}).bleibt || null, onclick: () => A.geh(s.id) }, A.perle(s.farbe), h('b', s.name), h('small', wann(s)))))),
    P.length ? h('section', h('h3', 'Pausiert'), P.map((s) => h('div.zr.p-' + s.farbe, h('i.dot'), h('button.tdt', { type: 'button', onclick: () => A.geh(s.id) }, h('b', s.name), h('small', s.pauseBis ? 'kommt am ' + A.datJ(s.pauseBis) + ' zurück' : 'bis du sie zurückholst')), h('button.mini', { type: 'button', onclick: () => A.weiter(s.id) }, 'Weitermachen')))) : '',
    weg.length ? klapp('weg', 'archive', 'Weggelegte To-dos', weg.length, () => kurzL(weg, (t) => h('div.zr.p-' + A.farbe(t.p), h('i.dot'), h('button.tdt', { type: 'button', onclick: () => A.todoFrage(t.id) }, h('b', t.t), h('small', A.dataliste([A.pname(t.p), A.wann(t.ablage)]))), h('button.mini', { type: 'button', onclick: () => A.tu('To-do zurückgeholt', () => { delete t.ablage; }, { sag: '„' + t.t + '“ ist wieder offen' }) }, ic('undo-2'), 'Zurückholen')), 60)) : '',
    W.length ? klapp('gedanken', 'sticky-note', 'Weggelegte Gedanken', W.length, () => kurzL(W, (e) => h('div.zr.p-' + A.farbe(e.p), h('i.dot'), h('span.tdt', h('b', e.t.trim().split('\n')[0]), h('small', A.dataliste([e.p && A.seite(e.p) ? A.pname(e.p) : '', A.wann(e.ablage)]))), h('button.mini', { type: 'button', onclick: () => A.gedankeZurueck(e.id) }, ic('undo-2'), 'Zurückholen')), 60)) : '',
    fertig.length ? klapp('fertig', 'check', 'Erledigte To-dos', fertig.length, () => kurzL(fertig, (t) => h('div.zr.p-' + A.farbe(t.p), h('i.dot'), h('button.tdt', { type: 'button', onclick: () => A.todoFrage(t.id) }, h('b', t.t), h('small', A.dataliste([A.pname(t.p), A.wann(t.ok)]))), h('button.mini', { type: 'button', onclick: () => A.hake(t.id) }, ic('undo-2'), 'Wieder offen')), 60)) : '',
    N.length ? klapp('notion', 'history', 'Erledigt in Notion', N.length, () => NJ.map((j) => { const l = N.filter((x) => (x[1] || '').startsWith(j) && (j || !x[1])); return klapp('notion' + j, '', j || 'Ohne Tag', l.length, () => [...new Set(l.map(monat))].map((m) => [m.length > 4 ? h('h4', A.MO[+m.slice(5) - 1]) : '', l.filter((x) => monat(x) === m).map(zeileN)]).flat()); })) : '',
    V.length ? h('section', h('h3', 'Deine Vorlagen'), V.map((v) => h('div.zr.p-' + v.farbe, ic(v.icon || 'puzzle'), h('span.tdt', h('b', v.name), h('small', v.info)), h('button.mini', { type: 'button', onclick: () => A.neueSeite({ vorlage: v.id }) }, 'Neue Seite daraus'), h('button.ik', { type: 'button', 'aria-label': 'Vorlage ' + v.name + ' löschen', title: 'Löschen', onclick: () => A.tu('Vorlage gelöscht', (z) => { delete z.x.vorlagen[v.id]; }, { sag: 'Vorlage gelöscht' }) }, ic('x'))))) : '',
    K.length ? klapp('papier', 'trash-2', 'Papierkorb', K.length + ', 30 Tage', () => K.map((k) => h('div.zr', h('span.tdt', h('b', k.name), h('small', A.dataliste([k.i && k.i.art === 'n' ? 'Notiz' : art[k.art], 'noch ' + A.tageT(30 + A.diff(k.am))]))), h('button.mini', { type: 'button', onclick: () => holZurueck(k) }, ic('undo-2'), 'Zurückholen')))) : '');
};
