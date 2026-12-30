/* Alex OS: Speichern auf dem Gerät, frühere Fassungen, Rückgängig und Sicherung. */
'use strict';
(() => {
  // schatten: letzter bekannter Text je Dokument. neu: wartet auf den Abgleich. offen: wartet auf die Datenbank.
  const S = A.speicher = { db: null, schatten: new Map(), zeit: new Map(), neu: new Set(), offen: new Map(), stand: '', versatz: 0, leer: true };
  A.jetzt = () => Date.now() + S.versatz;

  /* ---------- Die Datenbank im Browser (IndexedDB) ---------- */

  const warte = (r) => new Promise((ja, nein) => { r.onsuccess = () => ja(r.result); r.onerror = () => nein(r.error); });
  const fertig = (t) => new Promise((ja, nein) => { t.oncomplete = () => ja(); t.onabort = () => nein(t.error); t.onerror = () => nein(t.error); });
  const oeffne = () => new Promise((ja, nein) => {
    const r = indexedDB.open('alex-os', 1);
    r.onupgradeneeded = () => {
      const d = r.result;
      d.createObjectStore('docs', { keyPath: 'id' }); // {id, j: Text oder null, at, neu}
      d.createObjectStore('basis', { keyPath: 'id' }); // {id, j, rev}: der Stand, den der Server zuletzt bestätigt hat
      const v = d.createObjectStore('verlauf', { keyPath: 'nr', autoIncrement: true }); v.createIndex('id', 'id'); v.createIndex('at', 'at');
      d.createObjectStore('meta');
    };
    r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); ja(r.result); };
    r.onerror = () => nein(r.error);
  });
  A.db = {
    alle: (k, von) => (S.db ? warte(S.db.transaction(k).objectStore(k).getAll(von)) : Promise.resolve([])),
    nummern: (k, von) => (S.db ? warte(S.db.transaction(k).objectStore(k).getAllKeys(von)) : Promise.resolve([])),
    lies: (k, id) => (S.db ? warte(S.db.transaction(k).objectStore(k).get(id)) : Promise.resolve(undefined)),
    tu: (kisten, f) => { if (!S.db) return Promise.resolve(); const t = S.db.transaction(kisten, 'readwrite'); f(...[].concat(kisten).map((k) => t.objectStore(k))); return fertig(t); },
    merk: (k, v) => A.db.tu('meta', (m) => { if (v === undefined) m.delete(k); else m.put(v, k); })
  };

  A.stand = (s) => { if (S.stand === s) return; S.stand = s; if (A.zeigeStand) A.zeigeStand(s); };

  // Lädt alles in den Speicher. Vorgaben, die noch nie geändert wurden, gelten als unverändert und werden nicht abgelegt.
  A.ladeDaten = async () => {
    A.z = A.startdaten.leer();
    try { S.db = await oeffne(); } catch (e) { S.db = null; A.stand('nicht'); }
    // Alles außer den Inhalten der PDF-Dateien, siehe js/dateien.js
    const l = (await Promise.all([A.db.alle('docs', IDBKeyRange.upperBound('x_datei_', true)), A.db.alle('docs', IDBKeyRange.lowerBound('x_datei`'))])).flat(); await A.stueckeNeu();
    for (const d of l) {
      S.zeit.set(d.id, d.at); if (d.neu) S.neu.add(d.id);
      if (d.j != null) A.setze(d.id, JSON.parse(d.j));
    }
    S.leer = !l.length && !(await A.db.lies('meta', 'begonnen'));
    A.pruefe();
    for (const [id, o] of A.docs(A.z)) S.schatten.set(id, A.json(o));
    if (l.length) { A.stand('gesichert'); raeume(); }
  };

  /* ---------- Was hat sich geändert? ---------- */

  // Lange Texte werden immer ersetzt und nie an Ort und Stelle geändert, deshalb genügt es, sie einmal in Text zu wandeln
  const FEST = /^x_(bild|kapitel|quelle|wiki|meeting)_/, texte = new WeakMap();
  const textVon = (id, o) => { if (!FEST.test(id) || !o.v || typeof o.v !== 'object') return A.json(o); let j = texte.get(o.v); if (!j) { j = A.json(o); texte.set(o.v, j); } return j; };
  const unterschied = () => {
    const l = [], jetzt = new Set();
    for (const [id, o] of A.docs(A.z)) { const j = textVon(id, o), a = S.schatten.get(id); jetzt.add(id); if (a !== j) l.push([id, a === undefined ? null : a, j]); }
    for (const [id, a] of S.schatten) if (!jetzt.has(id)) l.push([id, a, null]);
    return l;
  };
  // Nimmt Änderungen auf: im Speicher sofort, in der Datenbank kurz danach
  const nimm = (l, at) => {
    l.forEach(([id, a, j]) => {
      if (j === null) S.schatten.delete(id); else S.schatten.set(id, j);
      S.zeit.set(id, at || A.jetzt()); S.neu.add(id);
      const o = S.offen.get(id); S.offen.set(id, { id: id, j: j, at: S.zeit.get(id), alt: o ? o.alt : a });
    });
    if (l.length) { S.leer = false; plane(); }
  };

  let schreibT = 0, laeuft = null;
  const plane = () => { A.stand('speichert'); clearTimeout(schreibT); schreibT = setTimeout(schreibe, 250); };
  const zuletzt = new Map(), abstand = (id) => (id.startsWith('x_kapitel_') ? 18e5 : 6e5); // je Dokument höchstens alle zehn Minuten eine frühere Fassung, bei Kapiteln alle dreißig
  const schreibe = async () => {
    clearTimeout(schreibT);
    if (laeuft) { await laeuft; }
    const l = [...S.offen.values()]; if (!l.length) return;
    S.offen.clear();
    laeuft = A.db.tu(['docs', 'verlauf'], (docs, verlauf) => l.forEach((d) => {
      docs.put({ id: d.id, j: d.j, at: d.at, neu: S.neu.has(d.id) ? 1 : 0 });
      if (d.alt != null && d.at - (zuletzt.get(d.id) || 0) > abstand(d.id)) { zuletzt.set(d.id, d.at); verlauf.add({ id: d.id, j: d.alt, at: d.at }); }
    }));
    try {
      await laeuft; laeuft = null; A.stand(S.db ? 'gesichert' : 'nicht');
      if (kanal) kanal.postMessage({ docs: l.map((d) => [d.id, d.j, d.at]) });
      if (A.abgleichBald) A.abgleichBald();
    } catch (e) {
      laeuft = null; l.forEach((d) => { if (!S.offen.has(d.id)) S.offen.set(d.id, d); });
      if (e && e.name === 'QuotaExceededError') { A.stand('voll'); A.sag('Der Speicher auf diesem Gerät ist voll. Räum das Archiv auf oder sichere deine Daten.'); } else { A.stand('nicht'); setTimeout(schreibe, 4000); }
    }
  };
  A.sichern = () => { clearTimeout(schreibT); schreibT = setTimeout(() => { fasse(); schreibe(); }, 250); };
  A.sichereJetzt = () => { A.fasse(); return schreibe(); };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') A.sichereJetzt(); });
  addEventListener('pagehide', () => { A.sichereJetzt(); });

  // Räumt frühere Fassungen nach 60 Tagen weg
  const raeume = () => A.db.tu('verlauf', (v) => { v.index('at').openKeyCursor(IDBKeyRange.upperBound(Date.now() - 60 * 864e5)).onsuccess = (e) => { const c = e.target.result; if (c) { v.delete(c.primaryKey); c.continue(); } }; }).catch(() => {});

  /* ---------- Änderungen von außen: anderes Fenster oder anderes Gerät ---------- */

  A.vonAussen = (l) => { // l: [Nummer, Text oder null]
    A.fasse();
    let neu = false;
    l.forEach(([id, j]) => {
      if ((S.schatten.has(id) ? S.schatten.get(id) : null) === j) return;
      if (j === null) { A.nimmWeg(id); S.schatten.delete(id); } else { A.setze(id, JSON.parse(j)); S.schatten.set(id, j); }
      neu = true;
    });
    if (!neu) return;
    S.leer = false; A.pruefe();
    if (A.bereit) A.male();
  };
  let kanal = null;
  try {
    kanal = new BroadcastChannel('alex-os');
    kanal.onmessage = (e) => { const l = e.data && e.data.docs; if (!l) return; l.forEach(([id, , at]) => { S.zeit.set(id, at); if (!e.data.fern) S.neu.add(id); }); if (!e.data.fern && l.some(([id]) => id.startsWith('x_bild_'))) A.stueckeNeu(); A.vonAussen(l); };
  } catch (e) { /* ein einzelnes Fenster geht auch so */ }
  A.sagFenstern = (l) => { if (kanal) kanal.postMessage({ docs: l, fern: 1 }); };

  /* ---------- Zwei Fassungen zusammenführen ---------- */

  const istObj = (x) => x && typeof x === 'object' && !Array.isArray(x);
  // Woran sich die Einträge zweier Listen wiedererkennen: fast alles trägt id, die Zeilen einer Notiz tragen i
  const nummerIn = (...l) => (l.every(Array.isArray) && l.some((x) => x.length) ? ['id', 'i'].find((k) => l.every((x) => x.every((e) => istObj(e) && e[k] != null && (k === 'id' || e.a)))) : '');
  const klarText = (x) => (x.z ? A.json(x.z) : A.nKlar(x.t).trim()), ohneNr = (x) => A.json(Object.assign({}, x, { i: '' }));
  // b: gemeinsamer Stand, m: hier, a: dort. Was nur eine Seite geändert hat, bleibt. Bei einem echten Widerspruch gilt „vorn“ (m oder a).
  // beide: Wurde dieselbe Zeile einer Notiz hier und dort umgeschrieben, bleiben beide Fassungen stehen. So geht beim Abgleich kein Gedanke verloren.
  A.misch = (b, m, a, vorn, zaehlt, beide) => {
    const jb = A.json(b), jm = A.json(m), ja = A.json(a);
    if (jm === ja || ja === jb) return m;
    if (jm === jb) return a;
    if (zaehlt && typeof m === 'number' && typeof a === 'number') return Math.max(0, m + a - (typeof b === 'number' ? b : 0));
    if (istObj(m) && istObj(a)) {
      const o = {}, bo = istObj(b) ? b : {};
      for (const k of new Set([...Object.keys(m), ...Object.keys(a)])) { const v = A.misch(bo[k], m[k], a[k], vorn, zaehlt, beide); if (v !== undefined) o[k] = v; }
      return o;
    }
    const k = nummerIn(m, a);
    if (k) {
      const nach = (l) => new Map((Array.isArray(l) ? l.filter(istObj) : []).map((e) => [e[k], e])), B = nach(b), M = nach(m), N = nach(a), [erst, zweit, E, Z] = vorn === 'm' ? [m, a, M, N] : [a, m, N, M], aus = [];
      const rein = (e) => { const v = A.misch(B.get(e[k]), M.get(e[k]), N.get(e[k]), vorn, zaehlt, beide); return v === undefined ? null : v; };
      const zweimal = (n) => { const x = B.get(n) || {}, y = E.get(n), z = Z.get(n); return !!z && ['t', 'z', 'u'].some((f) => { const [j0, j1, j2] = [x, y, z].map((o) => A.json(o[f])); return j1 !== j2 && j1 !== j0 && j2 !== j0; }); };
      erst.forEach((e) => {
        const v = rein(e); if (!v) return; aus.push(v); if (k !== 'i' || !beide || !zweimal(e.i)) return;
        const z = Z.get(e.i), hier = klarText(e), dort = klarText(z); if ((hier.includes(dort) && e.u === z.u) || (e.td && e.td === z.td)) return; // steckt schon ganz darin, oder es ist dasselbe To-do
        if (dort.includes(hier) && e.u === z.u) { ['t', 'z'].forEach((f) => { if (z[f] !== undefined) v[f] = z[f]; }); return; }
        // Die ältere Fassung steht darüber. Die von diesem Gerät behält ihre Nummer, vielleicht steht gerade der Cursor darin.
        const alt = Object.assign({}, z); (vorn === 'm' ? alt : v).i = A.neu(); aus.splice(aus.length - 1, 0, alt);
      });
      const eigene = new Set(k === 'i' ? erst.filter((e) => !Z.has(e.i)).map(ohneNr) : []); // dieselbe Zeile, auf beiden Geräten für sich geschrieben
      zweit.forEach((e, i) => { if (E.has(e[k]) || eigene.has(ohneNr(e))) return; const v = rein(e); if (!v) return; const davor = zweit.slice(0, i).reverse().find((x) => aus.some((y) => y[k] === x[k])); aus.splice(davor ? aus.findIndex((x) => x[k] === davor[k]) + 1 : 0, 0, v); });
      return aus;
    }
    if (m === undefined || a === undefined) return m === undefined ? a : m; // hier gelöscht, dort geändert: die Änderung bleibt
    return vorn === 'm' ? m : a;
  };

  /* ---------- Ändern und Rückgängig ---------- */

  // Ein Schritt merkt sich je Dokument den Text davor und danach
  A.rueck = []; A.vor = [];
  let schritt = null; // läuft beim Tippen, bis das Feld verlassen wird
  let mitten = 0; // läuft gerade ein Schritt mit A.tu, gehört auch das Leise darin dazu
  const lege = (s) => { A.rueck.push(s); if (A.rueck.length > 100) A.rueck.shift(); A.vor.length = 0; };
  const fasse = () => {
    const l = unterschied(); if (!l.length) return;
    nimm(l);
    if (schritt) l.forEach(([id, a, j]) => { const x = schritt.m.get(id); schritt.m.set(id, [x ? x[0] : a, j]); });
    spur(l);
  };
  // Woran du je Seite zuletzt geschrieben hast, läuft nebenher mit. Es ist kein eigener Schritt, „Rückgängig“ lässt es in Ruhe.
  const spur = (l) => { const o = A.spur(l), alt = S.schatten.get('x_zuletzt'); if (!o) return; A.z.x.zuletzt = o; nimm([['x_zuletzt', alt === undefined ? null : alt, A.json({ v: o })]]); };
  A.vorSichern = new Set(); // wer Text noch bei sich hält, etwa der Editor der Thesis, legt ihn hier vorher ab
  A.fasse = () => { A.vorSichern.forEach((f) => f()); fasse(); };
  const ende = () => { if (mitten) return; fasse(); schritt = null; }; // Verschwindet mitten in einem Schritt das Feld, in dem du warst, gehört alles davor trotzdem zu diesem Schritt
  A.tu = (was, f, opt) => {
    ende();
    let e; mitten += 1; try { e = f(A.z); } finally { mitten -= 1; }
    for (const k in A.z.seiten) A.nummeriere(A.z.seiten[k], true);
    const l = unterschied();
    if (l.length) { nimm(l); lege({ was: was, m: new Map(l.map((x) => [x[0], [x[1], x[2]]])) }); spur(l); }
    if (!opt || opt.male !== false) A.male();
    if (opt && opt.sag) A.sag(opt.sag, l.length ? { knopf: 'Rückgängig', tu: A.zurueck } : null);
    return e;
  };
  // Beim Tippen: merken ohne Neuzeichnen, ein Schritt je Feld
  A.leise = (feld, f) => {
    if (mitten) { f(A.z); return; }
    if (!schritt || schritt.feld !== feld) { ende(); schritt = { feld: feld, was: 'Eingabe', m: new Map() }; lege(schritt); }
    f(A.z); A.sichern(); if (A.zeigeRueck) A.zeigeRueck();
  };
  document.addEventListener('focusout', ende);
  const spring = (von, nach, wort, i) => {
    ende();
    let e; do { e = von.pop(); } while (e && !e.m.size);
    if (!e) { A.sag('Nichts zum ' + wort); if (A.zeigeRueck) A.zeigeRueck(); return; }
    const l = [];
    e.m.forEach((x, id) => {
      const ist = S.schatten.has(id) ? S.schatten.get(id) : null, war = x[1 - i], lies = (j) => (j === null ? undefined : JSON.parse(j));
      let ziel = x[i];
      if (ist !== war) { const v = A.misch(lies(war), lies(ziel), lies(ist), 'm'); ziel = v === undefined ? null : A.json(v); } // dazwischen kam etwas vom anderen Gerät: das bleibt
      if (ziel === ist) return;
      if (ziel === null) A.nimmWeg(id); else A.setze(id, JSON.parse(ziel));
      l.push([id, ist, ziel]);
    });
    nimm(l); nach.push(e); A.pruefe(); A.male(); A.sag(wort + ': ' + e.was);
  };
  A.zurueck = () => spring(A.rueck, A.vor, 'Rückgängig', 0);
  A.wieder = () => spring(A.vor, A.rueck, 'Wiederholen', 1);

  /* ---------- Frühere Fassungen ---------- */

  A.frueher = async (id) => { if (!S.db) return []; const l = await warte(S.db.transaction('verlauf').objectStore('verlauf').index('id').getAll(id)); return l.reverse(); };
  A.verlauf = async () => (await A.db.alle('verlauf')).reverse();
  A.merkeFassung = (id, j, at) => (j == null ? Promise.resolve() : A.db.tu('verlauf', (v) => v.add({ id: id, j: j, at: at || A.jetzt() })));
  A.holeFassung = (v, name) => A.tu('Frühere Fassung', () => A.setze(v.id, JSON.parse(v.j)), { sag: '„' + name + '“ ist zurück' });

  /* ---------- Sicherung: alles in einer Datei ---------- */

  A.sicherung = () => { A.fasse(); return JSON.stringify({ art: 'alexos', am: new Date().toISOString(), daten: A.z }); };
  A.spieleEin = (o, was) => {
    if (!o || o.art !== 'alexos' || !o.daten || !o.daten.seiten) throw new Error('keine Sicherung');
    A.tu(was || 'Sicherung eingespielt', (z) => { const neu = A.klon(o.daten); for (const k of ['seiten', 'todos', 'termine', 'leute', 'x']) z[k] = neu[k] || {}; A.pruefe(); }, { male: false });
    A.db.merk('begonnen', Date.now());
  };
  // Zieht eine Liste in eine neue um, kommt mit, was du in der alten schon abgehakt hast. plan: {neues Widget: {neue Zeile: [alte Texte]}}
  // Hast du an der alten Liste nur Haken gesetzt, gilt sie als unverändert und macht der neuen Platz.
  const ziehUm = (plan, b, m, neu) => {
    const listen = (s) => ((s || {}).w || []).filter((w) => Array.isArray(w.d.l)), alt = listen(m).flatMap((w) => w.d.l).filter((e) => e.ok), ohne = (w) => A.json(Object.assign({}, w, { d: Object.assign({}, w.d, { am: 0, l: w.d.l.map((e) => Object.assign({}, e, { ok: 0, am: 0 })) }) }));
    listen(neu).forEach((w) => w.d.l.forEach((e) => { const x = !e.ok && alt.find((y) => ((plan[w.id] || {})[e.id] || []).includes(y.t)); if (x) { e.ok = 1; if (x.am) e.am = x.am; } }));
    if (m && b) m.w = m.w.map((w) => { const x = listen(b).find((y) => y.id === w.id); return x && Array.isArray(w.d.l) && !neu.w.some((y) => y.id === w.id) && ohne(x) === ohne(w) ? x : w; });
  };
  // Ein Nachtrag bringt neue Inhalte zu einem bekannten Stand. basis ist dieser Stand oder eine Liste davon, der jüngste zuerst.
  // Was du seit diesem Stand geändert oder gelöscht hast, bleibt so. still: ändert sich nur, wenn du es nicht angefasst hast.
  A.trageNach = (o) => {
    if (!o || o.art !== 'alexos-dazu' || !o.basis || !o.daten || !o.daten.seiten) throw new Error('kein Nachtrag');
    const form = (z) => { const k = A.klon(z); A.pruefe(k); return A.docs(k); }, M = A.docs(A.z), L = A.docs(A.startdaten()), N = form(o.daten); let n = 0; // was hier noch auf Anfang steht, gilt nicht als deine Änderung
    // Es gilt der jüngste Stand, von dem hier etwas liegt, das es davor nicht gab. Der Nachtrag selbst zählt mit: dann ist schon alles da.
    const S = [N].concat([].concat(o.basis).map(form)), B = S.find((b, i) => [...b.keys()].some((id) => M.has(id) && !L.has(id) && !S.slice(i + 1).some((x) => x.has(id)))) || new Map();
    A.tu('Nachtrag eingespielt', () => {
      const bewegt = [];
      N.forEach((neu, id) => {
        const m = M.get(id), b = B.get(id); if (!m && b) return;
        if (m && b && (o.still || []).includes(id) && A.json(m) !== A.json(b)) return;
        const hier = A.klon(m), plan = o.umzug && o.umzug[id.slice(2)]; if (plan && id[0] === 's') ziehUm(plan, b, hier, neu);
        const v = m ? A.misch(b || L.get(id), hier, neu, 'm') : neu; if (m && A.json(v) === A.json(m)) return;
        n += 1; if (id[0] === 's' && m && A.json(m) !== A.json(b)) bewegt.push(id.slice(2));
        A.setze(id, v);
      });
      A.pruefe(); bewegt.forEach((id) => A.ordneSeite(A.seite(id)));
    }, { male: false });
    return n;
  };
  // Der Laptop legt jeden Tag eine Datei in einen Ordner, den du einmal auswählst
  const name = (d) => 'Alex OS ' + d + '.json';
  A.ordnerGeht = () => 'showDirectoryPicker' in window;
  A.ordnerWahl = async () => {
    try { const o = await showDirectoryPicker({ id: 'alex-os', mode: 'readwrite', startIn: 'documents' }); await A.db.merk('ordner', o); await A.tagesSicherung(true); A.sag('Ab jetzt liegt dort jeden Tag eine Sicherung.'); return true; } catch (e) { if (e.name !== 'AbortError') A.sag('In diesen Ordner darf der Browser nicht schreiben.'); return false; }
  };
  A.tagesSicherung = async (jetzt) => {
    const o = await A.db.lies('meta', 'ordner'), am = await A.db.lies('meta', 'gesichertAm'); if (!o || (!jetzt && am === A.heute())) return null;
    try {
      if ((await o.queryPermission({ mode: 'readwrite' })) !== 'granted') { if (!jetzt || (await o.requestPermission({ mode: 'readwrite' })) !== 'granted') return false; }
      const f = await (await o.getFileHandle(name(A.heute()), { create: true })).createWritable(); await f.write(A.sicherung()); await f.close();
      for (let i = 31; i < 90; i += 1) await o.removeEntry(name(A.plus(A.heute(), -i))).catch(() => {}); // 30 Tage reichen
      await A.db.merk('gesichertAm', A.heute()); await pdfsDazu(o); return true;
    } catch (e) { return false; }
  };
  // PDFs stehen in der Sicherung nur mit Namen. Ihr Inhalt kommt einmal daneben, in den Ordner „Dateien“.
  const pdfsDazu = async (o) => {
    const l = A.pdfDateien(); if (!l.length) return; const q = await o.getDirectoryHandle('Dateien', { create: true }), da = []; for await (const n of q.keys()) da.push(n);
    for (const x of l) { if (da.some((n) => n.includes(x.id))) continue; const b = await A.pdfHol(x.id); if (!b) continue; const f = await (await q.getFileHandle(x.n.replace(/\.pdf$/i, '').replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').trim().slice(0, 90) + ' ' + x.id + '.pdf', { create: true })).createWritable(); await f.write(b); await f.close(); }
  };
  // Bittet den Browser, die Daten nie von selbst zu löschen
  A.dauerhaft = async () => { try { return (await navigator.storage.persisted()) || (await navigator.storage.persist()); } catch (e) { return false; } };
})();
