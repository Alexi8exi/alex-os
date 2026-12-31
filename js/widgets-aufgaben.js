/* Alex OS: Widgets für Aufgaben und Zeit.
   Jedes Widget meldet sich mit A.def an: Name, Gruppe, Größe, Einstellungen (felder) und zeichne(w, c).
   w.o sind Einstellungen, w.d ist Inhalt, c.s ist die Seite, c.tu(was, f) ändert mit Rückgängig. */
'use strict';

A.GRUPPEN = [['aufgaben', 'Aufgaben', 'list-todo'], ['zeit', 'Zeit und Termine', 'calendar-days'], ['fokus', 'Fokus und Gewohnheiten', 'timer'], ['zahlen', 'Zahlen und Geld', 'calculator'], ['wissen', 'Notizen und Wissen', 'notebook-pen'], ['menschen', 'Menschen', 'users'], ['thesis', 'Thesis', 'pen-line'], ['spiel', 'Lernen und Spielen', 'dices'], ['bau', 'Seite und Eigenes', 'puzzle']];
A.def = (typ, d) => { A.widgets[typ] = Object.assign({ typ: typ, mb: 2, mh: 2, o: {}, felder: [] }, d); };
const zweig = (w) => w.o.quelle === 'alle' || w.o.quelle === 'heute' ? null : w.o.quelle && w.o.quelle !== 'seite' ? w.o.quelle : undefined;
const QUELLE = { k: 'quelle', l: 'Zeigt', t: 'wahl', w: () => [['seite', 'diese Seite'], ['alle', 'alle Projekte']].concat(A.seitenWahl()) };
const plus = (tu, text) => h('button.ik', { type: 'button', 'aria-label': text || 'Hinzufügen', title: text || 'Hinzufügen', onclick: tu }, ic('plus'));

/* ---------- Aufgaben ---------- */

A.alleTodos = (seite, sort) => {
  let nach = sort || 'projekt'; const kiste = h('div'), wahl = h('div.seg', { role: 'group', 'aria-label': 'Sortieren' });
  const mal = () => {
    const l = seite ? A.offeneTodos(seite) : A.offeneTodos();
    wahl.replaceChildren(...[['projekt', 'Projekt'], ['tag', 'Tag']].map((x) => h('button', { type: 'button', 'aria-pressed': String(nach === x[0]), onclick: () => { nach = x[0]; mal(); } }, x[1])));
    kiste.replaceChildren(l.length ? gruppiert(l, nach, { stern: true }) : h('p.leerw', 'Alles erledigt.'));
  };
  mal(); A.beiMale.add(mal);
  return A.blatt({ titel: seite ? 'To-dos: ' + A.pname(seite) : 'Alle offenen To-dos', kopf: (zu) => [h('h2', seite ? A.pname(seite) : 'Alle To-dos'), h('span.sp'), wahl, h('button.pill.ic', { type: 'button', 'aria-label': 'Schließen', onclick: zu }, ic('x'))], inhalt: [h('p.s.sternh', 'Ein Stern holt ein To-do auf Heute.'), kiste], beimZu: () => A.beiMale.delete(mal) });
};
function gruppiert(l, nach, o) {
  const G = new Map();
  l.forEach((t) => { const k = nach === 'projekt' ? t.p : !t.d ? 'ohne Tag' : A.diff(t.d) < 0 ? 'überfällig' : A.diff(t.d) < 2 ? A.wann(t.d) : A.dat(t.d); if (!G.has(k)) G.set(k, []); G.get(k).push(t); });
  let k = [...G.entries()];
  if (nach === 'projekt') k.sort((a, b) => { const n = (id) => (id === 'home' || !A.seite(id) ? 1e15 : A.seite(id).nr || 0); return n(a[0]) - n(b[0]); }); // die Inbox kommt zuletzt
  else k.sort((a, b) => (a[1][0].d || '9').localeCompare(b[1][0].d || '9'));
  return h('div.gruppen', k.map((g) => h('div', h('h4' + (nach === 'projekt' ? '.p-' + A.farbe(g[0]) : ''), nach === 'projekt' ? h('i.dot') : '', nach === 'projekt' ? A.pname(g[0]) : g[0], h('span', String(g[1].length))), g[1].map((t) => A.todoZeile(t, Object.assign({ projekt: nach !== 'projekt' }, o))))));
}

A.def('todos', {
  name: 'To-dos', g: 'aufgaben', icon: 'list-todo', info: 'Von dieser Seite, von heute oder von allem', b: 5, h: 5, mb: 3, mh: 3, o: { quelle: 'seite', gruppe: 'ohne', max: 0 }, familie: 'todos',
  felder: [{ k: 'quelle', l: 'Zeigt', t: 'wahl', w: () => [['seite', 'diese Seite'], ['heute', 'heute wichtig, alle Projekte'], ['alle', 'alles Offene']].concat(A.seitenWahl()) }, { k: 'gruppe', l: 'Gruppieren', t: 'seg', w: [['ohne', 'gar nicht'], ['projekt', 'Projekt'], ['tag', 'Tag']] }, { k: 'max', l: 'Höchstens', t: 'wahl', w: [[0, 'alle'], [3, '3, ganz ruhig'], [5, '5'], [8, '8']] }],
  zeichne(w, c) {
    const q = w.o.quelle || 'seite', p = q === 'seite' ? c.s.id : q === 'alle' || q === 'heute' ? null : q, max = +w.o.max || (c.hy ? 3 : 0);
    if (q === 'heute' && max) {
      const T = A.heuteDrei(max);
      return {
        r: A.mehrHeute(T),
        el: h('div.rolle.drei', T.offen.concat(T.fertig).map((t) => A.todoZeile(t, { projekt: true })), T.geschafft ? h('p.leerw', 'Alles für heute geschafft. Feierabend.') : !T.offen.length ? h('p.leerw', 'Noch nichts für heute. Gib einem To-do einen Stern oder schreib eines auf.') : '', A.todoNeu('home', { st: true }), A.abendZeile(T), A.entwurfHeim(), A.gedankenHeim())
      };
    }
    const l = q === 'heute' ? A.fuerHeute() : A.offeneTodos(p), F = p ? new Set(A.familie(p)) : null;
    const fertig = Object.values(A.z.todos).filter((t) => t.ok === A.heute() && !t.ablage && (F ? F.has(t.p) : true) && (q !== 'heute' || t.st || t.d));
    const zeig = max ? l.slice(0, max) : l, projekt = !p || F.size > 1;
    return {
      r: max && l.length > max ? h('button.lnk', { type: 'button', onclick: () => A.alleTodos(p) }, l.length - max + ' weitere', ic('chevron-right')) : l.length > 5 ? String(l.length) : fertig.length ? fertig.length + ' erledigt' : '',
      el: h('div.rolle', !zeig.length ? (fertig.length ? h('p.leerw', 'Alles erledigt. Schön.') : A.leer(q === 'heute' ? 'Nichts für heute. Gib einem To-do einen Stern.' : 'Noch nichts offen.')) : w.o.gruppe && w.o.gruppe !== 'ohne' ? gruppiert(zeig, w.o.gruppe) : zeig.map((t) => A.todoZeile(t, { projekt: projekt })), fertig.slice(0, max || 5).map((t) => A.todoZeile(t, { projekt: projekt, kurz: true })), A.todoNeu(p || 'home', q === 'heute' ? { st: true } : null))
    };
  }
});

