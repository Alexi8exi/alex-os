/* Alex OS: Einsprechen. Unten auf der Seite eines To-dos, eines Termins oder einer Notiz hört eine Leiste zu und hängt das Gesagte als geordnete Punkte an.
   Hier liegen auch Aufnahmen, die noch niemand aufschreiben konnte. Sie warten auf dem Gerät, bis wieder Netz da ist. */
'use strict';
(() => {
  const TAG = 864e5, TONLOS = { mikro: 'Das Mikrofon ist gesperrt. Erlaube es in den Einstellungen dieser Seite.', keinmikro: 'Ich finde kein Mikrofon.', netz: 'Gerade kein Internet.', still: 'Ich habe nichts gehört. Versuch es noch einmal.' };
  // Wer ohne Speicher und ohne Browser-Erkennung sprechen will, nimmt das Diktat des Geräts
  A.diktat = () => (A.breit() && /Windows/.test(navigator.userAgent) ? 'Drück Windows-Taste und H, dann sprich los.' : 'Tippe auf das Mikrofon deiner Tastatur und sprich los.');

  /* ---------- Aufnahmen, die warten ---------- */

  // Die Liste steht im Gerätespeicher, der Ton in der Datenbank: {k, am, todo: gehört an dieses To-do, dok: oder in die Notiz dieses Dokuments (kal: der Termin aus Google dazu, frei: eine Notiz, die es noch nicht gibt), art: m, a oder frei, n: Versuche}
  const liste = () => A.hier.lies('toene', []), setz = (l) => A.hier.merk('toene', l.length ? l : null);
  const laufend = new Set(); // wird gerade aufgeschrieben, sonst käme es doppelt an
  A.toene = (f) => liste().filter((x) => !laufend.has(x.k) && f(x));
  A.tonMerken = async (blob, o) => { const k = 'ton_' + A.neu(); try { await A.db.merk(k, blob); } catch (e) { return ''; } setz(liste().concat([Object.assign({ k: k, am: Date.now() }, o)])); return k; };
  A.tonLies = (k) => A.db.lies('meta', k).catch(() => null);
  // Schreibt auf und räumt die Aufnahme erst weg, wenn der Text untergebracht ist (nimm). Gibt den Text zurück oder wirft, was schiefging.
  let pause = 0;
  A.tonSchreib = async (k, blob, nimm) => {
    laufend.add(k);
    try { const t = await A.schreibAuf(blob); if (t && nimm) await nimm(t); A.tonWeg(k); pause = 0; return t; } catch (e) { // nach einem Fehler hat der Speicher erst einmal Ruhe, am Kontingent ändert sich lange nichts
      pause = e.message === 'netz' ? 0 : Date.now() + (e.message === 'kivoll' ? 36e5 : 6e5); if (!/^(?:netz|kivoll|server)$/.test(e.message)) setz(liste().map((x) => (x.k === k ? Object.assign(x, { n: (x.n || 0) + 1 }) : x))); throw e;
    } finally { laufend.delete(k); }
  };
  A.tick = () => { if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(15); };
  A.tonWeg = (k) => { if (!k) return; setz(liste().filter((x) => x.k !== k)); A.db.merk(k).catch(() => {}); };

  // Die Notiz, zu der etwas gehört: ein To-do, ein Termin, eine Person, ein Block auf einer Seite, eine Meeting-Notiz oder freie Notiz. An einem Termin aus Google und bei „frei“ entsteht sie erst jetzt.
  const stelle = A.stelle = (x) => {
    const d = x.dok || 't_' + x.todo, id = d.slice(2), t = d[0] === 't' ? A.z.todos[id] : d[0] === 'd' ? A.z.termine[id] : d[0] === 'l' ? A.z.leute[id] : null, m = d[0] === 'x' ? A.z.x[id] : null;
    if (t) return { name: t.t || t.n, b: t.notiz, setz: (b) => { if (d[0] === 'd') { A.notizAn(t, b); return; } if (A.nLeer(b)) delete t.notiz; else t.notiz = b; if (d[0] === 't') t.na = Date.now(); } };
    if (m) return { name: m.t, b: m.b, setz: (b) => { if ((m.k || m.ta) && A.nLeer(b)) delete A.z.x[id]; else if (m.art === 'n') A.notizNeu(m.id, { b: b }); else A.z.x[id] = Object.assign({}, m, { b: b, am: Date.now() }); } };
    const f = d[0] === 's' ? A.findeW(id.split('/')[1]) : null; if (f) return { name: A.wname(f.w), b: A.notizVon(f.w), setz: (b) => { f.w.d.n = b; delete f.w.d.t; f.w.d.na = Date.now(); } };
    if (x.frei) return { name: 'Notiz', b: '', setz: (b) => A.notizNeu(id.slice(8), { b: b, p: x.frei.p }) };
    return x.kal ? { name: x.kal.t, b: '', setz: (b) => A.notizAn(Object.assign({}, x.kal), b) } : null;
  };
  const haenge = async (x, text, still) => {
    const s = stelle(x), l = s ? await A.stichpunkte(text, s.name) : null; if (!l || !stelle(x)) { A.merkGedanke(text); return; } // das To-do oder den Termin gibt es nicht mehr
    A.tu('Notiz eingesprochen', () => { const y = stelle(x); y.setz(A.nDran(y.b, l.join('\n'))); }, { sag: (l.length === 1 ? 'Angehängt' : l.length + ' Punkte angehängt') + (still ? ' an „' + s.name + '“' : '') });
  };
  // Läuft nach jedem Abgleich mit. Gibt es dreimal einen Fehler, wartet die Aufnahme, bis du sie selbst antippst.
  let laeuft = false;
  A.toeneNach = async () => {
    if (laeuft || Date.now() < pause || navigator.onLine === false || !liste().length || A.sprachWeg() !== 'speicher') return; laeuft = true;
    try { for (const x of A.toene((y) => !(y.n > 2))) {
      if (!x.todo && !x.dok && (A.checkinLaeuft() || (x.art !== 'frei' && Date.now() - x.am < TAG))) continue; // ein Check-in von heute wartet auf den Check-in
      const blob = await A.tonLies(x.k); if (!blob) { A.tonWeg(x.k); continue; }
      try { await A.tonSchreib(x.k, blob, (t) => (x.todo || x.dok ? haenge(x, t, true) : A.merkGedanke(t, { am: x.am }))); } catch (e) { break; }
    } } finally { laeuft = false; }
  };

  /* ---------- Die Leiste unten auf der Seite ---------- */

  // ziel: {todo} oder {dok, kal, frei}. tippen: setzt den Cursor ans Ende der Notiz, wenn das Gerät selbst mitschreibt
  A.sprechLeiste = (ziel, tippen) => {
    const el = h('div.sprl'); let phase = 'ruht', ohr = null, zu = false, uhr = '0:00', wort = '';
    const lage = (p, w) => { phase = p; wort = w || ''; if (!zu) mal(); }, warte = () => A.toene((x) => (ziel.todo ? x.todo === ziel.todo : x.dok === ziel.dok))[0], merkbar = () => (ziel.kal ? { dok: ziel.dok, kal: ['k', 'nk', 't', 'd', 'z', 'p'].reduce((o, k) => { o[k] = ziel.kal[k] || ''; return o; }, {}) } : ziel), status = (t) => h('p', { role: 'status' }, t);
    const start = async () => {
      if (A.sprachWeg() === 'tasten') { lage('ruht', A.diktat()); tippen(); return; }
      haltWach(true); A.sagAus(); uhr = '0:00';
      try { ohr = await A.hoere({ pegel: (n) => el.style.setProperty('--pegel', n.toFixed(2)), zeit: (s, max) => { uhr = max - s < 30 ? 'noch ' + (max - s) + ' s' : Math.floor(s / 60) + ':' + zwei(s % 60); const e = el.querySelector('time'); if (e) e.textContent = uhr; }, text: (t) => { const e = el.querySelector('.sprt'); if (e) e.textContent = t.slice(-80); } }); } catch (e) { haltWach(false); lage('ruht', TONLOS[e.message] || TONLOS.keinmikro); return; }
      if (zu) { ohr.weg(); haltWach(false); return; }
      A.tick(); lage('hoert'); const f = el.querySelector('.go'); if (f) f.focus({ preventScroll: true });
      const r = await ohr.ende; ohr = null; haltWach(false);
      if (!r) lage('ruht'); else if (r.blob) { if (r.still || !r.blob.size) lage('ruht', TONLOS.still); else await schreib(r.blob); } else if (r.text) await ordne(r.text); else lage('ruht', TONLOS[r.fehler || 'still']);
    };
    // Erst sichern, dann aufschreiben. So übersteht die Aufnahme auch ein Funkloch.
    const schreib = async (blob, alt) => {
      const k = alt || await A.tonMerken(blob, merkbar()); lage('denkt', 'Schreibt mit …');
      try { if (!(await A.tonSchreib(k, blob, ordne))) lage('ruht', TONLOS.still); } catch (e) { lage('ruht', e.message === 'netz' ? 'Kein Internet. Die Aufnahme kommt dazu, sobald es wieder geht.' : A.serverWort(e)); if (zu) A.sag('Die Aufnahme wartet auf Internet'); }
    };
    const ordne = async (t) => { lage('denkt', 'Ordnet …'); await haenge(merkbar(), t, zu); lage('ruht'); const r = el.closest('dialog'); if (r && !zu) { const i = r.querySelector('.blatt-in'); i.scrollTo({ top: i.scrollHeight, behavior: 'smooth' }); } };
    const mal = () => {
      const w = phase === 'ruht' ? warte() : null; el.className = 'sprl ' + phase;
      el.replaceChildren(...(phase === 'hoert' ? [h('button.lnk', { type: 'button', onclick: () => ohr && ohr.weg() }, 'Verwerfen'), h('span.sprt'), h('i.sprp'), h('time', uhr), h('button.pill.go', { type: 'button', onclick: () => ohr && ohr.stopp() }, 'Fertig')]
        : phase === 'denkt' ? [status(wort)]
          : [status(wort || (w ? 'Eine Aufnahme wartet noch' : '')), w && !wort ? h('button.lnk', { type: 'button', onclick: () => A.tonWeg(w.k) || mal() }, 'Verwerfen') : '', w ? h('button.pill', { type: 'button', onclick: async () => { const b = await A.tonLies(w.k); if (b) schreib(b, w.k); else { A.tonWeg(w.k); mal(); } } }, 'Aufschreiben') : '', h('button.pill.sprk', { type: 'button', 'data-fk': 'sprich', 'aria-label': 'Einsprechen', title: 'Einsprechen: Hängt das Gesagte geordnet an die Notiz', onclick: start }, ic('mic'), h('span', 'Einsprechen'))]).filter(Boolean));
    };
    el.los = start;
    // Schließen heißt fertig: Was gesagt ist, kommt noch dazu
    el.zu = () => { zu = true; if (ohr) ohr.stopp(); };
    el.frisch = () => { if (phase === 'ruht' && !zu) { if (!warte()) wort = ''; mal(); } };
    mal(); return el;
  };
})();
