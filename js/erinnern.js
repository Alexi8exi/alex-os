/* Alex OS: Erinnerungen und der Kalender fürs Handy.
   Termine klingeln mit etwas Vorlauf, To-dos zu ihrer Uhrzeit, Fristen eine Stunde vorher, dazu morgens und abends der Check-in.
   Ist der am Abend aus, melden sich offene Gewohnheiten einmal um 20 Uhr.
   Was wann klingelt, rechnet jedes Gerät selbst aus. Ist die App offen, meldet sie sich. Ist sie zu, klingelt der eigene Speicher. */
'use strict';
(() => {
  const MIN = 6e4, TAG = 864e5, G = A.abgleich, E = () => A.z.x.einst.erinnern || {}, F = () => A.z.x.einst.feed || null;
  const vorlauf = () => (E().vor == null ? 10 : +E().vor), uhr = (z) => String(z).replace(/^0/, '') + ' Uhr', ausKalender = (t) => !!(t.kal || t.kopie);
  // In China kommen Weckrufe des Browsers nicht an, und Claude ist dort nicht erreichbar
  A.inChina = () => /^(Asia\/(Shanghai|Chongqing|Chungking|Harbin|Urumqi|Kashgar)|PRC)$/.test(A.hierZone());

  /* ---------- Was wann klingelt ---------- */

  // Ein Wochenziel meldet sich erst, wenn es sonst nicht mehr zu schaffen ist
  const offeneGew = (d) => gewListe().filter((g) => !g.tage[d] && (g.ziel >= 7 || g.ziel - wocheZahl(g, d) > (7 - A.tag(d).getDay()) % 7));
  const gewGenutzt = () => gewListe().some((g) => [0, 1, 2, 3, 4, 5, 6].some((i) => g.tage[A.plus(A.heute(), -i)]));
  const amGeraet = (d, z) => { const x = new Date(d + 'T00:00:00'); x.setHours(0, A.min(z), 0, 0); return x.getTime(); };
  const stempel = (t) => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < t.length; i += 1) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (b >>> 0).toString(36) + (a >>> 0).toString(36); };
  const nummer = (t) => (t.kal ? 'k_' + stempel(t.t + t.d + t.z) : 'd_' + t.id); // Termine aus Kalendern haben keine feste Nummer
  // w: wann es klingelt, s: wann es beginnt, bis: so lange lohnt sich der Hinweis noch, u: was ein Klick öffnet, h: nur am Handy, sobald eins angemeldet ist
  A.erinnerungen = (tage, alles) => {
    const jetzt = Date.now(), ende = jetzt + tage * TAG, h0 = A.heute(), letzter = A.plus(h0, tage + 1), aus = [];
    const rein = (id, t, x, w, s, bis, h) => { if (bis > jetzt && w < ende) aus.push(Object.assign({ id: id, u: id, t: t, x: x, w: w, s: s, bis: bis }, h ? { h: 1 } : {})); };
    A.alleTermine().forEach((t) => {
      if (!t.z || !t.d || t.d < h0 || t.d > letzter || A.zeitraum(t) || !A.lebt(t.p) || A.abgegeben(t) || (!alles && !E().kal && ausKalender(t))) return;
      const s = amGeraet(t.d, t.z); rein(nummer(t), t.t, A.dataliste(['Um ' + uhr(t.z), t.uhrDort, t.ort]), s - vorlauf() * MIN, s, s + MIN);
    });
    Object.values(A.z.todos).forEach((t) => {
      if (!t.z || !t.d || t.ok || t.ablage || t.d < A.plus(h0, -1) || t.d > letzter || !A.lebt(t.p) || A.abgegeben(t)) return;
      const s = A.augenblick(t.d, t.z, t.zone || A.heimZone()), frist = FRISTWORT.test(t.t), hier = A.dort(s, A.hierZone());
      rein('t_' + t.id, t.t, A.dataliste([(frist ? 'Um ' : 'Jetzt, ') + uhr(hier ? hier.z : t.z), t.p === 'home' ? '' : A.pname(t.p)]), s - (frist ? 60 * MIN : 0), s, frist ? s : s + 3 * MIN);
    });
    // Höchstens drei Tage voraus: Wer die App länger nicht öffnet, soll nicht jeden Abend daran erinnert werden
    if (E().gew !== 0 && !A.checkinZeit('a') && gewGenutzt()) for (let i = 0; i < Math.min(3, tage + 1); i += 1) { const d = A.plus(h0, i), l = offeneGew(d), w = amGeraet(d, '20:00'); if (l.length) rein('gew', 'Heute noch offen', l.map((g) => g.n).join(', '), w, w, w + 3 * MIN); }
    // Der Check-in eine Woche voraus. Danach ist Ruhe, bis die App wieder einmal offen war.
    for (let i = 0; i < Math.min(7, tage + 1); i += 1) ['m', 'a'].forEach((c) => { const d = A.plus(h0, i), z = A.checkinZeit(c); if (!z || A.checkinWar(c, d)) return; const w = amGeraet(d, z), t = A.checkinText(c, d, E().gew !== 0 && gewGenutzt() ? offeneGew(d) : []); rein('checkin', t[0], t[1], w, w, w + 3 * MIN, 1); });
    return aus.sort((a, b) => a.w - b.w || a.id.localeCompare(b.id));
  };

  // Was hinter einer Nachricht steckt
  A.aufEintrag = (u) => {
    if (u === 'checkin') { A.checkinAuf(); return; } // läuft er schon, bleibt er offen
    const m = /^([td])_(.+)$/.exec(u || ''); A.schliesse();
    if (u === 'fokus') A.fokusAuf(); else if (m && m[1] === 't' && A.z.todos[m[2]]) A.todoFrage(m[2]); else if (m && m[1] === 'd' && A.z.termine[m[2]]) A.terminFrage(m[2]); else { const k = /^k_/.test(u || '') && A.alleTermine().find((t) => t.kal && nummer(t) === u); if (k) A.kalTermin(k.id); else A.geh('home'); }
  };

  /* ---------- Solange die App offen ist ---------- */

  const noch = (n) => (n <= 0 ? 'Jetzt' : n === 1 ? 'In einer Minute' : n > 57 && n < 63 ? 'In einer Stunde' : 'In ' + n + ' Minuten');
  A.weckTick = async () => {
    if (A.hier.lies('wecker') === false) return; // auf diesem Gerät abgestellt
    const jetzt = Date.now(), war = A.hier.lies('weckDa', {}), sichtbar = document.visibilityState === 'visible', k = (e) => e.id + '|' + e.w; if (!sichtbar && !['an', 'offen'].includes(stand())) return;
    let neu = A.erinnerungen(1, sichtbar || !!E().kal).filter((e) => e.w <= jetzt + 500 && !war[k(e)] && !(e.h && ((!sichtbar && A.breit() && (G.wecker || {}).n) || document.querySelector('.checkb')))); if (!neu.length) return;
    neu.forEach((e) => { war[k(e)] = e.w; }); for (const x in war) if (war[x] < jetzt - TAG) delete war[x]; A.hier.merk('weckDa', war);
    // Fenster und Service Worker wissen voneinander: Was schon als Nachricht da war, kommt nicht noch einmal
    const g = (await A.db.lies('meta', 'gezeigt').catch(() => null)) || {}; neu = neu.filter((e) => !g[k(e)]); if (!neu.length) return;
    if (A.u.uhr) gong(1);
    if (!sichtbar) { neu.forEach((e) => { g[k(e)] = e.w; }); A.db.merk('gezeigt', g).catch(() => {}); neu.forEach((e) => melde(e.t, e.x, e.id, e.u)); return; }
    const e = neu[neu.length - 1], satz = e.id === 'checkin' ? 'Zeit für deinen Check-in' : e.id === 'gew' ? e.t + ': ' + e.x : noch(Math.round((e.s - jetzt) / MIN)) + ': ' + e.t;
    A.sag(satz + (neu.length > 1 ? ' und ' + (neu.length === 2 ? 'noch etwas' : neu.length - 1 + ' weitere') : ''), { knopf: 'Ansehen', ms: 20000, tu: () => A.aufEintrag(neu.length > 1 ? 'home' : e.u) });
  };
  if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', (e) => { if (e.data && e.data.auf && A.bereit) A.aufEintrag(e.data.auf); });

  /* ---------- Auch, wenn sie zu ist: dieses Gerät beim eigenen Speicher anmelden ---------- */

  let grund = ''; // warum es auf diesem Gerät nur geht, solange die App offen ist
  // ohne: der Browser kann es nicht, gesperrt: dort verboten, aus, offen: nur solange die App offen ist, an
  const stand = A.weckStand = () => {
    if (!('Notification' in window)) return 'ohne';
    if (Notification.permission === 'denied') return 'gesperrt';
    if (A.hier.lies('wecker') !== true || Notification.permission !== 'granted') return 'aus';
    return G.stand !== 'aus' && A.hier.lies('weckziel') && !grund ? 'an' : 'offen';
  };
  const roh = (t) => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  const anmelden = async () => {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) throw new Error('pushweg');
    const s = await A.serverRuf('/wecker'), r = await Promise.race([navigator.serviceWorker.ready, new Promise((_, weg) => setTimeout(() => weg(new Error('pushweg')), 8000))]), k = roh(s.schluessel);
    let abo = await r.pushManager.getSubscription();
    if (abo && String(new Uint8Array(abo.options.applicationServerKey || [])) !== String(k)) { await abo.unsubscribe(); abo = null; } // gehörte zu einem anderen Speicher
    if (!abo) { try { abo = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: k }); } catch (e) { throw new Error('pushweg'); } }
    if (!s.an || A.hier.lies('weckziel') !== abo.endpoint) { await A.serverRuf('/wecker', { ziel: abo.endpoint }); A.hier.merk('weckziel', abo.endpoint); }
    grund = ''; A.hier.merk('weckAm', A.heute()); G.wecker = Object.assign({ liste: '', feed: null }, G.wecker, { n: Math.max(1, (G.wecker || {}).n || 0) });
  };
  const einschalten = async () => {
    grund = ''; if (Notification.permission !== 'granted' && (await Notification.requestPermission()) !== 'granted') { A.hier.merk('wecker', null); return; }
    A.hier.merk('wecker', true); if (G.stand === 'aus') return;
    try { await anmelden(); await schicke(); } catch (e) { grund = e.message; }
  };
  const abstellen = A.weckAus = async () => {
    A.hier.merk('wecker', false); A.hier.merk('weckziel', null); A.hier.merk('weckAm', null);
    try { const r = await navigator.serviceWorker.getRegistration(), abo = r && (await r.pushManager.getSubscription()); if (abo) await abo.unsubscribe(); } catch (e) { /* war nicht angemeldet */ }
    if (G.stand !== 'aus') A.serverRuf('/wecker', { aus: 1 }).catch(() => {});
  };

  /* ---------- Der Speicher bekommt die Liste und den Kalender, sobald sich etwas daran ändert ---------- */

  // Kann der eigene Speicher das schon? Leer heißt ja, sonst steht dort der Grund.
  A.speicherFehlt = () => (G.stand === 'aus' ? 'aus' : G.wecker ? '' : G.stand === 'wartet' ? 'netz' : 'weg');
  const geschickt = {}, neu = (was, s) => { const x = geschickt[was]; if (x && x.s === s && Date.now() - x.am < 10 * MIN) return false; geschickt[was] = { s: s, am: Date.now() }; return true; };
  const kalenderDa = () => Object.keys(A.z.x.kalender || {}).every((id) => A.kal.l.has(id) || A.kal.fehler[id]);
  const schicke = async () => {
    const W = G.wecker, f = F(); if (!W) return; // ein älterer Speicher kann das noch nicht
    if (W.n && (!E().kal || kalenderDa())) {
      const l = A.erinnerungen(14).slice(0, 150).map((e) => Object.assign({ w: e.w, t: e.t, x: e.x, u: e.u, id: e.id }, e.h ? { h: 1 } : {})), s = stempel(JSON.stringify(l));
      if (W.liste !== s && neu('liste', s)) { await A.serverRuf('/wecker', { liste: l, stand: s }); W.liste = s; A.db.merk('weckliste', l).catch(() => {}); }
    }
    if (f && f.m && (!f.kal || kalenderDa())) { const t = A.feedText(), s = stempel(f.m + t); if (W.feed !== s && neu('feed', s)) { await A.serverRuf('/feed', { marke: f.m, text: t, stand: s }); W.feed = s; } }
  };
  let arbeitet = false;
  A.nachAbgleich = async () => {
    if (arbeitet || !A.bereit) return; arbeitet = true;
    try { if (A.hier.lies('wecker') === true && !grund && window.Notification && Notification.permission === 'granted' && (A.hier.lies('weckAm') !== A.heute() || !A.hier.lies('weckziel'))) await anmelden(); } catch (e) { if (e.message !== 'netz') grund = e.message; }
    try { await schicke(); } catch (e) { /* beim nächsten Abgleich wieder */ }
    arbeitet = false; vonClaude();
  };
  // Das Ende der Fokuszeit klingelt nur auf dem Gerät, auf dem sie läuft
  let fokusT = 0;
  A.fokusWeck = () => { if (stand() !== 'an') return; clearTimeout(fokusT); fokusT = setTimeout(() => { const u = A.u.uhr, s = u && A.fokusSatz(u); A.serverRuf('/wecker', { eigene: u && u.rest == null ? [{ w: u.bis, t: s[0], x: s[1], u: 'fokus', id: 'fokus' }] : [] }).catch(() => {}); }, 400); };
  // Was Claude angelegt oder geändert hat, steht einmal kurz da
  const vonClaude = () => {
    const l = (A.z.x.claude || {}).l || [], e = l[l.length - 1], war = A.hier.lies('claudeGesehen', 0); if (!e || e.am <= war) return;
    A.hier.merk('claudeGesehen', e.am); if (Date.now() - e.am < 10 * MIN && document.visibilityState === 'visible') A.sag('Claude: ' + e.t.replace(/^([^:]+): (.+)$/, '$1 „$2“'), { knopf: 'Ansehen', tu: () => A.claudeZeigt(e) });
  };

  /* ---------- Der Kalender fürs Handy ---------- */

  // Termine, To-dos mit Tag und je Weg der nächste Schritt. Nur was eine Uhrzeit hat, klingelt.
  A.feedText = (einmal) => {
    const von = A.plus(A.heute(), -7), bis = A.plus(A.heute(), 400), f = F() || {}, l = [], drin = (d) => d && d >= von && d <= bis;
    A.alleTermine().forEach((t) => {
      if (!drin(t.de || t.d) || t.d > bis || !A.lebt(t.p) || (ausKalender(t) && !f.kal)) return;
      const i = A.dataliste([t.p === 'home' ? '' : A.pname(t.p), t.uhrDort, A.vertritt(t)]), id = nummer(t), ab = A.abgegeben(t); // steht im Kalender, klingelt aber nicht mehr
      if (!t.z || (t.de && t.de > t.d)) { l.push({ id: id, t: t.t, d: t.d, de: t.de, ort: t.ort, i: i }); return; }
      const a = amGeraet(t.d, t.z), e = t.bis ? amGeraet(t.d, t.bis) : a + 60 * MIN; l.push({ id: id, t: t.t, a: a, e: e < a ? e + TAG : e, ort: t.ort, i: i, vor: ab ? null : vorlauf() });
    });
    Object.values(A.z.todos).forEach((t) => {
      if (!drin(t.d) || t.ok || t.ablage || !A.lebt(t.p) || A.abgegeben(t)) return; const i = t.p === 'home' ? '' : A.pname(t.p);
      if (!t.z) { if (t.d >= A.heute()) l.push({ id: 't_' + t.id, t: t.t, d: t.d, i: i }); return; }
      const a = A.augenblick(t.d, t.z, t.zone || A.heimZone()); l.push({ id: 't_' + t.id, t: t.t, a: a, e: a + (t.min || 15) * MIN, i: i, vor: FRISTWORT.test(t.t) ? 60 : 0 });
    });
    A.naechstePunkte().forEach((x) => { if (drin(x.e.d) && x.e.d >= A.heute()) l.push({ id: 'w_' + x.w.id + '_' + (x.e.id || x.i), t: x.e.t, d: x.e.d, i: x.s.name }); });
    // In China ersetzt der Kalender auch die Nachricht zum Check-in, der Link darin öffnet ihn
    if (!einmal && A.inChina()) for (let i = 0; i < 30; i += 1) ['m', 'a'].forEach((c) => { const d = A.plus(A.heute(), i), z = A.checkinZeit(c); if (!z || A.checkinWar(c, d)) return; const a = amGeraet(d, z); l.push({ id: 'c_' + c + d, t: c === 'm' ? 'Check-in am Morgen' : 'Check-in am Abend', a: a, e: a + 10 * MIN, vor: 0, i: location.origin + location.pathname + '#auf=checkin' }); });
    const wann = (t) => (t.a ? new Date(t.a).toISOString() : t.d) + t.id; return A.icsText('Alex OS', l.sort((a, b) => (wann(a) < wann(b) ? -1 : 1)), !einmal);
  };
  const feedNeu = (kal) => { const b = crypto.getRandomValues(new Uint8Array(32)); return { m: btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), kal: kal ? 1 : 0 }; };
  const jetztSchicken = async () => { delete geschickt.feed; if (G.wecker) G.wecker.feed = null; await schicke(); };
  A.feedAn = () => !!(F() && G.stand !== 'aus');
  A.feedBlatt = () => {
    const kiste = h('div.verb'), info = h('p.fehl', { role: 'alert' }), handy = /Android/.test(navigator.userAgent) || !A.breit();
    const setz = async (f, was) => { const fehlt = f && A.speicherFehlt(); if (fehlt) { info.textContent = A.serverWort({ message: fehlt }); return; } A.tu(was, (z) => { if (f) z.x.einst.feed = f; else delete z.x.einst.feed; }); info.textContent = ''; try { if (f) await jetztSchicken(); else await A.serverRuf('/feed', { aus: 1 }); } catch (e) { info.textContent = A.serverWort(e); } };
    const datei = () => { A.ladeRunter('Alex OS.ics', A.feedText(true), 'text/calendar'); A.sag('Kalenderdatei gesichert'); };
    const kalSchalter = () => h('label.zl.xt', ic('calendar-days'), h('span', h('b', 'Auch Termine aus Google und Uni'), h('small', 'Sinnvoll in China, dort gleicht Google nicht ab')), h('input.kipp', { type: 'checkbox', role: 'switch', checked: !!F().kal, 'aria-label': 'Auch Termine aus Google und Uni', 'data-fk': 'fkal', onchange: (e) => setz(Object.assign({}, F(), { kal: e.target.checked ? 1 : 0 }), 'Kalender fürs Handy') }));
    const mal = () => {
      const an = A.feedAn(), link = an ? G.server.replace(/^https?:/, '') + '/kalender/' + F().m + '.ics' : '';
      kiste.replaceChildren(...[h('p.s', 'Deine Termine und To-dos stehen dann auch in der Kalender-App deines Handys und klingeln dort. Das geht auch in China, wo Nachrichten aus dem Browser nicht ankommen.'),
        G.stand === 'aus' ? [h('p.s.ab', 'Damit sich der Kalender selbst aktuell hält, braucht es deinen eigenen Speicher. Ohne ihn geht eine Datei, die du einmal in den Kalender einspielst.'), h('div.reihe', h('button.pill.go', { type: 'button', onclick: () => { b.zu(); A.geraete(); } }, 'Speicher einrichten'), h('button.pill', { type: 'button', onclick: datei }, ic('download'), 'Datei sichern'))]
          : !an ? h('div.reihe', h('button.pill.go', { type: 'button', 'data-fk': 'fan', onclick: () => setz(feedNeu(A.inChina()), 'Kalender fürs Handy') }, 'Einschalten'), h('button.pill', { type: 'button', onclick: datei }, ic('download'), 'Nur eine Datei'))
            : [h('ol.schr', h('li', h('b', 'ICSx⁵ installieren'), h('small', 'Eine kleine App, die Kalender abonniert. Bei F-Droid kostenlos.'), h('div.reihe', h('a.pill', { href: 'https://play.google.com/store/apps/details?id=at.bitfire.icsdroid', target: '_blank', rel: 'noopener' }, 'Play Store', ic('external-link')), h('a.pill', { href: 'https://f-droid.org/de/packages/at.bitfire.icsdroid/', target: '_blank', rel: 'noopener' }, 'F-Droid', ic('external-link')))),
              h('li', h('b', 'Kalender abonnieren'), h('small', handy ? 'Öffnet ICSx⁵ mit deinem Link. Dort „Weiter“ tippen und den Abstand auf eine Stunde stellen.' : 'Am einfachsten öffnest du dieses Fenster am Handy, dort genügt ein Tipp. Sonst fügst du den Link in ICSx⁵ ein.'), h('div.reihe', handy ? h('a.pill.go', { href: 'webcals:' + link }, 'In ICSx⁵ öffnen') : '', h('button.pill', { type: 'button', onclick: () => A.kopiere('https:' + link, 'Link') }, ic('copy'), 'Link kopieren')))),
              kalSchalter(), h('p.x', 'Wer den Link kennt, sieht diese Einträge. Gib ihn nicht weiter.'), h('div.reihe', h('button.lnk', { type: 'button', onclick: () => { setz(feedNeu(F().kal), 'Neuer Link'); A.sag('Der alte Link gilt nicht mehr'); } }, ic('refresh-cw'), 'Neuer Link'), h('button.lnk', { type: 'button', onclick: () => setz(null, 'Kalender fürs Handy aus') }, 'Abstellen'))], info].flat());
    };
    mal(); A.beiMale.add(mal); const b = A.blatt({ titel: 'Kalender fürs Handy', klasse: 'klein', inhalt: kiste, beimZu: () => A.beiMale.delete(mal) });
  };

  /* ---------- Das Fenster „Erinnerungen“ ---------- */

  A.weckSatz = (kurz) => {
    const s = stand(), app = A.alsApp();
    if (s === 'an') return A.inChina() ? 'In China kommen sie nur, solange Alex OS offen ist' : kurz ? 'An, auch wenn Alex OS zu ist' : 'Auch wenn Alex OS zu ist';
    if (s === 'offen') return grund === 'pushweg' ? 'Nur solange Alex OS offen ist, dieser Browser lässt nicht mehr zu' : grund ? A.serverWort({ message: grund }) : G.stand === 'aus' ? 'Nur solange Alex OS offen ist. Mit deinem eigenen Speicher auch, wenn es zu ist.' : 'Nur solange Alex OS offen ist';
    if (s === 'ohne') return 'Dieser Browser kann keine Nachrichten zeigen';
    if (s === 'gesperrt') return kurz ? 'Im Browser gesperrt' : A.breit() ? 'Im Browser gesperrt. Klicke links neben der Adresse auf das Symbol und erlaube Benachrichtigungen.' : app ? 'Gesperrt. Halte das Symbol von Alex OS gedrückt, tippe auf „App-Info“ und erlaube Benachrichtigungen.' : 'Im Browser gesperrt. Tippe links neben der Adresse auf das Symbol, dann auf „Berechtigungen“.';
    return kurz ? 'Aus auf diesem Gerät' : 'Termine, To-dos mit Uhrzeit, Check-in und das Ende der Fokuszeit';
  };
  A.erinnerBlatt = (gleich) => {
    const kiste = h('div.verb'); let laeuft = false;
    const setz = (k, v) => { A.tu('Erinnerungen', (z) => { z.x.einst.erinnern = Object.assign({}, z.x.einst.erinnern, { [k]: v }); }); if (G.wecker) schicke().catch(() => {}); };
    const kipp = (icon, t, s, an, tu, mehr) => h('label.zl.xt', ic(icon), h('span', h('b', t), h('small', s)), h('input.kipp', Object.assign({ type: 'checkbox', role: 'switch', checked: an, 'aria-label': t, 'data-fk': 'w' + icon, onchange: (e) => tu(e.target.checked) }, mehr || {})));
    const um = async (an) => { laeuft = true; mal(); try { if (an) await einschalten(); else await abstellen(); } catch (e) { grund = 'pushweg'; } laeuft = false; mal(); };
    const mal = () => {
      const s = stand(), an = s === 'an' || s === 'offen', fk = document.activeElement && kiste.contains(document.activeElement) ? document.activeElement.dataset.fk : '';
      kiste.replaceChildren(...[kipp(an ? 'bell' : 'bell-off', 'Auf diesem Gerät erinnern', laeuft ? 'Einen Moment …' : A.weckSatz(), an, um, { disabled: laeuft || s === 'ohne' || s === 'gesperrt', 'data-fk': 'wan' }),
        s === 'an' ? h('div.reihe.wprobe', h('button.mini', { type: 'button', 'data-fk': 'wprobe', onclick: async (e) => { const k = e.currentTarget; k.disabled = true; try { await A.serverRuf('/wecker', { probe: 1 }); A.sag('Unterwegs, sie kommt gleich an'); } catch (x) { A.sag(A.serverWort(x)); } k.disabled = false; } }, 'Probe schicken')) : '',
        A.inChina() && !A.feedAn() ? h('button.zl', { type: 'button', onclick: () => { b.zu(); A.feedBlatt(); } }, ic('calendar-sync'), h('span', h('b', 'Kalender fürs Handy einrichten'), h('small', 'Der klingelt auch in China')), ic('chevron-right')) : '',
        h('h4', 'Gilt auf allen Geräten'),
        h('div.zl', ic('timer'), h('span', h('b', 'Termine'), h('small', 'To-dos klingeln pünktlich, Fristen eine Stunde vorher')), h('select.ein.wvor', { 'aria-label': 'Termine, wie lange vorher', 'data-fk': 'wvor', onchange: (e) => setz('vor', +e.target.value) }, [[0, 'genau dann'], [5, '5 Min. vorher'], [10, '10 Min. vorher'], [15, '15 Min. vorher'], [30, '30 Min. vorher'], [60, '1 Std. vorher']].map((x) => h('option', { value: x[0], selected: x[0] === vorlauf() }, x[1])))),
        Object.keys(A.z.x.kalender || {}).length || Object.values(A.z.termine).some((t) => t.kopie) ? kipp('calendar-days', 'Auch Termine aus Google und Uni', 'Nur nötig, wenn dein Handy-Kalender nicht selbst klingelt', !!E().kal, (v) => setz('kal', v ? 1 : 0)) : '',
        [['m', 'sun', 'Check-in am Morgen', 'Was steht an?', 5, 12], ['a', 'moon', 'Check-in am Abend', 'Was war, was kommt?', 17, 24]].map((c) => { const z = A.checkinZeit(c[0]), l = Array.from({ length: (c[5] - c[4]) * 2 }, (_, i) => A.uhr(c[4] * 60 + i * 30).padStart(5, '0')); return h('div.zl', ic(c[1]), h('span', h('b', c[2]), h('small', c[3])), h('select.ein.wvor', { 'aria-label': c[2] + ', Uhrzeit', 'data-fk': 'wci' + c[0], onchange: (e) => setz('ci', Object.assign({ m: A.checkinZeit('m'), a: A.checkinZeit('a') }, { [c[0]]: e.target.value })) }, [''].concat(l.includes(z) || !z ? l : l.concat(z).sort()).map((x) => h('option', { value: x, selected: x === z }, x ? x.replace(/^0/, '') + ' Uhr' : 'aus')))); }),
        gewListe().length ? kipp('repeat', 'Offene Gewohnheiten', A.checkinZeit('a') ? 'Stehen mit im Check-in am Abend' : 'Einmal um 20 Uhr, falls etwas offen ist', E().gew !== 0, (v) => setz('gew', v ? 1 : 0)) : ''].flat().filter(Boolean));
      const e = fk && kiste.querySelector('[data-fk="' + fk + '"]'); if (e) e.focus({ preventScroll: true });
    };
    if (gleich && stand() === 'aus') um(true); else mal();
    A.beiMale.add(mal); const b = A.blatt({ titel: 'Erinnerungen', klasse: 'klein', inhalt: kiste, beimZu: () => A.beiMale.delete(mal) });
  };
  // Einmal je Gerät: Wer zum ersten Mal etwas mit Uhrzeit anlegt oder am Handy einen Check-in macht, wird gefragt, ob es klingeln soll
  A.weckAngebot = (frage) => { if (!A.bereit || stand() !== 'aus' || A.hier.lies('wecker') != null || A.hier.lies('weckFrage') || A.inChina()) return; A.hier.merk('weckFrage', 1); A.sagDann(3200, frage || 'Soll Alex OS dich daran erinnern?', { knopf: 'Ja', ms: 12000, tu: () => A.erinnerBlatt(true) }); };
  // In China einmal ein Hinweis auf Home, am Handy
  A.chinaBand = () => (A.inChina() && !A.breit() && !F() && !A.hier.lies('chinaBand') ? h('div.band.neu', ic('calendar-sync'), h('p', h('b', 'Hier klingelt nur dein Kalender.'), h('span', 'Nachrichten aus dem Browser kommen in China nicht an.')), h('button.mini', { type: 'button', onclick: () => A.feedBlatt() }, 'Einrichten'), h('button.ik', { type: 'button', 'aria-label': 'Hinweis schließen', onclick: () => { A.hier.merk('chinaBand', 1); A.male(); } }, ic('x'))) : null);
})();
