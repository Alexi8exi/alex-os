/* Alex OS: die Thesis, Teil 3. Literatur sammeln: ein Link, eine DOI oder ein Titel genügt, die Angaben holt sich die App selbst. */
'use strict';

A.SK = { ARTIKEL: 'Zeitschriftenartikel', BUCH: 'Buch', KAPITEL: 'Buchkapitel', BERICHT: 'Bericht / Studie', WP: 'Working Paper', WEB: 'Webseite', ZEITUNG: 'Zeitungsartikel', KONF: 'Konferenzbeitrag', THESIS: 'Abschlussarbeit', SONST: 'Sonstiges' };
// Angaben fürs Literaturverzeichnis. showFor: nur bei diesen Arten, labelFor: dort heißt das Feld anders
A.QFELDER = ((S) => [
  { key: 'quellentyp', label: 'Art der Quelle', kind: 'select', options: Object.values(S) },
  { key: 'autor', label: 'Autor:innen', placeholder: 'Nachname, Vorname; Nachname, Vorname', hint: 'Institutionen ohne Komma, zum Beispiel European Commission.', full: true },
  { key: 'jahr', label: 'Jahr', kind: 'number' },
  { key: 'erschienenIn', label: 'Erschienen in', full: true, showFor: [S.ARTIKEL, S.KAPITEL, S.ZEITUNG, S.WEB, S.KONF], labelFor: { [S.ARTIKEL]: 'Zeitschrift', [S.KAPITEL]: 'Titel des Sammelbands', [S.ZEITUNG]: 'Zeitung oder Magazin', [S.WEB]: 'Name der Website', [S.KONF]: 'Tagungsband oder Konferenz' } },
  { key: 'herausgeber', label: 'Herausgeber:innen', placeholder: 'Nachname, Vorname; Nachname, Vorname', full: true, showFor: [S.BUCH, S.KAPITEL, S.KONF] },
  { key: 'band', label: 'Jahrgang (Volume)', showFor: [S.ARTIKEL] }, { key: 'heft', label: 'Heft (Issue)', showFor: [S.ARTIKEL] },
  { key: 'seiten', label: 'Seiten', placeholder: '109–123', showFor: [S.ARTIKEL, S.KAPITEL, S.ZEITUNG, S.KONF] }, { key: 'auflage', label: 'Auflage', showFor: [S.BUCH] },
  { key: 'verlag', label: 'Verlag', showFor: [S.BUCH, S.KAPITEL, S.BERICHT, S.WP, S.KONF, S.THESIS, S.SONST], labelFor: { [S.BERICHT]: 'Herausgebende Institution', [S.WP]: 'Institution', [S.THESIS]: 'Hochschule', [S.SONST]: 'Verlag oder Institution' } },
  { key: 'ort', label: 'Ort', showFor: [S.BUCH, S.KAPITEL, S.BERICHT, S.WP, S.KONF, S.THESIS] },
  { key: 'genre', label: 'Art der Veröffentlichung', placeholder: 'Policy Brief, PhD diss.', showFor: [S.BERICHT, S.WP, S.THESIS] }, { key: 'nummer', label: 'Nummer', showFor: [S.BERICHT, S.WP] },
  { key: 'erscheinungsdatum', label: 'Genaues Datum', kind: 'date', showFor: [S.ZEITUNG, S.WEB] },
  { key: 'doi', label: 'DOI', placeholder: '10.1016/j.respol.2020.104123', showFor: [S.ARTIKEL, S.BUCH, S.KAPITEL, S.BERICHT, S.WP, S.KONF] },
  { key: 'link', label: 'Link', kind: 'url', full: true }, { key: 'abgerufen', label: 'Abgerufen am', kind: 'date', showFor: [S.WEB, S.ZEITUNG] },
  { key: 'sprache', label: 'Sprache', kind: 'select', options: ['Englisch', 'Deutsch', 'Schwedisch', 'Chinesisch', 'Andere'], hint: 'Leer heißt Englisch.' }
])(A.SK);

