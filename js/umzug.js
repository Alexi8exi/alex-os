/* Alex OS: Umziehen auf die eigene Adresse. Dort liefert der eigene Speicher auch die App aus, das hilft, wo GitHub gesperrt ist.
   Die alte Adresse gleicht weiter ab, damit nichts verloren geht. Sie klingelt nur nicht mehr und zeigt auf die neue. */
'use strict';
(() => {
  const G = A.abgleich, rein = (t) => String(t || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/[/?#\s].*$/, ''), bekannt = () => A.z.x.einst.adresse || '';
  A.amZiel = () => G.stand !== 'aus' && G.server === location.origin; // läuft schon unter der eigenen Adresse
  A.neueAdresse = () => (A.amZiel() ? '' : bekannt());

  // Was am neuen Ort noch einmal eingeschaltet werden muss, weil es zur Adresse gehört und nicht zu den Daten
  const REST = {
    a: ['smartphone', 'Als App ablegen', 'Danach öffnest du das neue Symbol, dort geht es weiter', () => A.alsApp(), () => { if (A.installierbar()) A.installiere(); else A.sag(A.breit() ? 'Klick rechts in der Adresszeile auf „Installieren“' : 'Tippe oben auf ⋮, dann auf „Zum Startbildschirm hinzufügen“. Fehlt das, erst auf „In Chrome öffnen“.', { knopf: 'Gut', ms: 20000, tu: () => {} }); }],
    w: ['bell', 'Erinnerungen einschalten', 'Der Browser fragt je Adresse einmal', () => ['an', 'offen'].includes(A.weckStand()), () => A.erinnerBlatt(true)],
    k: ['calendar-sync', 'Kalender neu abonnieren', 'Der alte Link geht in China nicht. Lösch ihn danach in ICSx⁵.', () => false, () => { ab('k'); A.feedBlatt(); }],
    s: ['folder-down', 'Tägliche Sicherung', 'Wähl den Ordner noch einmal', async () => !!(await A.db.lies('meta', 'ordner')), () => A.ordnerWahl()],
    p: ['key-round', 'Passkey anlegen', 'Der alte gilt nur an der alten Adresse', () => false, () => { ab('p'); A.geraete(); }]
  };
  const ab = (k) => A.hier.merk('umzugRest', (A.hier.lies('umzugRest') || '').replace(k, '') || null);
  const nimmt = async () => {
    const r = await A.serverRuf('/geraete').catch(() => null), ordner = await A.db.lies('meta', 'ordner').catch(() => null);
    return (!A.breit() || A.alsApp() ? 'a' : '') + (A.hier.lies('wecker') === true ? 'w' : '') + (!A.breit() && A.feedAn() ? 'k' : '') + (ordner ? 's' : '') + (r && r.passkeys.includes(r.ich) ? 'p' : '');
  };

  /* ---------- An der alten Adresse ---------- */

  A.umzugBlatt = () => {
    const kiste = h('div.verb'), info = h('p.fehl', { role: 'alert' }), feld = h('input.ein', { type: 'text', inputmode: 'url', placeholder: 'deine-adresse.com', 'aria-label': 'Deine eigene Adresse', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', value: bekannt(), 'data-fk': 'uad' });
    const eingabe = () => kiste.replaceChildren(h('p.s', 'Unter deiner eigenen Adresse läuft Alex OS auch dort, wo GitHub gesperrt ist. Deine Daten und dein Stil ziehen mit.'),
      h('form.reihe', { onsubmit: (e) => { e.preventDefault(); pruefe(); } }, feld, h('button.pill.go', { type: 'submit', 'data-fk': 'uweiter' }, 'Weiter')),
      h('details.mehr', h('summary', 'Noch keine Adresse', ic('chevron-down')), h('p.s', 'Öffne bei Cloudflare den Worker „alex-os-speicher“, dann „Domains“ und „Purchase Domain“. Verbunden ist sie danach von selbst.'), h('a.pill', { href: 'https://dash.cloudflare.com/?to=/:account/workers-and-pages', target: '_blank', rel: 'noopener' }, 'Cloudflare öffnen', ic('external-link'))));
    const pruefe = async () => {
      const a = rein(feld.value); info.textContent = ''; if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+(:\d+)?$/.test(a)) { info.textContent = 'Schreib nur die Adresse, zum Beispiel deine-adresse.com.'; return; }
      b.el.classList.add('arbeitet');
      try {
        const da = await A.serverRuf('/stand', undefined, { server: 'https://' + a, offen: true, frist: 12000 }).catch(() => ({})); if (!da.alexos) throw new Error('nochnicht');
        const [c, l, rest] = await Promise.all([A.serverRuf('/code', {}), A.serverRuf('/geraete'), nimmt()]); if (!b.el.open) return;
        if (bekannt() !== a) A.leise('adresse', () => { A.z.x.einst.adresse = a; });
        weiter(a, c, new Set(l.geraete.map((g) => g.id)), rest);
      } catch (e) { eingabe(); info.textContent = e.message === 'nochnicht' ? 'Unter „' + a + '“ antwortet Alex OS noch nicht. Nach dem Kauf dauert das ein paar Minuten.' : A.serverWort(e); }
      b.el.classList.remove('arbeitet');
    };
    const weiter = (a, c, kannte, rest) => {
      const stand = h('p.s', 'Dort tippst du auf „Verbinden“. Danach ist alles da, auch hier geht nichts verloren.');
      const fertig = async (l) => { A.hier.merk('umzug', a); b.zu(); A.male(); A.umgezogen(); if (A.hier.lies('wecker') === true) A.weckAus(); const ich = l && l.geraete.find((g) => g.id === l.ich); if (ich && !/alte Adresse/.test(ich.name)) A.serverRuf('/geraete', { name: ich.name.slice(0, 25) + ', alte Adresse' }).catch(() => {}); };
      kiste.replaceChildren(stand, h('div.reihe', h('a.pill.go', { href: 'https://' + a + '/#verbinden=' + c.code + '@' + a + ';' + rest, target: '_blank', rel: 'noopener', 'data-fk': 'uauf' }, a + ' öffnen', ic('external-link')), h('span.sp'), h('button.lnk', { type: 'button', 'data-fk': 'uschon', onclick: async () => fertig(await A.serverRuf('/geraete').catch(() => null)) }, 'Schon erledigt'))); kiste.querySelector('a').focus();
      A.jede(stand, 3000, async () => {
        if (Date.now() + A.speicher.versatz > c.bis) { eingabe(); info.textContent = 'Das hat zu lange gedauert. Tippe noch einmal auf „Weiter“.'; return; }
        const l = await A.serverRuf('/geraete').catch(() => null); if (!l || !b.el.open || !l.geraete.some((g) => !kannte.has(g.id) && g.art !== 'claude')) return;
        kannte = new Set(l.geraete.map((g) => g.id)); fertig(l);
      });
    };
    eingabe(); const b = A.blatt({ titel: 'Eigene Adresse', klasse: 'klein', inhalt: [kiste, info] }); if (bekannt()) pruefe();
  };
  A.umgezogen = () => {
    const a = A.hier.lies('umzug'); if (!a || A.amZiel()) return;
    const b = A.blatt({ titel: 'Alex OS ist umgezogen', klasse: 'klein', inhalt: [h('p', 'Auf diesem Gerät öffnest du ab jetzt ', h('b', a), '.'), h('p.s', A.breit() ? 'Leg dir dort ein Lesezeichen an. Was du hier schreibst, kommt trotzdem an.' : 'Lösch das alte Symbol vom Startbildschirm, sonst landest du wieder hier. Was du hier schreibst, kommt trotzdem an.')], fuss: [h('button.lnk', { type: 'button', onclick: () => b.zu() }, 'Hier weiter'), h('span.sp'), h('a.pill.go', { href: 'https://' + a + '/', 'data-erst': '1', 'data-fk': 'uhin' }, 'Öffnen')] });
  };
  A.umzugBand = () => { const a = A.neueAdresse(); return a && G.stand !== 'aus' && !A.hier.lies('umzug') && !A.hier.lies('umzugSpaeter') ? h('div.band.neu', ic('globe'), h('p', h('b', 'Alex OS hat jetzt eine eigene Adresse.'), h('span', a)), h('button.mini', { type: 'button', 'data-fk': 'umz', onclick: () => A.umzugBlatt() }, 'Umziehen'), h('button.ik', { type: 'button', 'aria-label': 'Hinweis schließen', onclick: () => { A.hier.merk('umzugSpaeter', 1); A.male(); } }, ic('x'))) : null; };

  /* ---------- Am neuen Ort: was noch fehlt, bis alles erledigt ist ---------- */

  A.umzugRest = async (r) => {
    if (r != null) A.hier.merk('umzugRest', r.replace(/[^awksp]/g, '') || null);
    const kiste = h('div.verb'); let b = null;
    const mal = async () => {
      const da = A.hier.lies('umzugRest') || '', l = await Promise.all([...da].map(async (k) => [k, REST[k], await Promise.resolve(REST[k][3]()).catch(() => false)])); l.forEach((x) => { if (x[2]) ab(x[0]); });
      let offen = l.filter((x) => !x[2]); if (!offen.length) { if (b) b.zu(); if (b || r != null) A.sag(b ? 'Umzug fertig' : 'Verbunden'); return false; }
      if (offen[0][0] === 'a') offen = [offen[0]]; // Rechte wie Nachrichten gehören zur App, deshalb kommt sie zuerst
      kiste.replaceChildren(h('p.s', offen[0][0] === 'a' ? 'Deine Daten sind da. Jetzt fehlt noch das Symbol.' : 'Deine Daten sind da. Das hier gehört zur Adresse, schalte es noch einmal ein.'), ...offen.map(([k, x]) => h('button.zl.xt', { type: 'button', 'data-fk': 'ur' + k, onclick: () => { x[4](); } }, ic(x[0]), h('span', h('b', x[1]), h('small', x[2])), h('i.vja', ic('chevron-right'))))); return true;
    };
    if (!(await mal())) return;
    b = A.blatt({ titel: 'Fast fertig', klasse: 'klein', inhalt: kiste, fuss: [h('span.sp'), h('button.pill', { type: 'button', onclick: () => { A.hier.merk('umzugRest', null); b.zu(); } }, 'Brauche ich nicht')] });
    A.jede(kiste, 1500, () => { if (b.el.open && document.visibilityState === 'visible') mal(); });
  };
})();