// Neben „Heute“: Gezählt wird nur, was wirklich noch fällig ist. Sonst steht dort still der Weg zu allen.
A.mehrHeute = (T) => (T.weitere ? h('button.lnk', { type: 'button', 'data-fk': 'mehr', onclick: () => A.alleTodos(null, 'tag') }, T.weitere + ' weitere fällig', ic('chevron-right')) : A.offeneTodos().length > T.offen.length ? h('button.lnk', { type: 'button', 'data-fk': 'mehr', 'aria-label': 'Alle offenen To-dos', onclick: () => A.alleTodos() }, 'Alle', ic('chevron-right')) : '');

A.def('eines', {
  name: 'Das Eine', g: 'aufgaben', icon: 'target', info: 'Nur eine Aufgabe, groß. Der Rest ist weg.', b: 5, h: 3, mb: 3, o: { quelle: 'alle' }, felder: [QUELLE], familie: 'todos',
  zeichne(w, c) {
    const z = zweig(w), l = z === undefined ? A.offeneTodos(c.s.id) : A.offeneTodos(z || undefined), i = l.length ? (w.d.i || 0) % l.length : 0, t = l[i];
    if (!t) return h('div.mitte', A.leer('Nichts offen. Genieß es.'));
    return h('div.eines.p-' + A.farbe(t.p), h('small', h('i.dot'), A.pname(t.p), t.d ? ' · ' + (A.diff(t.d) < 2 ? A.wann(t.d) : A.dat(t.d)) : '', t.min ? ' · ' + A.dauer(t.min) : ''), h('b', t.t), h('div.reihe', h('button.pill.go', { type: 'button', onclick: () => A.hake(t.id) }, ic('check'), 'Fertig'), h('button.pill', { type: 'button', onclick: () => A.fokusStart(t.id) }, ic('play'), 'Fokus'), l.length > 1 && h('button.pill.ic', { type: 'button', 'aria-label': 'Ein anderes', title: 'Ein anderes', onclick: () => c.tu('Anderes To-do', () => { w.d.i = i + 1; }) }, ic('shuffle'))));
  }
});

A.def('passt', {
  name: 'Was passt gerade?', g: 'aufgaben', icon: 'zap', info: 'Ein Satz mit Zeit und Verfassung, dazu eine Aufgabe', b: 5, h: 2, mb: 4, ohneKopf: true, familie: 'todos', o: { quelle: 'alle' }, felder: [QUELLE],
  zeichne(w, c) {
    const Z = [5, 15, 30, 60, 90], V = [['wach', 'wach'], ['muede', 'müde'], ['unterwegs', 'unterwegs']];
    const zi = w.d.zi == null ? 1 : w.d.zi, vi = w.d.vi || 0, zeit = Z[zi], v = V[vi][0];
    const kopf = (t) => t.min >= 60 || /schreib|glieder|entwurf|quelle|konzept|lern|analys|plan/i.test(t.t), raus = (t) => /anruf|nachfass|melden|schreib.*mail|frag|vokabel|klären|bestell|anschreib/i.test(t.t);
    const z = zweig(w), alle = z === undefined ? A.offeneTodos(c.s.id) : A.offeneTodos(z || undefined);
    const l = alle.filter((t) => (t.min || 15) <= zeit && (v === 'wach' || (v === 'muede' ? !kopf(t) : raus(t) && t.min <= 30))).sort((a, b) => (v === 'wach' ? (b.min || 15) - (a.min || 15) : (a.min || 15) - (b.min || 15)));
    const t = l.length ? l[(w.d.n || 0) % l.length] : null, W = (k, lang, text) => h('button.luecke', { type: 'button', 'data-fk': k, onclick: () => c.tu('Lückentext', () => { w.d[k] = ((w.d[k] == null ? (k === 'zi' ? 1 : 0) : w.d[k]) + 1) % lang; w.d.n = 0; }) }, text);
    return h('div.passt', h('p', 'Ich habe ', W('zi', Z.length, zeit + ' Minuten'), ' und bin ', W('vi', V.length, V[vi][1])), t ? h('div.passt-t.p-' + A.farbe(t.p), h('i.dot'), h('button.tdt', { type: 'button', onclick: () => A.todoFrage(t.id) }, h('b', t.t), h('small', A.dataliste([A.pname(t.p), t.min ? A.dauer(t.min) : '']))), l.length > 1 && h('button.ik', { type: 'button', 'aria-label': 'Etwas anderes', onclick: () => c.tu('Anderer Vorschlag', () => { w.d.n = (w.d.n || 0) + 1; }) }, ic('shuffle')), h('button.play', { type: 'button', 'aria-label': 'Fokus: ' + t.t, onclick: () => A.fokusStart(t.id) }, ic('play'))) : h('p.s', 'Dafür ist nichts dabei. Mach eine Pause.'));
  }
});

A.def('kanban', {
  name: 'Kanban', g: 'aufgaben', icon: 'square-kanban', info: 'To-dos in Spalten, zum Ziehen', b: 8, h: 5, mb: 4, mh: 3, familie: 'todos', o: { spalten: ['Diese Woche', 'In Arbeit', 'Wartet'], quelle: 'seite' },
  felder: [{ k: 'spalten', l: 'Spalten', t: 'liste', neu: 'Spalte' }, QUELLE],
  // Karten merken sich die Nummer ihrer Spalte: Beim Umsortieren gehen sie mit, beim Entfernen eine Spalte zurück
  mitziehen(w, karte, s) { const z = zweig(w), p = z === undefined ? s.id : z; (p ? A.offeneTodos(p) : A.offeneTodos()).forEach((t) => { const alt = t.sp || 0, n = karte.indexOf(alt); t.sp = n < 0 ? Math.max(0, karte.indexOf(alt - 1)) : n; }); },
  zeichne(w, c) {
    const S = (w.o.spalten || []).filter(Boolean), z = zweig(w), p = z === undefined ? c.s.id : z, l = p ? A.offeneTodos(p) : A.offeneTodos();
    const sp = (t) => Math.min(S.length - 1, t.sp || 0), nach = (id, n) => A.tu('Karte verschoben', () => { A.z.todos[id].sp = n; });
    const el = h('div.kb', { style: { '--n': S.length } }, S.map((name, i) => {
      const k = l.filter((t) => sp(t) === i);
      return h('div.kbs', { 'data-sp': i }, h('h4', name, h('span', String(k.length))), h('div.kbl', k.map((t) => h('div.kc.p-' + A.farbe(t.p), { 'data-id': t.id },
        h('input', { type: 'checkbox', 'aria-label': t.t + ' erledigt', onchange: () => A.hake(t.id) }), h('button.tdt', { type: 'button', 'data-fk': 'k' + t.id, onclick: (e) => { if (el.zog) { el.zog = 0; e.preventDefault(); return; } A.todoFrage(t.id); } }, h('b', t.t), h('small', A.dataliste([t.p !== c.s.id ? A.pname(t.p) : '', t.min ? A.dauer(t.min) : '', t.d ? A.dat(t.d) : '', t.wer]), ' ', A.nZeichen(t.notiz, true))),
        h('button.ik', { type: 'button', 'aria-label': i < S.length - 1 ? 'Weiter nach ' + S[i + 1] : 'Zurück nach ' + S[0], title: i < S.length - 1 ? 'Weiter nach ' + S[i + 1] : 'Zurück nach ' + S[0], onclick: () => nach(t.id, i < S.length - 1 ? i + 1 : 0) }, ic(i < S.length - 1 ? 'chevron-right' : 'undo-2')))),
      A.neuZeile('Karte', (v) => A.tu('Karte angelegt', () => A.neuesTodo(Object.assign(A.lies(v, p || c.s.id), { sp: i }))), 'neu' + i)));
    }));
    el.addEventListener('pointerdown', (e) => {
      const k = e.target.closest('.kc'); if (!k || e.pointerType === 'touch' || e.target.closest('input,.ik')) return;
      const x0 = e.clientX, y0 = e.clientY, r = k.getBoundingClientRect(); let geist = null, ziel = null;
      const zieh = (f) => {
        if (!geist && Math.hypot(f.clientX - x0, f.clientY - y0) < 6) return;
        if (!geist) { geist = k.cloneNode(true); geist.classList.add('geist'); geist.style.width = r.width + 'px'; A.wurzel().append(geist); k.classList.add('weg'); el.zog = 1; }
        geist.style.transform = 'translate(' + (r.left + f.clientX - x0) + 'px,' + (r.top + f.clientY - y0) + 'px) rotate(1.5deg)';
        const u = document.elementsFromPoint(f.clientX, f.clientY).map((n) => n.closest && n.closest('.kbs')).find(Boolean);
        if (u !== ziel) { if (ziel) ziel.classList.remove('hier'); ziel = u && el.contains(u) ? u : null; if (ziel) ziel.classList.add('hier'); }
      };
      const los = () => { removeEventListener('pointermove', zieh); removeEventListener('pointerup', los); removeEventListener('pointercancel', los); if (geist) geist.remove(); k.classList.remove('weg'); if (ziel) { ziel.classList.remove('hier'); if (geist) nach(k.dataset.id, +ziel.dataset.sp); } setTimeout(() => { el.zog = 0; }, 0); };
      addEventListener('pointermove', zieh); addEventListener('pointerup', los); addEventListener('pointercancel', los);
    });
    return el;
  }
});

