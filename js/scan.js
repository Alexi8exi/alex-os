/* Alex OS: Kontakt per QR-Code. Liest LinkedIn, WeChat, WhatsApp und Visitenkarten mit der Kamera, aus einem Foto oder einem Link
   und füllt daraus eine neue Person vor. Das Bild verlässt das Gerät nicht. Dazu der eigene Code zum Zeigen. */
'use strict';

(() => {
  const gross = (w) => (w ? w[0].toUpperCase() + w.slice(1) : '');
  // max-mustermann-1a2b3c4d wird zu Max Mustermann
  const ausSlug = (s) => { let t = s; try { t = decodeURIComponent(s); } catch (e) { /* bleibt, wie es ist */ } const l = t.split('-').filter(Boolean); while (l.length > 1 && /\d/.test(l[l.length - 1])) l.pop(); return l.map((w) => (/\d/.test(w) ? w : gross(w))).join(' '); };
  const wertVon = (z) => z.replace(/\\n/gi, ' ').replace(/\\([,;:\\])/g, '$1').trim();
  // Text aus dem Code oder ein eingefügter Link: {art, n Name, r Rolle, k Kanäle, u Link, geb, rest}
  A.leseCode = (roh) => {
    const t = String(roh || '').trim(); if (!t) return null; let m;
    if (/^BEGIN:VCARD/i.test(t)) {
      const o = { art: 'Visitenkarte' }, k = []; let vor = '';
      t.replace(/\r?\n[ \t]/g, '').split(/\r?\n/).forEach((z) => { const i = z.indexOf(':'); if (i < 0) return; const f = z.slice(0, i).split(';')[0].replace(/^item\d+\./i, '').toUpperCase(), v = wertVon(z.slice(i + 1)); if (!v) return; if (f === 'FN') o.n = v; else if (f === 'N') { const q = z.slice(i + 1).split(';').map(wertVon); vor = [q[1], q[0]].filter(Boolean).join(' '); } else if (f === 'ORG') o.org = z.slice(i + 1).split(';').map(wertVon).filter(Boolean)[0]; else if (f === 'TITLE') o.titel = v; else if (f === 'EMAIL') k.push('Mail ' + v); else if (f === 'TEL') k.push('Telefon ' + v.replace(/^tel:/i, '')); else if (f === 'URL' && A.linkOk(v)) o.u = o.u || v; else if (f === 'BDAY' && /^\d{4}-?\d\d-?\d\d/.test(v)) o.geb = v.replace(/^(\d{4})-?(\d\d)-?(\d\d).*/, '$1-$2-$3'); });
      return { art: o.art, n: o.n || vor, r: [o.titel, o.org].filter(Boolean).join(', '), k: k.join(', '), u: o.u || '', geb: o.geb || '' };
    }
    if (/^MECARD:/i.test(t)) { const o = {}, k = []; t.slice(7).split(/(?<!\\);/).forEach((z) => { const i = z.indexOf(':'), f = z.slice(0, i).toUpperCase(), v = wertVon(z.slice(i + 1)); if (i < 1 || !v) return; if (f === 'N') o.n = v.includes(',') ? v.split(',').map((x) => x.trim()).reverse().join(' ') : v; else if (f === 'ORG') o.r = v; else if (f === 'EMAIL') k.push('Mail ' + v); else if (f === 'TEL') k.push('Telefon ' + v); else if (f === 'URL' && A.linkOk(v)) o.u = v; }); return { art: 'Visitenkarte', n: o.n || '', r: o.r || '', k: k.join(', '), u: o.u || '' }; }
    if ((m = /^mailto:([^?]+)/i.exec(t))) return { art: 'Mail', n: '', k: 'Mail ' + m[1] };
    if ((m = /^tel:(.+)/i.exec(t))) return { art: 'Telefon', n: '', k: 'Telefon ' + m[1] };
    const u = /^https?:\/\//i.test(t) ? t : /^(www\.)?(linkedin\.com|wa\.me|u\.wechat\.com)\//i.test(t) ? 'https://' + t : ''; if (!A.linkOk(u)) return { art: '', n: '', rest: t.slice(0, 500) };
    let q; try { q = new URL(u); } catch (e) { return { art: '', n: '', rest: t.slice(0, 500) }; } const wo = q.hostname.toLowerCase().replace(/^www\./, ''), ist = (d) => wo === d || wo.endsWith('.' + d);
    if (ist('linkedin.com') && (m = /^\/(?:in|pub)\/([^/]+)/.exec(q.pathname))) return { art: 'LinkedIn', n: ausSlug(m[1]), k: 'LinkedIn', u: 'https://www.linkedin.com/in/' + m[1] };
    if (ist('linkedin.com') || ist('lnkd.in')) return { art: 'LinkedIn', n: '', k: 'LinkedIn', u: u };
    if (ist('u.wechat.com') || ist('weixin.qq.com') || ist('wechat.com')) return { art: 'WeChat', n: '', k: 'WeChat', u: u };
    if (ist('wa.me') || ist('whatsapp.com')) { m = /^\/(\d{6,15})/.exec(q.pathname); return { art: 'WhatsApp', n: '', k: 'WhatsApp' + (m ? ' +' + m[1] : ''), u: u }; }
    return { art: 'Link', n: '', k: wo, u: u };
  };
  // Steckt in einem Text ein Profil-Link? So wird auch aus „Teilen“ in LinkedIn eine Person.
  A.profilIn = (text) => { const m = /(?:https?:\/\/)?(?:[a-z]{2,3}\.)?(?:linkedin\.com\/(?:in|pub)\/|lnkd\.in\/|wa\.me\/|u\.wechat\.com\/)[^\s<>"']+/i.exec(String(text || '')); return m ? A.leseCode(m[0].replace(/[).,;]+$/, '')) : null; };
  // Läuft gerade ein Termin, oder war er eben? Dann habt ihr euch wahrscheinlich dort getroffen. Ganztägiges zählt nur, wenn es kurz ist.
  const anlass = () => {
    const jetzt = Date.now(), h0 = A.heute(), um = (d, z) => new Date(d + 'T' + z + ':00').getTime();
    const l = Object.values(A.z.termine).map(A.oertlich).filter((t) => (t.d <= h0 || t.d === A.plus(h0, 1)) && (t.de || t.d) >= A.plus(h0, -1)).map((t) => { if (!t.z) { const ab = t.de && t.d > t.de ? t.de : t.d, bis = t.de || t.d; return h0 >= ab && h0 <= bis && A.diff(bis, ab) < 8 ? { t: t, nah: 9e9 } : null; } const a = um(t.d, t.z), e = t.bis ? um(t.de || t.d, t.bis) : a + 36e5; return jetzt > a - 18e5 && jetzt < e + 3 * 36e5 ? { t: t, nah: jetzt < a ? a - jetzt : jetzt > e ? jetzt - e : 0 } : null; }).filter(Boolean).sort((a, b) => a.nah - b.nah);
    return l.length ? l[0].t : null;
  };
  A.anlass = anlass;
  // vor.nimm: Ein anderes Fenster wartet auf den Kontakt, etwa ein Gespräch, das du gerade festhältst
  A.personAusCode = (c, vor, zu) => {
    if (vor && vor.nimm) { vor.nimm(c); return; }
    const da = Object.values(A.z.leute).find((l) => (c.u && l.u && l.u === c.u) || (c.n && l.n.trim().toLowerCase() === c.n.trim().toLowerCase()));
    if (da) { A.tu('Gesprochen', () => { const l = A.z.leute[da.id]; l.zuletzt = A.heute(); if (c.u && !l.u) l.u = c.u; }, { male: true }); A.personAuf(da.id); A.sag(da.n + ' steht schon im Kontaktbuch, heute gesprochen ist notiert.'); if (zu) zu(true); return; }
    const t = anlass(), p = (vor && vor.p) || (t && A.seite(t.p) && t.p !== 'home' ? t.p : 'kont');
    A.personFrage(null, Object.assign({ n: c.n || '', r: c.r || '', k: c.k || '', u: c.u || '', geb: c.geb || '', p: A.seite(p) ? p : 'home', wo: t ? t.t + ', ' + A.dat(A.heute(), true) : '', notiz: c.rest ? A.nAusText(c.rest) : '' }, {}), { aus: c.art, zu: zu });
  };

  /* ---------- Bild lesen ---------- */

  let leser = null;
  const eigener = async () => { if (leser) return leser; if ('BarcodeDetector' in window) { try { if ((await BarcodeDetector.getSupportedFormats()).includes('qr_code')) { const d = new BarcodeDetector({ formats: ['qr_code'] }); leser = async (c) => { const r = await d.detect(c); return r.length ? r[0].rawValue : ''; }; return leser; } } catch (e) { /* dann der eigene Leser */ } } await A.ladeTeil('qrlesen.js'); leser = async (c) => { try { return QRLESEN(c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height)); } catch (e) { return ''; } }; return leser; };
  const male = (c, bild, b, hh, max) => { const f = Math.min(1, max / Math.max(b, hh)); c.width = Math.max(1, Math.round(b * f)); c.height = Math.max(1, Math.round(hh * f)); const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(bild, 0, 0, c.width, c.height); };
  // Fotos in mehreren Größen, denn ein kleiner Code im großen Bild und ein großer im kleinen brauchen Verschiedenes
  A.leseBild = async (datei) => { const L = await eigener(), b = await createImageBitmap(datei), c = document.createElement('canvas'); for (const max of [1100, 700, 1800, 420]) { male(c, b, b.width, b.height, max); const t = await L(c); if (t) return t; } return ''; };

  /* ---------- Dialog ---------- */

  A.scanAuf = (vor) => {
    let strom = null, zu = false, lauf = 0; const video = h('video', { playsinline: '', muted: '', autoplay: '', 'aria-hidden': 'true' }), c = document.createElement('canvas'), stand = h('p.x', { role: 'status' }, 'Das Bild bleibt auf deinem Gerät.'), ecken = A.svg('svg', { viewBox: '0 0 100 100', 'aria-hidden': 'true' }, A.svg('path', { d: 'M4 22V13a9 9 0 0 1 9-9h9M78 4h9a9 9 0 0 1 9 9v9M96 78v9a9 9 0 0 1-9 9h-9M22 96h-9a9 9 0 0 1-9-9v-9' }));
    const aus = () => { cancelAnimationFrame(lauf); clearTimeout(lauf); if (strom) strom.getTracks().forEach((t) => t.stop()); strom = null; video.srcObject = null; };
    const fertig = (t) => { const x = A.leseCode(t); if (!x) return false; aus(); try { if (navigator.vibrate) navigator.vibrate(30); } catch (e) { /* ohne */ } b.zu(); A.personAusCode(x, vor); return true; };
    const kamera = async () => {
      an.disabled = true; stand.textContent = 'Die Kamera startet …';
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('ohne');
        strom = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 1280 } }, audio: false }); if (zu) { aus(); return; }
        video.srcObject = strom; await video.play().catch(() => {}); sucher.classList.add('an'); stand.textContent = 'Halte den Code in den Rahmen.'; const L = await eigener();
        const schau = async () => { if (zu || !strom) return; if (video.videoWidth) { const s = Math.min(video.videoWidth, video.videoHeight), q = Math.min(640, s); c.width = q; c.height = q; c.getContext('2d', { willReadFrequently: true }).drawImage(video, (video.videoWidth - s) / 2, (video.videoHeight - s) / 2, s, s, 0, 0, q, q); const t = await L(c); if (t && !zu && fertig(t)) return; } lauf = setTimeout(schau, 140); }; schau();
      } catch (e) { an.disabled = false; an.replaceChildren(ic('camera'), 'Noch einmal versuchen'); stand.textContent = e && e.name === 'NotAllowedError' ? 'Die Kamera ist hier nicht freigegeben. Nimm ein Foto oder einen Screenshot vom Code.' : 'Hier gibt es keine Kamera. Nimm ein Foto oder einen Screenshot vom Code.'; }
    };
    const bild = async (d) => { if (!d) return; stand.textContent = 'Das Bild wird gelesen …'; let t = ''; try { t = await A.leseBild(d); } catch (e) { t = ''; } if (zu) return; if (!t || !fertig(t)) stand.textContent = 'In dem Bild steckt kein lesbarer QR-Code. Geh näher ran oder schneide es enger zu.'; };
    const an = h('button.pill.go', { type: 'button', onclick: kamera }, ic('camera'), 'Kamera einschalten'), datei = h('input', { type: 'file', accept: 'image/*', class: 'versteckt', tabindex: -1, 'aria-label': 'Bild auswählen', onchange: (e) => { bild(e.target.files[0]); e.target.value = ''; } }), sucher = h('div.sucher', video, ecken, h('div', ic('qr-code'), an));
    const link = h('input', { type: 'text', inputmode: 'url', placeholder: 'Oder Profil-Link einfügen', 'aria-label': 'Profil-Link einfügen', autocomplete: 'off', spellcheck: 'false' });
    const b = A.blatt({ titel: 'Kontakt scannen', klasse: 'klein scan', beimZu: () => { zu = true; aus(); }, inhalt: h('div.scanin', { onpaste: (e) => { const d = [...((e.clipboardData && e.clipboardData.files) || [])].find((f) => f.type.startsWith('image/')); if (d) { e.preventDefault(); bild(d); } } }, h('p.s', 'LinkedIn, WeChat, WhatsApp oder eine Visitenkarte. Daraus wird eine Person im Kontaktbuch.'), sucher, stand, h('div.reihe', datei, h('button.pill', { type: 'button', onclick: () => datei.click() }, ic('image'), 'Foto oder Screenshot'), h('button.pill', { type: 'button', onclick: () => { b.zu(); A.meinCode(); } }, ic('qr-code'), 'Mein Code')), h('form.scanl', { onsubmit: (e) => { e.preventDefault(); const x = A.leseCode(link.value); if (!x || x.rest != null) { stand.textContent = 'Das ist kein Link. Er beginnt mit https oder linkedin.com.'; link.focus(); return; } fertig(link.value); } }, ic('link'), link, h('button.mini', { type: 'submit' }, 'Übernehmen'))) });
    // Ist die Kamera schon erlaubt, geht sie gleich an
    an.focus({ preventScroll: true }); if (navigator.permissions) navigator.permissions.query({ name: 'camera' }).then((x) => { if (x.state === 'granted' && !zu) kamera(); }).catch(() => {});
    return b;
  };

  /* ---------- Der eigene Code: Profil oder Visitenkarte ---------- */

  const sauber = (x) => String(x || '').replace(/[\r\n]+/g, ' ').replace(/([\\,;])/g, '\\$1').trim();
  A.visitenkarte = (k) => { const w = k.n.trim().split(/\s+/), nach = w.length > 1 ? w.pop() : ''; return ['BEGIN:VCARD', 'VERSION:3.0', 'N:' + sauber(nach) + ';' + sauber(w.join(' ')), 'FN:' + sauber(k.n), k.r ? 'TITLE:' + sauber(k.r) : '', k.tel ? 'TEL:' + sauber(k.tel) : '', k.mail ? 'EMAIL:' + sauber(k.mail) : '', k.u ? 'URL:' + k.u : '', 'END:VCARD'].filter(Boolean).join('\n'); };
  A.meinCodeFrage = () => A.frage({ titel: 'Dein Code', text: 'Was hier steht, sieht jeder, dem du den Code zeigst.', werte: Object.assign({ n: '', r: '', u: '', mail: '', tel: '' }, A.z.x.einst.karte), pflicht: 'n', okT: 'Fertig', felder: [{ k: 'n', l: 'Name', breit: true }, { k: 'u', l: 'LinkedIn-Profil', t: 'link', breit: true }, { k: 'r', l: 'Rolle oder Firma' }, { k: 'mail', l: 'Mail' }, { k: 'tel', l: 'Telefon' }], ok: (n) => { n.u = A.adresse(n.u); A.tu('Dein Code geändert', (z) => { z.x.einst.karte = { n: n.n, r: n.r, u: A.linkOk(n.u) ? n.u : '', mail: n.mail, tel: n.tel }; }); setTimeout(() => A.meinCode(), 0); } });
  A.meinCode = () => {
    const k = A.z.x.einst.karte; if (!k || !k.n) { A.meinCodeFrage(); return; }
    let art = k.u ? 'profil' : 'karte'; const bild = h('div'), wahl = h('div.seg', { role: 'group', 'aria-label': 'Was der Code enthält' });
    const mal = () => {
      wahl.replaceChildren(...[['profil', 'LinkedIn'], ['karte', 'Visitenkarte']].map((x) => h('button', { type: 'button', 'aria-pressed': String(art === x[0]), onclick: () => { art = x[0]; mal(); } }, x[1]))); wahl.hidden = !k.u;
      let q; try { q = A.qrBild(art === 'profil' ? k.u : A.visitenkarte(k), 'Dein QR-Code'); } catch (e) { q = h('p.s', 'Für einen Code ist das zu viel Text. Kürz die Rolle oder lass Mail oder Telefon weg.'); } bild.replaceChildren(q);
    };
    mal(); const b = A.blatt({ titel: k.n, klasse: 'klein codeb', inhalt: [k.r ? h('p.s', k.r) : '', bild, wahl], fuss: [h('button.lnk', { type: 'button', onclick: () => { b.zu(); A.meinCodeFrage(); } }, 'Ändern'), h('span.sp'), h('button.pill', { type: 'button', onclick: () => { b.zu(); A.scanAuf(); } }, ic('camera'), 'Scannen')] });
  };
})();
