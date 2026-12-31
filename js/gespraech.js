/* Alex OS: ein Gespräch festhalten, auf der Messe oder zwischendurch. Firma, Name und worum es ging, mehr ist nicht nötig.
   Der Eintrag entsteht beim ersten Zeichen und liegt sofort auf dem Gerät, auch ohne Netz. Danach steht er in der Ansprache der Seite. */
'use strict';

(() => {
  const DANACH = [['ges', 'Ich schreibe danach'], ['raus', 'Sie melden sich'], ['', 'Nichts weiter']], MERK = 'gespraech', seite = (x) => x.ap || x.p;

  // vor: {text: steht schon in der Notiz}
  A.gespraechAuf = (p, vor) => {
    const t = A.anlass(), wo = t ? t.t + ', ' + A.dat(A.heute(), true) : '', text = (vor && vor.text) || '', ort0 = [p, t && t.p, A.hier.lies(MERK, ''), 'kont'].concat(A.tabs().map((s) => s.id)).find((x) => x && x !== 'home' && A.seite(x) && A.lebt(x)); if (!ort0) { A.sag('Leg zuerst eine Seite für dein Projekt an.'); return null; }
    let b = null, ort = ort0, nr = A.neu(), neu = true, art = 'ges'; const X = () => A.z.leute[nr] || null; // die Nummer steht fest, der Eintrag kommt erst mit dem ersten Zeichen

    // Der Stand gilt sofort, nicht erst beim Schließen: Beendet das Handy die App, steht das Gespräch trotzdem in der Liste
    const stand = (x) => {
      if (art) { A.ansprachSetze(x, art); x.ap = ort; if (art === 'raus') delete x.anr; const S = A.seite(ort); if (!A.bereicheVon(S).includes('ansprache')) S.bereiche = (S.bereiche || []).concat(['ansprache']); } else if (neu) A.ansprachWeg(x); else A.ansprachSetze(x, 'nein'); x.zuletzt = A.heute();
    };
    const anlegen = () => { let x = X(); if (x) return x; x = A.z.leute[nr] = { id: nr, n: '', r: '', p: ort, takt: 0, zuletzt: '', wo: wo, ns: '', k: '', geb: '', u: '', gam: Date.now() }; stand(x); A.hier.merk(MERK, ort); return x; };
    const schreib = (feld, f) => { A.leise('gespraech' + feld, () => f(anlegen())); malP(); }, schritt = (was, f) => A.tu(was, f, { male: false });
    // Aus den zwei Feldern wird der Kontakt: mit Namen eine Person bei der Firma, sonst die Firma allein. „Jana Beispiel, HR“ bringt die Rolle mit.
    const bau = (x) => { const f = feldF.value.trim(), n = feldN.value.trim(), k = /^([^,]+),\s*(.+)$/.exec(n); if (n) { delete x.fa; x.n = k ? k[1].trim() : n; if (k) x.r = [k[2].trim(), f].filter(Boolean).join(', '); else if (A.firmaVon({ r: x.r }) !== f) x.r = f; } else if (f || neu) { x.n = f; x.r = ''; if (f) x.fa = 1; else delete x.fa; } };

    // Steht die Firma oder die Person schon im Kontaktbuch, geht es dort weiter. Was du gerade geschrieben hast, zieht mit um.
    const binde = (x, still) => {
      const war = A.nLeer(x.notiz) ? [] : A.nb(x.notiz).concat([{ i: A.neu(), a: 'h3', t: wo || A.dat(A.heute(), true) }]); // was dort schon steht, bleibt. Das Neue kommt mit Anlass und Tag darunter
      schritt('Gespräch', () => { const alt = X(); if (alt && neu) { if (!A.nLeer(alt.notiz)) x.notiz = war.concat(A.nb(alt.notiz)); ['k', 'u'].forEach((k) => { if (!x[k] && alt[k]) x[k] = alt[k]; }); delete A.z.leute[nr]; } nr = x.id; neu = false; x.gam = Date.now(); if (!x.wo) x.wo = wo; stand(x); if (x.fa && feldN.value.trim()) { feldF.value = x.n; bau(x); } });
      b.el.dataset.dok = 'l_' + nr; feldF.value = A.firmaVon(x); if (!x.fa) feldN.value = x.n; ed.nz.lade(war.length && A.nb(x.notiz).length < war.length ? war.concat([{ i: A.neu(), a: 'p', t: '' }]) : x.notiz); hoch(); malT(); malP(); if (!still) ed.nz.fokus('ende');
    };
    const andere = () => Object.values(A.z.leute).filter((x) => x.id !== nr);
    const treffer = () => { const w = A.einfach((document.activeElement === feldN ? feldN : feldF).value).trim(); return w.length < 2 || !neu ? [] : andere().filter((x) => [x.n, A.firmaVon(x)].some((y) => (' ' + A.einfach(y)).includes(' ' + w))).sort((x, y) => (seite(y) === ort) - (seite(x) === ort) || !!y.fa - !!x.fa || x.n.localeCompare(y.n, 'de')).slice(0, 4); };
    const malT = () => { const l = treffer(); A.prop.mal(vorschlag, ...l.map((x) => h('button.chip.p-' + A.farbe(seite(x)), { type: 'button', 'data-fk': 'gt' + x.id, onpointerdown: (e) => e.preventDefault(), onclick: () => binde(x) }, ic(x.fa ? 'building-2' : 'user'), h('span', x.n), x.fa || !A.firmaVon(x) ? '' : h('span.x', A.firmaVon(x))))); vorschlag.hidden = !l.length; };
    const gleich = () => { const v = A.name2(feldF.value), l = v.length > 2 && neu ? andere().filter((x) => x.fa && seite(x) === ort && A.name2(x.n) === v) : []; if (l.length === 1) { binde(l[0], true); A.sag(l[0].n + ' stand schon auf deiner Liste'); } };
    // Ein QR-Code oder ein Profil-Link füllt den Namen, und was sonst darin steckt
    const ausCode = (c) => {
      const da = A.leuteDa({ n: c.n || '', k: c.k, u: c.u }); if (da && da.id !== nr) { binde(da); return; }
      schritt('Kontakt gescannt', () => { const x = anlegen(); if (c.n) feldN.value = c.n; if (c.r && !feldF.value.trim()) feldF.value = A.firmaVon({ r: c.r }); bau(x); if (c.r && c.n) x.r = c.r; if (c.k) x.k = [x.k, c.k].filter(Boolean).join(' · '); if (c.u) x.u = c.u; if (c.geb) x.geb = c.geb; }); hoch(); malT(); malP(); if (c.n) ed.nz.fokus('ende'); else feldN.focus();
    };

    const hoch = () => { feldF.style.height = 'auto'; feldF.style.height = feldF.scrollHeight + 'px'; };
    const feldF = h('textarea.tdtitel', { rows: 1, placeholder: 'Firma', 'aria-label': 'Firma', autocomplete: 'off', enterkeyhint: 'next', 'data-erst': 1, oninput: () => { if (/\n/.test(feldF.value)) feldF.value = feldF.value.replace(/\s*\n\s*/g, ' '); schreib('f', bau); hoch(); malT(); }, onblur: () => { gleich(); malT(); }, onkeydown: (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); feldN.focus(); } } });
    const feldN = h('input.gesn', { type: 'text', placeholder: 'Name', 'aria-label': 'Name', autocomplete: 'off', autocapitalize: 'words', enterkeyhint: 'next', oninput: () => { schreib('n', bau); malT(); }, onfocus: () => malT(), onblur: () => malT(), onpaste: () => setTimeout(() => { const c = A.profilIn(feldN.value); if (c) { feldN.value = c.n || ''; ausCode(c); } }, 0), onkeydown: (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); ed.nz.fokus('ende'); } } });
    const vorschlag = h('div.gesv', { hidden: true }), props = h('div.props', { role: 'group', 'aria-label': 'Eigenschaften' }), noch = h('button.pill', { type: 'button', disabled: true, title: 'Dieses ist gesichert, das nächste beginnen', onclick: () => { b.zu(); A.gespraechAuf(ort); } }, ic('plus'), h('span', 'Noch eins'));
    const projekt = (k, v) => { if (v !== 'home' && v !== ort) { ort = v; if (X()) schritt('Projekt geändert', () => { const x = X(); if (neu) x.p = v; stand(x); }); A.hier.merk(MERK, v); b.el.className = b.el.className.replace(/ p-\w+/, ' p-' + A.farbe(v)); } malP(); }, danach = (k, v) => { art = v; if (X()) schritt('Danach', () => stand(X())); malP(); };
    const malP = () => { A.prop.mal(props, A.prop.projekt(ort, projekt), A.prop.wahl('ge', 'Danach', ic('send'), DANACH.map((x) => [x[0] || 'ohne', x[1]]), art || 'ohne', (k, v) => danach(k, v === 'ohne' ? '' : v)), t ? h('span.prop.steht', { title: wo }, ic('calendar-days'), h('span', t.t)) : ''); noch.disabled = !X(); };
    const ed = A.nEditor({ b: text ? A.nAusText(text) : [], key: 'gespraech' + nr, name: 'Notiz', platz: 'Worum ging es? Was habt ihr ausgemacht?', klasse: 'wtext', unten: true, seite: () => ort, aus: () => 'l_' + nr, merke: (l) => { if (X() || !A.nLeer(l)) schreib('t', (x) => { if (l === '') delete x.notiz; else x.notiz = l; }); } });
    // Wer zuerst spricht, hat noch keinen Eintrag. Der entsteht mit dem Tipp auf das Mikrofon.
    const leiste = A.sprechLeiste({ get dok() { return 'l_' + nr; } }, () => ed.nz.fokus('ende')); leiste.addEventListener('click', (e) => { if (e.target.closest('.sprk') && !X()) schritt('Gespräch', anlegen); }, true);
    const frisch = () => { const x = X(); if (x && !ed.contains(document.activeElement)) ed.nz.lade(x.notiz); leiste.frisch(); malP(); };
    b = A.blatt({ titel: 'Gespräch festhalten', klasse: 'todob perb gesb p-' + A.farbe(ort), fuss: [ed.nz.hand, A.anhangKnopf(ed), A.stiftKnopf(ed), leiste],
      inhalt: [feldF, h('div.gesz', feldN, h('button.pill.ic', { type: 'button', 'aria-label': 'Kontakt scannen', title: 'Kontakt scannen', onclick: () => A.scanAuf({ p: ort, nimm: ausCode }) }, ic('qr-code'))), vorschlag, props, ed],
      kopf: (zu) => [ic('handshake'), h('h2', 'Gespräch'), h('span.sp'), noch, h('button.pill.ic', { type: 'button', 'aria-label': 'Schließen', onclick: zu }, ic('x'))],
      beimZu: () => {
        const spricht = /hoert|denkt/.test(leiste.className); A.beiMale.delete(frisch); leiste.zu(); let x = X();
        if (x && neu && !x.n) { if (A.nLeer(x.notiz) && !spricht) schritt('Leeres Gespräch entfernt', () => { delete A.z.leute[nr]; }); else schritt('Gespräch', () => { X().n = 'Gespräch um ' + new Date().toTimeString().slice(0, 5); }); x = X(); }
        A.male(); if (x) A.sag(x.n + (art === 'ges' ? ' steht oben in der Ansprache' : art ? ' kommt am ' + A.dat(x.nsd) + ' wieder, falls nichts kommt' : ' ist notiert'));
      } });
    b.el.dataset.dok = 'l_' + nr; A.beiMale.add(frisch); if (text) schreib('t', (x) => { x.notiz = A.nAusText(text); }); malP(); hoch(); A.faengt(b.el, ed); b.ed = ed; return b;
  };
})();