// Ein Punkt auf einer Checkliste oder einem Weg: t Titel, d bis wann, s kurz dazu, u Adresse, n längere Notiz, ok und am (erledigt am)
// „Flug buchen bis 15.1.“ bekommt sein Datum, eingerückte Zeilen darunter werden zur Notiz
const punktAus = (v) => { const [t, ...n] = v.split('\n'), o = A.lies(t), e = { id: A.neu(), t: o.d ? o.t : t }; if (o.d) e.d = o.d; if (n.length) e.n = n.join('\n'); return e; };
const AUFHOME = { k: 'home', l: 'Nächsten Schritt auf Home zeigen', t: 'schalter' };
A.hakeZeile = (e) => { e.ok = e.ok ? 0 : 1; if (e.ok) e.am = A.heute(); else delete e.am; };
const bisText = (e) => (e.d && !e.ok ? h('span' + (A.diff(e.d) < 0 ? '.rot' : ''), (A.diff(e.d) < 0 ? 'war bis ' : 'bis ') + A.dat(e.d)) : '');
const PUNKTFELDER = [{ k: 'd', l: 'Bis', t: 'datum' }, { k: 'u', l: 'Adresse oder Telefon', p: 'https://' }, { k: 's', l: 'Kurz dazu', breit: true }, { k: 'n', l: 'Notiz', t: 'lang', z: 5 }];
const punktFrage = (w, c, i, was) => {
  const l = w.d.l || [], e = i == null ? null : l[i];
  A.frage({ titel: e ? was : 'Neuer ' + was, werte: e || {}, felder: [{ k: 't', l: 'Was', breit: true }].concat(PUNKTFELDER), pflicht: 't',
    ok: (n) => c.tu(was, () => { n.u = A.adresse(n.u); const x = e || { id: A.neu() }; Object.assign(x, n); ['d', 'u', 's', 'n'].forEach((k) => { if (!x[k]) delete x[k]; }); w.d.l = l; if (!e) l.push(x); }),
    weg: e ? () => c.tu(was + ' entfernt', () => l.splice(i, 1)) : null,
    mehr: i ? (zu) => h('button.lnk', { type: 'button', onclick: () => { zu(); c.tu(was + ' verschoben', () => l.splice(i - 1, 0, l.splice(i, 1)[0])); } }, ic('arrow-up'), 'Früher') : null });
};
// Mehr als zwei erledigte Punkte falten sich zu einer Zeile, damit oben steht, was als Nächstes kommt
const fertigAuf = new Set();
A.fertigZeigen = (id) => { fertigAuf.add(id); A.maleW(id); };
const gefaltet = (w, l) => l.filter((e) => e.ok).length > 2 && !fertigAuf.has(w.id);
const faltZeile = (w, l) => { const n = l.filter((e) => e.ok).length; return n > 2 ? h('button.falt', { type: 'button', 'aria-expanded': String(fertigAuf.has(w.id)), 'data-fk': 'falt', onclick: () => { if (!fertigAuf.delete(w.id)) fertigAuf.add(w.id); A.maleW(w.id); } }, ic('check'), n + ' erledigt', ic(fertigAuf.has(w.id) ? 'chevron-down' : 'chevron-right')) : ''; };
const hakenliste = (w, c, zusatz) => {
  const l = w.d.l || [], falt = gefaltet(w, l) && l.some((e) => !e.ok);
  return h('div.rolle', falt || fertigAuf.has(w.id) ? faltZeile(w, l) : '', l.map((e, i) => (falt && e.ok ? '' : h('div.td.s1' + (e.ok ? '.ok' : ''), { 'data-zl': i }, h('input', { type: 'checkbox', checked: !!e.ok, 'aria-label': e.t, 'data-fk': 'h' + i, onchange: () => c.tu('Abgehakt', () => { A.hakeZeile(l[i]); w.d.am = A.heute(); }) }), h('button.tdt', { type: 'button', onclick: () => punktFrage(w, c, i, 'Eintrag') }, h('b', e.t), !e.ok && (e.d || e.s || e.n) ? h('small', bisText(e), e.d && (e.s || e.n) ? ' · ' : '', e.s || (e.n ? e.n.split('\n')[0] : '')) : ''), A.hinZu(e.u, e.t) || h('span')))), zusatz, A.neuZeile('Eintrag hinzufügen', (v) => c.tu('Eintrag angelegt', () => { w.d.l = l.concat([punktAus(v)]); }), '', (m) => c.tu(m.length + ' Einträge angelegt', () => { w.d.l = l.concat(m.map(punktAus)); })));
};
A.def('checkliste', {
  name: 'Checkliste', g: 'aufgaben', icon: 'list-checks', info: 'Zum Wiederverwenden: Packliste, Eventtag, Morgenroutine', b: 4, h: 4, mb: 3, o: { neu: 'nie' }, felder: [{ k: 'neu', l: 'Haken zurücksetzen', t: 'seg', w: [['nie', 'von Hand'], ['tag', 'täglich'], ['woche', 'montags']] }, AUFHOME], demo: () => ({ d: { l: [{ t: 'Pass', ok: 1 }, { t: 'Adapter', ok: 1 }, { t: 'Ladegerät' }] } }),
  zeichne(w, c) {
    const l = w.d.l || [], am = w.d.am;
    if (!c.vor && am && ((w.o.neu === 'tag' && am !== A.heute()) || (w.o.neu === 'woche' && A.montag(am) !== A.montag(A.heute())))) { l.forEach((e) => { e.ok = 0; }); w.d.am = ''; A.sichern(); }
    const n = l.filter((e) => e.ok).length;
    return { r: l.length ? h('span.reihe', n + ' von ' + l.length, n ? h('button.ik', { type: 'button', 'aria-label': 'Alle Haken weg', title: 'Von vorn', onclick: () => c.tu('Von vorn', () => l.forEach((e) => { e.ok = 0; })) }, ic('rotate-ccw')) : '') : '', el: hakenliste(w, c) };
  }
});

