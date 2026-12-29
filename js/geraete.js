/* Alex OS: Geräte verbinden, Passkey, Code für den Notfall und verlorene Geräte sperren. */
'use strict';
(() => {
  // Legt Server und Datenbank im eigenen Cloudflare-Konto an, aus dem Ordner „server“ dieses Projekts
  const ANLEGEN = 'https://deploy.workers.cloudflare.com/?url=https://github.com/Alexi8exi/alex-os/tree/main/server';
  const G = A.abgleich, S = A.speicher, b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const handy = () => /Android.*Mobile|iPhone/.test(navigator.userAgent) || innerWidth < 760, kurzHost = (u) => u.replace(/^https:\/\//, '');
  const vorhin = (t) => { const m = Math.round((Date.now() + S.versatz - t) / 6e4); return m < 2 ? 'gerade eben' : m < 60 ? 'vor ' + m + ' Minuten' : m < 1440 ? 'vor ' + (Math.round(m / 60) === 1 ? 'einer Stunde' : Math.round(m / 60) + ' Stunden') : A.wann(A.iso(new Date(t))); };

  /* ---------- Kleines Zeichen, wenn etwas wartet oder nicht speichert ---------- */

  const zeichen = () => { const s = S.stand; if (s === 'nicht' || s === 'voll') return ['triangle-alert', A.standSatz(), '.rot']; if (G.stand === 'wartet' && S.neu.size) return ['cloud-off', A.abgleichSatz(), '']; return null; };
  A.standZeichen = () => { const z = zeichen(); return h('i.netz' + (z ? z[2] : ''), { 'data-stand': 1, hidden: !z, title: z ? z[1] : null }, z ? ic(z[0]) : ''); };
  A.zeigeStand = () => document.querySelectorAll('[data-stand]').forEach((e) => e.replaceWith(A.standZeichen()));

  /* ---------- Passkey ---------- */

  A.passkeyGeht = () => !!(window.PublicKeyCredential && navigator.credentials && isSecureContext);
  const wohin = () => new TextEncoder().encode(kurzHost(G.server));
  const passkeyNeu = async () => { // die Adresse des Servers steht im Passkey, dann genügt er später allein
    const c = await navigator.credentials.create({ publicKey: { rp: { name: 'Alex OS', id: location.hostname }, user: { id: wohin(), name: 'Alex OS', displayName: 'Alex OS' }, challenge: crypto.getRandomValues(new Uint8Array(32)), pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }], authenticatorSelection: { residentKey: 'required', requireResidentKey: true, userVerification: 'required' }, attestation: 'none', timeout: 180000 } });
    await A.serverRuf('/passkey', { id: c.id, schluessel: b64(c.response.getPublicKey()), alg: c.response.getPublicKeyAlgorithm() });
  };
  const passkeyRein = async () => {
    const c = await navigator.credentials.get({ publicKey: { challenge: new TextEncoder().encode('alex-os:' + Date.now()), rpId: location.hostname, userVerification: 'required', timeout: 180000 } }), r = c.response;
    return A.verbinde(new TextDecoder().decode(r.userHandle), { art: 'passkey', passkey: { id: c.id, daten: b64(r.clientDataJSON), wer: b64(r.authenticatorData), unterschrift: b64(r.signature) } });
  };
  const wort = (e) => (e && (e.name === 'NotAllowedError' || e.name === 'AbortError') ? 'Abgebrochen.' : e && e.name === 'InvalidStateError' ? 'Auf diesem Gerät gibt es schon einen Passkey.' : A.serverWort(e));

  /* ---------- Code für den Notfall ---------- */

  const rettungBlatt = (c, dann) => { const b = A.blatt({ titel: 'Dein Code für den Notfall', klasse: 'klein', inhalt: [h('p.s', 'Schreib ihn auf Papier und leg ihn zu deinen Unterlagen. Damit kommst du an deine Daten, wenn alle Geräte weg sind. Er steht nur jetzt hier.'), h('p.rcode', c.split('-').map((x) => h('span', x)))], fuss: [h('button.lnk', { type: 'button', onclick: () => A.kopiere(c, 'Code') }, ic('copy'), 'Kopieren'), h('span.sp'), h('button.pill.go', { type: 'button', 'data-erst': '1', onclick: () => b.zu() }, 'Aufgeschrieben')], beimZu: () => { if (dann) dann(); } }); };

  /* ---------- Ein weiteres Gerät verbinden ---------- */

  const codeBlatt = async () => {
    let r, vorher; try { r = await A.serverRuf('/code', {}); vorher = (await A.serverRuf('/geraete')).geraete.length; } catch (e) { A.sag(A.serverWort(e)); return; }
    // Gibt es schon eine eigene Adresse, kommt das neue Gerät gleich dorthin
    const neu = A.neueAdresse(), ort = neu ? neu + '/' : location.host + location.pathname, server = neu || kurzHost(G.server), link = (neu ? 'https:' : location.protocol) + '//' + ort + '#verbinden=' + r.code + '@' + server, rest = h('span', '10:00'), fuss = h('p.s', 'Gilt noch ', rest, '.');
    const b = A.blatt({ titel: 'Handy verbinden', klasse: 'klein codeb', inhalt: [h('p.s', 'Öffne die Kamera am Handy, halte sie auf das Bild und tippe auf den Link.'), A.qrBild(link), h('details.mehr', h('summary', 'Ohne Kamera', ic('chevron-down')), h('p.s', 'Öffne dort ' + ort + ', wähle „Mit einem anderen Gerät verbinden“ und gib das ein:'), ort === server + '/' ? '' : h('p.x', server), h('p.rcode', h('span', r.code.slice(0, 4)), h('span', r.code.slice(4)))), fuss] });
    const bis = Date.now() + 6e5 - 5000; let n = 0;
    A.jede(rest, 1000, async () => {
      const s = Math.max(0, Math.round((bis - Date.now()) / 1000)); rest.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); if (!s) { b.zu(); return; }
      n += 1; if (n % 3) return;
      try { const l = (await A.serverRuf('/geraete')).geraete; if (b.el.open && l.length > vorher) { b.zu(); A.sag('Verbunden: ' + l[l.length - 1].name); A.geraete(); } } catch (e) { /* nächstes Mal */ }
    });
  };

  /* ---------- Das Fenster „Laptop und Handy“ ---------- */

  const zeile = (icon, t, i, tu, mehr) => h('button.zl', Object.assign({ type: 'button', onclick: tu }, mehr || {}), ic(icon), h('span', h('b', t), i ? h('small', i) : ''));
  const verbunden = async () => {
    const liste = h('div.geraete', h('p.s', 'Lädt …')), satz = h('p.s', A.abgleichSatz()), tun = h('div');
    const b = A.blatt({ titel: 'Laptop und Handy', klasse: 'klein', inhalt: [satz, liste, tun] });
    A.jede(satz, 1000, () => { satz.textContent = A.abgleichSatz(); });
    const mal = (r) => {
      const ichPk = r.passkeys.includes(r.ich);
      liste.replaceChildren(...r.geraete.filter((g) => g.art !== 'claude').map((g) => h('div.zr', ic(g.art === 'handy' ? 'smartphone' : 'laptop-minimal'), h('span.tdt', h('b', g.name), h('small', g.gesperrt ? 'gesperrt' : g.id === r.ich ? 'dieses Gerät' : 'zuletzt ' + vorhin(g.zuletzt))),
        g.id === r.ich ? h('button.ik', { type: 'button', 'aria-label': 'Umbenennen', title: 'Umbenennen', onclick: () => A.frage({ titel: 'Name dieses Geräts', werte: { n: g.name }, felder: [{ k: 'n', l: 'Name' }], pflicht: 'n', ok: async (w) => { try { mal(await A.serverRuf('/geraete', { name: w.n })); } catch (e) { A.sag(A.serverWort(e)); } } }) }, ic('pencil'))
          : h('button.mini', { type: 'button', onclick: async () => {
            if (g.gesperrt) { try { mal(await A.serverRuf('/geraete', { vergessen: g.id })); } catch (e) { A.sag(A.serverWort(e)); } return; }
            const f = A.blatt({ titel: g.name + ' sperren?', klasse: 'klein', inhalt: h('p', 'Es bekommt keine Daten mehr. Sobald es das nächste Mal online ist, löscht Alex OS dort alles. Deine Daten hier bleiben.'), fuss: [h('button.pill', { type: 'button', onclick: () => f.zu() }, 'Abbrechen'), h('span.sp'), h('button.pill.go.gefahr', { type: 'button', onclick: async () => { f.zu(); try { mal(await A.serverRuf('/geraete', { sperren: g.id })); A.sag(g.name + ' ist gesperrt'); } catch (e) { A.sag(A.serverWort(e)); } } }, 'Sperren')] });
          } }, g.gesperrt ? 'Entfernen' : 'Sperren'))));
      tun.replaceChildren(
        zeile('qr-code', r.geraete.filter((g) => !g.gesperrt && g.art !== 'claude').length > 1 ? 'Weiteres Gerät verbinden' : 'Handy verbinden', 'Mit der Kamera scannen', () => { b.zu(); codeBlatt(); }),
        A.passkeyGeht() ? zeile('key-round', ichPk ? 'Passkey ist angelegt' : 'Passkey anlegen', ichPk ? 'Damit meldest du dich ohne Code wieder an' : 'Fingerabdruck oder Gesicht statt Code, falls du dich neu anmelden musst', async () => { try { await passkeyNeu(); A.sag('Passkey angelegt'); mal(await A.serverRuf('/geraete')); } catch (e) { A.sag(wort(e)); } }, { disabled: ichPk }) : '',
        zeile('shield-check', 'Neuer Code für den Notfall', 'Der alte gilt dann nicht mehr', async () => { try { const x = await A.serverRuf('/rettung', {}); b.zu(); rettungBlatt(x.rettung); } catch (e) { A.sag(A.serverWort(e)); } }),
        zeile('unlink', 'Dieses Gerät trennen', 'Die Daten bleiben hier, gleichen aber nicht mehr ab', async () => { b.zu(); await A.trenne(true); A.sag('Getrennt'); }));
    };
    A.gleicheJetzt();
    try { mal(await A.serverRuf('/geraete')); } catch (e) { liste.replaceChildren(h('p.s', e.message === 'netz' ? 'Die Liste kommt, sobald du online bist.' : A.serverWort(e))); }
  };

  const einzeln = (vor) => { // noch kein Server
    let b; const info = h('p.fehl', { role: 'alert' }), aus = h('div'), H = handy();
    const los = async (f, dann) => { info.textContent = ''; aus.inert = true; b.el.classList.add('arbeitet'); try { const rettung = await f(); b.zu(); const n = Object.keys(A.z.todos).length; A.sag('Verbunden' + (dann === 'erst' ? '' : ', ' + (n === 1 ? 'ein To-do ist' : n + ' To-dos sind') + ' da')); if (rettung) rettungBlatt(rettung, () => A.geraete()); else if (H) A.installHinweis(); } catch (e) { info.textContent = wort(e); if (e && !['NotAllowedError', 'AbortError'].includes(e.name) && !e.status && !/^(netz|adresse)$/.test(e.message)) console.error(e); } aus.inert = false; b.el.classList.remove('arbeitet'); };
    const ad = h('input.ein', { type: 'text', inputmode: 'url', placeholder: 'alex-os-speicher.….workers.dev', 'aria-label': 'Adresse des Speichers', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', value: vor.server || '' });
    const ad2 = h('input.ein', { type: 'text', inputmode: 'url', placeholder: 'Adresse, alex-os-speicher.….workers.dev', 'aria-label': 'Adresse des Speichers', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' }), co = h('input.ein', { type: 'text', placeholder: 'Code', 'aria-label': 'Code vom anderen Gerät oder Code für den Notfall', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false' });
    const mitCode = (e) => { e.preventDefault(); const c = co.value.replace(/[^0-9a-z]/gi, ''); los(() => A.verbinde(ad2.value, { art: c.length > 12 ? 'rettung' : 'code', code: c })); };
    const erst = [h('p.s', 'Ein kleiner Speicher im Netz, der nur dir gehört, gleicht Laptop und Handy ab. Kostenlos, einmal einrichten, etwa fünf Minuten.'),
      h('ol.schr', h('li', h('b', 'Speicher anlegen'), h('small', 'Bei Cloudflare mit GitHub anmelden und den Zugriff erlauben, dort entsteht eine eigene Kopie des Codes. Als Name soll dort „alex-os-speicher“ stehen. Dann unten auf „Deploy“ klicken und kurz warten.'), h('a.pill', { href: ANLEGEN, target: '_blank', rel: 'noopener' }, 'Bei Cloudflare anlegen', ic('external-link'))),
        h('li', h('b', 'Verbinden'), h('small', 'Am Ende zeigt Cloudflare eine Adresse, die mit alex-os-speicher beginnt. Öffne sie und klicke auf „Mit Alex OS verbinden“, oder füg sie hier ein.'), h('form.reihe', { onsubmit: (e) => { e.preventDefault(); los(() => A.verbinde(ad.value, { art: 'erst' }), 'erst'); } }, ad, h('button.pill.go', { type: 'submit' }, 'Verbinden'))))];
    const andere = [H ? h('p.s', 'Am einfachsten: Öffne am Laptop „Verbindungen“, dann „Laptop und Handy“, klicke auf „Handy verbinden“ und halte die Kamera dieses Handys auf das Bild.') : '', h('form.andere', { onsubmit: mitCode }, ad2, h('div.reihe', co, h('button.pill' + (H ? '.go' : ''), { type: 'submit' }, 'Verbinden'))), A.passkeyGeht() ? h('button.pill.voll', { type: 'button', onclick: () => los(passkeyRein) }, ic('key-round'), 'Mit Passkey anmelden') : ''];
    aus.append(...(H ? andere.concat(h('details.mehr', h('summary', 'Es gibt noch keinen Speicher', ic('chevron-down')), erst)) : erst.concat(h('details.mehr', { open: !!vor.code }, h('summary', 'Schon eingerichtet', ic('chevron-down')), h('p.s', 'Mit einem Code vom anderen Gerät, dem Code für den Notfall oder deinem Passkey.'), andere))));
    b = A.blatt({ titel: 'Laptop und Handy verbinden', klasse: 'klein gerb', inhalt: [aus, info] });
    // Unter der eigenen Adresse steht schon fest, welcher Speicher es ist. Dann genügt der Code.
    A.serverRuf('/stand', undefined, { server: location.origin, offen: true, frist: 8000 }).then((r) => { if (!r.alexos || r.frei || !b.el.open) return; ad2.value = location.host; ad2.hidden = true; aus.replaceChildren(h('p.s', 'Mit einem Code vom anderen Gerät, dem Code für den Notfall oder deinem Passkey.'), ...andere.slice(1)); if (!H) co.focus(); }, () => {});
  };
  // Der Link aus dem QR-Code oder von der Seite des Speichers: erst fragen, denn danach liegen die Daten auch dort
  const frage = (server, code, umzug) => {
    const host = kurzHost(server), info = h('p.fehl', { role: 'alert' }), voll = S.zeit.size > 0;
    const knopf = h('button.pill.go', { type: 'button', 'data-erst': '1', onclick: async () => {
      knopf.disabled = true; info.textContent = ''; b.el.classList.add('arbeitet');
      try { const rettung = await A.verbinde(server, code ? { art: 'code', code: code } : { art: 'erst' }); b.zu(); if (umzug == null) A.sag('Verbunden'); if (rettung) rettungBlatt(rettung, () => A.geraete()); else if (umzug != null) A.umzugRest(umzug); else A.installHinweis(); } catch (e) { info.textContent = wort(e); knopf.disabled = false; b.el.classList.remove('arbeitet'); }
    } }, 'Verbinden');
    const b = A.blatt({ titel: code ? 'Dieses Gerät verbinden?' : 'Mit diesem Speicher verbinden?', klasse: 'klein', inhalt: [h('p', umzug != null ? 'Danach ist hier alles wie unter der alten Adresse.' : code ? 'Danach ist hier alles, was auch auf deinem anderen Gerät ist.' + (voll ? ' Was hier schon liegt, kommt dazu.' : '') : 'Deine Daten werden ab jetzt zusätzlich dort gespeichert. Verbinde nur einen Speicher, den du selbst angelegt hast.'), h('p.x', host), info], fuss: [h('button.pill', { type: 'button', onclick: () => b.zu() }, 'Abbrechen'), h('span.sp'), knopf] });
  };
  A.geraete = (vor) => (G.stand === 'aus' ? einzeln(vor || {}) : verbunden());
  // #server=… und #verbinden=CODE@…, nach einem Umzug mit ;…, gibt true zurück, wenn der Link dazu gehörte
  A.geraeteLink = (t) => {
    const m = /^(server|verbinden)=(?:([0-9A-Za-z]{6,40})@)?(.+)$/.exec(t || ''); if (!m) return false;
    history.replaceState(null, '', location.pathname);
    const [s, umzug] = m[3].trim().split(';'); if (G.stand !== 'aus') { if (umzug != null) A.umzugRest(umzug); else A.sag('Dieses Gerät ist schon verbunden.'); return true; }
    if (!/^(https:\/\/|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$)?[\w.:-]+$/.test(s) && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(s)) return true;
    frage(/^https?:/.test(s) ? s : 'https://' + s, m[1] === 'verbinden' ? m[2] : '', umzug); return true;
  };

  /* ---------- Als App installieren ---------- */

  let einladung = null;
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); einladung = e; });
  addEventListener('appinstalled', () => { einladung = null; A.hier.merk('install', 'ja'); });
  A.alsApp = () => matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: window-controls-overlay)').matches || navigator.standalone === true;
  A.installierbar = () => !!einladung && !A.alsApp();
  A.installiere = async () => { const e = einladung; if (!e) return; einladung = null; e.prompt(); await e.userChoice.catch(() => {}); };
  // Einmal nach dem Verbinden: legt die App auf den Startbildschirm
  A.installHinweis = () => { if (A.alsApp() || A.hier.lies('install')) return; setTimeout(() => { if (einladung) A.sag('Alex OS als App auf den Startbildschirm legen?', { knopf: 'Installieren', tu: A.installiere }); }, 2600); };
})();
