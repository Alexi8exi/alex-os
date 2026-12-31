/* Alex OS: Ein Termin als Seite. Oben der Titel und das Nötigste als Knöpfe, der Rest gehört der Notiz.
   Dieselbe Seite zeigt eigene Termine, Termine aus Google (dort lassen sich nur Notiz und Projekt ändern) und Notizen ohne Termin.
   Was du schreibst, gilt sofort, auch wenn das Handy die App beendet. */
'use strict';
(() => {
  const DOK = 'meeting_', um = (z) => String(z || '').replace(/^0/, ''), gross = (s) => s.replace(/^./, (x) => x.toUpperCase()), grob = () => matchMedia('(pointer:coarse)').matches;
  const ADRESSE = /https?:\/\/[^\s<>"]+/i, RAUM = /zoom|teams|meet\.google|webex|whereby/i;

  // Wo ein Termin gerade steht: „In 12 Minuten“, „Läuft, noch 20 Min.“, „Gestern“
  A.terminStand = (t) => {
    const n = A.diff(t.d), d = new Date(), j = d.getHours() * 60 + d.getMinutes(); if (n == null) return 'Ohne Tag';
    if (n < 0 && t.de >= A.heute()) return 'Läuft bis ' + A.dat(t.de);
    if (n || !t.z) return gross(A.wann(t.d));
    const vor = A.min(t.z) - j; if (vor > 0) return vor < 60 ? 'In ' + vor + (vor === 1 ? ' Minute' : ' Minuten') : 'Heute um ' + um(t.z);
    if (A.vorbei(t)) return 'Heute, vorbei';
    const bis = t.bis && !t.de ? (A.min(t.bis) - j + 1440) % 1440 : 0; return 'Läuft' + (bis ? ', noch ' + A.dauer(bis) : '');
  };
  const tagText = (t) => (A.diff(t.d) >= 0 && A.diff(t.d) < 2 && !t.de ? gross(A.wann(t.d)) : A.dat(t.d) + (Math.abs(A.diff(t.d)) > 300 ? t.d.slice(0, 4) : '')) + (t.de ? ' bis ' + A.dat(t.de) : ''), verweis = (t) => (A.linkOk(t.u) ? t.u : (ADRESSE.exec(t.ort || '') || [''])[0]);

  /* ---------- Die Seite ---------- */

  // Q beschreibt, was gezeigt wird: da() liefert {t, d, z, bis, de, p, ort, notiz, …} oder null, setz(Wort, Felder), titel(Text), notiz(Blöcke), dok() das Dokument.
  // Dazu je nach Art: neu (Entwurf, wird beim Schließen angelegt), fest (aus Google), ohne (kein Termin dahinter), frei (auch kein Tag), erst (losschreiben, der Titel zuerst), auf (öffnet die Seite wieder), weg, frisch, zu, punkte (mehr im Menü).
  const seite = A.notizSeite = (Q) => {
    let b, alles = false; const T = Q.da, hier = () => A.oertlich(T()), hand = new Set(); if (!T()) return null;
    const setz = (k, v) => {
      const t = T(), o = { [k]: v }; if (k === 'd' && !v) { A.sag('Ein Termin braucht einen Tag.'); malP(); return; } hand.add(k);
      if (k === 'z' && t.z && t.bis) o.bis = v && !t.de ? A.uhr((A.min(v) + A.min(t.bis) - A.min(t.z) + 1440) % 1440).padStart(5, '0') : v ? t.bis : ''; // das Ende rückt mit
      if (k === 'd' && t.de) o.de = A.plus(t.de, A.diff(v, t.d));
      Q.setz(k, o); malP(); malK();
    };
    const hoch = () => { if (Q.fest) return; titel.style.height = 'auto'; titel.style.height = titel.scrollHeight + 'px'; }, runter = () => ed.nz.fokus('anfang');
    const titel = Q.fest ? h('h2.tdtitel', T().t) : h('textarea.tdtitel', { rows: 1, placeholder: Q.ohne ? 'Titel' : 'Was steht an?', 'aria-label': 'Titel', value: T().t, 'data-erst': Q.neu || Q.erst ? 1 : null, oninput: (e) => { Q.titel(e.target.value.replace(/\n/g, ' ')); hoch(); }, onblur: () => liesTitel(), onkeydown: (e) => { if (e.isComposing) return; if (e.key === 'Enter') { e.preventDefault(); liesTitel(); if (e.ctrlKey || e.metaKey) b.zu(); else runter(); } else if (e.key === 'ArrowDown' && titel.selectionStart === titel.value.length) { e.preventDefault(); runter(); } } });
    // Beim Anlegen versteht der Titel „Teamrunde Dienstag 16-17 Uhr“. Was du von Hand gesetzt hast, bleibt.
    const liesTitel = () => {
      const t = T(); if (!Q.neu || Q.ohne || !t || !t.t.trim()) return; const x = A.lies(t.t, t.p); if (x.t === t.t.trim()) return;
      if (x.d && !hand.has('d')) t.d = x.d; if (x.z && !hand.has('z')) { t.z = x.z; if (!hand.has('bis')) t.bis = x.min ? A.uhr((A.min(x.z) + x.min) % 1440).padStart(5, '0') : ''; } if (x.zone && !t.zone) t.zone = x.zone; if (!hand.has('p')) t.p = x.p; t.t = titel.value = x.t; hoch(); malP();
    };

    const props = h('div.props', { role: 'group', 'aria-label': 'Eigenschaften' }), zurSeite = () => { const p = T().p; A.zumProjekt(p, { wort: Q.ohne ? 'Zurück zur Notiz' : 'Zurück zum Termin', auf: Q.auf }); };
    const zeiten = (t) => h('div.prop.zwei.zeit' + (t.z ? '' : '.offen'), h('label', { title: 'Beginn' }, ic('clock'), h('span', t.z ? um(t.z) : 'Uhrzeit'), h('input', { type: 'time', value: t.z || '', 'aria-label': 'Beginn', 'data-fk': 'prz', onchange: (e) => setz('z', e.target.value) })), t.z ? h('label', { title: 'Ende' }, h('span' + (t.bis ? '' : '.matt'), t.bis ? 'bis ' + um(t.bis) : 'Ende'), h('input', { type: 'time', value: t.bis || '', 'aria-label': 'Ende', 'data-fk': 'prbis', onchange: (e) => setz('bis', e.target.value) })) : '');
    // Gilt die Uhrzeit in einer anderen Stadt, steht daneben, wann das hier ist
    const ortszeit = (el, t, dort) => { if (dort) { const o = A.oertlich(t), s = el.querySelector('span'); s.textContent = 'in ' + s.textContent + ', hier ' + (o.d === t.d ? '' : A.WT[A.tag(o.d).getDay()] + ' ') + um(o.z) + (o.bis && !o.de ? ' bis ' + um(o.bis) : ''); } return el; };
    const steht = (icon, text, klasse) => h('button.prop.steht' + (klasse || ''), { type: 'button', onclick: () => A.sag('Das änderst du in ' + Q.kalender + '. Die Notiz bleibt hier.') }, ic(icon), h('span', text));
    const malP = () => {
      const t = T(); if (!t) { if (b) b.zu(); return; } if (b) b.el.className = b.el.className.replace(/ p-\w+/, ' p-' + A.farbe(t.p));
      const P = A.prop, projekt = P.projekt(t.p, setz, Q.neu ? null : zurSeite, Q.frei ? 'Ohne Projekt' : '');
      if (Q.fest) { P.mal(props, projekt, steht('calendar-days', tagText(t)), t.z ? steht('clock', um(t.z) + (t.bis ? ' bis ' + um(t.bis) : '') + (t.uhrDort ? ', ' + t.uhrDort : '')) : '', t.ort && !(verweis(t) && t.ort.trim() === verweis(t)) ? steht('map-pin', t.ort, '.lang') : '', A.vertretungChip(t)); return; }
      if (Q.ohne) { P.mal(props, projekt, Q.frei ? '' : P.feld('d', 'Tag', 'calendar-days', 'date', t.d, t.d ? tagText(t) : '', setz)); return; }
      const wichtig = (t.g || 0.5) >= 0.7, zone = A.zonenFeld(t), da = (x) => alles || x, dort = !!t.z && A.uhrText(t) !== um(t.z), wo = t.zone && t.zone !== A.heimZone() ? t.zone : 'heim', rest = !(t.ort && wichtig && (!zone || dort || wo !== 'heim'));
      P.mal(props, projekt, P.feld('d', 'Tag', 'calendar-days', 'date', t.d, t.d ? tagText(t) : '', setz), zeiten(t), da(t.ort || Q.neu) ? P.text('ort', 'Ort', verweis(t) ? 'link' : 'map-pin', t.ort, setz, 30) : '',
        zone && da(dort || wo !== 'heim') ? ortszeit(P.wahl('zone', 'Uhrzeit gilt in', ic('globe'), zone.w.map((x) => [x[0] || 'heim', x[1]]), wo, (k, v) => setz('zone', v === 'heim' ? '' : v)), t, dort) : '',
        da(wichtig) ? h('button.prop' + (wichtig ? '.an' : '.offen'), { type: 'button', 'aria-pressed': String(wichtig), 'data-fk': 'prwi', title: 'Meldet sich 14 Tage vorher auf Home', onclick: () => { setz('g', wichtig ? 0.5 : 1); if (!wichtig) A.sag('Meldet sich 14 Tage vorher auf Home.'); } }, ic('flag'), h('span', 'Wichtig')) : '', A.vertretungChip(t),
        !alles && rest ? h('button.prop.offen.ic', { type: 'button', 'aria-label': 'Mehr Eigenschaften', title: Q.neu ? 'Wichtig' : 'Ort, Wichtig', 'data-fk': 'prmehr', onclick: () => { alles = true; malP(); } }, ic('plus')) : '');
    };

    // Kopf: wo der Termin steht, und bei einem Link der Weg hinein. Kurz vorher und währenddessen ist das der Hauptknopf.
    const oben = h('b', { 'aria-hidden': 'true' }), stand = h('p.tstand', oben, h('span')), rein = h('button.pill', { type: 'button', hidden: true, onclick: () => A.oeffne(verweis(T())) }, ic('external-link'), h('span'));
    const malK = () => { const t = T(); if (!t || Q.neu) return; const o = hier(), u = verweis(t); stand.lastChild.textContent = Q.stand ? Q.stand(t) : A.terminStand(o); rein.hidden = !u; rein.lastChild.textContent = RAUM.test(u) ? 'Beitreten' : 'Link öffnen'; rein.classList.toggle('go', o.d === A.heute() && A.begonnen(o) && !A.vorbei(o)); };
    const name = () => (Q.name ? Q.name() : T().t), alsText = () => { const t = T(); return '# ' + name() + (t.d && !Q.frei ? '\n' + A.dataliste([A.datJ(t.d), t.z ? um(t.z) + (t.bis ? ' bis ' + um(t.bis) : '') + ' Uhr' : '', t.ort]) : '') + '\n\n' + A.nAlsText(t.notiz); };
    const mail = () => A.nachricht({ art: Q.frei ? 'notiz' : 'meeting', dok: Q.dok(), da: () => { const t = T(), o = t && hier(); return t && { t: name() || 'Notiz', d: o.d, z: o.z, p: t.p, notiz: t.notiz }; } });
    const menue = (e) => { const t = T(), o = hier(), leer = A.nLeer(t.notiz); A.menue(e.currentTarget, [
      !Q.ohne && !A.begonnen(o) && { icon: 'list-todo', t: 'To-do zur Vorbereitung', tu: () => { b.zu(); A.todoFrage(null, { t: t.t + ' vorbereiten', p: t.p, d: o.d }); } },
      !Q.frei && o.d === A.heute() && A.begonnen(o) && { icon: 'handshake', t: 'Gespräch festhalten', tu: () => { b.zu(); A.gespraechAuf(t.p); } },
      !leer && { icon: 'mail', t: 'Als Mail oder Nachricht', tu: mail },
      !leer && { icon: 'file-text', t: 'Notiz als Text kopieren', tu: () => A.kopiere(alsText(), 'Notiz') },
      { icon: 'file-down', t: 'Als PDF sichern', tu: () => A.pdfBlatt({ t: name() || 'Notiz', p: t.p, notiz: t.notiz, eig: [['Projekt', A.pname(t.p)], ['Tag', t.d && !Q.frei ? A.WTL[A.tag(t.d).getDay()] + ', ' + A.datJ(t.d) + (t.z ? ', ' + um(t.z) + (t.bis ? ' bis ' + um(t.bis) : '') + ' Uhr' : '') : ''], ['Ort', t.ort]] }) },
      { icon: 'history', t: 'Frühere Fassungen', tu: () => A.versionen(Q.dok()) }, !leer && A.pinPunkt(Q.dok()), ...(Q.punkte ? Q.punkte(b) : []), Q.weg && '-', Q.weg && { icon: 'trash-2', t: 'In den Papierkorb', rot: true, tu: () => { b.zu(); Q.weg(); } }]); };

    // Zwischen Eigenschaften und Notiz: was im Kalender dazu steht, und die Notiz vom letzten Mal
    const info = T().info ? h('button.terinfo', { type: 'button', 'aria-label': 'Beschreibung aus dem Kalender', onclick: (e) => e.currentTarget.classList.toggle('ganz') }, T().info) : '';
    const bezug = { get t() { return T().t; }, get d() { return hier().d; }, get z() { return hier().z; }, get p() { return T().p; }, get dok() { return Q.dok(); } };
    const hilfe = Q.neu ? null : A.hilfeKnopf({ da: T, mail: () => mail(), get ed() { return ed; } });
    const knopf = A.meetingKnopf(bezug, () => (T() || {}).notiz), leiste = Q.neu ? null : A.sprechLeiste(Object.assign({ dok: Q.dok(), kal: Q.fest ? T() : null }, Q.frei ? { frei: { get p() { return (T() || {}).p || 'home'; } } } : {}), () => ed.nz.fokus('ende'));
    const ed = A.nEditor({ b: T().notiz, name: 'Notiz', unten: true, platz: (Q.ohne || A.begonnen(hier()) ? 'Schreib mit' : 'Notiz schreiben') + (grob() ? '' : '. /todo legt ein To-do an'), seite: () => (T() ? T().p : 'home'), aus: Q.dok, tag: () => hier().d, merke: (l) => { Q.notiz(l); knopf.frisch(); if (hilfe) hilfe.frisch(); if (letztes) letztes.bald(); }, rein: (n) => { if (n > 3 && grob()) document.activeElement.blur(); }, hoch: Q.fest ? null : () => { titel.focus(); titel.selectionStart = titel.value.length; } });
    const letztes = Q.ohne ? '' : A.letzteNotiz(bezug, { b: () => (T() || {}).notiz, rein: (l, frage) => ed.nz.dazu(l, frage) });
    const mit = () => { if (Q.frisch) Q.frisch(); const t = T(); if (!t) { b.zu(); return; } if (Q.fest) titel.textContent = t.t; else if (document.activeElement !== titel && titel.value !== t.t) { titel.value = t.t; hoch(); } ed.nz.lade(t.notiz); knopf.frisch(); if (hilfe) hilfe.frisch(); if (leiste) leiste.frisch(); if (letztes) letztes.frisch(); malP(); malK(); };
    let verworfen = false; const uhr = setInterval(malK, 20000);
    // Ist der Titel nach oben weggerollt, steht er im Kopf: So weißt du auch in einer langen Notiz, wo du bist
    const rollt = (e) => { const weg = titel.getBoundingClientRect().bottom < e.currentTarget.getBoundingClientRect().top + 6; if (weg) oben.textContent = name(); stand.classList.toggle('mitt', weg); };
    b = A.blatt({
      titel: Q.neu || Q.wort || (Q.ohne ? 'Notiz: ' : 'Termin: ') + name(), klasse: 'todob.terb p-' + A.farbe(T().p), inhalt: [titel, props, A.herkunftZeile(T().aus), info, letztes, ed],
      kopf: (zu) => [Q.neu ? h('h2', Q.neu) : stand, h('span.sp'), rein, Q.neu ? '' : h('button.pill.ic', { type: 'button', 'aria-label': 'Mehr', 'aria-haspopup': 'menu', onclick: menue }, ic('ellipsis')), h('button.pill.ic', { type: 'button', 'aria-label': 'Schließen', onclick: zu }, ic('x'))],
      fuss: [ed.nz.hand].concat(Q.neu ? [h('button.lnk.verwirf', { type: 'button', onclick: () => { verworfen = true; ed.nz.fertig = () => {}; b.zu(); A.bleibtDa(T().notiz); } }, 'Verwerfen'), h('span.sp'), h('button.pill.go', { type: 'button', onclick: () => { liesTitel(); if (!T().t.trim() && A.nLeer(T().notiz)) { A.sag('Bitte erst etwas eintragen.'); titel.focus(); return; } b.zu(); } }, 'Anlegen')] : [knopf, A.anhangKnopf(ed), A.stiftKnopf(ed), hilfe, leiste]),
      beimZu: () => { clearInterval(uhr); A.beiMale.delete(mit); if (leiste) leiste.zu(); if (Q.neu) liesTitel(); if (Q.zu) Q.zu(verworfen); A.male(); }
    });
    A.beiMale.add(mit); malP(); malK(); hoch(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(hoch);
    // Am Laptop steht der Cursor gleich in der Notiz: während des Termins am Ende, sonst liest du von oben. Am Handy bliebe unter der Tastatur nur die halbe Seite.
    if (!Q.neu && !Q.erst) { if (grob()) { b.el.tabIndex = -1; b.el.focus({ preventScroll: true }); } else ed.nz.fokus(!Q.ohne && A.begonnen(hier()) && !A.vorbei(hier()) ? 'ende' : 'anfang'); }
    // Ein halb verdeckter Titel sieht kaputt aus. Dann rollt die Seite beim Öffnen gleich so weit, dass er im Kopf steht.
    const rolle = b.el.querySelector('.blatt-in'), oberkante = rolle.getBoundingClientRect().top, rest = titel.getBoundingClientRect().bottom - oberkante; if (rolle.scrollTop > 6 && rest > 0) rolle.scrollTop += rest + 4;
    rolle.addEventListener('scroll', rollt, { passive: true });
    b.el.dataset.dok = Q.dok(); b.ed = ed; b.leiste = leiste; A.faengt(b.el, ed); return b;
  };

  /* ---------- Ein eigener Termin, auch ein neuer ---------- */

  // zu(gut) meldet sich, wenn die Seite zu ist, und sagt, ob etwas angelegt wurde
  A.terminFrage = (id, vor, zu) => {
    if (id && A.schonOffen('d_' + id)) return null;
    if (id && !A.z.termine[id]) return A.kalTermin(id);
    if (!id) return neuerTermin(vor || {}, zu);
    const T = () => A.z.termine[id] || null;
    return seite({
      da: T, dok: () => 'd_' + id, auf: () => { if (T()) A.terminFrage(id); },
      setz: (k, o) => A.tu(k === 'd' || k === 'z' || k === 'bis' ? 'Termin verschoben' : 'Termin geändert', () => { Object.assign(T(), o); if (!T().zone) delete T().zone; }),
      titel: (v) => A.leise('dt' + id, () => { if (T()) T().t = v; }), notiz: (l) => A.leise('dn' + id, () => { if (T()) A.notizAn(T(), l); }),
      weg: () => { const t = T(); A.tu('Termin entfernt', () => { A.wegwerfen('termin', t.t, t); delete A.z.termine[id]; }, { sag: 'Termin entfernt' }); },
      zu: () => { if (T() && !T().t.trim()) T().t = 'Ohne Titel'; if (zu) zu(true); }
    });
  };
  const neuerTermin = (vor, zu) => {
    const id = vor.id || A.neu(), E = Object.assign({ t: '', p: 'home', d: A.heute(), z: '', bis: '', de: '', ort: '', zone: A.neueZone(vor.p), g: 0.5 }, A.klon(vor)); delete E.min; // die Nummer steht schon fest, damit ein To-do aus der Notiz weiß, woher es kommt
    return seite({
      neu: 'Neuer Termin', da: () => E, dok: () => 'd_' + id, setz: (k, o) => Object.assign(E, o), titel: (v) => { E.t = v; }, notiz: (l) => { if (A.nLeer(l)) delete E.notiz; else E.notiz = l; },
      zu: (verworfen) => {
        const gut = !verworfen && !!(E.t.trim() || E.notiz); if (gut) {
          E.t = E.t.trim() || A.nKurz(E.notiz) || 'Ohne Titel'; if (!E.zone) delete E.zone; const o = A.oertlich(E);
          A.tu('Termin angelegt', () => { A.z.termine[id] = Object.assign({ id: id }, E); }, { sag: 'Termin angelegt: ' + (Math.abs(A.diff(o.d)) < 2 ? A.wann(o.d) : A.dat(o.d)) + (o.z ? ', ' + um(o.z) : '') }); if (!A.blockAngebot(E) && E.z) A.weckAngebot();
        }
        if (zu) zu(gut);
      }
    });
  };

  /* ---------- Ein Termin aus Google: Die Notiz liegt daneben ---------- */

  A.kalTermin = (id) => {
    const t = Object.assign({}, A.termin(id)); if (!t.id || A.schonOffen(t.nt ? 'd_' + t.nt : 'x_' + DOK + (t.nk || t.k))) return null; const k = (A.z.x.kalender || {})[t.kal] || {};
    // Nach dem Holen zählt der Kalender neu durch. Es gilt deshalb die Nummer, die der Termin bei Google selbst hat.
    const echt = () => { const e = A.termin(t.id); return e && e.k === t.k && e.d === t.d ? e : (t.k && A.alleTermine().find((x) => x.k === t.k && x.d === t.d)) || null; };
    return seite({
      fest: true, kalender: k.n ? '„' + k.n + '“' : 'deinem Kalender', da: () => t, frisch: () => { const e = echt(); if (e) Object.assign(t, e, { notiz: e.notiz, nk: e.nk || t.nk, nt: e.nt }); },
      dok: () => (t.nt ? 'd_' + t.nt : 'x_' + DOK + (t.nk || (t.nk = t.k || A.neu()))), auf: () => A.kalTermin((echt() || t).id),
      setz: (f, o) => { if (o.p && o.p !== t.p) A.tu('Projekt des Termins', (z) => { z.x.terminzu = z.x.terminzu || {}; z.x.terminzu[A.terminArt(t.t)] = o.p; }); },
      notiz: (l) => { t.notiz = l; A.leise('kn' + t.id, () => A.notizAn(t, l)); }
    });
  };

  /* ---------- Eine Notiz ohne Termin, oder der Termin steht nicht mehr im Kalender ---------- */

  A.meetingAuf = (id) => {
    const M = () => A.z.x[DOK + id], setz = (o) => { if (M()) A.z.x[DOK + id] = Object.assign({}, M(), o, { am: Date.now() }); }; if (!M()) return null; if (M().art === 'n') return A.notizAuf(id); if (A.schonOffen('x_' + DOK + id)) return null;
    return seite({
      ohne: true, da: () => (M() ? Object.assign({}, M(), { notiz: M().b, z: '' }) : null), dok: () => 'x_' + DOK + id, auf: () => A.meetingAuf(id),
      setz: (k, o) => A.tu('Notiz geändert', () => setz(o)), titel: (v) => A.leise('mk' + id, () => setz({ t: v })), notiz: (l) => A.leise('mt' + id, () => setz({ b: l })),
      weg: () => A.tu('Notiz entfernt', () => { A.wegwerfen('meeting', M().t, M()); delete A.z.x[DOK + id]; }, { sag: 'Notiz entfernt' }), zu: () => { if (M() && !M().t.trim()) setz({ t: 'Ohne Titel' }); }
    });
  };
})();