A.def('wartet', {
  name: 'Warten auf', g: 'aufgaben', icon: 'hourglass', info: 'Was andere dir schulden, mit Tagen seit der Frage', b: 4, h: 4, mb: 3, o: { nach: 5 }, felder: [{ k: 'nach', l: 'Nachfassen nach Tagen', t: 'zahl' }], demo: () => ({ d: { l: [{ t: 'Einladung', wer: 'Uni', seit: A.plus(A.heute(), -8) }, { t: 'Angebot für den Raum', wer: 'Person A', seit: A.plus(A.heute(), -2) }] } }),
  zeichne(w, c) {
    const l = w.d.l || [], F = [{ k: 't', l: 'Worauf', breit: true }, { k: 'wer', l: 'Von wem' }, { k: 'seit', l: 'Seit', t: 'datum' }];
    const los = (i) => A.frage({ titel: i == null ? 'Warten auf' : 'Eintrag', werte: i == null ? { seit: A.heute() } : l[i], felder: F, pflicht: 't', ok: (n) => c.tu('Warten auf', () => { w.d.l = l; if (i == null) l.push(n); else l[i] = n; }), weg: i == null ? null : () => c.tu('Eintrag entfernt', () => l.splice(i, 1)) });
    return { r: plus(() => los(), 'Eintrag'), el: h('div.rolle', !l.length ? A.leer('Du wartest auf niemanden.', 'Eintrag', () => los()) : l.map((e, i) => ({ e: e, i: i, n: -A.diff(e.seit) })).sort((a, b) => b.n - a.n).map((x) => h('div.zr', h('button.tdt', { type: 'button', onclick: () => los(x.i) }, h('b', x.e.t), h('small', A.dataliste([x.e.wer, 'seit ' + A.tageT(x.n)]))), x.n >= (+w.o.nach || 5) ? h('button.mini', { type: 'button', onclick: () => A.tu('Nachfassen angelegt', () => { A.neuesTodo({ t: 'Nachfassen: ' + x.e.t + (x.e.wer ? ' (' + x.e.wer + ')' : ''), p: c.s.id, st: true, min: 5 }); x.e.seit = A.heute(); }, { sag: 'To-do angelegt' }) }, 'Nachfassen') : '', h('button.ik', { type: 'button', 'aria-label': 'Ist da', title: 'Ist da', onclick: () => c.tu('Ist da', () => l.splice(x.i, 1)) }, ic('check'))))) };
  }
});

A.def('entscheidung', {
  name: 'Entscheidung', g: 'aufgaben', icon: 'scale', info: 'Eine offene Frage nach der anderen, mit Protokoll', b: 5, h: 4, mb: 3, mh: 3, demo: () => ({ d: { l: [{ f: 'Nachmittag oder ganzer Tag?', o: ['14 bis 21 Uhr', 'ganzer Tag'], i: 'Mehr Zeit für Gespräche' }, { f: 'Welche Venue?', o: ['A', 'B'] }] } }),
  zeichne(w, c) {
    const l = w.d.l || [], offen = l.filter((x) => x.a == null), x = offen.length ? offen[(w.d.n || 0) % offen.length] : null, F = [{ k: 'f', l: 'Frage', breit: true }, { k: 'o', l: 'Möglichkeiten', t: 'liste', neu: 'Möglichkeit' }, { k: 'i', l: 'Hinweis', t: 'lang', z: 2 }, { k: 'dann', l: 'Danach als To-do anlegen', p: 'optional', breit: true }];
    const frag = (e) => A.frage({ titel: e ? 'Frage' : 'Neue Frage', werte: e || { o: ['Ja', 'Nein'] }, felder: F, pflicht: 'f', ok: (n) => c.tu('Frage', () => { w.d.l = l; n.o = (n.o || []).filter(Boolean); if (e) Object.assign(e, n); else l.push(n); }), weg: e ? () => c.tu('Frage entfernt', () => l.splice(l.indexOf(e), 1)) : null });
    const log = () => A.blatt({ titel: 'Entschieden', klasse: 'klein', inhalt: h('div', l.filter((e) => e.a != null).map((e) => h('div.zr', h('div.tdt', h('b', e.a), h('small', e.f + (e.am ? ' · ' + A.dat(e.am) : ''))), h('button.ik', { type: 'button', 'aria-label': 'Wieder öffnen', title: 'Wieder öffnen', onclick: (ev) => { ev.target.closest('dialog').close(); c.tu('Frage wieder offen', () => { delete e.a; delete e.am; }); } }, ic('undo-2'))))) });
    const n = l.length - offen.length;
    return { r: h('span.reihe', n ? h('button.lnk', { type: 'button', onclick: log }, n + ' entschieden') : '', plus(() => frag(), 'Frage')), el: !x ? h('div.mitte', A.leer(l.length ? 'Alles entschieden.' : 'Keine offene Frage.', 'Neue Frage', () => frag())) : h('div.entsch', h('button.frage', { type: 'button', onclick: () => frag(x) }, x.f), h('div.opts', (x.o || []).map((o) => h('button.pill', { type: 'button', onclick: () => c.tu('Entschieden', () => { x.a = o; x.am = A.heute(); if (x.dann) A.neuesTodo({ t: x.dann, p: c.s.id }); }) }, o))), h('p.s', x.i || ''), offen.length > 1 && h('button.lnk.unten', { type: 'button', onclick: () => c.tu('Nächste Frage', () => { w.d.n = (w.d.n || 0) + 1; }) }, 'Später, nächste Frage', ic('chevron-right'))) };
  }
});

A.def('meilen', {
  name: 'Meilensteine', g: 'aufgaben', icon: 'milestone', info: 'Der Weg als Linie, der nächste Punkt leuchtet', b: 12, h: 2, mb: 4, demo: () => ({ d: { l: [{ t: 'Start', d: A.plus(A.heute(), -20), ok: 1 }, { t: 'Entwurf', d: A.plus(A.heute(), 13) }, { t: 'Abgabe', d: A.plus(A.heute(), 60) }] } }),
  zeichne(w, c) {
    const l = (w.d.l || []).slice().sort((a, b) => (a.d || '9').localeCompare(b.d || '9')), nae = l.find((e) => !e.ok && (!e.d || A.diff(e.d) >= 0)) || l.find((e) => !e.ok);
    const los = (e) => A.frage({ titel: e ? 'Meilenstein' : 'Neuer Meilenstein', werte: e || {}, felder: [{ k: 't', l: 'Was', breit: true }, { k: 'd', l: 'Bis', t: 'datum' }, { k: 'ok', l: 'Geschafft', t: 'schalter' }], pflicht: 't', ok: (n) => c.tu('Meilenstein', () => { w.d.l = w.d.l || []; if (e) Object.assign(e, n); else w.d.l.push(n); }), weg: e ? () => c.tu('Meilenstein entfernt', () => w.d.l.splice(w.d.l.indexOf(e), 1)) : null });
    return { r: h('span.reihe', nae && nae.d ? nae.t + ' ' + A.wann(nae.d) : '', plus(() => los(), 'Meilenstein')), el: l.length ? h('div.meilen', { style: { '--n': l.length } }, l.map((e) => h('button.ms' + (e.ok ? '.ok' : '') + (e === nae ? '.nun' : ''), { type: 'button', onclick: () => los(e) }, h('i'), h('b', e.t), h('small', e.d ? A.dat(e.d) : 'offen')))) : A.leer('Noch keine Meilensteine.', 'Anlegen', () => los()) };
  }
});

