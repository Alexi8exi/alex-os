/* Alex OS: PDFs lesen. Die Seiten zeichnet PDF.js aus dem Ordner pdf/, alles darum herum steht hier. Lädt erst, wenn jemand ein PDF anhängt oder öffnet. */
'use strict';
(() => {
  const ORT = new URL('pdf/', document.baseURI).href, VIEL = 1e7, TEXT = 12e4; let bib = null; // VIEL: so viele Bildpunkte hat eine gezeichnete Seite höchstens. TEXT: so viele Zeichen merkt sich die Suche je Datei
  const hole = () => bib || (bib = import(ORT + 'pdfjs.js').then((m) => { m.GlobalWorkerOptions.workerSrc = ORT + 'pdfjs-worker.js'; return m; }, (e) => { bib = null; throw e; }));
  const auf = async (blob) => (await hole()).getDocument({ data: new Uint8Array(await blob.arrayBuffer()), cMapUrl: ORT, standardFontDataUrl: ORT, wasmUrl: ORT, useSystemFonts: true, verbosity: 0 });
  const male = (seite, breit, hoechst) => { const v = seite.getViewport({ scale: 1 }), m = Math.min(breit / v.width, Math.sqrt(hoechst / (v.width * v.height))), w = seite.getViewport({ scale: m }), c = h('canvas', { 'aria-hidden': 'true' }); c.width = Math.max(1, Math.round(w.width)); c.height = Math.max(1, Math.round(w.height)); return { c: c, m: m, lauf: seite.render({ canvas: c, viewport: w }) }; };
  const zeilen = (l) => l.map((q) => q.str + (q.hasEOL ? '\n' : '')).join('');
  const glatt = (t) => t.replace(/(\p{Ll})[-\u00ad]\s*\n\s*(?=\p{Ll})/gu, '$1').replace(/[\s\u0000\f]+/g, ' ').trim();

  // Alle Zahlen am oberen und unteren Rand einer Seite. Eine davon ist meistens die gedruckte Seitenzahl.
  const randzahlen = (s, l) => { const v = s.getViewport({ scale: 1 }); let t = ''; l.forEach((q) => { const y = v.convertToViewportPoint(q.transform[4], q.transform[5])[1] / v.height; if (y < 0.13 || y > 0.87) t += ' ' + q.str; }); return (t.match(/(?<!\d)\d{1,4}(?!\d)/g) || []).map(Number); };
  // Um wie viel die gedruckte Seitenzahl von der Seite der Datei abweicht: Sie wächst von Seite zu Seite um eins, alle anderen Zahlen am Rand nicht. Steht dort keine, helfen die Namen der Seiten in der Datei. null heißt: nicht zu erkennen.
  const druckVersatz = async (d, rand) => {
    const sieger = (l) => { const m = new Map(), voll = l.filter((z) => z.length).length; l.forEach((z, i) => new Set(z.map((n) => n - i - 1)).forEach((v) => m.set(v, (m.get(v) || 0) + 1))); const [a, b] = [...m].sort((x, y) => y[1] - x[1]); return a && a[1] >= Math.max(2, voll * 0.35) && (!b || a[1] > b[1] * 1.4) ? a[0] : null; };
    const v = sieger(rand); if (v !== null) return v; const l = await d.getPageLabels().catch(() => null); return !l || l.every((x, i) => x === String(i + 1)) ? null : sieger(l.map((x) => (/^\d{1,4}$/.test(x) ? [+x] : [])));
  };

  // Seitenzahl, Bild der ersten Seite, Text, die Seiten durch \f getrennt, und wie die gedruckten Seitenzahlen laufen (v). Gibt nichts zurück, wenn das hier gerade nicht geht.
  A.pdfLesen = async (blob) => {
    let t = null; try {
      t = await auf(blob); const d = await t.promise, r = { s: d.numPages, u: '', x: '' }, texte = [], rand = []; let n = 0;
      try { const s = await d.getPage(1), b = male(s, 260, 2e5); await b.lauf.promise; r.u = b.c.toDataURL('image/webp', 0.72); if (!/^data:image\/webp/.test(r.u)) r.u = b.c.toDataURL('image/jpeg', 0.72); if (r.u.length > 6e4) r.u = b.c.toDataURL('image/jpeg', 0.4); } catch (e) { /* dann ohne Bild */ }
      for (let i = 1; i <= d.numPages && n < TEXT; i += 1) { let x = '', z = []; try { const s = await d.getPage(i), l = (await s.getTextContent()).items.filter((q) => q.str !== undefined); x = glatt(zeilen(l)); z = randzahlen(s, l); } catch (e) { /* diese Seite ohne Text */ } texte.push(x); rand.push(z); n += x.length + 1; }
      r.x = n > texte.length ? texte.join('\f').slice(0, TEXT) : ''; r.v = await druckVersatz(d, rand); return r;
    } catch (e) { return e && e.name === 'PasswordException' ? { zu: 1 } : e && e.name === 'InvalidPDFException' ? { kaputt: 1 } : null; } finally { if (t) t.destroy(); }
  };
  // Was vorn steht: der Text der ersten zwei Seiten und davon das am größten Gedruckte, wenn es nach einem Titel aussieht. Daran erkennt die Literatur ein Paper.
  A.pdfKopf = async (blob) => {
    let t = null; try {
      t = await auf(blob); const d = await t.promise, r = { text: '', titel: '' };
      for (let i = 1; i <= Math.min(2, d.numPages); i += 1) {
        const l = (await (await d.getPage(i)).getTextContent()).items.filter((q) => q.str !== undefined), m = new Map(); r.text += zeilen(l) + '\n'; if (r.titel) continue;
        l.forEach((q) => { const g = Math.round(2 * Math.hypot(q.transform[2], q.transform[3])); m.set(g, (m.get(g) || '') + q.str + (q.hasEOL ? '\n' : '')); }); const k = [...m].sort((a, b) => b[0] - a[0]).slice(0, 4).map((x) => glatt(x[1])).find((x) => x.length > 19 && x.length < 300 && x.split(' ').length > 3); if (k) r.titel = k;
      } return r;
    } catch (e) { return null; } finally { if (t) t.destroy(); }
  };

  /* ---------- Das Fenster, am Laptop eine Spalte neben der Notiz ---------- */

  const BREIT = matchMedia('(min-width: 1180px) and (min-height: 501px) and (any-pointer: fine)'); // dieselbe Bedingung steht in pdfansicht.css
  // Im Fenster der Notiz statt darüber, so lässt sich lesen und zugleich schreiben. Esc schließt zuerst das PDF.
  const spalte = (d, o) => {
    const innen = d.querySelector('.blatt-in'), titel = () => d.querySelectorAll('.tdtitel').forEach((e) => { e.style.height = 'auto'; e.style.height = e.scrollHeight + 'px'; }), masse = new ResizeObserver(titel); let weg = false;
    const halte = (f) => { const y = innen.getBoundingClientRect().top, e = innen.scrollTop ? [...innen.querySelectorAll('.nb')].find((x) => x.getBoundingClientRect().bottom > y + 24) : null, v = e && e.getBoundingClientRect().top; f(); titel(); if (e) innen.scrollTop += e.getBoundingClientRect().top - v; }; // die Notiz wird schmaler, bleibt aber an ihrer Stelle
    const zu = () => { if (weg) return; weg = true; const dabei = el.contains(document.activeElement); d.removeEventListener('close', zu); d.removeEventListener('cancel', esc); masse.disconnect(); o.beimZu(); d.lesen = null; halte(() => { el.remove(); d.classList.remove('mitpdf'); }); if (dabei && d.open) d.focus({ preventScroll: true }); };
    const esc = (e) => { if (e.target === d) { e.preventDefault(); zu(); } }, el = h('section.lesb.lesq', { 'aria-label': o.titel }, h('header', o.kopf(zu)), h('div.blatt-in', o.inhalt));
    halte(() => { d.append(el); d.classList.add('mitpdf'); }); masse.observe(innen); d.addEventListener('close', zu); d.addEventListener('cancel', esc); return { el: el, zu: zu };
  };

  // o: seite, y (Stelle auf der Seite), wort (Suchwörter) oder stelle (ein Satz daraus), zitat(Text, Seite): in die Notiz, todo(Text, Seite), bei: das Fenster der Notiz. Ohne Seite geht es dort weiter, wo du aufgehört hast.
  // name: so heißt es hier, wach: der Bildschirm bleibt an, punkte(Seite, schließen): eigene Punkte im Menü. So öffnet es die Dokumentenmappe (js/mappe.js).
  // Gehört das PDF zu einer Quelle der Thesis, wird Markiertes ein Zitat mit der gedruckten Seitenzahl (js/quellenpdf.js). text: beim Schreiben geöffnet, das Zitat geht gleich in den Text.
  A.dateiAuf = (id, o) => {
    o = o || {}; const D = () => A.istPdf(id) || {}, S = []; if (!D().pdf) { A.sag('Diese Datei ist noch nicht auf diesem Gerät.'); return null; } // S: je Seite {nr, el, w, h, da: in der Nähe}
    const bei = o.bei && o.bei.open ? o.bei : null, neben = !!bei && BREIT.matches && !A.hier.lies('pdfgross'), davor = bei && bei.lesen; if (davor && davor.id === id && neben) { davor.hin(o); return davor.b; } if (davor) davor.zu();
    const Q = !o.zitat && !o.fest && A.quelleZu(id), zitiert = (text) => nimm((x, s, e) => A.quelleZitat(Q.id, { t: x, s: s, e: e }, { text: text, zu: () => b.zu(), danach: malName }));
    let P = null, t = null, doc = null, blob = null, z = 1, weg = false, hier = 1, malt = false, gewaehlt = null, zoomT = 0, wahlT = 0; const maus = matchMedia('(pointer: fine)').matches;
    const kn = (icon, x, tu, k) => h('button.pill.ic' + (k || ''), { type: 'button', 'aria-label': x, title: x, onclick: tu }, ic(icon));
    const name = h('h2'), wo = h('button.leswo', { type: 'button', title: 'Zu einer Seite springen', onclick: () => springe() }), wand = h('div.lesw'), rolle = h('div.lesr', { tabindex: 0, 'aria-label': 'Seiten' }, wand);
    const leiste = h('div.lesz.glas', { role: 'toolbar', 'aria-label': 'Mit dem markierten Text', hidden: true, onpointerdown: (e) => e.preventDefault() },
      o.zitat ? h('button', { type: 'button', onclick: () => nimm(o.zitat) }, ic('text-quote'), 'In die Notiz') : '', Q && o.text ? h('button', { type: 'button', onclick: () => zitiert(true) }, ic('pen-line'), 'In den Text') : '', Q ? h('button', { type: 'button', onclick: () => zitiert(false) }, ic('text-quote'), 'Zitat') : '',
      Q && o.text ? '' : h('button', { type: 'button', onclick: () => nimm(o.todo || ((x, s) => A.pdfTodo2(id, x, s))) }, ic('circle-check'), 'To-do'), h('button', { type: 'button', onclick: () => nimm((x) => A.kopiere(x)) }, ic('copy'), 'Kopieren'));
    const malName = () => { const n = S.length, q = A.quelleZu(id), g = A.druckSeite(id, hier); name.textContent = o.name || (q ? A.quelleKurz(q) : D().n || 'PDF'); wo.textContent = !n ? '' : g && g !== String(hier) ? 'S. ' + g + ' · ' + hier + ' von ' + n : 'Seite ' + hier + ' von ' + n; wo.disabled = n < 2; };
    const heisst = () => (o.name ? o.name.replace(/[\\/:*?"<>|]+/g, ' ').trim() + '.pdf' : D().n);
    const mehr = (e) => { const f = blob && navigator.canShare ? new File([blob], heisst(), { type: 'application/pdf' }) : null; A.menue(e.currentTarget, [
      { icon: 'download', t: 'Speichern', tu: () => { if (blob) A.ladeRunter(heisst(), blob, 'application/pdf'); else A.sag('Der Inhalt ist noch nicht hier.'); } },
      f && navigator.canShare({ files: [f] }) && { icon: 'share-2', t: 'Teilen oder öffnen mit …', tu: () => { navigator.share({ files: [f], title: o.name || D().n }).catch(() => {}); } },
      ...(o.punkte ? o.punkte(hier, () => b.zu()) : Q ? [o.vonQuelle ? null : { icon: 'library', t: 'Zur Quelle', tu: () => { b.zu(); A.quelleAuf(Q.id); } }, doc && { icon: 'hash', t: 'Andere Seitenzahl …', tu: () => A.quelleSeite(Q.id, hier, malName) }] : [{ icon: 'pencil', t: 'Umbenennen', tu: () => A.dateiUm(id, malName) }])]); };
    // Wo du gerade liest. Das merkt sich jedes Gerät für sich, für die letzten 40 Dateien.
    let zul = null, stelleT = 0; const stand = () => { const s = rolle.isConnected && S[hier - 1]; if (s) zul = { seite: hier, y: (rolle.scrollTop + 8 - s.el.offsetTop) / s.el.offsetHeight }; return zul || {}; }, anders = () => { const q = stand(); b.zu(); A.dateiAuf(id, Object.assign({}, o, q)); }, schmal = () => { if (neben && !BREIT.matches) anders(); };
    const merkeStelle = () => { const q = stand(), l = A.hier.lies('lesestelle', {}); if (!q.seite) return; delete l[id]; if (q.seite > 1 || q.y > 0.05) l[id] = [q.seite, +q.y.toFixed(3)]; Object.keys(l).slice(0, -40).forEach((k) => delete l[k]); A.hier.merk('lesestelle', l); };
    const b = (neben ? (x) => spalte(bei, x) : A.blatt)({ titel: o.name || D().n, klasse: 'lesb', inhalt: [rolle, leiste], kopf: (zu) => [h('div.lest', name, wo), h('span.sp'), kn('minus', 'Kleiner', () => stufe(1 / 1.25), '.lesm'), kn('plus', 'Größer', () => stufe(1.25), '.lesm'), bei ? kn(neben ? 'maximize-2' : 'columns-2', neben ? 'Groß öffnen' : 'Neben die Notiz', () => { A.hier.merk('pdfgross', neben ? 1 : null); anders(); }, '.lesgr') : '', kn('ellipsis', 'Mehr', mehr), kn('x', neben ? 'PDF schließen' : 'Schließen', zu)],
      beimZu: () => { merkeStelle(); weg = true; document.removeEventListener('visibilitychange', haltWach); if (wach) wach.release().catch(() => {}); auge.disconnect(); masse.disconnect(); BREIT.removeEventListener('change', schmal); document.removeEventListener('selectionchange', wahl); clearTimeout(zoomT); clearTimeout(wahlT); clearTimeout(stelleT); if (A.pdfKam === kam) A.pdfKam = null; if (t) t.destroy(); if (o.zu) o.zu(); } });
    let wach = null; const haltWach = async () => { try { if (!weg && !document.hidden) { wach = await navigator.wakeLock.request('screen'); if (weg) wach.release(); } } catch (e) { /* dann geht der Bildschirm eben aus */ } }; if (o.wach) { haltWach(); document.addEventListener('visibilitychange', haltWach); }
    rolle.closest('.blatt-in').classList.add('lesi'); BREIT.addEventListener('change', schmal); if (neben) bei.lesen = { id: id, b: b, zu: b.zu, hin: (x) => { Object.assign(o, { y: 0, wort: '', stelle: '' }, x); if (doc && x.seite) { zuSeite(x.seite, x.y); selbst = false; S.forEach(markiere); } rolle.focus({ preventScroll: true }); } };

    /* Größe: --w ist die Breite einer Seite, wenn sie genau passt, --z die Vergrößerung */
    const messe = () => { const q = S.length && S[0].w > S[0].h * 1.05, r = rolle.clientWidth - (neben ? 32 : maus ? 48 : 16), w = Math.round(Math.max(120, Math.min(r, 900, q ? Math.max(480, (rolle.clientHeight - 24) * (S[0].w / S[0].h)) : 900))); wand.style.setProperty('--w', w); };
    const zoom = (n, x, y) => {
      n = Math.max(maus ? 0.5 : 1, Math.min(6, n)); if (Math.abs(n - z) < 0.001) return; const r = wand.getBoundingClientRect(), R = rolle.getBoundingClientRect(); if (x == null) { x = R.left + rolle.clientWidth / 2; y = R.top + rolle.clientHeight / 3; }
      const u = (x - r.left) / r.width, v = (y - r.top) / r.height; z = n; wand.style.setProperty('--z', z); halte(u, v, x, y); clearTimeout(zoomT); zoomT = setTimeout(laufe, 140);
    };
    const halte = (u, v, x, y) => { const q = wand.getBoundingClientRect(); rolle.scrollLeft += q.left + u * q.width - x; rolle.scrollTop += q.top + v * q.height - y; }, stufe = (f) => zoom(z * f);

    /* Seiten zeichnen, immer nur die in der Nähe. Die alte bleibt stehen, bis die schärfere fertig ist. */
    const soll = (s) => Math.min(s.el.clientWidth * Math.min(3, devicePixelRatio || 1), Math.sqrt((VIEL * s.w) / s.h)), braucht = (s) => s.da && !s.pech && (!s.bild || Math.abs(s.bild.width - soll(s)) > 2);
    const zeichne = async (s) => {
      try {
        const seite = s.seite || (s.seite = await doc.getPage(s.nr)), m = male(seite, soll(s), VIEL); s.lauf = m.lauf; await m.lauf.promise; s.lauf = null; if (weg || !s.da) return;
        if (s.bild) s.bild.replaceWith(m.c); else s.el.prepend(m.c); s.bild = m.c; s.el.classList.add('da'); if (s.text) return;
        const v = seite.getViewport({ scale: 1 }), k = h('div.textLayer'); s.text = k; s.el.append(k); const T = new P.TextLayer({ textContentSource: seite.streamTextContent(), container: k, viewport: v }); await T.render(); k.append(h('div.endOfContent'));
        s.zeilen = T.textDivs; markiere(s);
        (await seite.getAnnotations()).forEach((a) => { if (a.subtype !== 'Link' || !(/^(https?:|mailto:)/i.test(a.url || '') || a.dest)) return; const r = v.convertToViewportPoint(a.rect[0], a.rect[1]).concat(v.convertToViewportPoint(a.rect[2], a.rect[3])), p = (x, g) => (100 * x) / g + '%';
          k.append(h('a.lesl', { href: a.url || '#', target: a.url ? '_blank' : null, rel: a.url ? 'noopener noreferrer' : null, title: a.url || 'Dorthin springen', 'aria-label': a.url || 'Dorthin springen', style: { left: p(Math.min(r[0], r[2]), v.width), top: p(Math.min(r[1], r[3]), v.height), width: p(Math.abs(r[2] - r[0]), v.width), height: p(Math.abs(r[3] - r[1]), v.height) }, onclick: (e) => { if (!a.url) { e.preventDefault(); ziel(a.dest); } } })); });
      } catch (e) { s.lauf = null; if (!s.bild && e && e.name !== 'RenderingCancelledException') s.pech = true; } // ohne Text oder Links ist die Seite trotzdem zu lesen
    };
    // Was gesucht wurde, ist gelb. Eine ganze Stelle findet sich auch dann, wenn sie über mehrere Zeilen mit Trennstrichen läuft. Liegt sie unter dem Rand, rollt das Fenster einmal hin, solange du nicht selbst rollst.
    let selbst = false; ['wheel', 'touchmove', 'pointerdown', 'keydown'].forEach((n) => rolle.addEventListener(n, () => { selbst = true; }, { passive: true }));
    const markiere = (s) => {
      const Z = s.zeilen; if (!Z) return; Z.forEach((e) => e.classList.remove('fund'));
      const amStueck = (t) => { const k = A.pdfKern(t), von = [], wo = []; let a = ''; Z.forEach((e) => { von.push(a.length); a += A.pdfKern(e.textContent); }); if (k.length > 5) for (const x of [k, k.slice(0, 48)]) { for (let i = a.indexOf(x); i >= 0; i = a.indexOf(x, i + 1)) wo.push(i); if (wo.length) break; } return wo.length ? Z.filter((e, n) => wo.some((i) => von[n] < i + k.length && (n + 1 < Z.length ? von[n + 1] : a.length) > i)) : null; };
      const einzeln = () => { const l = A.einfach(o.wort).split(/\s+/).filter(Boolean), lang = l.filter((w) => w.length > 3), W = lang.length ? lang : l; return Z.filter((e) => { const t = A.einfach(e.textContent); return W.some((w) => t.includes(w)); }); };
      const F = (o.stelle ? s.nr === (o.seite || 1) && amStueck(o.stelle) : o.wort && ((/\S\s+\S/.test(o.wort) && amStueck(o.wort)) || einzeln())) || [];
      F.forEach((e) => e.classList.add('fund')); if (!F.length || selbst || s.nr !== o.seite) return; selbst = true; const r = F[0].getBoundingClientRect(), R = rolle.getBoundingClientRect(); if (r.top < R.top + 30 || r.bottom > R.bottom - 90) rolle.scrollTop += r.top - R.top - R.height * 0.28;
    };
    const laufe = async () => { if (malt || weg || !doc) return; malt = true; try { for (;;) { const l = S.filter(braucht).sort((x, y) => Math.abs(x.nr - hier) - Math.abs(y.nr - hier)); if (!l.length || weg) break; await zeichne(l[0]); } } finally { malt = false; } };
    const raeume = (s) => { if (s.lauf) s.lauf.cancel(); if (s.bild) { s.bild.width = 0; s.bild.remove(); s.bild = null; } if (s.text) { s.text.remove(); s.text = s.zeilen = null; } if (s.seite) s.seite.cleanup(); };
    const auge = new IntersectionObserver((l) => { l.forEach((e) => { const s = S[+e.target.dataset.nr - 1]; if (!s || s.da === e.isIntersecting) return; s.da = e.isIntersecting; if (!s.da) raeume(s); }); woBin(); laufe(); }, { root: rolle, rootMargin: '70% 0px' });
    const masse = new ResizeObserver(() => { const q = stand(); messe(); if (q.seite) zuSeite(q.seite, q.y); clearTimeout(zoomT); zoomT = setTimeout(laufe, 140); }); // auch nach dem Drehen bleibt die Stelle
    let rollBild = 0; const woBin = () => { rollBild = 0; const y = rolle.scrollTop + rolle.clientHeight * 0.4, s = S.filter((q) => q.da).find((q) => q.el.offsetTop + q.el.offsetHeight >= y); if (s && s.nr !== hier) { hier = s.nr; malName(); } if (doc) { stand(); clearTimeout(stelleT); stelleT = setTimeout(merkeStelle, 900); } }; rolle.addEventListener('scroll', () => { if (!rollBild) rollBild = requestAnimationFrame(woBin); }, { passive: true });
    const zuSeite = (n, y) => { const s = S[Math.max(1, Math.min(S.length, n)) - 1]; if (s) { rolle.scrollTop = s.el.offsetTop - 8 + (y || 0) * s.el.offsetHeight; hier = s.nr; malName(); } };
    const ziel = async (d) => { try { const q = typeof d === 'string' ? await doc.getDestination(d) : d; if (!q) return; const n = (typeof q[0] === 'object' ? await doc.getPageIndex(q[0]) : q[0]) + 1, v = (await doc.getPage(n)).getViewport({ scale: 1 }); zuSeite(n, q[1] && q[1].name === 'XYZ' && q[3] ? Math.max(0, v.convertToViewportPoint(0, q[3])[1] / v.height) : 0); } catch (e) { /* führt ins Leere */ } };
    // Stehen im Heft die Seiten 109 bis 123, springt auch die 112 an die richtige Stelle
    const springe = () => { const d = (n) => +A.druckSeite(id, n) || 0, v = d(S.length) ? d(S.length) - S.length : 0, von = Math.max(1, 1 + v); A.frage({ titel: 'Zu welcher Seite?', werte: { s: Math.max(1, hier + v) }, felder: [{ k: 's', l: 'Seite, ' + von + ' bis ' + (S.length + v), t: 'zahl' }], okT: 'Springen', ok: (w) => { const n = Math.round(+w.s); zuSeite(!n ? hier : n - v >= 1 && n - v <= S.length ? n - v : n); setTimeout(() => rolle.focus({ preventScroll: true }), 60); } }); };

    /* Markierter Text wird ein Zitat, ein To-do oder kommt in die Zwischenablage */
    const nimm = (f) => { const g = gewaehlt; if (!g) return; getSelection().removeAllRanges(); f(g.t, g.s, g.e); };
    const wahl = () => { clearTimeout(wahlT); wahlT = setTimeout(() => { const s = getSelection(), an = !s.isCollapsed && s.rangeCount && s.getRangeAt(0), k = an && (an.startContainer.nodeType === 1 ? an.startContainer : an.startContainer.parentElement), e = k && k.closest('.less'), x = e && rolle.contains(e) ? glatt(s.toString()).slice(0, 3000) : ''; const z = x && s.getRangeAt(0).endContainer, m = z && (z.nodeType === 1 ? z : z.parentElement).closest('.less'); gewaehlt = x ? { t: x, s: +e.dataset.nr, e: Math.max(+e.dataset.nr, m ? +m.dataset.nr : 0) } : null; leiste.hidden = !x; if (x) A.sagAus(); }, 120); }; // die Meldung davor läge sonst über der Leiste
    document.addEventListener('selectionchange', wahl);
    rolle.addEventListener('pointerdown', (e) => { const k = e.target.closest('.textLayer'); if (k) { k.classList.add('selecting'); addEventListener('pointerup', () => k.classList.remove('selecting'), { once: true }); } });

    /* Zwei Finger, Doppeltipp, Strg und Mausrad, Tasten */
    let g = null, tipp = null; const mitte = (l) => ({ x: (l[0].clientX + l[1].clientX) / 2, y: (l[0].clientY + l[1].clientY) / 2, d: Math.max(20, Math.hypot(l[0].clientX - l[1].clientX, l[0].clientY - l[1].clientY)) });
    rolle.addEventListener('touchstart', (e) => { if (e.touches.length !== 2) return; if (e.cancelable) e.preventDefault(); tipp = null; const m = mitte(e.touches), r = wand.getBoundingClientRect(); g = { m: m, z: z, r: r, x: m.x, y: m.y, f: 1 }; wand.style.transformOrigin = m.x - r.left + 'px ' + (m.y - r.top) + 'px'; }, { passive: false });
    rolle.addEventListener('touchmove', (e) => { if (!g || e.touches.length < 2) return; if (e.cancelable) e.preventDefault(); const m = mitte(e.touches); g.f = Math.max(1, Math.min(6, (g.z * m.d) / g.m.d)) / g.z; g.x = m.x; g.y = m.y; wand.style.transform = 'translate(' + (m.x - g.m.x) + 'px,' + (m.y - g.m.y) + 'px) scale(' + g.f + ')'; }, { passive: false });
    const fertig = () => { if (!g) return; const q = g, u = (q.m.x - q.r.left) / q.r.width, v = (q.m.y - q.r.top) / q.r.height; g = null; wand.style.transform = ''; z = Math.max(1, Math.min(6, q.z * q.f)); wand.style.setProperty('--z', z); halte(u, v, q.x, q.y); clearTimeout(zoomT); zoomT = setTimeout(laufe, 60); };
    rolle.addEventListener('touchend', (e) => {
      if (g) { if (e.touches.length < 2) fertig(); return; } if (e.touches.length || e.changedTouches.length !== 1 || e.target.closest('a')) { tipp = null; return; }
      const c = e.changedTouches[0], j = Date.now(); if (tipp && j - tipp.j < 320 && Math.hypot(c.clientX - tipp.x, c.clientY - tipp.y) < 32) { tipp = null; if (e.cancelable) e.preventDefault(); zoom(z > 1.4 ? 1 : 2.4, c.clientX, c.clientY); } else tipp = { j: j, x: c.clientX, y: c.clientY };
    }, { passive: false });
    rolle.addEventListener('touchcancel', fertig);
    rolle.addEventListener('wheel', (e) => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); zoom(z * Math.exp(-Math.max(-60, Math.min(60, e.deltaY * (e.deltaMode === 1 ? 20 : 1))) / 220), e.clientX, e.clientY); }, { passive: false });
    b.el.addEventListener('keydown', (e) => { if (e.target.closest('input')) return; const k = e.key; if ((e.ctrlKey || e.metaKey) && /^[+=\-0]$/.test(k)) { e.preventDefault(); if (k === '0') zoom(1); else stufe(k === '-' ? 1 / 1.25 : 1.25); } else if (k === 'Home' || k === 'End') { e.preventDefault(); zuSeite(k === 'Home' ? 1 : S.length); } });

    /* Holen und öffnen */
    const sag = (...l) => { wand.replaceChildren(h('div.lesn', ...l)); wo.textContent = ''; };
    const passwort = (weiter, noch) => { const f = h('input.ein', { type: 'password', 'aria-label': 'Passwort', autocomplete: 'off', placeholder: 'Passwort' }); sag(h('p', noch === 2 ? 'Das Passwort stimmt nicht.' : 'Diese Datei ist mit einem Passwort geschützt.'), h('form.reihe', { onsubmit: (e) => { e.preventDefault(); if (f.value) weiter(f.value); } }, f, h('button.pill.go', { type: 'submit' }, 'Öffnen'))); f.focus(); };
    const los = async () => {
      if (doc || weg) return; blob = blob || (await A.pdfHol(id)); if (weg || doc || t) return;
      if (!blob) { const w = h('input', { type: 'file', accept: 'application/pdf', class: 'versteckt', onchange: async () => { const f = w.files[0]; if (f) { if (await A.pdfWieder(id, f)) los(); else A.sag('Das ist eine andere Datei.'); } } }); sag(h('p', A.abgleich && A.abgleich.stand !== 'aus' ? 'Der Inhalt kommt noch vom anderen Gerät.' : 'Der Inhalt liegt nicht auf diesem Gerät.'), h('button.mini', { type: 'button', onclick: () => w.click() }, 'Datei noch einmal wählen'), w); return; }
      try {
        P = await hole(); t = await auf(blob); t.onPassword = passwort; doc = await t.promise; if (weg) return;
        const s1 = await doc.getPage(1), v = s1.getViewport({ scale: 1 }), form = (s, w, hh) => { s.w = w; s.h = hh; s.el.style.setProperty('--pw', w); s.el.style.aspectRatio = w + ' / ' + hh; }; wand.replaceChildren();
        for (let i = 1; i <= doc.numPages; i += 1) { const s = { nr: i, el: h('div.less', { 'data-nr': i, role: 'group', 'aria-label': 'Seite ' + i }), da: false }; form(s, v.width, v.height); S.push(s); } wand.append(...S.map((s) => s.el)); S[0].seite = s1;
        const ort = o.seite ? [o.seite, o.y] : A.hier.lies('lesestelle', {})[id] || [1, 0]; messe(); malName(); if (ort[0] > 1 || ort[1]) zuSeite(ort[0], ort[1]); S.forEach((s) => auge.observe(s.el)); masse.observe(rolle); if (!neben || !document.activeElement.closest('.ntext, input, textarea')) rolle.focus({ preventScroll: true }); A.pdfNachlesen(id); // wer schon weiterschreibt, behält die Schreibmarke
        for (let i = 2; i <= doc.numPages && !weg; i += 1) { const w = (await doc.getPage(i)).getViewport({ scale: 1 }), s = S[i - 1]; if (Math.abs(w.width - s.w) > 0.5 || Math.abs(w.height - s.h) > 0.5) { const q = S[hier - 1], y = rolle.scrollTop - q.el.offsetTop; form(s, w.width, w.height); if (i <= hier) rolle.scrollTop = q.el.offsetTop + y; } } // andere Seitengrößen davor verschieben nichts
      } catch (e) { if (weg) return; if (!doc) sag(h('p', e && e.name === 'InvalidPDFException' ? 'Diese Datei ist beschädigt und lässt sich nicht lesen.' : 'Die Datei lässt sich hier gerade nicht anzeigen.'), h('button.mini', { type: 'button', onclick: () => A.ladeRunter(D().n, blob, 'application/pdf') }, 'Speichern und woanders öffnen')); }
    };
    const kam = () => los(); A.pdfKam = kam; malName(); const bild = D().u; if (bild) wand.append(h('div.less.da', h('img', { src: bild, alt: '' }))); messe(); los();
    return b;
  };
})();
