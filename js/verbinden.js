/* Alex OS: Verbindungen. Ein Fenster für alles, was außerhalb dieses Geräts liegt, und die Anbindung an Claude. */
'use strict';
(() => {
  const G = A.abgleich, vorhin = (t) => { const m = Math.round((A.jetzt() - t) / 6e4); return m < 2 ? 'gerade eben' : m < 60 ? 'vor ' + m + ' Minuten' : m < 1440 ? 'vor ' + (Math.round(m / 60) === 1 ? 'einer Stunde' : Math.round(m / 60) + ' Stunden') : A.wann(A.iso(new Date(t))); };
  const claudeGeraet = (r) => ((r && r.geraete) || []).find((g) => g.art === 'claude') || null;

  A.verbindungen = () => {
    const kiste = h('div.verb'); let r = null; // was der Speicher über die Geräte weiß
    const zeile = (icon, t, s, an, tu) => h('button.zl.xt', { type: 'button', 'data-fk': 'v' + icon, onclick: () => { b.zu(); tu(); } }, ic(icon), h('span', h('b', t), h('small', s)), h('i.vja' + (an ? '.an' : ''), ic(an ? 'check' : 'chevron-right')));
    const mal = () => {
      const aus = G.stand === 'aus', K = Object.values(A.z.x.kalender || {}), g = ((r && r.geraete) || []).filter((x) => x.art !== 'claude' && !x.gesperrt).length, c = claudeGeraet(r), w = A.weckStand(), an = ['an', 'offen'].includes(w);
      kiste.replaceChildren(...[aus ? h('div.verst', h('b', 'Zuerst dein eigener Speicher'), h('p', 'Er liegt im Netz, gehört nur dir und kostet nichts. Einmal einrichten dauert etwa fünf Minuten, danach geht hier alles.'), h('button.pill.go', { type: 'button', 'data-erst': '1', onclick: () => { b.zu(); A.geraete(); } }, 'Einrichten')) : '',
        zeile('monitor-smartphone', 'Laptop und Handy', aus ? 'Noch nicht verbunden' : A.dataliste([g ? (g === 1 ? 'erst dieses Gerät' : g + ' Geräte') : '', A.abgleichSatz()]), !aus && g !== 1, () => A.geraete()),
        aus || A.amZiel() ? '' : zeile('globe', 'Eigene Adresse', A.neueAdresse() ? A.neueAdresse() + (A.hier.lies('umzug') ? ', dieses Gerät ist umgezogen' : ', dieses Gerät noch nicht') : 'Damit Alex OS auch in China läuft', !!A.hier.lies('umzug'), () => (A.hier.lies('umzug') ? A.umgezogen() : A.umzugBlatt())),
        zeile('calendar-days', 'Kalender', K.length ? K.map((k) => k.n).join(', ') : 'Termine aus Google und Uni, nur zum Lesen', K.length > 0 && !aus, () => A.kalenderBlatt()),
        zeile(an ? 'bell' : 'bell-off', 'Erinnerungen', A.weckSatz(true), an, () => A.erinnerBlatt()),
        zeile('calendar-sync', 'Kalender fürs Handy', A.feedAn() ? 'An' : 'Damit es auch in China klingelt', A.feedAn(), () => A.feedBlatt()),
        zeile('bot', 'Claude', A.inChina() ? 'Macht Pause, solange du in China bist' : c ? 'Verbunden, zuletzt ' + vorhin(c.zuletzt) : 'Liest mit und legt an, wenn du es sagst', !!c, () => A.claudeBlatt())].filter(Boolean));
    };
    mal(); A.beiMale.add(mal); const b = A.blatt({ titel: 'Verbindungen', klasse: 'klein', inhalt: kiste, beimZu: () => A.beiMale.delete(mal) });
    if (G.stand !== 'aus') A.serverRuf('/geraete').then((x) => { r = x; if (b.el.open) mal(); }, () => {});
  };

  /* ---------- Claude: einmal verbinden, danach genügt ein Satz im Chat ---------- */

  const BEISPIELE = [A.entwurfSatz, 'Was steht diese Woche an?', 'Mach aus diesen Notizen To-dos mit Tag und Projekt.', 'Lies mein Whiteboard und schlag vor, was davon ein To-do werden soll.'];
  // Was Claude getan hat, mit einem Tipp ansehen
  const entw = (x) => /^\d+ Entwürfe/.test(x.t);
  A.claudeZeigt = (x) => { if (entw(x)) A.entwuerfeAuf(); else if (x.n.length === 1) A.aufEintrag(x.n[0]); else A.claudeBlatt(); };
  A.claudeBlatt = () => {
    const kiste = h('div.verb', h('p.s', 'Einen Moment …')), info = h('p.fehl', { role: 'alert' }); let code = null, uhrT = null, schonDa = false;
    const adresse = () => G.server + '/mcp', fehler = (e) => { info.textContent = A.serverWort(e); };
    const holeCode = async () => { info.textContent = ''; try { code = await A.serverRuf('/claude', {}); mal(null); schau(); } catch (e) { fehler(e); } };
    // Sobald Claude den Code eingelöst hat, zeigt das Fenster es von selbst
    const schau = () => { if (uhrT) return; uhrT = h('span', { hidden: true }); kiste.after(uhrT); let n = 0; A.jede(uhrT, 1000, async () => { n += 1; if (code && Date.now() > code.bis) { code = null; mal(null); } if (n % 4 || !code) return; try { const c = claudeGeraet(await A.serverRuf('/geraete')); if (c && b.el.open) { code = null; mal(c); A.sag('Claude ist verbunden'); } } catch (e) { /* nächstes Mal */ } }); };
    const schritte = () => [h('p.s', 'Danach kannst du in jedem Chat nach deinem Tag fragen, To-dos und Termine anlegen oder Mails vorbereiten lassen. Claude löscht nichts und verschickt nichts. Meeting-Notizen liest Claude mit, Interviews und der Text deiner Thesis bleiben zu.'),
      h('ol.schr', h('li', h('b', 'Adresse kopieren'), h('small.x', adresse()), h('button.pill', { type: 'button', 'data-fk': 'cad', onclick: () => A.kopiere(adresse(), 'Adresse') }, ic('copy'), 'Kopieren')),
        h('li', h('b', 'Bei Claude eintragen'), h('small', 'Dort einen eigenen Connector hinzufügen („Add custom connector“), „Alex OS“ nennen, die Adresse einfügen und danach auf „Connect“ gehen.'), h('a.pill', { href: 'https://claude.ai/customize/connectors', target: '_blank', rel: 'noopener' }, 'Claude öffnen', ic('external-link'))),
        h('li', h('b', 'Code eingeben'), h('small', code ? 'Er gilt zehn Minuten und genau einmal.' : 'Claude öffnet eine Seite von Alex OS und fragt danach.'), code ? h('p.rcode', { 'aria-live': 'polite' }, h('span', code.code.slice(0, 4)), h('span', code.code.slice(4))) : h('button.pill', { type: 'button', 'data-fk': 'cco', onclick: holeCode }, 'Code zeigen')))];
    const fertig = (c) => { const L = ((A.z.x.claude || {}).l || []).slice().reverse(); const n = A.entwurfZahl(); return [h('p.s', 'Verbunden, zuletzt ' + vorhin(c.zuletzt) + '.' + (n ? ' In zwei Wochen hast du ' + (n === 1 ? 'eine Mail' : n + ' Mails') + ' aus Entwürfen verschickt.' : '') + ' Das kannst du in jedem Chat sagen:'),
      h('div.sagb', BEISPIELE.map((t) => h('button.zl', { type: 'button', onclick: () => A.kopiere(t, 'Satz') }, h('span', '„' + t + '“'), ic('copy')))),
      A.abgleich.wecker && !(A.abgleich.wecker.f >= 4) ? A.speicherAlt() : '',
      h('label.zl.xt', ic('contact'), h('span', h('b', 'Kontakte mitlesen'), h('small', 'Sonst sieht Claude keine Namen aus dem Kontaktbuch')), h('input.kipp', { type: 'checkbox', role: 'switch', checked: !!(A.z.x.einst.claude || {}).leute, 'aria-label': 'Kontakte mitlesen', 'data-fk': 'cle', onchange: (e) => A.tu('Claude und Kontakte', (z) => { z.x.einst.claude = { leute: e.target.checked ? 1 : 0 }; }) })),
      L.length ? h('h4', 'Zuletzt gemacht') : '', ...L.slice(0, 6).map((x) => h('button.zl', { type: 'button', disabled: x.n.length !== 1 && !entw(x), onclick: () => A.claudeZeigt(x) }, h('span', h('b', x.t), h('small', vorhin(x.am))))),
      h('div.reihe', h('button.lnk', { type: 'button', onclick: () => trenne(c) }, ic('unlink'), 'Claude trennen'))]; };
    const trenne = async (c) => { try { await A.serverRuf('/geraete', { claudeWeg: c.id }); mal(null); A.sag('Claude ist getrennt'); } catch (e) { fehler(e); } };
    let letzter = null; const mal = (c) => { letzter = c; schonDa = true; kiste.replaceChildren(...(c ? fertig(c) : schritte())); };
    const neu = () => { if (schonDa && letzter) mal(letzter); };
    const b = A.blatt({ titel: 'Claude', klasse: 'klein', inhalt: [kiste, info], beimZu: () => A.beiMale.delete(neu) }); A.beiMale.add(neu);
    if (A.inChina()) { kiste.replaceChildren(h('p', 'Claude ist in China nicht erreichbar und macht so lange Pause. Alles andere läuft weiter. Sobald du woanders bist, geht es hier weiter.')); return; }
    const fehlt = A.speicherFehlt();
    if (fehlt) { kiste.replaceChildren(h('p', fehlt === 'aus' ? 'Claude liest und schreibt über deinen eigenen Speicher. Den richtest du zuerst ein.' : A.serverWort({ message: fehlt })), fehlt === 'aus' ? h('div.reihe', h('button.pill.go', { type: 'button', onclick: () => { b.zu(); A.geraete(); } }, 'Speicher einrichten')) : ''); return; }
    A.serverRuf('/geraete').then((r) => mal(claudeGeraet(r)), (e) => { kiste.replaceChildren(); fehler(e); });
  };
})();