A.def('schritte', {
  name: 'Der Weg', g: 'aufgaben', icon: 'route', info: 'Schritte in Reihenfolge, nur der nächste ist offen', b: 4, h: 6, mb: 3, mh: 3, felder: [AUFHOME], demo: () => ({ d: { l: [{ t: 'Zulassung', ok: 1 }, { t: 'Visum', s: 'braucht die Einladung' }, { t: 'Flug' }] } }),
  zeichne(w, c) {
    const l = w.d.l || [], i0 = l.findIndex((e) => !e.ok), n = l.filter((e) => e.ok).length, los = (i) => punktFrage(w, c, i, 'Schritt'), falt = i0 >= 0 && gefaltet(w, l);
    // Nur beim nächsten Schritt steht die Notiz gleich mit da, bei den anderen hinter dem Klick
    return { r: h('span.reihe', n + ' von ' + l.length, plus(() => los(), 'Schritt')), el: h('ol.weg.rolle', falt || fertigAuf.has(w.id) ? h('li.falter', faltZeile(w, l)) : '', l.map((e, i) => (falt && e.ok ? '' : h('li' + (e.ok ? '.ok' : i === i0 ? '.nun' : ''), { 'data-zl': i }, h('button.punkt', { type: 'button', 'aria-label': (e.ok ? 'Wieder öffnen: ' : 'Erledigt: ') + e.t, 'data-fk': 'w' + i, onclick: () => c.tu('Schritt', () => A.hakeZeile(e)) }, e.ok ? ic('check') : String(i + 1)), h('button.tdt', { type: 'button', onclick: () => los(i) }, h('b', e.t), (e.d && !e.ok) || e.s ? h('small', bisText(e), e.d && !e.ok && e.s ? ' · ' : '', e.s || '') : '', i === i0 && e.n ? h('small.wegn', e.n) : ''), A.hinZu(e.u, e.t) || '')))) };
  }
});

/* ---------- Zeit und Termine ---------- */

A.def('countdown', {
  name: 'Countdown', g: 'zeit', icon: 'hourglass', info: 'Tage bis zu einem Datum, als Zahl, Ring oder Perle', b: 3, h: 3, fest: (w) => (w.o.form === 'zahl' ? 170 : 280), o: { datum: '', form: 'zahl', einheit: 'tage' },
  felder: [{ k: 'datum', l: 'Datum', t: 'datum' }, { k: 'form', l: 'Form', t: 'seg', w: [['zahl', 'Zahl'], ['ring', 'Ring'], ['perle', 'Perle']] }, { k: 'einheit', l: 'Zählt', t: 'seg', w: [['tage', 'Tage'], ['wochen', 'Wochen'], ['werktage', 'Werktage']] }, { k: 'start', l: 'Ring beginnt am', t: 'datum', wenn: (o) => o.form === 'ring' }], demo: () => ({ o: { titel: 'Abflug', datum: A.plus(A.heute(), 55), form: 'perle' } }),
  zeichne(w) {
    if (!w.o.datum) return h('div.mitte', A.leer('Datum fehlt noch.', 'Eintragen', () => A.oeffneEinst(w.id)));
    const n = A.diff(w.o.datum); let z = Math.abs(n), e = 'Tage';
    if (w.o.einheit === 'wochen') { z = Math.floor(z / 7); e = z === 1 ? 'Woche' : 'Wochen'; } else if (w.o.einheit === 'werktage') { z = 0; for (let i = 1; i <= Math.abs(n); i += 1) { const t = A.tag(A.plus(A.heute(), n < 0 ? -i : i)).getDay(); if (t && t < 6) z += 1; } e = z === 1 ? 'Werktag' : 'Werktage'; } else if (z === 1) e = 'Tag';
    const zahl = [h('b.big', n === 0 ? 'Heute' : String(z)), n === 0 ? '' : h('span', e + (n < 0 ? ' her' : ''))], unter = h('small', A.datJ(w.o.datum));
    if (w.o.form === 'ring') { const g = A.diff(w.o.datum, w.o.start || A.plus(A.heute(), -30)) || 1; return h('div.mitte', A.ring(1 - n / g, 7, zahl), unter); }
    if (w.o.form === 'perle') return h('div.mitte', h('div.auf-perle', A.perle(A.fw(w)), h('div', zahl)), unter);
    return h('div.cd', h('div', zahl), unter);
  }
});