(() => {
  // Eine Quelle liegt in x_quelle_<id>: {id, type: 'quelle', title, status: 'zu_lesen' | 'gelesen', fields, zitate: [{id, t, s: Seite}], offen: 1, wenn die Angaben noch fehlen, createdAt, updatedAt}
  // datei, versatz und in einem Zitat pdf gehören zum PDF bei der Quelle, siehe js/quellenpdf.js
  // fields trägt die Angaben aus A.QFELDER und dazu notiz (eigene Zusammenfassung), ki mit kivon und kiam (KI-Zusammenfassung), abstract, pdf (freie Fassung), strang, fall
  // Sie wird immer ersetzt und nie an Ort und Stelle geändert.
  const T = A.thesis, SK = A.SK, D = () => A.z.x.thesis;
  A.quelle = (id) => A.z.x['quelle_' + id] || null;
  A.quellen = () => Object.keys(A.z.x).filter((k) => k.startsWith('quelle_')).map((k) => A.z.x[k]).filter((q) => q && q.id);
  const mitJetzt = (q) => Object.assign(q, { updatedAt: new Date().toISOString() });
  const setz = (id, f) => { const q = A.quelle(id); if (!q) return; const n = A.klon(q); f(n, n.fields); A.z.x['quelle_' + id] = mitJetzt(n); };
  const setzF = (id, k, v) => setz(id, (q, f) => { if (v === '' || v == null) delete f[k]; else f[k] = v; });
  const nachnamen = (v) => String(v || '').split(/;|\n/).map((x) => x.split(',')[0].trim()).filter(Boolean);
  A.quelleKurz = (q) => { const f = q.fields || {}, n = nachnamen(f.autor || f.herausgeber), w = String(q.title || 'Ohne Titel').split(/\s+/), j = String(f.erscheinungsdatum || '').slice(0, 4) || f.jahr || 'o. J.'; return (n.length > 2 ? n[0] + ' et al.' : n.length ? n.join(' & ') : w.slice(0, 4).join(' ') + (w.length > 4 ? ' …' : '')) + ' ' + j; };
  const glatt = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’‘ʼ`]/g, '').replace(/ß/g, 'ss');
  const linkVon = (q) => (A.linkOk(q.fields.link) ? q.fields.link : q.fields.doi ? 'https://doi.org/' + q.fields.doi : '');

  /* ---------- Suchen in den eigenen Quellen ---------- */

  const heu = new WeakMap(), text = (q) => { let t = heu.get(q); if (!t) { const f = q.fields; t = [glatt([A.quelleKurz(q), f.autor].join(' ')), glatt(q.title), glatt([f.notiz, f.ki, f.erschienenIn, f.verlag, f.strang, f.herausgeber, (q.zitate || []).map((z) => z.t).join(' ')].join(' '))]; heu.set(q, t); } return t; };
  const neuste = (a, b) => (b.createdAt || '').localeCompare(a.createdAt || '');
  A.quellenSuche = (s) => {
    const w = glatt(s).split(/\s+/).filter(Boolean), l = A.quellen(); if (!w.length) return l.sort(neuste);
    return l.map((q) => { const t = text(q); if (!w.every((x) => t.some((y) => y.includes(x)))) return null; return [q, w.reduce((n, x) => n + (t[0].startsWith(x) ? 6 : t[0].includes(x) ? 4 : t[1].includes(x) ? 2 : 1), 0)]; }).filter(Boolean).sort((a, b) => b[1] - a[1] || neuste(a[0], b[0])).map((x) => x[0]);
  };

  /* ---------- Angaben aus dem Netz. Mitgeschickt wird nur die DOI, der Link oder der Titel ---------- */

  const hol = async (u) => { const r = await fetch(u, { headers: { Accept: 'application/json' }, credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(14000) }); if (!r.ok) throw Object.assign(new Error('Antwort ' + r.status), { status: r.status }); return r.json(); };
  const klar = (s) => { const t = new DOMParser().parseFromString(String(s || '').replace(/<\/(jats:)?(p|title|sec)>/gi, '\n'), 'text/html').body.textContent; return t.replace(/[ \t\u00a0]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim(); };
  const abstrakt = (s) => klar(s).replace(/^abstract[:.]?\s*/i, '').slice(0, 6000);
  const DOI = /10\.\d{4,9}\/[^\s"<>?#]+/i, doiVon = (s) => { const m = DOI.exec(s); return m ? m[0].replace(/(\/(full|abstract|epdf|epub|pdf|meta|summary)(\/html)?|\/full\/html|\.pdf)$/i, '').replace(/[.,;:)\]]+$/, (x) => (x === ')' && m[0].includes('(') ? x : '')) : ''; };
  A.istDoi = (t) => /^(https?:\/\/(dx\.)?doi\.org\/|doi:\s*)?10\.\d{4,9}\/\S+$/i.test(String(t || '').trim());
  // Der erste Link oder die erste DOI in einem Text, zum Beispiel aus dem Teilen-Menü des Handys
  A.quelleIn = (t) => { const l = /https?:\/\/[^\s<>"]+/i.exec(t || ''); return l ? l[0].replace(/[.,;)]+$/, '') : doiVon(t || ''); };
  A.hatDoi = (t) => !!t && (A.istDoi(t) || !!doiAusLink(t));
  // Viele Adressen verraten die DOI
  const doiAusLink = (u) => {
    let s = u; try { s = decodeURIComponent(u); } catch (e) { /* so lassen */ } const m = (r) => (r.exec(s) || [])[1]; let x;
    if ((x = doiVon(s))) return x; if ((x = m(/nber\.org\/papers\/(w\d+)/i))) return '10.3386/' + x; if ((x = m(/ssrn\.com\/.*?abstract(?:_id)?=(\d+)/i))) return '10.2139/ssrn.' + x;
    if ((x = m(/arxiv\.org\/(?:abs|pdf|html)\/(\d{4}\.\d{4,5})/i))) return '10.48550/arXiv.' + x; if ((x = m(/nature\.com\/articles\/([a-z0-9-]+)/i))) return '10.1038/' + x; if ((x = m(/jstor\.org\/stable\/(\d+)/i))) return '10.2307/' + x; return '';
  };

  const TYP = { 'journal-article': 'article-journal', 'proceedings-article': 'paper-conference', 'book-chapter': 'chapter', 'book-section': 'chapter', 'book-part': 'chapter', 'reference-entry': 'entry-encyclopedia', book: 'book', monograph: 'book', 'edited-book': 'book', 'reference-book': 'book', report: 'report', 'posted-content': 'report', dissertation: 'thesis' };
  // Ein Eintrag aus einem Verzeichnis wird zur Quelle. Working Papers erkennt man an ihrer DOI.
  const zuQuelle = (o) => {
    const eins = (v) => (Array.isArray(v) ? v[0] : v) || '', leute = (l) => (l || []).map((n) => (n.family ? n : { literal: n.literal || n.name || '' })).filter((n) => n.family || n.literal), t = klar(eins(o.title)), u = klar(eins(o.subtitle)), d = TC.cite.cleanDoi(o.DOI), wp = /^10\.(3386\/w|2139\/ssrn\.|48550\/arxiv\.)(\S+)/i.exec(d);
    const c = Object.assign({}, o, { type: TYP[o.type] || o.type, title: u && !t.toLowerCase().includes(u.toLowerCase()) ? t + ': ' + u : t, author: leute(o.author), editor: leute(o.editor), 'container-title': klar(eins(o['container-title'])), publisher: klar(o.publisher || ''), 'publisher-place': o['publisher-place'] || o['publisher-location'], edition: o.edition || o['edition-number'], URL: d ? 'https://doi.org/' + d : o.URL });
    if (wp) Object.assign(c, { type: 'report', genre: 'Working Paper', number: wp[2], publisher: { 3: 'National Bureau of Economic Research', 2: 'SSRN', 4: 'arXiv' }[wp[1][0]] }); else if (o.type === 'posted-content') c.genre = 'Working Paper';
    const r = TC.cite.fromCSL(c), a = abstrakt(o.abstract); if (a) r.fields.abstract = a; if (o.type === 'journal-article' && !r.fields.seiten && o['article-number']) r.fields.seiten = String(o['article-number']); return r;
  };
  const vonDoi = async (d) => {
    const e = encodeURIComponent(d); let weg = null;
    try { return zuQuelle((await hol('https://api.crossref.org/works/' + e)).message); } catch (x) { if (x.status !== 404) weg = x; }
    try { return zuQuelle(await hol('https://api.datacite.org/dois/application/vnd.citationstyles.csl+json/' + e)); } catch (x) { if (x.status !== 404) weg = weg || x; }
    throw weg || Object.assign(new Error('Zu dieser DOI gibt es keine Angaben. Stimmt sie?'), { status: 404 });
  };

  // Für alles andere liest der Dienst von Wikipedia die Seite und nennt Titel, Datum und Herausgeber
  const ZTYP = { journalArticle: 'article-journal', book: 'book', bookSection: 'chapter', report: 'report', newspaperArticle: 'article-newspaper', magazineArticle: 'article-magazine', conferencePaper: 'paper-conference', thesis: 'thesis', preprint: 'report' };
  const datum = (s) => { let m = /^(\d{4})(?:-(\d\d))?(?:-(\d\d))?/.exec(s || ''); if (m) return m.slice(1).filter(Boolean).map(Number); const d = new Date(s || ''); if (!isNaN(d) && /\d{4}/.test(s)) return [d.getFullYear(), d.getMonth() + 1, d.getDate()]; m = /\d{4}/.exec(s || ''); return m ? [+m[0]] : null; };
  const vonSeite = async (u) => {
    const l = await hol('https://en.wikipedia.org/api/rest_v1/data/citation/zotero/' + encodeURIComponent(u)), z = (Array.isArray(l) ? l[0] : l) || {}, d = TC.cite.cleanDoi(z.DOI); if (d) { try { return await vonDoi(d); } catch (e) { /* dann eben mit dem, was hier steht */ } }
    const wer = (art) => (z.creators || []).filter((c) => (c.creatorType || 'author') === art).map((c) => (c.lastName && c.firstName ? { family: c.lastName, given: c.firstName } : { literal: c.name || c.lastName || c.firstName || '' })), haus = klar(z.websiteTitle || z.publicationTitle || z.blogTitle || z.bookTitle || z.proceedingsTitle || ''), p = datum(z.date), typ = ZTYP[z.itemType] || 'webpage', autor = wer('author'), heute = datum(A.heute()), wo = haus && !/^https?:|^www\./.test(haus) ? haus : new URL(u).hostname.replace(/^www\./, '');
    const c = { type: typ, title: z.title || u, author: autor.length ? autor : typ === 'webpage' && haus ? [{ literal: haus }] : [], editor: wer('editor'), 'container-title': wo, volume: z.volume, issue: z.issue, page: z.pages, publisher: z.publisher || z.institution || z.university || (typ === 'report' ? haus : ''), 'publisher-place': z.place, edition: z.edition, number: z.reportNumber, genre: z.itemType === 'preprint' ? 'Working Paper' : z.reportType || z.thesisType, language: z.language, URL: A.linkOk(z.url) ? z.url : u, abstract: z.abstractNote };
    if (p) c.issued = { 'date-parts': [p] }; if (typ === 'webpage' || typ === 'article-newspaper') c.accessed = { 'date-parts': [heute] }; return zuQuelle(c);
  };
  const vonIsbn = async (n) => {
    const o = (await hol('https://openlibrary.org/api/books?format=json&jscmd=data&bibkeys=ISBN:' + n))['ISBN:' + n]; if (!o) throw Object.assign(new Error('Zu dieser ISBN gibt es keine Angaben. Such nach dem Titel.'), { status: 404 }); const p = datum(o.publish_date), nam = (l) => (l || []).map((x) => x.name);
    return zuQuelle({ type: 'book', title: o.title, subtitle: o.subtitle, author: nam(o.authors).map((x) => { const i = x.lastIndexOf(' '); return i > 0 ? { family: x.slice(i + 1), given: x.slice(0, i) } : { literal: x }; }), publisher: nam(o.publishers)[0] || '', 'publisher-place': nam(o.publish_places)[0], issued: p ? { 'date-parts': [p] } : null, URL: o.url });
  };
  const isbnVon = (s) => { const n = s.replace(/^isbn[:\s]*/i, '').replace(/[\s-]/g, ''); return /^(97[89]\d{10}|\d{9}[\dXx])$/.test(n) ? n : ''; };

  // Text, Link, DOI, ISBN oder eine PDF-Datei wird zu {title, fields}. Ohne Internet kommt ein Merkzettel zurück, die Angaben folgen später.
  A.holeQuelle = async (was) => {
    await A.ladeThesis(); if (was instanceof Blob) return vonPdf(was);
    const t = String(was).trim(), link = /^https?:\/\/\S+$/i.test(t), d = A.istDoi(t) ? doiVon(t) : link ? doiAusLink(t) : '', n = isbnVon(t), pii = link && (/\/pii\/(S?[0-9X]{16,17})/i.exec(t) || [])[1];
    try {
      if (d) { try { return await vonDoi(d); } catch (e) { if (e.status !== 404 || !link || A.istDoi(t)) throw e; } }
      if (pii) { const m = ((await hol('https://api.crossref.org/works?rows=1&filter=alternative-id:' + pii)).message.items || [])[0]; if (m) return zuQuelle(m); }
      if (n) return await vonIsbn(n);
      if (link) { try { return await vonSeite(t); } catch (e) { if (!e.status) throw e; return { title: t.replace(/^https?:\/\/(www\.)?/, ''), fields: { quellentyp: SK.WEB, link: t, erschienenIn: new URL(t).hostname.replace(/^www\./, ''), abgerufen: A.heute() }, karg: 1 }; } }
      throw Object.assign(new Error('Das ist weder ein Link noch eine DOI.'), { status: 400 });
    } catch (e) {
      if (e.status && e.status < 429) throw e; // eine klare Antwort. Alles andere heißt: gerade nicht erreichbar
      return { title: t, fields: Object.assign({ quellentyp: d ? SK.ARTIKEL : n ? SK.BUCH : SK.WEB }, d ? { doi: d } : link ? { link: t } : {}), offen: 1 };
    }
  };
  const WAHL = 'DOI,title,subtitle,author,editor,issued,container-title,type,publisher,publisher-location,volume,issue,page,URL,abstract';
  A.sucheImNetz = async (q) => {
    await A.ladeThesis(); let l; try { l = (await hol('https://api.crossref.org/works?rows=8&select=' + WAHL + '&query.bibliographic=' + encodeURIComponent(q))).message.items || []; } catch (e) { throw new Error(navigator.onLine === false ? 'Dafür brauchst du Internet.' : 'Das Verzeichnis antwortet gerade nicht.'); }
    return l.filter((m) => m.title && m.title[0] && (TYP[m.type] || !m.type)).slice(0, 6).map((m) => { const r = zuQuelle(m); r.kurz = A.quelleKurz(r); return r; });
  };

  /* ---------- Aus einem PDF: erst die DOI suchen, sonst den Titel nachschlagen ---------- */

  const latin = (b) => new TextDecoder('latin1').decode(b);
  const entpackt = async (b) => { try { const s = new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate')); return new Uint8Array(await new Response(s).arrayBuffer()); } catch (e) { return null; } };
  const worte = (t) => { let o = ''; for (const m of t.matchAll(/\[((?:\((?:\\.|[^\\)])*\)|[^\]])*)\]\s*TJ|\(((?:\\.|[^\\)])*)\)\s*(?:Tj|'|")/g)) { const s = m[1] !== undefined ? [...m[1].matchAll(/\(((?:\\.|[^\\)])*)\)|(-?\d+(?:\.\d+)?)/g)].map((x) => (x[1] !== undefined ? x[1] : +x[2] < -180 ? ' ' : '')).join('') : m[2]; o += s.replace(/\\([()\\])/g, '$1') + (m[1] !== undefined ? '' : ''); if (o.length > 4e5) break; o += '\u2009'; } return o; };
  const pdfDois = (t) => { const l = [...t.matchAll(/(?:doi(?:\.org\/|:|\s|>)[\s:]*)?(10\.\d{4,9}\/[-._;()/:a-z0-9]+)/gi)].map((m) => [/doi/i.test(m[0]) ? 1 : 0, doiVon(m[1])]).filter((x) => x[1].length > 9); return [...new Set(l.sort((a, b) => b[0] - a[0]).map((x) => x[1]))]; }, pdfDoi = (t) => pdfDois(t)[0] || '';
  // Ohne den PDF-Leser: ein schneller Blick in die Datei selbst, erst in das, was offen dasteht, dann in die gepackten Teile
  const doiRoh = async (b, t) => { let d = pdfDoi(t); for (let i = 0, n = 0; n < 70 && !d; n += 1) { const a = t.indexOf('stream', i); if (a < 0) break; const s = t[a + 6] === '\r' ? a + 8 : a + 7, e = t.indexOf('endstream', s); if (e < 0 || s >= 4e6) break; i = e + 9; if (e - s > 9e5 || !/FlateDecode/.test(t.slice(Math.max(0, a - 400), a))) continue; const x = await entpackt(b.slice(s, e)); if (!x || x.length > 3e6) continue; const y = latin(x), w = worte(y); d = pdfDoi(w.replace(/\u2009/g, '')) || pdfDoi(w.replace(/\u2009/g, ' ')) || pdfDoi(y.slice(0, 2e5)); } return d; };
  const nurW = (s) => glatt(s).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  // Ein Treffer gilt, wenn sein Titel auch vorn im PDF steht. Sonst gehört er zu einer Arbeit, die darin nur zitiert wird.
  const passtZu = (text) => { const da = new Set(text.length > 300 ? nurW(text).split(' ') : []); return (r) => { const w = nurW(r.title).split(' '); return !da.size || w.filter((x) => da.has(x)).length >= w.length * 0.7; }; };
  const vonTitel = async (titel, passt) => { const x = nurW(titel); if (x.length < 12) return null; const r = (await A.sucheImNetz(titel))[0], y = r ? nurW(r.title) : ''; return y && (y.startsWith(x.slice(0, 50)) || x.startsWith(y.slice(0, 50))) && passt(r) ? r : null; };
  const vonPdf = async (f) => {
    const b = new Uint8Array(await f.arrayBuffer()), name = String(f.name || '').replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').trim() || 'Dokument'; if (!/%PDF-/.test(latin(b.slice(0, 1024)))) throw new Error('„' + (f.name || 'Diese Datei') + '“ ist kein PDF.');
    const t = latin(b.slice(0, 4e6)) + latin(b.slice(-4e5)), kopf = await A.pdfKopf(f), passt = passtZu(kopf ? kopf.text : '');
    for (const d of [...new Set((kopf ? pdfDois(kopf.text).slice(0, 3) : []).concat(kopf ? pdfDoi(t) : await doiRoh(b, t)))].filter(Boolean)) { try { const r = await vonDoi(d); if (passt(r)) return r; } catch (e) { if (!e.status || e.status >= 429) return { title: (kopf && kopf.titel) || name, fields: { quellentyp: SK.ARTIKEL, doi: d }, offen: 1 }; } }
    const m = /\/Title\s*\(((?:\\.|[^\\)]){12,300})\)/.exec(t) || /<dc:title>[\s\S]{0,80}<rdf:li[^>]*>([^<]{12,300})</.exec(t), titel = m && !/untitled|microsoft|\.docx?|\.indd|þÿ/i.test(m[1]) ? klar(m[1].replace(/\\([()\\])/g, '$1')) : (kopf && kopf.titel) || name;
    let offen = 0; try { const r = await vonTitel(titel, passt); if (r) return r; } catch (e) { offen = 1; } // ohne Netz: später noch einmal nachschlagen
    return Object.assign({ title: titel, fields: { quellentyp: SK.ARTIKEL } }, offen ? { offen: 1 } : { karg: 1 });
  };

  /* ---------- Speichern ---------- */

  const gleich = (r) => { const w = (s) => glatt(s).replace(/[^a-z0-9]+/g, ' ').trim(), d = String(r.fields.doi || '').toLowerCase(), t = w(r.title); return A.quellen().find((q) => (d && String(q.fields.doi || '').toLowerCase() === d) || (t && w(q.title) === t && +(q.fields.jahr || 0) === +(r.fields.jahr || 0))) || null; };
  A.nimmQuelle = (r, dazu, datei) => {
    const da = gleich(r); if (da) return da.id; const id = A.neu(), am = new Date().toISOString();
    A.tu('Quelle gespeichert', () => { A.z.x['quelle_' + id] = Object.assign({ id: id, type: 'quelle', title: r.title, status: 'zu_lesen', fields: Object.assign({}, r.fields, dazu), zitate: [], createdAt: am, updatedAt: am }, r.offen ? { offen: 1 } : {}, datei ? { datei: datei } : {}); });
    if (!r.offen) ergaenze(id); return id;
  };
  // Leise nachtragen, ohne eigenen Schritt zum Rückgängigmachen
  const still = (id, f) => { if (!A.quelle(id)) return; setz(id, f); A.sichern(); A.male(); };
  T.quelleSetz = setz; T.quelleStill = still; T.quelleGleich = gleich;
  // Kurzfassung und freie Fassung kommen einen Moment später dazu
  const ergaenze = async (id) => {
    const q = A.quelle(id), d = q && q.fields.doi; if (!d || navigator.onLine === false) return; const e = encodeURIComponent(d), n = {};
    await Promise.all([
      hol('https://api.semanticscholar.org/graph/v1/paper/DOI:' + e + '?fields=tldr,abstract').then((o) => { if (o.tldr && o.tldr.text) n.ki = o.tldr.text; if (o.abstract) n.abstract = n.abstract || abstrakt(o.abstract); }).catch(() => {}),
      hol('https://api.openalex.org/works/doi:' + e + '?select=open_access,abstract_inverted_index').then((o) => { const a = o.open_access || {}, x = o.abstract_inverted_index; if (A.linkOk(a.oa_url)) n.pdf = a.oa_url; if (x) { const w = []; Object.keys(x).forEach((k) => x[k].forEach((i) => { w[i] = k; })); n.abstract = abstrakt(w.join(' ')) || n.abstract; } }).catch(() => {})]);
    const jetzt = A.quelle(id); if (!jetzt || !Object.keys(n).length) return;
    still(id, (x, f) => { if (n.ki && !f.ki) { f.ki = n.ki; f.kivon = 'Semantic Scholar'; f.kiam = A.heute(); } if (n.pdf && !f.pdf) f.pdf = n.pdf; if (n.abstract && !f.abstract) f.abstract = n.abstract; });
    if (n.ki && !jetzt.fields.ki) T.kiMerke('Semantic Scholar (TLDR)', 'Short AI summaries of papers to decide what to read', 'Literature search');
  };
  // Was ohne Internet gemerkt wurde, bekommt jetzt seine Angaben
  let holtNach = false; const nachholen = async () => {
    if (holtNach || !A.z || navigator.onLine === false) return; const l = A.quellen().filter((q) => q.offen); if (!l.length) return; holtNach = true;
    for (const q of l) { try { const D = A.istPdf(q.datei), such = q.fields.doi || q.fields.link || (D ? '' : q.title), r = such ? await A.holeQuelle(such) : await vonTitel(q.title, passtZu((D.x || '').split('\f').slice(0, 2).join(' '))).catch(() => ({ offen: 1 })); if (r && r.offen) break; if (!r) { still(q.id, (x) => { delete x.offen; }); continue; } const da = gleich(r); if (da && da.id !== q.id && !T.zitiertIn(q.id).length) { A.quelleVereine(da.id, A.quelle(q.id)); continue; } still(q.id, (x, f) => { if (x.title === q.title) x.title = r.title; Object.keys(r.fields).forEach((k) => { if (!f[k] || k === 'quellentyp') f[k] = r.fields[k]; }); delete x.offen; }); ergaenze(q.id); } catch (e) { still(q.id, (x) => { delete x.offen; }); } }
    holtNach = false;
  };
  addEventListener('online', () => setTimeout(nachholen, 2500));

  const wegwerfen = (q, danach) => { const wo = T.zitiertIn(q.id); const los = () => { danach(); A.tu('Quelle entfernt', () => { A.wegwerfen('quelle', A.quelleKurz(q), q); delete A.z.x['quelle_' + q.id]; }, { sag: A.quelleKurz(q) + ' liegt im Papierkorb' }); }; if (!wo.length) { los(); return; } A.frage({ titel: 'Diese Quelle ist zitiert', text: 'In ' + wo.map((x) => T.name(x)).join(', ') + ' steht danach „Quelle fehlt“.', okT: 'Trotzdem entfernen', ok: los }); };

  /* ---------- KI-Zusammenfassung ---------- */

  const auftrag = (q) => { const f = q.fields; return ['Fasse diese Quelle für meine Masterarbeit zusammen.', '', 'Titel: ' + q.title, f.autor ? 'Autor:innen: ' + f.autor : '', f.jahr ? 'Jahr: ' + f.jahr : '', f.erschienenIn ? 'Erschienen in: ' + f.erschienenIn : '', linkVon(q) ? 'Link: ' + linkVon(q) : '', f.abstract ? 'Abstract: ' + f.abstract : '', D().frage ? '\nMeine Forschungsfrage: ' + D().frage : '', '', 'Antworte auf Deutsch in höchstens 120 Wörtern und in dieser Form:', 'Frage: …', 'Methode und Daten: …', 'Ergebnis: …', 'Wofür ich es brauchen kann: …', 'Nutze nur, was in der Quelle steht. Wenn du nur das Abstract kennst, sag das am Ende.'].filter((x, i) => x || i === 1 || i === 10).join('\n'); };
  const mitClaude = (q, danach) => { const a = auftrag(q); A.kopiere(a, 'Auftrag'); A.oeffne('https://claude.ai/new?q=' + encodeURIComponent(a.slice(0, 6000))); danach(); };
  let geraetKi = null; const pruefGeraet = async () => { if (geraetKi === null) { try { geraetKi = 'Summarizer' in self && (await Summarizer.availability({ type: 'key-points', format: 'plain-text', length: 'medium', expectedInputLanguages: ['en'], outputLanguage: 'de' })) !== 'unavailable'; } catch (e) { geraetKi = false; } } return geraetKi; };
  const mitGeraet = async (q, knopf) => {
    knopf.disabled = true; knopf.lastChild.textContent = 'Liest …';
    try { const s = await Summarizer.create({ type: 'key-points', format: 'plain-text', length: 'medium', expectedInputLanguages: ['en'], outputLanguage: 'de', sharedContext: 'Academic paper: ' + q.title }), t = (await s.summarize(q.fields.abstract)).trim(); if (s.destroy) s.destroy(); if (!t) throw new Error('leer'); A.tu('Zusammenfassung vom Gerät', () => setz(q.id, (x, f) => { f.ki = t; f.kivon = 'Browser, aus dem Abstract'; f.kiam = A.heute(); })); T.kiMerke('Built-in browser AI (Summarizer API)', 'Short AI summaries of abstracts to decide what to read', 'Literature search'); } catch (e) { console.error(e); A.sag('Der Browser konnte das gerade nicht zusammenfassen.'); if (knopf.isConnected) { knopf.disabled = false; knopf.lastChild.textContent = 'Auf diesem Gerät'; } }
  };

  /* ---------- Eine Quelle im Einzelnen ---------- */

  const hochT = (t) => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; };
  const feldT = (q, k, platz, o) => { const t = h('textarea.ltext', Object.assign({ rows: 2, placeholder: platz, value: q.fields[k] || '', 'data-fk': 'q' + k, oninput: () => { hochT(t); A.leise('q' + k + q.id, () => setzF(q.id, k, t.value)); } }, o || {})); requestAnimationFrame(() => hochT(t)); return t; };
  const zeigeRuns = (tag, l) => { const e = h(tag); e.append(TC.cite.runsToDom(l)); return e; };
  let zeigAngaben = '', kiAuf = '';

  // Jeder Teil hat eine Kennung aus seinen Daten. Beim Auffrischen wird nur neu gezeichnet, was sich geändert hat und wo gerade niemand schreibt.
  const TEILE = [
    ['kopf', (q) => [q.title, q.fields.autor, q.fields.jahr, q.fields.erscheinungsdatum, q.fields.quellentyp, q.fields.erschienenIn, q.fields.verlag, linkVon(q), q.fields.pdf, q.offen], (q, c) => {
      const f = q.fields, l = linkVon(q); return h('header.lkopf', h('div.reihe', h('button.pill.ic.kzu', { type: 'button', 'aria-label': 'Zurück zur Liste', onclick: () => A.geh(c.s, 'literatur', '') }, ic('chevron-left')), h('span.s', A.dataliste([f.quellentyp, f.erschienenIn || f.verlag])), h('span.sp'), l ? h('a.pill', { href: l, target: '_blank', rel: 'noopener noreferrer' }, ic('external-link'), h('span', 'Öffnen')) : '', c.fest ? '' : h('button.pill.go', { type: 'button', onclick: () => T.zitiereZuletzt([{ id: q.id }]) }, ic('text-quote'), h('span', 'Zitieren')),
        c.fest ? '' : h('button.pill.ic', { type: 'button', 'aria-label': 'Mehr zu dieser Quelle', 'aria-haspopup': 'menu', onclick: (e) => A.menue(e.currentTarget, [A.linkOk(f.pdf) && { icon: 'file-text', t: 'Freie Fassung lesen', tu: () => A.oeffne(f.pdf) }, { icon: 'copy', t: 'Eintrag fürs Verzeichnis kopieren', tu: () => A.kopiere(TC.cite.runsText(TC.cite.preview(q).entry), 'Eintrag') }, l && { icon: 'link', t: 'Link kopieren', tu: () => A.kopiere(l, 'Link') }, (f.doi || f.link) && { icon: 'refresh-cw', t: 'Angaben neu holen', tu: () => neuHolen(q) }, { icon: 'history', t: 'Frühere Fassungen', tu: () => A.versionen('x_quelle_' + q.id) }, '-', { icon: 'trash-2', t: 'In den Papierkorb', rot: true, tu: () => wegwerfen(q, () => A.geh(c.s, 'literatur', '')) }].filter(Boolean)) }, ic('ellipsis'))),
        h('h2', q.title || 'Ohne Titel'), h('p', A.dataliste([(f.autor || '').split(';').map((n) => n.split(',').reverse().join(' ').trim()).filter(Boolean).join(', '), f.jahr])), q.offen ? h('p.band', ic('cloud-off'), 'Die Angaben kommen, sobald du wieder Internet hast.') : '');
    }],
    ['stand', (q) => [!q.datei, q.fields.pdf, q.status, q.fields.strang, q.fields.fall, D().strang, D().faelle, T.zitiertIn(q.id).map((x) => x.id)], (q, c) => {
      const wahl = (k, leer, l, neu) => h('select.ein', { 'aria-label': leer, disabled: c.fest, 'data-fk': 'q' + k, onchange: (e) => { if (e.target.value === '+') { e.target.value = q.fields[k] || ''; neu(); return; } A.tu('Quelle eingeordnet', () => setzF(q.id, k, e.target.value)); } }, h('option', { value: '' }, leer), l.map((x) => h('option', { value: x[0], selected: q.fields[k] === x[0] }, x[1])), neu ? h('option', { value: '+' }, 'Neu …') : '');
      const wo = T.zitiertIn(q.id), S = [...new Set(D().strang.concat(q.fields.strang || []))].map((x) => [x, x]);
      return h('div.lstand', h('div.seg.kleinseg', { role: 'group', 'aria-label': 'Stand' }, [['zu_lesen', 'Zu lesen'], ['gelesen', 'Gelesen']].map((x) => h('button', { type: 'button', disabled: c.fest, 'aria-pressed': String((q.status || 'zu_lesen') === x[0]), 'data-fk': 'qs' + x[0], onclick: () => A.tu('Stand geändert', () => setz(q.id, (y) => { y.status = x[0]; })) }, x[1]))),
        wahl('strang', 'Thema wählen', S, () => A.frage({ titel: 'Neues Thema', felder: [{ k: 't', l: 'Name', p: 'Theorie, Methode, Land' }], pflicht: 't', okT: 'Anlegen', ok: (n) => A.tu('Thema angelegt', () => { const t = n.t.trim(); if (!D().strang.includes(t)) D().strang.push(t); setzF(q.id, 'strang', t); }) })), D().faelle.length ? wahl('fall', 'Fall wählen', D().faelle.map((x) => [x.id, x.n])) : '', wo.length ? h('span.s', 'Zitiert in ', wo.map((x, i) => [i ? ', ' : '', h('button.lnk', { type: 'button', onclick: () => A.geh(c.s, 'schreiben', x.id) }, T.name(x))])) : '', !q.datei && !c.fest ? A.quellePdfKnopf(q) : '', !q.datei && A.linkOk(q.fields.pdf) ? h('a.lnk', { href: q.fields.pdf, target: '_blank', rel: 'noopener noreferrer' }, 'Freie Fassung') : '');
    }],
    ['pdf', (q) => A.quellePdfStand(q), (q, c) => (q.datei ? A.quellePdfKarte(q, c.fest) : '')],
    ['notiz', () => 0, (q, c) => h('section', h('h3', 'Deine Zusammenfassung'), feldT(q, 'notiz', 'Worum geht es, was ist neu, wofür brauchst du es?', { disabled: c.fest, 'aria-label': 'Deine Zusammenfassung' }))],
    ['ki', (q) => [q.fields.ki, q.fields.kivon, !!q.fields.abstract, kiAuf === q.id, geraetKi], (q, c, neu) => {
      const f = q.fields, da = f.ki || kiAuf === q.id, claude = () => mitClaude(q, () => { kiAuf = q.id; A.tu('Claude gefragt', () => setz(q.id, (x, y) => { y.kivon = 'Claude'; y.kiam = A.heute(); })); T.kiMerke('Claude', 'Summaries of papers to decide what to read', 'Literature search'); neu('ki'); });
      const t = da ? feldT(q, 'ki', 'Der Auftrag ist kopiert. Füg hier die Antwort von Claude ein.', { disabled: c.fest, 'aria-label': 'KI-Zusammenfassung' }) : '';
      return h('section.lki', h('div.reihe', h('h3', ic('bot'), 'KI-Zusammenfassung'), h('span.sp'), c.fest || A.inChina() ? '' : h('button.mini', { type: 'button', title: 'Kopiert den Auftrag und öffnet Claude', onclick: claude }, 'Mit Claude'), !c.fest && geraetKi && f.abstract ? h('button.mini', { type: 'button', title: 'Der Text bleibt auf dem Gerät', onclick: (e) => mitGeraet(q, e.currentTarget) }, h('span', 'Auf diesem Gerät')) : ''), t, da ? h('p.x', A.dataliste([f.kivon, f.kiam ? A.dat(f.kiam) : '', 'zum Einordnen, nicht zum Zitieren'])) : h('p.s', 'Kommt von selbst, wenn es zur DOI eine gibt. ' + (A.inChina() ? 'Claude macht Pause, solange du in China bist.' : 'Sonst fragst du Claude.')));
    }],
    ['zitate', (q) => [q.zitate, (q.zitate || []).map((z) => !!A.zitatStelle(z))], (q, c) => {
      const zt = h('textarea.ltext', { rows: 1, placeholder: 'Wörtliche Stelle einfügen', 'aria-label': 'Wörtliche Stelle', 'data-fk': 'qzt', oninput: () => hochT(zt) }), zs = h('input.ein', { type: 'text', placeholder: 'Seite', 'aria-label': 'Seite', 'data-fk': 'qzs', onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); rein(); } } });
      const rein = () => { const t = zt.value.replace(/(\p{L})-\s*\n\s*(\p{Ll})/gu, '$1$2').replace(/\s+/g, ' ').replace(/^["“„”]+|["“„”]+$/g, '').trim(); if (!t) return; const s = zs.value.replace(/^(s|p|pp)\.?\s*/i, '').trim(); zt.value = zs.value = ''; document.activeElement.blur(); A.tu('Zitat notiert', () => setz(q.id, (x) => { x.zitate = (x.zitate || []).concat([{ id: A.neu(), t: t, s: s }]); })); const n = U && U.kiste.querySelector('[data-fk="qzt"]'); if (n) n.focus({ preventScroll: true }); };
      return h('section', h('h3', 'Wörtliche Zitate'), (q.zitate || []).map((z) => h('div.lzit', h('p', '“' + z.t + '” ', A.zitatStelle(z) ? h('button.lnk', { type: 'button', title: 'Im PDF zeigen', onclick: A.zitatStelle(z, { fest: c.fest }) }, z.s ? 'S. ' + z.s : 'Im PDF') : h('span.s', z.s ? 'S. ' + z.s : 'Seite fehlt')), c.fest ? '' : h('button.mini', { type: 'button', onclick: () => T.textZuletzt(zitatText(q, z)) }, 'In den Text'), c.fest ? '' : h('button.ik', { type: 'button', 'aria-label': 'Mehr zu diesem Zitat', 'aria-haspopup': 'menu', onclick: (e) => A.menue(e.currentTarget, [{ icon: 'pencil', t: 'Ändern', tu: () => A.frage({ titel: 'Zitat ändern', werte: z, pflicht: 't', felder: [{ k: 't', l: 'Stelle', t: 'lang', z: 5, breit: true }, { k: 's', l: 'Seite' }], ok: (n) => A.tu('Zitat geändert', () => setz(q.id, (x) => { Object.assign(x.zitate.find((y) => y.id === z.id), { t: n.t.trim(), s: n.s.trim() }); })) }) }, { icon: 'trash-2', t: 'Entfernen', rot: true, tu: () => A.tu('Zitat entfernt', () => setz(q.id, (x) => { x.zitate = x.zitate.filter((y) => y.id !== z.id); })) }]) }, ic('ellipsis')))), c.fest ? '' : h('div.lzneu', zt, zs, h('button.mini', { type: 'button', onclick: rein }, 'Notieren')));
    }],
    ['abstract', (q) => q.fields.abstract, (q) => (q.fields.abstract ? h('details.labs', h('summary', 'Abstract'), h('p', q.fields.abstract)) : '')],
    ['angaben', (q) => [q.title, A.QFELDER.map((f) => q.fields[f.key]), zeigAngaben === q.id, !!window.TC, D().stil], (q, c) => {
      const da = window.TC && TC.cite, fehlt = da && !q.offen ? TC.cite.missingFields(q) : [], v = da ? TC.cite.preview(q) : null, art = q.fields.quellentyp || '', auf = zeigAngaben === q.id || fehlt.length > 0;
      const feld = (f) => { const l = (f.labelFor && f.labelFor[art]) || f.label, w = q.fields[f.key], setze = (x) => { if (f.key === 'quellentyp') A.tu('Art geändert', () => setzF(q.id, f.key, x)); else A.leise('qf' + f.key + q.id, () => setzF(q.id, f.key, f.kind === 'number' ? +x || '' : x)); }; return A.feld({ k: 'qf' + f.key, l: l, t: { select: 'wahl', number: 'zahl', date: 'datum', url: 'link' }[f.kind] || 'text', w: f.options ? [['', 'offen']].concat(f.options.map((x) => [x, x])) : null, p: f.placeholder, i: f.hint, breit: f.full }, w == null ? '' : w, setze); };
      return h('section.lang', v && v.entry.length ? h('div.lvor', h('h3', 'So steht es in der Arbeit'), zeigeRuns('p', v.entry), h('p.s', 'Im Text: ', zeigeRuns('span', v.inText))) : '', fehlt.length ? h('p.lfehlt', ic('triangle-alert'), 'Fürs Verzeichnis fehlt noch: ' + fehlt.join(', ')) : '',
        c.fest ? '' : h('details', { open: auf, ontoggle: (e) => { if (e.target.open) zeigAngaben = q.id; else if (zeigAngaben === q.id) zeigAngaben = ''; } }, h('summary', 'Angaben ändern'), h('div.form', A.feld({ k: 'qtitel', l: 'Titel', t: 'text', breit: true }, q.title, (x) => A.leise('qt' + q.id, () => setz(q.id, (y) => { y.title = x; }))), A.QFELDER.filter((f) => !f.showFor || f.showFor.includes(art)).map(feld))));
    }]];
  const zitatText = (q, z) => [{ type: 'text', text: '“' + z.t + '” ' }, { type: 'citation', attrs: { items: [Object.assign({ id: q.id }, z.s ? { locator: z.s } : {})], mode: '' } }];
  T.zitatText = zitatText;
  const neuHolen = async (q) => { A.sag('Sieht im Verzeichnis nach …'); try { const r = await A.holeQuelle(q.fields.doi || q.fields.link); if (r.offen || r.karg) throw new Error('Dazu ist gerade nichts zu finden.'); A.tu('Angaben neu geholt', () => setz(q.id, (x, f) => { x.title = r.title; Object.assign(f, r.fields); delete x.offen; }), { sag: 'Angaben sind auf dem neuesten Stand' }); ergaenze(q.id); } catch (e) { A.sag(e.message); } };

  /* ---------- Der Bereich ---------- */

  let U = null, ziel = '', filter = A.hier.lies('literatur', { f: 'alle', o: 'neu' }), wort = '', netz = null, arbeitet = '';
  const FILTER = () => { const l = A.quellen(), z = T.zitiert(), S = D().strang.filter((s) => l.some((q) => q.fields.strang === s)); return [['alle', 'Alle', l.length, () => true], ['zu_lesen', 'Zu lesen', l.filter((q) => q.status !== 'gelesen').length, (q) => q.status !== 'gelesen'], ['gelesen', 'Gelesen', l.filter((q) => q.status === 'gelesen').length, (q) => q.status === 'gelesen'], ['zitiert', 'Zitiert', l.filter((q) => z.includes(q.id)).length, (q) => z.includes(q.id)]].concat(S.map((s) => ['s:' + s, s, l.filter((q) => q.fields.strang === s).length, (q) => q.fields.strang === s])).filter((x, i) => !i || x[2]); };
  const ORDNUNG = { neu: ['Zuletzt dazu', neuste], autor: ['Nach Autor', (a, b) => A.quelleKurz(a).localeCompare(A.quelleKurz(b), 'de')], jahr: ['Nach Jahr', (a, b) => (b.fields.jahr || 0) - (a.fields.jahr || 0)] };
  A.quelleAuf = (id) => { const s = T.seite(); if (!A.quelle(id)) { A.sag('Diese Quelle gibt es nicht mehr.'); return; } if (s && A.bereicheVon(s).includes('literatur')) A.geh(s.id, 'literatur', id); else A.sag('Schalte auf der Seite der Thesis den Bereich „Literatur“ ein.'); };

  // Ein Feld für alles: Link, DOI, ISBN, Titel. Dateien kommen über den Knopf oder per Ziehen
  A.nimmAuf = async (was, dazu) => {
    if (was instanceof Blob) { const x = await A.quelleAusPdf(was, dazu), k = A.quelleKurz(A.quelle(x.id)); A.sag((x.neu ? 'Gespeichert' + (x.ohne ? '' : ' mit PDF') : 'Diese Quelle hast du schon') + ': ' + k + (x.ohne ? '. ' + A.PDFWORT[x.ohne] : '')); return x.id; }
    const vor = new Set(A.quellen().map((q) => q.id)), r = await A.holeQuelle(was), id = A.nimmQuelle(r, dazu), neu = !vor.has(id);
    A.sag(!neu ? 'Diese Quelle hast du schon: ' + A.quelleKurz(A.quelle(id)) : r.offen ? 'Gemerkt. Die Angaben kommen, sobald du wieder Internet hast.' : 'Gespeichert: ' + A.quelleKurz(A.quelle(id))); return id;
  };
  const dateien = async (l) => {
    let id = '', neu = 0, da = 0, ohne = ''; arbeitet = l.length === 1 ? l[0].name : l.length + ' Dateien'; malListe();
    for (const f of l) { try {
      if (/\.(bib|ris|json|txt|enw)$/i.test(f.name)) { await A.ladeThesis(); const p = TC.cite.parseImport(await f.text()); if (!p.items.length) throw new Error('In „' + f.name + '“ stehen keine Quellen, die ich lesen kann.'); A.tu('Quellen übernommen', () => p.items.forEach((o) => { const r = TC.cite.fromCSL(o); if (o.abstract) r.fields.abstract = abstrakt(o.abstract); if (gleich(r)) { da += 1; return; } const n = A.neu(), am = new Date().toISOString(); A.z.x['quelle_' + n] = { id: n, type: 'quelle', title: r.title, status: 'zu_lesen', fields: r.fields, zitate: [], createdAt: am, updatedAt: am }; neu += 1; id = n; })); }
      else { const x = await A.quelleAusPdf(f, filter.f.startsWith('s:') ? { strang: filter.f.slice(2) } : null); id = x.id; if (x.neu) neu += 1; else da += 1; ohne = x.ohne || ohne; }
    } catch (e) { A.sag(e.message); } }
    arbeitet = ''; malListe(); if (neu + da) A.sag((id && neu + da === 1 ? (da ? 'Diese Quelle hast du schon: ' : A.istPdf(A.quelle(id).datei) ? 'Gespeichert mit PDF: ' : 'Gespeichert: ') + A.quelleKurz(A.quelle(id)) : A.dataliste([neu ? (neu === 1 ? 'Eine Quelle gespeichert' : neu + ' Quellen gespeichert') : '', da ? (da === 1 ? 'eine gab es schon' : da + ' gab es schon') : ''])) + (ohne ? '. ' + A.PDFWORT[ohne] : '')); if (id && neu + da === 1) A.quelleAuf(id);
  };
  // Aus dem Teilen-Menü oder aus „Notizen“. Was die App schon hat, trägt eine Nummer (id) und wird nicht noch einmal abgelegt.
  A.quellenAus = async (l) => {
    A.sag('Holt die Angaben …'); const neu = l.filter((f) => !f.id); if (neu.length) { await dateien(neu); return; }
    const d = l[0], b = await A.pdfHol(d.id); if (!b) { A.sag('Der Inhalt ist noch nicht auf diesem Gerät.'); return; } try { const x = await A.quelleAusPdf(new File([b], d.n, { type: 'application/pdf' }), null, d.id); A.sag((x.neu ? 'Gespeichert: ' : 'Diese Quelle hast du schon: ') + A.quelleKurz(A.quelle(x.id))); A.quelleAuf(x.id); } catch (e) { A.sag(e.message); }
  };
  const reinDamit = async (t) => { if (arbeitet) return; arbeitet = t; malListe(); try { const id = await A.nimmAuf(t, filter.f.startsWith('s:') ? { strang: filter.f.slice(2) } : null); arbeitet = ''; wort = ''; if (U) { U.feld.value = ''; A.geh(U.s.id, 'literatur', id); } } catch (e) { arbeitet = ''; A.sag(e.message); } malListe(); };
  const istAdr = (t) => A.istDoi(t) || /^https?:\/\/\S+$/i.test(t) || !!isbnVon(t);

  const malListe = () => {
    if (!U) return; const l = U.kiste.querySelector('.kliste'), F = FILTER(), f = F.find((x) => x[0] === filter.f) || F[0], q = istAdr(wort) ? '' : wort, gefunden = A.quellenSuche(q).filter(f[3]), Q = q ? gefunden : gefunden.sort((ORDNUNG[filter.o] || ORDNUNG.neu)[1]), r = l.scrollTop, da = window.TC && TC.cite;
    U.kiste.querySelector('.lfilter').replaceChildren(...(A.quellen().length > 3 ? F.map((x) => h('button.chip', { type: 'button', 'aria-pressed': String(f === x), onclick: () => { filter.f = x[0]; A.hier.merk('literatur', filter); malListe(); } }, x[1], h('span.x', String(x[2])))) : []));
    l.replaceChildren(...[arbeitet ? h('p.s.lholt', ic('loader'), 'Holt die Angaben …') : istAdr(wort) ? h('button.lnetz', { type: 'button', onclick: () => reinDamit(wort) }, ic('download'), h('span', h('b', 'Quelle holen'), h('small', wort))) : '',
      Q.map((x) => h('div.kreihe' + (ziel === x.id ? '.an' : ''), h('button.kname', { type: 'button', 'data-fk': 'q' + x.id, 'aria-current': ziel === x.id ? 'true' : null, onclick: () => A.geh(U.s.id, 'literatur', x.id) }, h('i.lpunkt' + (x.status === 'gelesen' ? '.voll' : ''), { title: x.status === 'gelesen' ? 'Gelesen' : 'Zu lesen' }), h('span', h('b', A.quelleKurz(x)), h('small', x.title))), x.datei ? h('span.lhat', { title: 'PDF liegt dabei' }, ic('paperclip')) : '', da && !x.offen && TC.cite.missingFields(x).length ? h('span.lwarn', { title: 'Es fehlt: ' + TC.cite.missingFields(x).join(', ') }, ic('triangle-alert')) : '')),
      q ? imPdf(q) : '', q ? (netz && netz.q === q && netz.l ? [h('h4', 'Aus dem Netz'), netz.l.map((n) => h('button.lnetz', { type: 'button', onclick: () => { const id = A.nimmQuelle(n); netz = null; wort = ''; U.feld.value = ''; A.geh(U.s.id, 'literatur', id); } }, ic('plus'), h('span', h('b', n.kurz), h('small', n.title), h('small.x', n.fields.erschienenIn || n.fields.verlag || '')))), netz.l.length ? '' : h('p.s.lholt', 'Dazu gibt es dort nichts.')] : h('button.lnetz', { type: 'button', disabled: !!(netz && netz.q === q && netz.laedt), onclick: () => sucheN(q) }, ic('globe'), h('span', h('b', netz && netz.q === q && netz.laedt ? 'Sucht …' : 'Im Netz suchen'), h('small', netz && netz.q === q && netz.fehler ? netz.fehler : 'nach „' + q + '“')))) : '',
      !Q.length && !q && !arbeitet && !istAdr(wort) ? h('p.s.lholt', A.quellen().length ? 'Hier ist nichts.' : 'Noch keine Quelle. Füg oben einen Link ein oder zieh ein PDF hierher.') : ''].flat(3).filter(Boolean)); l.scrollTop = r;
  };
  // Was in den PDFs selbst steht: ein Tipp, und du bist auf der Seite
  const imPdf = (s) => { if (s.length < 3) return ''; const S = A.suchwort(s), l = A.pdfSuche(S).map((f) => ({ f: f, q: A.quelleZu(f.d.id) })).filter((x) => x.q && x.f.l.length).slice(0, 8); return l.length ? [h('h4', 'In den PDFs'), l.map((x) => h('button.lnetz', { type: 'button', onclick: () => A.quelleLesen(x.q.id, { seite: x.f.l[0], wort: s }) }, ic('file-text'), h('span', h('b', A.quelleKurz(x.q)), h('small', A.pdfFund(x.f, S)))))] : ''; };
  const sucheN = async (q) => { netz = { q: q, laedt: 1 }; malListe(); try { netz = { q: q, l: await A.sucheImNetz(q) }; } catch (e) { netz = { q: q, fehler: e.message }; } malListe(); };

  const malSeite = (immer) => {
    if (!U) return; const wo = U.kiste.querySelector('.kseite'), q = A.quelle(ziel); U.kiste.classList.toggle('offen', !!q);
    if (!q) { U.zeigt = ''; U.stand = {}; const n = A.quellen().length; wo.replaceChildren(h('div.leerseite', A.perle(U.s.farbe), h('h2', n ? 'Wähl eine Quelle' : 'Wirf alles hier hinein'), h('p', n ? 'Oder füg links einen Link, eine DOI oder einen Titel ein. Autor, Jahr und Zeitschrift kommen von selbst.' : 'Ein Link, eine DOI oder ein PDF genügt. Autor, Jahr und Zeitschrift kommen von selbst, zitiert wird mit einem Klick.'))); return; }
    if (U.zeigt !== q.id || immer) { U.zeigt = q.id; U.stand = {}; wo.replaceChildren(h('article.lquelle', TEILE.map((t) => h('div', { 'data-teil': t[0] })))); wo.scrollTop = 0; }
    TEILE.forEach((t) => { const el = wo.querySelector('[data-teil="' + t[0] + '"]'), k = A.json([t[1](q)]); if (U.stand[t[0]] === k || (U.stand[t[0]] !== undefined && el.contains(document.activeElement) && document.activeElement.matches('input, textarea'))) return; U.stand[t[0]] = k; const f = el.contains(document.activeElement) ? document.activeElement.dataset.fk : ''; el.replaceChildren(t[2](q, { s: U.s.id, fest: U.c.fest }, () => malSeite()) || ''); if (f) { const z = el.querySelector('[data-fk="' + f + '"]'); if (z) z.focus({ preventScroll: true }); } });
  };
  // Die Vorschau zieht nach, sobald ein Feld verlassen ist
  document.addEventListener('focusout', (e) => { if (U && e.target.closest && e.target.closest('.lquelle')) setTimeout(() => { if (U && !U.kiste.querySelector('.lquelle :is(input, textarea):focus')) { malSeite(); malListe(); } }, 60); });

  const baue = (s, c) => {
    const datei = h('input', { type: 'file', multiple: true, accept: '.pdf,.bib,.ris,.json,.enw,.txt', hidden: true, onchange: () => { const l = [...datei.files]; datei.value = ''; if (l.length) dateien(l); } });
    const feld = h('input', { type: 'text', placeholder: 'Link, DOI oder Titel', 'aria-label': 'Quelle hinzufügen oder suchen', 'data-fk': 'lneu', autocomplete: 'off', value: wort, disabled: false, oninput: () => { wort = feld.value.trim(); malListe(); }, onpaste: (e) => { const t = e.clipboardData.getData('text/plain').trim(); if (!c.fest && istAdr(t) && !feld.value.trim()) { e.preventDefault(); feld.value = t; wort = t; reinDamit(t); } }, onkeydown: (e) => { if (e.key === 'Enter' && wort) { e.preventDefault(); if (istAdr(wort)) reinDamit(wort); else { const l = U.kiste.querySelector('.kliste button'); if (l) l.click(); } } else if (e.key === 'Escape' && feld.value) { e.stopPropagation(); feld.value = ''; wort = ''; malListe(); } } });
    const kiste = h('div.buch.lit', h('div.klinks', h('div.kkopf', h('label.such', ic('plus'), feld), c.fest ? '' : h('button.pill.ic', { type: 'button', title: 'PDF, BibTeX oder RIS öffnen', 'aria-label': 'PDF, BibTeX oder RIS öffnen', onclick: () => datei.click() }, ic('file-up')), h('button.pill.ic', { type: 'button', 'aria-label': 'Mehr', 'aria-haspopup': 'menu', onclick: (e) => A.menue(e.currentTarget, Object.keys(ORDNUNG).map((k) => ({ icon: filter.o === k ? 'check' : 'arrow-up-down', t: ORDNUNG[k][0], tu: () => { filter.o = k; A.hier.merk('literatur', filter); malListe(); } })).concat(['-', { icon: 'download', t: 'Alle Quellen für Zotero sichern', tu: () => A.ladeThesis().then(() => A.ladeRunter('Quellen.json', TC.cite.exportCslJson(), 'application/json')) }, { icon: 'info', t: 'Woher kommen die Angaben?', tu: () => A.blatt({ titel: 'Woher die Angaben kommen', klasse: 'klein', inhalt: [h('p', 'Alex OS fragt offene Verzeichnisse: Crossref und DataCite für Artikel und Bücher, OpenAlex für Abstracts und freie Fassungen, Semantic Scholar für die kurze KI-Zusammenfassung, Wikipedia für Webseiten und Open Library für ISBN.'), h('p.s', 'Dorthin geht nur die DOI, der Link oder der Titel. Deine Notizen bleiben hier.')] }) }])) }, ic('ellipsis')), datei), h('div.chips.lfilter'), h('div.kliste')), h('div.kseite'));
    // Links losgelassen wird es eine neue Quelle. Auf der Seite einer Quelle kommt ein PDF zu ihr.
    if (!c.fest) {
      const an = (e) => { const x = kiste.classList.contains('offen') && !!e && [...e.dataTransfer.types].includes('Files') && !!e.target.closest('.kseite'); kiste.classList.toggle('ziehtq', x); return x; }, aus = () => kiste.classList.remove('zieht', 'ziehtq');
      kiste.addEventListener('dragover', (e) => { if ([...e.dataTransfer.types].some((t) => t === 'Files' || t === 'text/uri-list')) { e.preventDefault(); kiste.classList.add('zieht'); an(e); } }); kiste.addEventListener('dragleave', (e) => { if (!kiste.contains(e.relatedTarget)) aus(); });
      kiste.addEventListener('drop', (e) => { const dazu = an(e); aus(); const l = [...e.dataTransfer.files], u = e.dataTransfer.getData('text/uri-list').split('\n')[0].trim(); if (!l.length && !u) return; e.preventDefault(); if (dazu && l.length === 1 && A.istPdfDatei(l[0]) && A.quelle(ziel)) A.quelleDatei(ziel, l[0]); else if (l.length) dateien(l); else reinDamit(u); });
    }
    U = { s: s, c: c, kiste: kiste, feld: feld, stand: {}, zeigt: '' }; malListe(); malSeite(); A.ladeThesis().then(() => { if (U && U.kiste === kiste) { malListe(); malSeite(); } }, () => {}); pruefGeraet().then(() => { if (U && U.kiste === kiste) malSeite(); }); nachholen(); return kiste;
  };
  // Einfügen geht auch, ohne vorher ins Feld zu klicken
  document.addEventListener('paste', (e) => { if (!U || !U.kiste.isConnected || U.c.fest || e.target.closest('input, textarea, [contenteditable], dialog')) return; const l = [...e.clipboardData.files], t = e.clipboardData.getData('text/plain').trim(); if (l.length) { e.preventDefault(); dateien(l); } else if (istAdr(t)) { e.preventDefault(); reinDamit(t); } });
  A.bereich('literatur', {
    name: 'Literatur', icon: 'library', info: 'Quellen sammeln, zusammenfassen und zitieren', bleibt: true, einzeln: true, zeichne: baue,
    frisch: (s, wo) => { if (!U || !wo.contains(U.kiste)) return; U.s = s; malListe(); malSeite(); },
    hin: (s, teil) => { ziel = teil; }, teil: () => ziel,
    zurueck: (s) => { if (!ziel || (U && U.kiste.offsetWidth > 860)) return false; A.geh(s.id, 'literatur', ''); return true; }
  });

  /* ---------- Neben dem Text: dieselben Quellen, schmal ---------- */

  let sucht = '', auf = '';
  A.quellenLeiste = (S, einfuegen) => {
    const l = h('div.qliste'), feld = h('input', { type: 'text', placeholder: 'Suchen', 'aria-label': 'Quellen suchen', value: sucht, 'data-fk': 'qsuch', autocomplete: 'off', oninput: () => { sucht = feld.value.trim(); mal(); } });
    const mal = () => { const L = A.quellenSuche(sucht), z = T.zitiert(); l.replaceChildren(...(L.length ? L.slice(0, 80).map((q) => { const f = q.fields, an = auf === q.id; return h('div.qz' + (an ? '.an' : ''), h('div.reihe', h('button.qzt', { type: 'button', 'aria-expanded': String(an), 'data-fk': 'qz' + q.id, onclick: () => { auf = an ? '' : q.id; mal(); } }, h('b', A.quelleKurz(q), z.includes(q.id) ? h('i', { title: 'Schon zitiert' }) : ''), h('small', q.title)), h('button.ik', { type: 'button', title: 'An der Schreibmarke zitieren', 'aria-label': A.quelleKurz(q) + ' zitieren', onmousedown: (e) => e.preventDefault(), onclick: () => einfuegen([{ id: q.id }]) }, ic('text-quote'))),
      an ? h('div.qzi', A.istPdf(q.datei) ? h('button.qzl', { type: 'button', onclick: () => A.quelleLesen(q.id, { text: true, vonQuelle: false }) }, ic('file-text'), 'PDF lesen') : '', f.notiz ? h('p', f.notiz) : '', f.ki ? h('p.s', ic('bot'), f.ki) : '', !f.notiz && !f.ki ? h('p.s', f.abstract ? f.abstract.slice(0, 260) + (f.abstract.length > 260 ? ' …' : '') : 'Noch keine Zusammenfassung.') : '', (q.zitate || []).map((x) => h('button.qzz', { type: 'button', title: 'Als wörtliches Zitat einfügen', onmousedown: (e) => e.preventDefault(), onclick: () => T.textHier(zitatText(q, x)) }, '“' + x.t + '”', x.s ? h('small', ' S. ' + x.s) : '')), h('button.lnk', { type: 'button', onclick: () => A.quelleAuf(q.id) }, 'In der Literatur öffnen')) : ''); }) : [h('p.s', A.quellen().length ? 'Nichts gefunden.' : 'Noch keine Quellen. Füg im Text einen Link ein, dann entsteht hier die erste.')])); };
    S.quellenNeu = mal; mal(); return [h('label.such', ic('search'), feld), l];
  };

  /* ---------- Widget für die Übersicht ---------- */

  A.def('lesenaechstes', {
    name: 'Als Nächstes lesen', g: 'thesis', icon: 'library', info: 'Offene Quellen und ein Feld, das Links und DOIs annimmt', b: 6, h: 4, mb: 3, mh: 3, o: {}, felder: [],
    zeichne: (w, c) => {
      const l = A.quellen().filter((q) => q.status !== 'gelesen').sort(neuste), n = A.quellen().length;
      return { r: n ? l.length + ' von ' + n + ' offen' : '', el: h('div.tlesen', h('div.rolle', l.length ? l.slice(0, 40).map((q) => h('div.kreihe', h('input', { type: 'checkbox', 'aria-label': 'Gelesen: ' + A.quelleKurz(q), 'data-fk': 'gl' + q.id, onchange: () => A.tu('Gelesen', () => setz(q.id, (x) => { x.status = 'gelesen'; }), { sag: A.quelleKurz(q) + ' ist gelesen' }) }), h('button.kname', { type: 'button', onclick: () => A.quelleAuf(q.id) }, h('span', h('b', A.quelleKurz(q)), h('small', q.title))))) : h('p.s', n ? 'Alles gelesen.' : 'Leg hier Links zu Papern ab. Autor, Jahr und Titel kommen von selbst.')),
        c.fest ? '' : A.neuZeile('Link, DOI oder Titel', async (t) => { if (istAdr(t)) { try { await A.nimmAuf(t); } catch (e) { A.sag(e.message); } } else { const s = T.seite(); wort = t; if (s) { A.geh(s.id, 'literatur', ''); if (U) { U.feld.value = t; malListe(); } sucheN(t); } } }, 'lies' + w.id)) };
    }
  });
})();
