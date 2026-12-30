/* Alex OS: Entwürfe von Claude. Sie liegen am To-do selbst, in t.cl:
   {p: so viel Prozent nimmt Claude ab, zu und n: Titel und Länge der Notiz dabei, am, a: mail oder text, an, b: Betreff, x: Text, r: was dir bleibt}.
   Von hier kommt dazu: raus (geöffnet), ab (Tage, an denen eine Mail hinausging), alt (ihr Text), w (so soll Claude es neu schreiben), weg (verworfen).
   Verschickt wird hier nichts. Der Knopf öffnet nur deine Mail-App mit dem fertigen Text. */
'use strict';
(() => {
  const SATZ = 'Bereite Entwürfe für meine neuen To-dos vor.', MAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/, WEGE = { app: 'Mail', gmail: 'Gmail', outlook: 'Outlook' }, letzte = (c) => ((c || {}).ab || []).slice(-1)[0] || '';
  A.entwurfSatz = SATZ;

  /* ---------- Wie es um einen Entwurf steht ---------- */

  // da: liegt bereit. raus: geöffnet, aber noch nicht gesagt, ob die Mail weg ist. wartet: verschickt, die Antwort steht aus.
  A.entwurfStand = (t) => { const c = t.cl; return !c || t.ok || t.ablage ? '' : c.x ? (c.raus ? 'raus' : 'da') : letzte(c) ? 'wartet' : ''; };
  A.entwurfWort = (t) => { const s = t.cl ? A.entwurfStand(t) : ''; return s === 'da' ? 'Entwurf ' + t.cl.p + ' %' : s === 'raus' ? 'abgeschickt?' : s === 'wartet' ? 'nachfassen' : ''; };
  const alle = (was) => Object.values(A.z.todos).filter((t) => t.cl && A.entwurfStand(t) === was && A.lebt(t.p));
  // Zuerst, was du geöffnet und noch nicht bestätigt hast. Dann das, was Claude dir am weitesten abnimmt.
  const bereit = () => alle('raus').concat(alle('da').sort((a, b) => b.cl.p - a.cl.p || (a.d || '9').localeCompare(b.d || '9')));
  // Was Claude dir abnehmen könnte, wenn mehr in der Notiz stünde
  const fehltWas = () => Object.values(A.z.todos).filter((t) => t.cl && !t.ok && !t.ablage && t.cl.r && t.cl.p >= 30 && !t.cl.x && !t.cl.weg && !letzte(t.cl) && A.lebt(t.p)).sort((a, b) => b.cl.p - a.cl.p).slice(0, 5);
  // So viele Mails aus Entwürfen gingen in den letzten zwei Wochen hinaus
  A.entwurfZahl = () => { const ab = A.plus(A.heute(), -14); return Object.values(A.z.todos).reduce((n, t) => (t.cl ? n + (t.cl.ab || []).filter((d) => d > ab).length + (t.ok > ab && t.cl.raus ? 1 : 0) : n), 0); };

  /* ---------- An wen, und womit ---------- */

  const adresse = (p) => (MAIL.exec(String(p.k || '')) || [])[0] || '', worte = (t) => String(t || '').toLowerCase().split(/[\s.]+/).filter((w) => w.length > 2);
  // Aus einem Namen wird die Adresse aus dem Kontaktbuch, aber nur, wenn der ganze Name passt. Sonst wählst du selbst.
  const wem = (an) => String(an || '').split(/[,;]/).map((x) => x.trim()).filter(Boolean).map((x) => {
    const m = MAIL.exec(x), L = Object.values(A.z.leute).filter((p) => p.n && adresse(p)); if (m) { const p = L.find((q) => adresse(q).toLowerCase() === m[0].toLowerCase()); return { x: x, n: x.replace(m[0], '').replace(/[<>()"]|mailto:/g, '').trim(), a: m[0], id: p && p.id, wahl: [] }; }
    const n = A.name2(x), g = L.filter((p) => A.name2(p.n) === n), w = worte(x), teil = L.filter((p) => { const k = worte(p.n); return k.length && w.length && (k[0] === w[0] || k[k.length - 1] === w[w.length - 1]); });
    return { x: x, n: x, a: g.length === 1 ? adresse(g[0]) : '', id: g.length === 1 ? g[0].id : '', wahl: g.length > 1 ? g : teil.slice(0, 8) };
  });
  const womit = () => { const w = A.hier.lies('mailweg', 'app'); return WEGE[w] ? w : 'app'; };
  // Dieselbe Auswahl auch für Nachrichten aus einer Notiz, siehe nachricht.js
  const wege = (danach) => [['app', 'Mail-App', 'mail'], ['gmail', 'Gmail im Browser', 'external-link'], ['outlook', 'Outlook im Browser', 'external-link']].map((w) => ({ icon: w[2], t: w[1], an: womit() === w[0], tu: () => { A.hier.merk('mailweg', w[0]); danach(); } }));
  A.post = { wem: wem, adresse: adresse, womit: womit, wege: wege, WEGE: WEGE };
  // Halbe Zeichen am Ende eines gekürzten Textes könnte kein Link tragen
  const e = (t) => encodeURIComponent(String(t || '').replace(/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g, ''));
  const verweis = (weg, an, b, x) => {
    const zu = an.map((a) => e(a).replace(/%40/g, '@')).join(','), crlf = e(String(x || '').replace(/\n/g, '\r\n'));
    if (weg === 'gmail') return 'https://mail.google.com/mail/?view=cm&fs=1&to=' + zu + '&su=' + e(b) + (x ? '&body=' + e(x) : '');
    if (weg === 'outlook') return 'https://outlook.office.com/mail/deeplink/compose?to=' + zu + '&subject=' + e(b) + (x ? '&body=' + crlf : '');
    return 'mailto:' + zu + '?subject=' + e(b) + (x ? '&body=' + crlf : '');
  };
  // Windows öffnet längere Links stillschweigend gar nicht. Dann geht der Text über die Zwischenablage.
  const GRENZE = { app: /Windows/.test(navigator.userAgent) ? 1900 : 12000, gmail: 7000, outlook: 1900 };
  A.mailVerweis = (weg, an, b, x) => { const ganz = verweis(weg, an, b, x), lang = ganz.length > GRENZE[weg]; return { u: lang ? verweis(weg, an, b, '') : ganz, lang: lang }; };

  /* ---------- Im Fenster des To-dos, zwischen Eigenschaften und Notiz ---------- */

  const LUECKE = /\[[^\]\n]{1,60}\]/g, luecken = (x) => [...new Set(String(x || '').match(LUECKE) || [])];
  const mitLuecken = (x) => { const l = []; let n = 0; for (const m of x.matchAll(LUECKE)) { l.push(x.slice(n, m.index), h('mark', m[0])); n = m.index + m[0].length; } return l.concat(x.slice(n)); };
  // zu: schließt das Fenster, wenn das To-do von dieser Liste verschwindet
  A.entwurfKasten = (id, zu) => {
    const el = h('section.entw', { 'aria-label': 'Entwurf von Claude' }), T = () => A.z.todos[id]; let war = '', ganz = false;
    const aendere = (was, f, opt) => A.tu(was, () => { const t = T(); if (t && t.cl) f(t.cl, t); }, opt);
    // Erst merken, dann neu zeichnen: Das Handy legt die App schlafen, sobald die Mail-App vorn ist
    const geoeffnet = () => { aendere('Entwurf geöffnet', (c) => { c.raus = Date.now(); }, { male: false }); setTimeout(A.male, 300); };
    const geschrieben = (c) => wem(c.an).forEach((x) => { const p = x.id && A.z.leute[x.id]; if (p && (p.zuletzt || '') < A.heute()) p.zuletzt = A.heute(); });
    const erledigt = () => { zu(); A.hake(id, (t) => geschrieben(t.cl)); };
    const nachfassen = (d) => { if (!d) return; zu(); aendere('Mail verschickt', (c, t) => { geschrieben(c); t.cl = { ab: (c.ab || []).concat(A.heute()).slice(-12), b: c.b, alt: c.x }; if (c.an) t.cl.an = c.an; t.d = d; t.z = ''; if (t.st) A.stern(t, false); }, { sag: 'Kommt am ' + A.dat(d) + ' wieder, falls nichts kommt' }); };
    const spaeter = (e) => A.menue(e.currentTarget, [['In drei Werktagen', 3], ['In einer Woche', 5], ['In zwei Wochen', 10]].map(([t, n]) => { const d = A.werktage(n); return { icon: 'calendar', t: t + ', ' + A.dat(d), tu: () => nachfassen(d) }; }).concat({ icon: 'pencil', t: 'Anderer Tag', tu: () => A.frage({ titel: 'Wann nachfassen?', werte: { d: A.werktage(5) }, felder: [{ k: 'd', l: 'Tag', t: 'datum' }], okT: 'Übernehmen', ok: (n) => nachfassen(n.d) }) }));
    const anders = () => A.frage({ titel: 'Neu schreiben lassen', werte: { w: '' }, text: 'Claude schreibt ihn beim nächsten Vorbereiten neu. Bis dahin bleibt dieser hier liegen.', felder: [{ k: 'w', l: 'Was soll anders sein?', p: 'zum Beispiel kürzer, auf Englisch, per Sie', breit: true }], okT: 'Vormerken', ok: (n) => aendere('Entwurf neu schreiben', (c) => { c.w = n.w.trim().slice(0, 300) || 'anders'; }, { sag: 'Vorgemerkt für Claude' }) });
    const verwerfen = () => aendere('Entwurf verworfen', (c) => { ['x', 'a', 'r', 'raus', 'w'].forEach((k) => delete c[k]); c.weg = 1; }, { sag: 'Entwurf verworfen' });
    const inNotiz = () => aendere('Entwurf in der Notiz', (c, t) => { t.notiz = A.nb(t.notiz).concat(A.nAusText(c.x)); t.na = Date.now(); ['x', 'a', 'r', 'raus', 'w'].forEach((k) => delete c[k]); c.weg = 1; }, { sag: 'Steht jetzt in der Notiz' });
    const menue = (e) => A.menue(e.currentTarget, (T().cl.a === 'mail' ? wege(() => frisch()).concat('-') : []).concat({ icon: 'pencil', t: 'Neu schreiben lassen', tu: anders }, { icon: 'x', t: 'Verwerfen', tu: verwerfen }));
    // Passt nur ein Teil des Namens, wählst du einmal. Die Adresse steht dann am Entwurf.
    const nimm = (x, p) => aendere('Adresse gewählt', (c) => { c.an = c.an.split(/([,;])/).map((s) => (s.trim() === x.x ? s.replace(x.x, p.n + ' <' + adresse(p) + '>') : s)).join(''); });
    const waehle = (x) => (e) => (x.wahl.length === 1 ? nimm(x, x.wahl[0]) : A.menue(e.currentTarget, x.wahl.map((p) => ({ icon: 'user', t: p.n + ', ' + adresse(p), tu: () => nimm(x, p) }))));

    const mal = () => {
      const t = T(), c = (t && t.cl) || {}, s = t ? A.entwurfStand(t) : '', tag = letzte(c) || (t && t.ok && c.raus ? t.ok : ''), text = t && t.ok && c.raus ? c.x : c.alt;
      // Was schon hinausging, steht zugeklappt da. Fehlt Claude etwas für einen Entwurf, ist es eine leise Zeile.
      const vorher = tag ? h('details.entv', h('summary', ic('mail'), h('span', 'Mail vom ' + A.dat(tag) + (c.an ? ' an ' + wem(c.an).map((x) => x.n || x.a).join(', ') : '')), text ? ic('chevron-down') : ''), text ? h('p', text) : '') : '';
      el.className = 'entw' + (s === 'da' || s === 'raus' ? ' voll ' + s : '');
      if (s !== 'da' && s !== 'raus') { const satz = t && !t.ok && !c.x && !c.weg && (c.r || c.p >= 10) ? h('p.entl', ic('bot'), h('span', 'Claude, etwa ' + c.p + ' %' + (c.r ? ': ' + c.r : ''))) : ''; el.replaceChildren(...[vorher, satz].filter(Boolean)); el.hidden = !el.children.length; return; }
      const mail = c.a === 'mail', E = mail ? wem(c.an) : [], M = mail ? A.mailVerweis(womit(), E.map((x) => x.a).filter(Boolean), c.b, c.x) : null, L = luecken(c.x), raus = s === 'raus', weg = womit();
      const oeffnen = (w, art, wort) => { const v = A.mailVerweis(w, E.map((x) => x.a).filter(Boolean), c.b, c.x); return h('a.' + art, Object.assign({ href: v.u, 'data-fk': 'ent' + w, onclick: () => { if (w !== weg) A.hier.merk('mailweg', w); if (v.lang) A.kopiere(c.x, 'Der Text ist lang und deshalb'); geoeffnet(); } }, w === 'app' ? {} : { target: '_blank', rel: 'noopener' }), art === 'lnk' ? '' : ic('mail'), wort); };
      const koerper = h('p.entx' + (ganz ? '.ganz' : ''), mitLuecken(c.x)), mehr = h('button.lnk', { type: 'button', hidden: true, 'data-fk': 'entm', onclick: () => { ganz = !ganz; mal(); } }, ganz ? 'Weniger zeigen' : 'Ganz zeigen');
      if (ganz) mehr.hidden = false; else new ResizeObserver(() => { mehr.hidden = koerper.scrollHeight <= koerper.clientHeight + 3; }).observe(koerper);
      const punkte = h('button.pill.ic', { type: 'button', 'aria-label': 'Mehr zum Entwurf', 'aria-haspopup': 'menu', 'data-fk': 'entp', onclick: menue }, ic('ellipsis'));
      el.replaceChildren(...[vorher, h('header', ic('bot'), h('b', letzte(c) ? 'Entwurf zum Nachfassen' : 'Entwurf von Claude'), h('span', 'nimmt dir ', h('i', 'etwa '), c.p + ' % ab')),
        mail ? h('p.entan', 'An ', E.length ? E.map((x, i) => [i ? ', ' : '', x.n, x.a ? (x.n ? h('small', ' ' + x.a) : x.a) : x.wahl.length ? h('button.lnk', { type: 'button', 'data-fk': 'enta' + i, title: x.wahl.length === 1 ? 'Adresse übernehmen: ' + adresse(x.wahl[0]) : '', onclick: waehle(x) }, x.wahl.length === 1 ? x.wahl[0].n + '?' : 'Adresse wählen') : '']) : '[Adresse]') : '',
        mail ? h('h3', c.b) : '', koerper, mehr, !raus && (c.r || L.length) ? h('p.entr', 'Dir bleibt: ' + (c.r || L.join(', ') + ' ausfüllen')) : '', c.w ? h('p.entr', 'Claude schreibt ihn neu' + (c.w === 'anders' ? '.' : ': ' + c.w)) : '',
        raus ? h('div.reihe', { role: 'group', 'aria-label': 'Abgeschickt?' }, h('b', 'Abgeschickt?'), h('button.pill.go', { type: 'button', 'data-fk': 'entok', onclick: erledigt }, 'Erledigt'), h('button.pill', { type: 'button', 'aria-haspopup': 'menu', 'data-fk': 'entn', onclick: spaeter }, 'Nachfassen'), h('button.pill', { type: 'button', 'data-fk': 'entz', onclick: () => aendere('Noch nicht abgeschickt', (x) => { delete x.raus; }) }, 'Noch nicht'))
          : mail ? h('div.reihe', oeffnen(weg, 'pill.go', 'In ' + WEGE[weg] + ' öffnen'), h('button.pill' + (A.breit() ? '' : '.ic'), { type: 'button', 'aria-label': 'Text kopieren', title: 'Für eine Antwort in einer Mail, die es schon gibt', 'data-fk': 'entk', onclick: () => { A.kopiere(c.x, 'Text'); geoeffnet(); } }, ic('copy'), A.breit() ? 'Kopieren' : ''), h('span.sp'), punkte)
            : h('div.reihe', h('button.pill.go', { type: 'button', 'data-fk': 'entk', onclick: () => A.kopiere(c.x, 'Text') }, ic('copy'), 'Kopieren'), h('button.pill', { type: 'button', 'data-fk': 'enti', onclick: inNotiz }, ic('notebook-pen'), 'In die Notiz'), h('span.sp'), punkte),
        raus && weg === 'app' && A.breit() ? h('p.entr', 'Nichts aufgegangen? ', oeffnen('gmail', 'lnk', 'Gmail'), ' oder ', oeffnen('outlook', 'lnk', 'Outlook'), ' im Browser') : ''].filter(Boolean)); el.hidden = false;
    };
    // Gezeichnet wird nur, wenn sich am Entwurf etwas geändert hat. Sonst spränge beim Lesen die Seite.
    const frisch = el.frisch = () => {
      const t = T(), j = JSON.stringify([t && [t.cl, t.ok, t.ablage], womit(), t && t.cl && t.cl.an ? wem(t.cl.an) : 0]); if (j === war) return; war = j;
      const a = document.activeElement, fk = a && el.contains(a) ? a.dataset.fk : ''; mal(); if (fk) { const n = [...el.querySelectorAll('[data-fk]')].find((x) => x.dataset.fk === fk) || el.querySelector('.reihe [data-fk]'); if (n) n.focus({ preventScroll: true }); }
    };
    frisch(); return el;
  };

  /* ---------- Auf Home und als Liste ---------- */

  A.entwurfHeim = () => {
    const l = bereit(), t = l[0]; if (!t) return '';
    return h('div.gdh', { role: 'group', 'aria-label': 'Entwürfe von Claude' }, h('button', { type: 'button', 'data-fk': 'eh', onclick: () => (l.length === 1 ? A.todoFrage(t.id) : A.entwuerfeAuf()) }, ic('mail'), h('span', (t.cl.raus ? 'Abgeschickt? ' : l.length === 1 ? 'Entwurf: ' : l.length + ' Entwürfe: ') + t.t), h('small', t.cl.raus ? '' : t.cl.p + ' %')));
  };
  A.entwuerfeAuf = () => {
    const kiste = h('div.verb'), zeile = (t, wann, rechts) => h('button.zl.xt.p-' + A.farbe(t.p), { type: 'button', 'data-fk': 'en' + t.id, onclick: () => A.todoFrage(t.id) }, ic(t.cl.a === 'text' ? 'file-text' : t.cl.a || letzte(t.cl) ? 'mail' : 'bot'), h('span', h('b', t.t), h('small', wann)), h('small.entp', rechts));
    const mal = () => {
      const l = bereit(), w = alle('wartet').sort((a, b) => (a.d || '9').localeCompare(b.d || '9')), f = fehltWas(), alt = A.abgleich.wecker && !(A.abgleich.wecker.f >= 4);
      kiste.replaceChildren(...[...l.map((t) => zeile(t, A.dataliste([t.cl.an ? 'An ' + wem(t.cl.an).map((x) => x.n || x.a).join(', ') : A.pname(t.p), A.bisWann(t)]), t.cl.raus ? 'abgeschickt?' : t.cl.p + ' %')), w.length ? h('h4', 'Wartet auf Antwort') : '', ...w.map((t) => zeile(t, !t.d ? '' : A.diff(t.d) > 0 ? 'nachfassen am ' + A.dat(t.d) : 'jetzt nachfassen', 'seit ' + A.dat(letzte(t.cl), true))), f.length ? h('h4', 'Claude fehlt noch etwas') : '', ...f.map((t) => zeile(t, t.cl.r, t.cl.p + ' %')),
        l.length ? '' : h('p.s', A.inChina() ? 'Claude macht Pause, solange du in China bist.' : (w.length || f.length ? 'Kein neuer Entwurf. ' : 'Noch keine Entwürfe. ') + 'Sag Claude in einem Chat:'), l.length || A.inChina() ? '' : h('div.sagb', h('button.zl', { type: 'button', onclick: () => A.kopiere(SATZ, 'Satz') }, h('span', '„' + SATZ + '“'), ic('copy'))), alt && !A.inChina() ? A.speicherAlt() : '', l.length || A.inChina() ? '' : h('div.reihe', h('button.lnk', { type: 'button', onclick: () => { b.zu(); A.claudeBlatt(); } }, ic('bot'), 'Claude und Alex OS'))].filter(Boolean));
    };
    mal(); A.beiMale.add(mal); const b = A.blatt({ titel: 'Entwürfe von Claude', klasse: 'klein', inhalt: kiste, beimZu: () => A.beiMale.delete(mal) });
  };
  // Ein älterer Speicher kennt das Werkzeug für Entwürfe noch nicht
  A.speicherAlt = () => h('details.mehr', h('summary', 'Für Entwürfe braucht dein Speicher die neue Fassung', ic('chevron-down')), h('p.s', 'Öffne deine Kopie des Speichers bei GitHub, tipp irgendwo im Text ein Leerzeichen und geh zweimal auf „Commit changes“. Cloudflare baut den Speicher dann von selbst neu, das dauert etwa zwei Minuten. Deine Daten bleiben, wie sie sind.'), h('a.pill', { href: 'https://github.com/Alexi8exi/alex-os-speicher/edit/main/README.md', target: '_blank', rel: 'noopener' }, 'Kopie öffnen', ic('external-link')));
})();