// Alles, was an einem Tag liegt
A.amTag = (iso, p) => {
  const F = p ? new Set(A.familie(p)) : null, ok = (x) => (F ? F.has(x.p) : A.lebt(x.p) && !A.abgegeben(x));
  return A.alleTermine().filter((t) => t.d <= iso && (t.de || t.d) >= iso && (!A.zeitraum(t) || t.d === iso || t.de === iso) && ok(t)).map((t) => ({ art: 'termin', o: t })).concat(Object.values(A.z.todos).filter((t) => t.d === iso && !t.ok && ok(t)).map((t) => ({ art: 'todo', o: t }))).sort((a, b) => (a.o.z || '99').localeCompare(b.o.z || '99'));
};
const tagZeile = (x) => A.zeile({ class: 'p-' + A.farbe(x.o.p), onclick: () => (x.art === 'termin' ? A.terminFrage(x.o.id) : A.todoFrage(x.o.id)) }, h('i.dot' + (x.art === 'todo' ? '.hohl' : '')), h('b', x.o.t), h('small', x.o.z ? x.o.z.replace(/^0/, '') : x.art === 'todo' ? 'To-do' : 'ganztägig'));
A.tagBlatt = (iso, p) => { const l = A.amTag(iso, p); const b = A.blatt({ titel: A.WTL[A.tag(iso).getDay()] + ', ' + A.datJ(iso), klasse: 'klein', inhalt: h('div', l.length ? l.map(tagZeile) : h('p.s', 'Nichts eingetragen.')), fuss: [h('button.pill', { type: 'button', onclick: () => { b.zu(); A.todoFrage(null, { d: iso, p: p || 'home' }); } }, ic('plus'), 'To-do'), h('button.pill', { type: 'button', onclick: () => { b.zu(); A.terminFrage(null, { d: iso, p: p || 'home' }); } }, ic('plus'), 'Termin')] }); };
// Sieben Tage nebeneinander, ein Klick zeigt den Tag
const tagLeiste = (start, p) => {
  const tage = [0, 1, 2, 3, 4, 5, 6].map((i) => { const iso = A.plus(start, i), l = A.amTag(iso, p); return { iso: iso, l: l, n: Math.min(1, l.reduce((a, x) => a + (x.art === 'termin' ? 0.3 : 0.2), 0)) }; });
  return { tage: tage, el: h('div.wk', tage.map((t) => { const d = A.tag(t.iso); return h('button.day' + (t.iso === A.heute() ? '.on' : ''), { type: 'button', title: t.l.map((x) => x.o.t).join(', '), 'aria-label': A.WTL[d.getDay()] + ' ' + d.getDate() + '., ' + t.l.length + ' Einträge', onclick: () => A.tagBlatt(t.iso, p) }, h('b', String(d.getDate())), h('span', A.WT[d.getDay()]), h('i', h('u', { style: { width: Math.round(t.n * 100) + '%' } }))); })) };
};
A.def('woche', {
  name: 'Woche', g: 'zeit', icon: 'calendar-range', info: 'Sieben Tage mit Auslastung, ein Klick zeigt den Tag', b: 12, h: 2, mb: 5, mh: 1, o: { quelle: 'alle', ab: 'montag' }, felder: [QUELLE, { k: 'ab', l: 'Beginnt', t: 'seg', w: [['montag', 'am Montag'], ['heute', 'heute']] }],
  zeichne(w, c) {
    const z = zweig(w), p = z === undefined ? c.s.id : z, v = w.d.v || 0, start = A.plus(w.o.ab === 'montag' ? A.montag(A.heute()) : A.heute(), v * 7);
    const L = tagLeiste(start, p), blatt = (n) => h('button.ik', { type: 'button', 'aria-label': n < 0 ? 'Woche davor' : 'Woche danach', 'data-fk': 'b' + n, onclick: () => c.tu('Woche', () => { w.d.v = v + n; }) }, ic(n < 0 ? 'chevron-left' : 'chevron-right'));
    const voll = L.tage.filter((t) => t.l.length);
    return { flach: w.h < 2 && !c.vor, r: h('span.reihe', v ? h('button.lnk', { type: 'button', onclick: () => c.tu('Woche', () => { w.d.v = 0; }) }, 'heute') : 'KW ' + A.kw(start), blatt(-1), blatt(1)), el: h('div.woche', L.el, w.h >= 4 || c.vor ? h('div.rolle.wl', voll.length ? voll.map((t) => h('div.wt', h('h4', A.dat(t.iso)), t.l.map(tagZeile))) : h('p.s', 'Eine leere Woche.')) : '') };
  }
});

// Ein Termin als Zeile. Gilt die Uhrzeit anderswo, steht die Zeit dort klein dabei.
const terminZeile = (t, seite, ohneTag) => { const sub = A.dataliste([t.p !== seite ? A.pname(t.p) : '', t.uhrDort, t.ort, A.vertritt(t)]), nz = A.nZeichen(t.notiz, true); return A.zeile({ class: 'evr p-' + A.farbe(t.p), 'data-fk': 'e' + t.id, onclick: () => A.terminFrage(t.id) }, h('time', ohneTag ? h('b', t.z ? t.z.replace(/^0/, '') : 'ganztägig') : [h('b', A.dat(t.d)), t.z ? t.z.replace(/^0/, '') : t.de ? 'bis ' + A.dat(t.de, true) : '']), h('span', h('b', t.t), sub || nz ? h('small' + (sub && nz ? '.mz' : ''), nz ? h('span', sub) : sub, sub && nz ? h('i', '·') : '', nz) : ''), h('small', ohneTag ? (t.bis ? 'bis ' + t.bis.replace(/^0/, '') : '') : t.de && t.d < A.heute() ? 'läuft' : A.wann(t.d))); };
A.termineBlatt = (p) => {
  const kiste = h('div'), mal = () => { const l = A.termine(p || undefined); kiste.replaceChildren(...(l.length ? l.map((t) => terminZeile(t, p)) : [h('p.leerw', 'Nichts im Kalender.')])); };
  mal(); A.beiMale.add(mal); A.blatt({ titel: 'Termine' + (p ? ': ' + A.pname(p) : ''), inhalt: kiste, beimZu: () => A.beiMale.delete(mal) });
};
A.def('termine', {
  name: 'Termine', g: 'zeit', icon: 'calendar-days', info: 'Die nächsten Termine, Vergangenes verschwindet', b: 5, h: 5, mb: 3, o: { quelle: 'seite', zeit: 'alle', max: 0 }, felder: [QUELLE, { k: 'zeit', l: 'Zeitraum', t: 'seg', w: [['alle', 'alle kommenden'], ['heute', 'nur heute']] }, { k: 'max', l: 'Höchstens', t: 'wahl', w: [[0, 'alle'], [3, '3'], [5, '5'], [8, '8']], wenn: (o) => o.zeit !== 'heute' }],
  zeichne(w, c) {
    const z = zweig(w), p = z === undefined ? c.s.id : z, l = A.termine(p || undefined), max = +w.o.max || (c.hy ? 3 : 0), k = max ? l.slice(0, max) : l;
    if (w.o.zeit === 'heute') { // oben die Woche, darunter nur, was heute noch kommt
      const h0 = A.heute(), da = l.filter((t) => t.d <= h0 && (!A.zeitraum(t) || t.d === h0 || t.de === h0)), dann = l.find((t) => t.d > h0);
      return { r: plus(() => A.terminFrage(null, { p: p || 'home' }), 'Termin'), el: h('div.rolle.tagheute', h('div.woche.leiste', tagLeiste(A.montag(h0), p).el), da.length ? da.map((t) => terminZeile(t, c.s.id, true)) : h('p.leerw', 'Heute steht nichts mehr im Kalender.'), dann && da.length < 2 ? h('div.dann', terminZeile(dann, c.s.id)) : '') };
    }
    return { r: h('span.reihe', l.length > k.length ? h('button.lnk', { type: 'button', 'data-fk': 'tmehr', onclick: () => A.termineBlatt(p) }, l.length - k.length + ' weitere', ic('chevron-right')) : '', plus(() => A.terminFrage(null, { p: p || 'home' }), 'Termin')), el: h('div.rolle', !k.length ? A.leer('Nichts im Kalender.', 'Termin', () => A.terminFrage(null, { p: p || 'home' })) : k.map((t) => terminZeile(t, c.s.id))) };
  }
});

A.def('monat', {
  name: 'Monat', g: 'zeit', icon: 'calendar', info: 'Kleiner Monatskalender mit Punkten je Projekt', b: 4, h: 4, mb: 3, mh: 4, o: { quelle: 'alle' }, felder: [QUELLE],
  zeichne(w, c) {
    const z = zweig(w), p = z === undefined ? c.s.id : z, v = w.d.v || 0, h0 = new Date(), m = new Date(h0.getFullYear(), h0.getMonth() + v, 1, 12), erst = A.montag(A.iso(m)), n = Math.ceil((new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate() + ((m.getDay() + 6) % 7)) / 7) * 7;
    const blatt = (k) => h('button.ik', { type: 'button', 'aria-label': k < 0 ? 'Monat davor' : 'Monat danach', 'data-fk': 'b' + k, onclick: () => c.tu('Monat', () => { w.d.v = v + k; }) }, ic(k < 0 ? 'chevron-left' : 'chevron-right'));
    return { t: A.MO[m.getMonth()] + (m.getFullYear() !== h0.getFullYear() ? ' ' + m.getFullYear() : ''), r: h('span.reihe', blatt(-1), blatt(1)), el: h('div.monat', { style: { '--z': n / 7 } }, ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((x) => h('span.x', x)), Array.from({ length: n }, (_, i) => { const iso = A.plus(erst, i), d = A.tag(iso), l = A.amTag(iso, p); return h('button' + (d.getMonth() !== m.getMonth() ? '.aus' : '') + (iso === A.heute() ? '.on' : ''), { type: 'button', title: l.map((x) => x.o.t).join(', '), 'aria-label': A.datJ(iso) + (l.length ? ', ' + l.length + ' Einträge' : ''), onclick: () => A.tagBlatt(iso, p) }, String(d.getDate()), h('span', [...new Set(l.map((x) => A.farbe(x.o.p)))].slice(0, 3).map((f) => h('i.dot.p-' + f)))); })) };
  }
});

