/* Alex OS: Abgleich zwischen den Geräten. Alles liegt zuerst auf dem Gerät, der Server ist nur der Treffpunkt. */
'use strict';
(() => {
  const S = A.speicher;
  // stand: aus (kein Server), gut, laeuft, wartet (keine Verbindung), gesperrt
  const G = A.abgleich = { server: '', schluessel: '', geraet: '', stand: 'aus', zuletzt: 0, grund: '' };
  const zeig = (s) => { G.stand = s; if (A.zeigeStand) A.zeigeStand(S.stand); };

  /* ---------- Reden mit dem Server ---------- */

  const WORTE = { code: 'Der Code stimmt nicht oder ist abgelaufen.', passkey: 'Diesen Passkey kennt der Server nicht.', uhr: 'Die Uhr auf diesem Gerät geht falsch. Stell sie richtig und versuch es noch einmal.', vergeben: 'Dieser Speicher gehört schon zu einem Gerät. Verbinde dich mit einem Code von dort.', zuviel: 'Zu viele Versuche. In einer Stunde geht es weiter.', gesperrt: 'Dieses Gerät wurde gesperrt.', netz: 'Keine Verbindung. Prüf das Internet und versuch es noch einmal.', adresse: 'Unter dieser Adresse antwortet kein Speicher von Alex OS.', kallink: 'Das ist kein Kalender-Link. Er beginnt mit https oder webcal.', kaltot: 'Der Link öffnet keinen Kalender. Kopiere ihn noch einmal.', kalweg: 'Der Kalender antwortet gerade nicht.', keinkal: 'Hinter diesem Link steckt kein Kalender. Du brauchst die Privatadresse im iCal-Format.',
    weg: 'Dein Speicher ist eine ältere Fassung und kann das noch nicht. Leg ihn bei Cloudflare neu an und verbinde dich wieder, deine Daten bleiben hier.', pushweg: 'Der Browser hat den Weckruf nicht angenommen. Versuch es gleich noch einmal.', keinziel: 'Dieses Gerät ist für Erinnerungen noch nicht angemeldet. Schalte sie aus und wieder ein.',
    ki: 'Das Sprachmodell hat gerade nicht geantwortet. Versuch es gleich noch einmal.', kimodell: 'Dieses Sprachmodell gibt es nicht mehr. Sag Claude Bescheid, dann kommt ein anderes.', kiweg: 'Dein Speicher kann noch nicht zuhören. Tippen geht immer.', kivoll: 'Das kostenlose Kontingent für heute ist aufgebraucht. Morgen geht es weiter, tippen geht immer.', zugross: 'Das ist zu lang für ein Mal. Erzähl es in zwei Teilen.' };
  A.serverWort = (e) => WORTE[e && e.message] || 'Das hat nicht geklappt. Versuch es noch einmal.';
  A.serverRuf = async (weg, o, mehr) => {
    mehr = mehr || {};
    let r;
    try { r = await fetch((mehr.server || G.server) + weg, { method: o === undefined ? 'GET' : 'POST', body: o === undefined ? undefined : JSON.stringify(o), headers: G.schluessel && !mehr.offen ? { authorization: 'Bearer ' + G.schluessel } : {}, signal: AbortSignal.timeout(mehr.frist || 30000), cache: 'no-store', credentials: 'omit' }); } catch (e) { throw new Error('netz'); }
    if (r.ok && mehr.text) return r.text();
    const j = await r.json().catch(() => null);
    if (!r.ok || !j) { const e = new Error((j && j.fehler) || 'server'); e.status = r.status; throw e; }
    return j;
  };

  /* ---------- Eine Runde: Eigenes schicken, Fremdes holen, Widersprüche zusammenführen ---------- */

  const lies = (j) => (j == null ? undefined : JSON.parse(j)), ist = (id) => (S.schatten.has(id) ? S.schatten.get(id) : null);
  const ohneEntwurf = (j) => { const o = lies(j); if (o) delete o.cl; return A.json(o); }; // nur eine Einschätzung von Claude ist keine frühere Fassung wert
  const runde = async () => {
    await A.sichereJetzt();
    const seit = (await A.db.lies('meta', 'seit')) || 0, paket = []; let gr = 0, rest = false;
    // Die Inhalte der PDF-Dateien liegen nur in der Datenbank und gehen zuletzt hin, damit kein To-do auf sie wartet
    for (const id of [...S.neu].sort((a, b) => A.istStueck(a) - A.istStueck(b))) {
      const t = A.istStueck(id) && ((await A.db.lies('docs', id)) || { j: null }), j = t ? t.j : ist(id), b = await A.db.lies('basis', id);
      if (b ? (t ? (b.j === null) === (j === null) : b.j === j) : j === null) { S.neu.delete(id); continue; } // steht schon so auf dem Server oder war nie dort
      const n = (j || '').length * 1.3 + 80; if (paket.length && (gr + n > 6e5 || paket.length >= 200)) { rest = true; break; }
      gr += n; paket.push({ id: id, v: j, at: Math.round((t ? t.at : S.zeit.get(id)) || A.jetzt()), basis: b ? b.rev : 0 });
    }
    const t0 = Date.now(), r = await A.serverRuf('/abgleich', { seit: seit, docs: paket, zone: A.hierZone() }), t1 = Date.now(); G.wecker = r.wecker;
    if (t1 - t0 < 5000) { const v = Math.round(r.zeit - (t0 + t1) / 2); S.versatz = Math.abs(v) > 2000 ? v : 0; }

    // Stücke von PDF-Dateien: Wer hier gerade eines gelöscht hat, will es nicht wieder haben
    const docs2 = r.docs.filter((d) => !A.istStueck(d.id)), stuecke = new Map(r.fest.filter((x) => A.istStueck(x[0])).map(([id, rev]) => [id, { rev: rev, weg: paket.find((x) => x.id === id).v === null }]));
    for (const d of r.docs) if (A.istStueck(d.id)) { const e = S.neu.has(d.id) && (await A.db.lies('docs', d.id)); stuecke.set(d.id, { rev: d.rev, at: d.at, weg: d.v === null, j: e && e.j === null ? undefined : d.v }); }
    // Ab hier ohne Pause bis zum Schluss, damit nichts dazwischen getippt werden kann
    A.fasse();
    const basis = new Map(), alteBasis = new Map(), aussen = [], verloren = [], merk = new Set();
    for (const [id, rev] of r.fest) { if (A.istStueck(id)) continue; const p = paket.find((x) => x.id === id); basis.set(id, { id: id, j: p.v, rev: rev }); if (ist(id) === p.v) S.neu.delete(id); merk.add(id); }
    const wider = docs2.filter((d) => S.neu.has(d.id) && ist(d.id) !== d.v);
    if (wider.length) { // die gemeinsame Grundlage steht in der Datenbank
      const l = await Promise.all(wider.map((d) => A.db.lies('basis', d.id))); l.forEach((b, i) => alteBasis.set(wider[i].id, b));
      A.fasse();
    }
    // Was Claude geändert hat, lag vorher nur hier. Der ältere Stand kommt zu den früheren Fassungen.
    const claude = docs2.find((d) => d.id === 'x_claude' && d.v), kannte = new Set(((lies(ist('x_claude')) || { v: { l: [] } }).v.l || []).map((x) => x.id)), vonClaude = new Set(claude ? JSON.parse(claude.v).v.l.filter((x) => !kannte.has(x.id)).flatMap((x) => x.n) : []);
    for (const d of docs2) {
      const m = ist(d.id); let j = d.v; if (vonClaude.has(d.id) && m !== null && ohneEntwurf(m) !== ohneEntwurf(d.v)) verloren.push([d.id, m, S.zeit.get(d.id)]);
      if (S.neu.has(d.id) && m !== d.v) {
        const b = alteBasis.get(d.id), ich = (S.zeit.get(d.id) || 0) >= d.at, v = A.misch(b ? lies(b.j) : undefined, lies(m), lies(d.v), ich ? 'm' : 'a', d.id === 'x_fokus' || d.id === 'x_schreiben', true);
        j = v === undefined ? null : A.json(v);
        if (m !== null && j !== m) verloren.push([d.id, m, S.zeit.get(d.id)]);
        if (d.v !== null && j !== d.v) verloren.push([d.id, d.v, d.at]);
      } else S.zeit.set(d.id, d.at);
      if (j === d.v) S.neu.delete(d.id);
      basis.set(d.id, { id: d.id, j: d.v, rev: d.rev }); merk.add(d.id); aussen.push([d.id, j]);
      if (S.offen.has(d.id)) S.offen.get(d.id).j = j;
    }
    if (aussen.length) A.vonAussen(aussen);
    // Was gerade abgelegt wurde, kommt direkt nach dem letzten Stand. Es muss nicht noch einmal geholt werden.
    const bis = r.mehr ? r.bis : Math.max(r.bis, seit, ...r.fest.map((x) => x[1]));
    await A.db.tu(['docs', 'basis', 'verlauf', 'meta'], (docs, bk, verlauf, meta) => {
      merk.forEach((id) => docs.put({ id: id, j: ist(id), at: S.zeit.get(id) || Date.now(), neu: S.neu.has(id) ? 1 : 0 }));
      basis.forEach((b) => bk.put(b)); stuecke.forEach((t, id) => {
        if (t.weg) { docs.delete(id); bk.delete(id); S.neu.delete(id); return; } if (t.j) docs.put({ id: id, j: t.j, at: t.at, neu: 0 });
        docs.get(id).onsuccess = (e) => { const weg = !e.target.result || e.target.result.j === null; bk.put(Object.assign({ id: id, j: '1', rev: t.rev }, weg ? { weg: 1 } : {})); if (weg) S.neu.add(id); else S.neu.delete(id); }; // inzwischen gelöscht: Dann geht das als Nächstes hin
      }); verloren.forEach((v) => verlauf.add({ id: v[0], j: v[1], at: v[2] || Date.now() }));
      meta.put(bis, 'seit'); meta.put(Date.now(), 'zuletzt'); meta.put(S.versatz, 'versatz');
    });
    if (aussen.length) A.sagFenstern(aussen.map((x) => [x[0], x[1], S.zeit.get(x[0])]));
    if (A.pdfKam && [...stuecke.values()].some((t) => t.j)) A.pdfKam();
    return r.mehr || rest || wider.length > 0;
  };

  let laeuft = false, nochmal = false, warteT = 0, pech = 0;
  const gleiche = async () => {
    if (G.stand === 'aus' || G.stand === 'gesperrt' || !S.db) return;
    if (laeuft) { nochmal = true; return; }
    if (navigator.onLine === false) { zeig('wartet'); return; }
    laeuft = true; clearTimeout(warteT);
    try {
      const f = async () => { zeig('laeuft'); let n = 0; while (await runde()) { n += 1; if (n > 400) break; } G.zuletzt = Date.now(); pech = 0; G.grund = ''; zeig('gut'); A.nachAbgleich(); A.toeneNach(); };
      // Bei mehreren Fenstern gleicht immer nur eines ab
      if (navigator.locks) await navigator.locks.request('alex-os-abgleich', { ifAvailable: true }, (k) => (k ? f() : null)); else await f();
    } catch (e) {
      G.grund = e.message; pech += 1;
      if (e.message === 'gesperrt') { laeuft = false; await A.geraetLeeren('Dieses Gerät wurde gesperrt. Die Daten hier sind gelöscht.'); return; }
      if (e.message === 'unbekannt') { await A.trenne(); A.sag('Dieses Gerät ist nicht mehr verbunden.'); } else zeig('wartet');
      if (!['netz', 'server', 'unbekannt'].includes(e.message)) console.error(e);
    }
    laeuft = false; if (G.stand === 'aus') return;
    if (nochmal) { nochmal = false; A.abgleichBald(); return; }
    // Ist die App offen, schaut sie alle 20 Sekunden nach. Nach Fehlern wartet sie jedes Mal länger.
    if (document.visibilityState === 'visible') warteT = setTimeout(gleiche, pech ? Math.min(3e5, 5000 * 2 ** pech) : 20000);
  };
  A.gleicheJetzt = gleiche;
  A.abgleichBald = () => { if (G.stand === 'aus') return; clearTimeout(warteT); warteT = setTimeout(gleiche, 1200); };

  /* ---------- Verbinden und trennen ---------- */

  const adresse = (t) => { t = String(t || '').trim(); if (!t) return ''; try { const u = new URL(/^https?:\/\//i.test(t) ? t : 'https://' + t); if (u.protocol !== 'https:' && !/^(localhost|127\.0\.0\.1)$/.test(u.hostname)) return ''; return u.origin; } catch (e) { return ''; } };
  A.geraeteName = () => { const u = navigator.userAgent, m = /Android[^;)]*;\s*([^;)]+?)(?:\s+Build|[;)])/.exec(u); return /Android/.test(u) ? (m && !/^K$|^wv$/.test(m[1]) ? m[1] : 'Handy') : /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) ? 'iPad' : /Windows/.test(u) ? 'Windows-Laptop' : /Mac/.test(u) ? 'Mac' : /CrOS/.test(u) ? 'Chromebook' : 'Laptop'; };
  // art: erst, code, rettung oder passkey. Gibt den neuen Wiederherstellungscode zurück, falls es einen gibt.
  A.verbinde = async (server, o) => {
    server = adresse(server); if (!server) throw new Error('adresse');
    const lokal = /^http:/.test(server), da = await A.serverRuf('/stand', undefined, { server: server, offen: true, frist: 15000 }).catch((e) => { throw new Error(navigator.onLine === false || lokal ? 'netz' : e.message === 'netz' ? 'adresse' : e.message); });
    if (!da.alexos) throw new Error('adresse');
    const r = await A.serverRuf('/beitritt', Object.assign({ name: A.geraeteName(), art2: innerWidth < 760 || /Android.*Mobile|iPhone/.test(navigator.userAgent) ? 'handy' : 'laptop' }, o), { server: server, offen: true });
    await A.db.tu(['basis', 'meta'], (b, m) => { b.clear(); m.put(0, 'seit'); m.put({ server: server, schluessel: r.schluessel, geraet: r.geraet }, 'konto'); m.put(Date.now(), 'begonnen'); });
    Object.assign(G, { server: server, schluessel: r.schluessel, geraet: r.geraet });
    S.schatten.forEach((j, id) => { if (S.zeit.has(id)) S.neu.add(id); }); await A.stueckeNeu(); // alles Eigene geht einmal hin
    zeig('gut'); pech = 0;
    await gleiche();
    if (G.stand !== 'gesperrt') { S.leer = false; if (!A.bereit) { A.bereit = true; A.male(); } }
    return r.rettung || '';
  };
  A.trenne = async (abmelden) => {
    if (abmelden) await A.serverRuf('/geraete', { abmelden: 1 }).catch(() => {});
    clearTimeout(warteT); await A.db.tu(['basis', 'meta'], (b, m) => { b.clear(); m.delete('konto'); m.delete('seit'); });
    Object.assign(G, { server: '', schluessel: '', geraet: '', wecker: null }); A.hier.merk('weckziel', null); zeig('aus');
  };
  // Löscht alles auf diesem Gerät und beginnt von vorn
  A.geraetLeeren = async (satz) => {
    clearTimeout(warteT); zeig('aus'); S.offen.clear(); S.neu.clear();
    await A.db.tu(['docs', 'basis', 'verlauf', 'meta'], (...k) => k.forEach((x) => x.clear())).catch(() => {});
    if (satz) try { sessionStorage.setItem('alex-os-satz', satz); } catch (e) { /* dann ohne */ }
    A.sichereJetzt = () => Promise.resolve(); A.sichern = () => {}; A.fasse = () => {}; location.replace(location.pathname);
  };

  A.abgleichSatz = () => {
    if (G.stand === 'aus') return '';
    const n = new Set([...S.neu].map((x) => (A.istStueck(x) ? 'x_bild_' + x.slice(8, -4) : x))).size, min = Math.round((Date.now() - G.zuletzt) / 6e4), wann = !G.zuletzt ? 'noch nie' : min < 1 ? 'gerade eben' : min < 60 ? 'vor ' + min + (min === 1 ? ' Minute' : ' Minuten') : A.wann(A.iso(new Date(G.zuletzt))) + ' um ' + A.uhr(new Date(G.zuletzt).getHours() * 60 + new Date(G.zuletzt).getMinutes()) + ' Uhr';
    if (G.stand === 'wartet') return 'Keine Verbindung, zuletzt abgeglichen ' + wann + '. ' + (n ? (n === 1 ? 'Eine Änderung wartet' : n + ' Änderungen warten') + ' hier.' : 'Hier ist alles da.');
    return G.stand === 'laeuft' && min > 1 ? 'Gleicht gerade ab …' : 'Abgeglichen, ' + wann + '.';
  };

  A.abgleichStart = async () => {
    if (!S.db) return;
    const k = await A.db.lies('meta', 'konto'); G.zuletzt = (await A.db.lies('meta', 'zuletzt')) || 0; S.versatz = (await A.db.lies('meta', 'versatz')) || 0;
    addEventListener('online', () => { pech = 0; gleiche(); }); addEventListener('offline', () => { if (G.stand !== 'aus') zeig('wartet'); });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') gleiche(); });
    if (k) { Object.assign(G, k); zeig(navigator.onLine === false ? 'wartet' : 'gut'); gleiche(); }
  };
})();