A.def('zeitstrahl', {
  name: 'Zeitstrahl', g: 'zeit', icon: 'spline', info: 'Monate auf einen Blick, eine Zeile je Projekt', b: 8, h: 3, mb: 5, mh: 2, o: { quelle: 'seite', monate: 6 }, felder: [QUELLE, { k: 'monate', l: 'Monate', t: 'seg', w: [[3, '3'], [6, '6'], [12, '12']] }],
  zeichne(w, c) {
    const z = zweig(w), p = z === undefined ? c.s.id : z, heute = A.heute(), n = (+w.o.monate || 6) * 30.4, l = A.termine(p || undefined).filter((t) => A.diff(t.d) <= n), x = (iso) => Math.max(0, Math.min(100, (A.diff(iso) / n) * 100));
    const reihen = [...new Set(l.map((t) => t.p))].sort((a, b) => (A.seite(a) || { nr: 0 }).nr - (A.seite(b) || { nr: 0 }).nr), mon = [];
    for (let i = 1; i <= (+w.o.monate || 6); i += 1) { const d = A.tag(heute); mon.push(new Date(d.getFullYear(), d.getMonth() + i, 1, 12)); }
    if (!l.length) return A.leer('In diesem Zeitraum steht nichts an.');
    // Die Zeit unterwegs liegt als Band hinter den Punkten
    const Z = A.fort(), weg = Z && Z.bis >= heute && A.diff(Z.von) < n ? [x(Z.von), x(Z.bis)] : null, vt = weg && c.s.id !== 'home' ? A.vertretungStand(c.s.id) : null;
    const el = h('div.strahl', h('div.sm', mon.map((d) => h('span', { style: { left: x(A.iso(d)) + '%' } }, A.MO[d.getMonth()].slice(0, 3)))), reihen.map((r) => h('div.sr.p-' + A.farbe(r), h('small', A.pname(r)), h('div', weg ? h('i.sw', { style: { left: weg[0] + '%', width: weg[1] - weg[0] + '%' }, title: Z.ort ? 'in ' + Z.ort : 'weg' }) : '', l.filter((t) => t.p === r).map((t) => h('button', { type: 'button', style: { left: x(t.d) + '%', '--g': 0.55 + Math.min(1.3, t.g || 0.5) * 0.55 }, title: A.dat(t.d) + ' ' + t.t, 'aria-label': A.dat(t.d) + ' ' + t.t, onclick: () => A.terminFrage(t.id) })))))); // Punkte wachsen mit dem Gewicht
    return { r: vt && (vt.offen || vt.P.length) ? h('button.lnk', { type: 'button', 'data-fk': 'zvt', onclick: () => A.vertretungAuf(c.s.id) }, vt.offen ? vt.offen + ' ohne Vertretung' : 'Vertretung', ic('chevron-right')) : '', el: el };
  }
});

A.def('wochenlast', {
  name: 'Wochen-Perlen', g: 'zeit', icon: 'chart-column', info: 'So voll werden die nächsten zehn Wochen', b: 4, h: 3, mb: 3, fest: 150, o: { quelle: 'seite' }, felder: [QUELLE],
  zeichne(w, c) {
    const z = zweig(w), p = z === undefined ? c.s.id : z, mo = A.montag(A.heute()), l = Array.from({ length: 10 }, (_, i) => { const a = A.plus(mo, i * 7), b = A.plus(a, 6), t = A.termine(p || undefined, a).filter((x) => x.d <= b); return { a: a, t: t, g: t.reduce((s, x) => s + (x.g || 0.5), 0) }; }), m = Math.max(1, ...l.map((x) => x.g));
    return h('div.wlast', l.map((x) => h('button', { type: 'button', title: x.t.map((t) => t.t).join(', ') || 'nichts Festes', 'aria-label': 'Woche ab ' + A.dat(x.a) + ': ' + x.t.length + ' Termine', onclick: () => A.blatt({ titel: 'Woche ab ' + A.datJ(x.a), klasse: 'klein', inhalt: x.t.length ? h('div', x.t.map((t) => tagZeile({ art: 'termin', o: t }))) : h('p.s', 'Nichts Festes. Gut für einen Schub.') }) }, h('span', x.g ? A.perle(A.farbe(c.s.id), { '--d': (0.28 + 0.72 * Math.sqrt(x.g / m)).toFixed(2) }) : h('i')), h('small', String(A.kw(x.a))))));
  }
});

A.STAEDTE = [['Europe/Berlin', 'Berlin'], ['Asia/Shanghai', 'Shanghai'], ['Europe/London', 'London'], ['America/New_York', 'New York'], ['America/Los_Angeles', 'San Francisco'], ['Asia/Tokyo', 'Tokio'], ['Asia/Singapore', 'Singapur'], ['Asia/Dubai', 'Dubai'], ['Europe/Stockholm', 'Stockholm']];
const inZone = (zone, t) => { const p = new Intl.DateTimeFormat('de-DE', { timeZone: zone, hour: '2-digit', minute: '2-digit', weekday: 'short', hourCycle: 'h23' }).formatToParts(t).reduce((a, x) => { a[x.type] = x.value; return a; }, {}); return { m: p.hour * 60 + +p.minute, w: p.weekday.slice(0, 2) }; };
A.ortszeit = (zone) => { const t = new Date(), o = inZone(zone, t); return { m: o.m, zeit: A.uhr(o.m), tag: new Intl.DateTimeFormat('de-DE', { timeZone: zone, weekday: 'long' }).format(t) }; };
A.def('uhren', {
  name: 'Zwei Uhren', g: 'zeit', icon: 'clock', info: 'Zwei Orte, ein Regler und ob ein Anruf passt', b: 4, h: 3, mb: 3, o: { a: 'Europe/Berlin', b: 'Asia/Shanghai' }, felder: [{ k: 'a', l: 'Hier', t: 'wahl', w: A.STAEDTE }, { k: 'b', l: 'Dort', t: 'wahl', w: A.STAEDTE }],
  zeichne(w) {
    const S = (z) => (A.STAEDTE.find((x) => x[0] === z) || [z, z])[1]; let v = 0;
    const a = h('b.big'), b = h('b.big'), na = h('span'), nb = h('span'), rat = h('p.s');
    const el = h('div.uhren', h('div', na, a), h('div', nb, b), h('input', { type: 'range', min: -12, max: 12, step: 0.5, value: 0, 'aria-label': 'Zeit verschieben', oninput: (e) => { v = +e.target.value; mal(); } }), rat);
    const mal = () => {
      const t = new Date(Date.now() + v * 36e5), x = inZone(w.o.a, t), y = inZone(w.o.b, t);
      a.textContent = A.uhr(x.m); b.textContent = A.uhr(y.m); na.textContent = S(w.o.a) + (x.w !== y.w ? ', ' + x.w : ''); nb.textContent = S(w.o.b) + (x.w !== y.w ? ', ' + y.w : '');
      const wach = (m) => m >= 480 && m < 1320; rat.textContent = (v ? (v > 0 ? 'In ' : 'Vor ') + A.nz(Math.abs(v), 1) + ' Std.: ' : '') + (wach(x.m) && wach(y.m) ? 'Gute Zeit zum Anrufen.' : !wach(y.m) ? S(w.o.b) + ' schläft.' : 'Hier ist Nacht.');
    };
    mal(); A.jede(el, 15000, mal); return el;
  }
});

A.def('zeitraum', {
  name: 'Zeitraum', g: 'zeit', icon: 'gauge', info: 'Wie viel vom Semester schon um ist, eine Perle je Woche', b: 5, h: 3, mb: 3, o: { von: '2027-02-15', bis: '2027-06-26' }, felder: [{ k: 'von', l: 'Von', t: 'datum' }, { k: 'bis', l: 'Bis', t: 'datum' }], demo: () => ({ o: { titel: 'Semester', von: A.plus(A.heute(), -80), bis: A.plus(A.heute(), 55) } }),
  zeichne(w) {
    const g = A.diff(w.o.bis, w.o.von), n = -A.diff(w.o.von); if (!g || g < 1) return A.leer('Anfang und Ende fehlen noch.', 'Eintragen', () => A.oeffneEinst(w.id));
    const wo = Math.ceil((g + 1) / 7), da = n < 0 ? 0 : Math.min(wo, Math.floor(n / 7) + 1), viele = wo > 60;
    return { r: n < 0 ? 'beginnt ' + A.wann(w.o.von) : n > g ? 'geschafft' : Math.round((n / g) * 100) + ' %', el: h('div.zraum', viele ? h('div.balken', h('u', { style: { width: Math.max(0, Math.min(100, (n / g) * 100)) + '%' } })) : h('div.zperlen', Array.from({ length: wo }, (_, i) => (i < da ? A.perle(A.fw(w)) : h('i')))), h('p.s', n < 0 ? A.dat(w.o.von) + ' bis ' + A.dat(w.o.bis) + ', ' + wo + ' Wochen' : n > g ? 'Seit ' + A.dat(w.o.bis) + ' vorbei' : 'Tag ' + (n + 1) + ' von ' + (g + 1) + ', Woche ' + da + ' von ' + wo)) };
  }
});

A.def('fristen', {
  name: 'Fristen-Rechner', g: 'zeit', icon: 'signpost', info: 'Ein Datum ändern, alle Fristen rechnen sich neu', b: 6, h: 4, mb: 3, mh: 3, o: { datum: '', datum2: '' }, felder: [{ k: 'datum', l: 'Datum', t: 'datum' }, { k: 'datum2', l: 'Zweiter Vorschlag', t: 'datum', i: 'Dann lassen sich beide vergleichen.' }], demo: () => ({ o: { datum: A.plus(A.heute(), 80) }, d: { l: [{ t: 'Venue', n: 64 }, { t: 'Speaker', n: 36 }, { t: 'Druck', n: 15 }] } }),
  zeichne(w, c) {
    const l = w.d.l || [], d = w.d.zwei && w.o.datum2 ? w.o.datum2 : w.o.datum;
    const los = (i) => A.frage({ titel: i == null ? 'Neue Frist' : 'Frist', werte: i == null ? { n: 14 } : l[i], felder: [{ k: 't', l: 'Was', breit: true }, { k: 'n', l: 'Tage vorher', t: 'zahl' }, { k: 'ok', l: 'Erledigt', t: 'schalter' }], pflicht: 't', ok: (x) => c.tu('Frist', () => { w.d.l = l; if (i == null) l.push(x); else l[i] = x; }), weg: i == null ? null : () => c.tu('Frist entfernt', () => l.splice(i, 1)) });
    const alsTodo = () => A.tu('Fristen als To-dos', () => l.filter((e) => !e.ok).forEach((e) => A.neuesTodo({ t: e.t + ' klären', p: c.s.id, d: A.plus(d, -e.n) })), { sag: 'Fristen stehen als To-dos bereit' });
    if (!d) return h('div.mitte', A.leer('Datum fehlt noch.', 'Eintragen', () => A.oeffneEinst(w.id)));
    return { r: h('span.reihe', w.o.datum2 ? h('span.seg.kleinseg', [w.o.datum, w.o.datum2].map((x, i) => h('button', { type: 'button', 'aria-pressed': String(!!w.d.zwei === !!i), onclick: () => c.tu('Datum gewechselt', () => { w.d.zwei = i; }) }, A.dat(x)))) : A.dat(d), h('button.ik', { type: 'button', 'aria-label': 'Als To-dos anlegen', title: 'Als To-dos anlegen', onclick: alsTodo }, ic('list-todo')), plus(() => los(), 'Frist')), el: h('div.rolle.frl', l.map((e, i) => ({ e: e, i: i, d: A.plus(d, -(+e.n || 0)) })).sort((a, b) => a.d.localeCompare(b.d)).map((x) => { const n = A.diff(x.d); return A.zeile({ class: (x.e.ok ? 'ok ' : '') + 'fr', onclick: () => los(x.i) }, h('b', x.e.t), h('time', A.dat(x.d)), h('small' + (!x.e.ok && n < 0 ? '.rot' : ''), x.e.ok ? 'erledigt' : n < 0 ? A.tageT(-n) + ' drüber' : A.wann(x.d))); })) };
  }
});

A.def('tagesring', {
  name: 'Tagesring', g: 'zeit', icon: 'sun-moon', info: 'Der Tag als Ring mit deinen Blöcken und der Sonne', b: 4, h: 4, mb: 3, mh: 3, fest: 280,
  zeichne() {
    const P = A.plan(), u = 2 * Math.PI * 44, uhr = h('b.big'), wort = h('span'), zeiger = A.svg('g', { class: 'zeiger' }, A.svg('circle', { cx: 50, cy: 6, r: 2.4 }));
    const bogen = (a, b, k, d) => A.svg('circle', { cx: 50, cy: 50, r: 44, class: k, 'stroke-width': d, 'stroke-dasharray': ((b - a) / 1440 * u).toFixed(2) + ' ' + u.toFixed(2), transform: 'rotate(' + (a / 4 + 90) + ' 50 50)' });
    const el = h('div.mitte', h('div.tring', A.perle('home', { inset: '19%' }), A.svg('svg', { viewBox: '0 0 100 100', 'aria-hidden': 'true' }, bogen(0, 1440, 'ra', 0.7), P.l.map((b) => bogen(b.von, b.bis, 'rb p-' + A.farbe(b.p), 3.4)), zeiger), h('div', uhr, wort)));
    const mal = () => { const d = new Date(), m = d.getHours() * 60 + d.getMinutes(); uhr.textContent = A.uhr(m); zeiger.setAttribute('transform', 'rotate(' + (m / 4 + 180) + ' 50 50)'); const n = P.l.find((b) => b.von > m); wort.textContent = n ? A.uhr(n.von) + ' ' + n.t : ''; };
    mal(); A.jede(el, 20000, mal); return el;
  }
});
