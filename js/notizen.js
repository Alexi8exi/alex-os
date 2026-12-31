/* Alex OS: Notizen in Blöcken, wie in Notion.
   Eine Notiz ist eine Liste von Blöcken {i: Nummer, a: Art, t: Text, e: Einzug, ok: Haken, zu: eingeklappt, u: Bild, z: Zeilen einer Tabelle, k: mit Kopfzeile}.
   t ist Text oder eine Liste von Stücken [Text, Merkmale, Adresse]. HTML wird nie gespeichert, nur gelesen.
   Eine offene Frage (fr) ist beantwortet, sobald eingerückt etwas darunter steht oder ihr Zeichen angetippt ist (ok). */
'use strict';

// Art, Name, Symbol, Kürzel, Suchwörter
A.NARTEN = [
  ['p', 'Text', 'text', '', 'absatz normal schreiben'], ['h1', 'Überschrift 1', 'heading-1', '#', 'titel gross groß'], ['h2', 'Überschrift 2', 'heading-2', '##', 'titel'], ['h3', 'Überschrift 3', 'heading-3', '###', 'titel klein'],
  ['ck', 'Checkbox', 'square-check', '[]', 'todo haken aufgabe abhaken'], ['li', 'Aufzählung', 'list', '-', 'punkte liste bullet'], ['nr', 'Nummerierung', 'list-ordered', '1.', 'zahlen liste schritte'], ['au', 'Aufklappliste', 'list-collapse', '>', 'toggle einklappen zuklappen'],
  ['fr', 'Offene Frage', 'circle-question-mark', '?', 'klären unklar question antwort'], ['be', 'Beschluss', 'scale', '=', 'entscheidung entschieden beschlossen vereinbart decision'],
  ['zi', 'Zitat', 'quote', '"', 'quote'], ['hi', 'Hinweis', 'lightbulb', '!', 'callout kasten wichtig merken'], ['co', 'Code', 'code', '```', 'programm'], ['ta', 'Tabelle', 'table', '|', 'spalten zeilen matrix'], ['tr', 'Trennlinie', 'minus', '---', 'linie strich'], ['bi', 'Bild oder PDF', 'paperclip', '', 'foto screenshot datei anhang dokument anhängen']
];

(() => {
  const TAG = { b: 'b', i: 'em', u: 'u', s: 's', c: 'code', m: 'mark' };
  const VON = { B: 'b', STRONG: 'b', I: 'i', EM: 'i', U: 'u', S: 's', STRIKE: 's', DEL: 's', CODE: 'c', KBD: 'c', MARK: 'm' };
  const LISTE = ['ck', 'li', 'nr', 'au'], OHNET = ['tr', 'bi', 'ta'], MAXE = 5, NULL = '\u200b'; // OHNET: Blöcke, die kein Text sind

  /* ---------- Text mit Merkmalen: b fett, i kursiv, u unterstrichen, s durchgestrichen, c Code, m markiert ---------- */

  const TERMIN = (u) => /^termin:/.test(u || ''), stuecke = (t) => (Array.isArray(t) ? t : t ? [[String(t), '']] : []);
  const klar = (t) => stuecke(t).map((x) => x[0]).join('');
  const pack = (r) => {
    const aus = [];
    r.forEach((x) => { if (!x[0]) return; const m = [...new Set(x[1] || '')].sort().join(''), u = x[2] || '', v = aus[aus.length - 1]; if (v && v[1] === m && v[2] === u) v[0] += x[0]; else aus.push([x[0], m, u]); });
    if (!aus.length) return '';
    return aus.length === 1 && !aus[0][1] && !aus[0][2] ? aus[0][0] : aus.map((x) => (x[2] ? x : x.slice(0, 2)));
  };
  const schneide = (t, a, z) => { let n = 0; const aus = []; stuecke(t).forEach((x) => { const v = Math.max(0, a - n), b = Math.min(x[0].length, z - n); if (b > v) aus.push([x[0].slice(v, b), x[1], x[2]]); n += x[0].length; }); return aus; };
  const umbau = (t, a, z, f) => pack(schneide(t, 0, a).concat(schneide(t, a, z).map(f), schneide(t, z, Infinity)));
  const tausche = (t, a, z, neu) => pack(schneide(t, 0, a).concat(stuecke(neu), schneide(t, z, Infinity)));
  const ueberall = (t, a, z, m) => { const l = schneide(t, a, z); return l.length > 0 && l.every((x) => (x[1] || '').includes(m)); };
  A.nStuecke = stuecke; A.nKlar = klar;

  /* ---------- Hin und her: Markdown, wie es auch Notion kopiert, und HTML aus anderen Seiten ---------- */

  const INLINE = /\*\*(.+?)\*\*|(?<![\w*])\*(?![\s*])([^*]+?)(?<!\s)\*(?![\w*])|`([^`]+)`|~~(.+?)~~|\[([^\]]+)\]\((https?:\/\/[^\s)]+|(?:wiki|person):[\w-]+|#[\w-]+(?:\/[\w-]+){0,2})\)|(https?:\/\/[^\s<>"]*[^\s<>".,;:!?)\]])/g;
  const ausInline = (s) => {
    const aus = []; let n = 0;
    for (const m of s.matchAll(INLINE)) {
      if (m.index > n) aus.push([s.slice(n, m.index), '']);
      const innen = (x, k) => ausInline(x).forEach((y) => aus.push([y[0], y[1] + k, y[2]]));
      if (m[1]) innen(m[1], 'b'); else if (m[2]) innen(m[2], 'i'); else if (m[3]) aus.push([m[3], 'c']); else if (m[4]) innen(m[4], 's'); else if (m[5]) aus.push([m[5], '', m[6]]); else aus.push([m[7].replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''), '', m[7]]);
      n = m.index + m[0].length;
    }
    if (n < s.length) aus.push([s.slice(n), '']);
    return aus;
  };
  // „Frage: Wer zahlt den Raum?“ und „**Beschluss:** Raum 4“
  const marke = (w) => new RegExp('^(?:[-*+•]\\s+)?(?:\\*\\*(?:' + w + ')\\s*:\\*\\*|\\*\\*(?:' + w + ')\\*\\*\\s*:|(?:' + w + ')\\s*:)\\s+(\\S.*)$', 'i'), FRAGE = marke('(?:offene )?frage|(?:open )?question'), BESCHLUSS = marke('beschluss|beschlossen|entscheidung|entschieden|decision|decided');
  const neuB = (a, t, mehr) => Object.assign({ i: A.neu(), a: a || 'p', t: t || '' }, mehr || {});
  const zellen = (r) => r.replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((x) => pack(ausInline(x.trim().replace(/\\\|/g, '|').replace(/<br\s*\/?>/g, '\n'))));
  const rechteck = (z) => { const n = Math.min(12, Math.max(1, ...z.map((r) => r.length))); return z.slice(0, 200).map((r) => Array.from({ length: n }, (_, i) => r[i] || '')); };
  A.nAusText = (text) => {
    const aus = [], tiefe = [0]; let code = null, zitat = null, tab = null;
    String(text || '').replace(/\r\n?/g, '\n').split('\n').forEach((z) => {
      if (/^\s*```/.test(z)) { if (code) { aus.push(neuB('co', code.join('\n'))); code = null; } else code = []; return; }
      if (code) { code.push(z); return; }
      const m = /^([\t ]*)(.*)$/.exec(z), breit = m[1].replace(/\t/g, '    ').length; let r = m[2].trim(), k;
      // Eine Tabelle: Zeilen in senkrechten Strichen, die zweite trennt den Kopf ab
      if (/^\|.*\|$/.test(r) && r.length > 2) { zitat = null; if (!tab) { tab = neuB('ta', '', { z: [] }); aus.push(tab); } if (/^\|(\s*:?-+:?\s*\|)+$/.test(r)) { if (tab.z.length === 1) tab.k = 1; } else tab.z.push(zellen(r)); return; }
      if (tab) { tab.z = rechteck(tab.z); tab = null; }
      if (!/^>/.test(r)) zitat = null;
      if (!r) return;
      while (tiefe.length > 1 && tiefe[tiefe.length - 1] > breit) tiefe.pop();
      if (breit > tiefe[tiefe.length - 1] + 1 && aus.length) tiefe.push(breit);
      const e = Math.min(MAXE, tiefe.length - 1), rein = (a, t, mehr) => aus.push(neuB(a, pack(ausInline(t)), Object.assign(e ? { e: e } : {}, mehr || {})));
      if (/^(-{3,}|\*{3,}|_{3,})$/.test(r)) aus.push(neuB('tr'));
      else if ((k = /^(#{1,6})\s+(.*)$/.exec(r))) rein('h' + Math.min(3, k[1].length), k[2]);
      else if ((k = /^(?:[-*+•]\s+)?\[( |x|X)?\]\s+(.*)$/.exec(r))) rein('ck', k[2], /x/i.test(k[1] || '') ? { ok: 1 } : {});
      else if ((k = FRAGE.exec(r))) rein('fr', k[1]);
      else if ((k = BESCHLUSS.exec(r))) rein('be', k[1]);
      else if ((k = /^[-*+•]\s+(.*)$/.exec(r))) rein('li', k[1]);
      else if ((k = /^\d{1,3}[.)]\s+(.*)$/.exec(r)) && (/^1[.)]/.test(r) || (aus.length && aus[aus.length - 1].a === 'nr'))) rein('nr', k[1]);
      else if ((k = /^>\s?(.*)$/.exec(r))) { if (zitat) zitat.t = pack(stuecke(zitat.t).concat([['\n', '']], ausInline(k[1]))); else { rein('zi', k[1]); zitat = aus[aus.length - 1]; } }
      else rein('p', r);
    });
    if (code) aus.push(neuB('co', code.join('\n'))); if (tab) tab.z = rechteck(tab.z);
    return aus.filter((b) => b.a !== 'ta' || b.z.length).slice(0, 800);
  };
  const alsInline = (t) => stuecke(t).map((x) => { let s = x[0]; const m = x[1] || ''; if (m.includes('c')) s = '`' + s + '`'; if (m.includes('b')) s = '**' + s + '**'; if (m.includes('i')) s = '*' + s + '*'; if (m.includes('s')) s = '~~' + s + '~~'; return /^https?:/.test(x[2] || '') ? '[' + s + '](' + x[2] + ')' : s; }).join(''), VORSATZ = { fr: 'Frage: ', be: 'Beschluss: ' };
  // Dieselben Stücke, mit dem Tag hinter jedem Termin und dem Wort vor Fragen und Beschlüssen: für alles, was die Notiz verlässt
  A.nAus = (b) => { const t = stuecke(b.t).map((x) => (TERMIN(x[2]) && A.nWann(x[2]) ? [x[0] + ' (' + A.nWann(x[2]) + ')', x[1], x[2]] : x)); return VORSATZ[b.a] ? [[VORSATZ[b.a], 'b']].concat(t) : t; };
  // Nummern der nummerierten Blöcke, je Einzug gezählt
  A.nNummern = (l) => { const z = [], aus = new Map(); l.forEach((b) => { const e = b.e || 0; z.length = Math.min(z.length, e + 1); if (b.a === 'nr') { z[e] = (z[e] || 0) + 1; aus.set(b, z[e]); } else z[e] = 0; }); return aus; };
  A.nAlsText = (x) => { const l = A.nb(x), nr = A.nNummern(l), min = Math.min(...l.map((b) => b.e || 0), MAXE); return l.map((b) => { const s = alsInline(A.nAus(b).slice(VORSATZ[b.a] ? 1 : 0)) + A.nBis(b), vor = '    '.repeat((b.e || 0) - min), f = { h1: '# ', h2: '## ', h3: '### ', li: '- ', au: '- ', zi: '> ', hi: '> ', ck: '- [' + (b.ok ? 'x' : ' ') + '] ' }[b.a] || VORSATZ[b.a] || (b.a === 'nr' ? nr.get(b) + '. ' : ''); return b.a === 'tr' ? '---' : b.a === 'ta' ? tabText(b) : b.a === 'zi' ? s.split('\n').map((x) => vor + '> ' + x).join('\n') : b.a === 'co' ? '```\n' + klar(b.t) + '\n```' : b.a === 'bi' ? (istPdf(b) ? '[PDF: ' + A.dateiName(b) + ']' : (HAND(b.u) ? '[Von Hand geschrieben' : '[Bild') + (s ? ': ' + s : '') + ']') : vor + f + s; }).join('\n'); };
  const tabText = (b) => { const l = b.z.map((r) => '| ' + r.map((t) => alsInline(t).replace(/\|/g, '\\|').replace(/\n/g, '<br>')).join(' | ') + ' |'), n = b.z[0].length; l.splice(1, 0, '|' + ' --- |'.repeat(n)); if (!b.k) l.unshift('|' + '  |'.repeat(n), l.splice(1, 1)[0]); return l.join('\n'); };
  // Alles, was eine Notiz sein kann, als Liste von Blöcken. Zeilen mit einem To-do zeigen, wie es dem gerade geht. roh: so, wie sie gespeichert sind.
  const nbRoh = (x) => (Array.isArray(x) ? x.filter((b) => b && b.a) : x ? A.nAusText(x) : []);
  A.nb = (x) => nbRoh(x).map((b) => (b.td ? A.nEcht(b) : b));
  A.nLeer = (x) => !A.nb(x).some((b) => b.a === 'bi' || b.a === 'ta' || klar(b.t).trim());
  A.nSuche = (x) => A.nb(x).map((b) => (b.z ? b.z.map((r) => r.map(klar).join(' ')).join(' ') : klar(b.t))).join(' ');
  // Hängt Zeilen unten an eine Notiz, jede als Stichpunkt. Checkboxen, Nummern und Überschriften bleiben, was sie sind.
  A.nDran = (x, text) => {
    const l = A.nb(x).slice(), neu = A.nAusText(String(text || '').split('\n').map((z) => (!z.trim() || /^\s*(?:[-*+•]\s|\[[ xX]?\]\s|\d{1,3}[.)]\s|#{1,6}\s|>|\||`{3})/.test(z) ? z : '- ' + z.trim())).join('\n'));
    while (l.length && /^(?:p|li)$/.test(l[l.length - 1].a) && !klar(l[l.length - 1].t).trim()) l.pop();
    return l.concat(neu);
  };
  // Kurzfassung für Listen: Stand der Checkboxen oder die erste Zeile
  // Echte To-dos stehen schon auf der Liste, deshalb zählen sie hier nur, wenn sonst nichts dasteht.
  A.nKurz = (x) => { const a = A.nb(x), eigen = a.filter((b) => !b.td), l = eigen.some((b) => klar(b.t).trim()) ? eigen : a, c = l.filter((b) => b.a === 'ck'); if (c.length) return c.filter((b) => b.ok).length + ' von ' + c.length; const s = l.filter((b) => !istPdf(b)).concat(l).map((b) => klar(b.t).trim()).find(Boolean) || (a.some((b) => b.a === 'bi') ? (a.some((b) => b.a === 'bi' && HAND(b.u)) ? 'Von Hand geschrieben' : 'Bild') : ''); return s.length > 90 ? s.slice(0, 88).trim() + ' …' : s; };

  const BLOCK = /^(ADDRESS|ARTICLE|ASIDE|BLOCKQUOTE|DETAILS|DIV|DL|FIGURE|FOOTER|FORM|H[1-6]|HEADER|HR|LI|MAIN|NAV|OL|P|PRE|SECTION|TABLE|UL)$/;
  const liesKnoten = (k, ohne) => {
    const r = [];
    const geh = (n, m, u) => {
      if (n.nodeType === 3) { r.push([n.data.replace(/\u00a0/g, ' ').replace(/\u200b/g, ''), m, u]); return; }
      if (n.nodeType !== 1 || n.hasAttribute('data-ende') || (ohne && ohne(n))) return;
      if (n.nodeName === 'BR') { r.push(['\n', m, u]); return; }
      const st = n.style || {}, dick = /^(bold|[6-9]00)$/.test(st.fontWeight), schief = st.fontStyle === 'italic';
      const a = n.nodeName === 'A' ? n.getAttribute('data-u') || n.getAttribute('href') || '' : '';
      n.childNodes.forEach((x) => geh(x, m + (VON[n.nodeName] && !(n.nodeName === 'B' && /^(normal|400)$/.test(st.fontWeight)) ? VON[n.nodeName] : '') + (dick ? 'b' : '') + (schief ? 'i' : ''), /^(https?:\/\/|#|person:|wiki:|pdf:|termin:)/.test(a) ? a : u));
    };
    k.childNodes.forEach((x) => geh(x, '', '')); return r;
  };
  const glatt = (r) => { const p = pack(r.map((x) => [x[0].replace(/[ \t\r\n]+/g, ' '), x[1], x[2]])), l = stuecke(p).map((x) => x.slice()); if (l.length) { l[0][0] = l[0][0].replace(/^\s+/, ''); l[l.length - 1][0] = l[l.length - 1][0].replace(/\s+$/, ''); } return pack(l); };
  const ausHtml = A.nAusHtml = (html) => {
    const d = new DOMParser().parseFromString(html, 'text/html'), aus = [], kiste = () => d.createElement('div'); // alles bleibt in diesem Dokument, im echten liefe schon ein <img onerror> los
    d.querySelectorAll('script,style,template,noscript,title,meta,link').forEach((x) => x.remove());
    const rein = (a, r, e, mehr) => { const t = a === 'co' ? r : glatt(r); if (klar(t).trim()) aus.push(neuB(a, t, Object.assign(e ? { e: Math.min(MAXE, e) } : {}, mehr || {}))); };
    const geh = (k, e) => {
      let zeile = []; const raus = () => { if (zeile.length) { const s = kiste(); zeile.forEach((x) => s.append(x.cloneNode(true))); rein('p', liesKnoten(s), e); zeile = []; } };
      k.childNodes.forEach((n) => {
        const N = n.nodeName;
        if (n.nodeType === 3 || (n.nodeType === 1 && !BLOCK.test(N) && !n.querySelector('p,div,ul,ol,h1,h2,h3,table,pre,blockquote'))) { zeile.push(n); return; }
        raus(); if (n.nodeType !== 1) return;
        if (/^H[1-6]$/.test(N)) rein('h' + Math.min(3, +N[1]), liesKnoten(n), e);
        else if (N === 'UL' || N === 'OL') [...n.children].forEach((li) => {
          if (li.nodeName !== 'LI') { geh(li, e); return; }
          const c = li.querySelector('input[type=checkbox],[role=checkbox]'), haken = (c && c.closest('li') === li) || /checked|task|to-do/i.test(li.className), hat = c ? c.checked || c.hasAttribute('checked') || c.getAttribute('aria-checked') === 'true' : /(^|\s)checked/i.test(li.className);
          rein(haken ? 'ck' : N === 'OL' ? 'nr' : 'li', liesKnoten(li, (x) => /^(UL|OL)$/.test(x.nodeName)), e, haken && hat ? { ok: 1 } : null);
          li.querySelectorAll(':scope ul, :scope ol').forEach((u) => { const p = u.parentElement.closest('li'); if (p === li) { const s = kiste(); s.append(u.cloneNode(true)); geh(s, e + 1); } });
        });
        else if (N === 'BLOCKQUOTE') rein('zi', liesKnoten(n), e);
        else if (N === 'PRE') rein('co', n.textContent.replace(/\n$/, ''), e);
        else if (N === 'HR') aus.push(neuB('tr'));
        else if (N === 'TABLE') { const z = [...n.querySelectorAll('tr')].map((r) => [...r.children].map((c) => glatt(liesKnoten(c)))).filter((r) => r.some((t) => klar(t))); if (z.length && z.some((r) => r.length > 1)) aus.push(neuB('ta', '', Object.assign({ z: rechteck(z) }, n.querySelector('tr th + th') ? { k: 1 } : {}))); else z.forEach((r) => rein('p', stuecke(r[0]), e)); }
        else if (N === 'DETAILS') { const s = n.querySelector('summary'); if (s) { rein('au', liesKnoten(s), e); s.remove(); } geh(n, e + 1); }
        else geh(n, e);
      });
      raus();
    };
    geh(d.body, 0);
    return aus.slice(0, 800);
  };
  const alsHtml = (l) => { const k = h('div'); l.forEach((b) => { if (b.a === 'ta') { k.append(h('table', b.z.map((r, y) => h('tr', r.map((t) => h(b.k && !y ? 'th' : 'td', knoten(t))))))); return; } const el = document.createElement({ h1: 'h1', h2: 'h2', h3: 'h3', zi: 'blockquote', co: 'pre', tr: 'hr' }[b.a] || 'p'); if (b.a !== 'tr') el.append(...knoten(A.nAus(b))); if (LISTE.includes(b.a)) { const u = document.createElement(b.a === 'nr' ? 'ol' : 'ul'), li = document.createElement('li'); li.append(...(b.a === 'ck' ? [b.ok ? '☑ ' : '☐ '] : []), ...el.childNodes); u.append(li); k.append(u); } else k.append(el); }); return k.innerHTML; };

  /* ---------- Bilder: verkleinert, jedes in einem eigenen Dokument ---------- */

  const BILD = (u) => { const d = /^[\w-]{6,64}$/.test(u || '') ? (A.z.x['bild_' + u] || {}).u : u; return /^data:image\/(webp|jpeg|png);base64,[\w+/=]+$/.test(d || '') ? d : ''; };
  const istPdf = (b) => b.a === 'bi' && b.v === 'pdf'; // eine angehängte Datei, siehe js/dateien.js
  const HAND = (u) => { const D = A.z.x['bild_' + u]; return A.istHand(D) ? D : null; }; // ein Blatt von Hand, siehe js/hand.js
  A.nBildAdresse = BILD;
  A.bildHoch = async (datei) => {
    const b = await createImageBitmap(datei), male = (max, q, typ) => { const f = Math.min(1, max / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(b.width * f)); c.height = Math.max(1, Math.round(b.height * f)); const x = c.getContext('2d'); x.fillStyle = '#fff'; if (typ === 'image/jpeg') x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height); return new Promise((ok) => c.toBlob(ok, typ, q)); };
    const v = +(b.height / b.width).toFixed(4);
    for (const [m, q] of [[1600, 0.8], [1280, 0.72], [900, 0.62]]) {
      const k = (await male(m, q, 'image/webp')) || (await male(m, q, 'image/jpeg')); if (!k || k.size > 6e5) continue;
      const u = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(k); }), id = A.neu();
      A.z.x['bild_' + id] = { u: u, am: A.heute() }; A.sichern(); return { u: id, v: v };
    }
    throw new Error('zu groß');
  };

  /* ---------- Text zeichnen, lesen und die Schreibmarke setzen ---------- */

  const knoten = (t) => stuecke(t).map((x) => { let k = document.createTextNode(x[0]); for (const m of x[1] || '') if (TAG[m]) k = h(TAG[m], k); if (x[2]) k = h('a' + (/^https?:/.test(x[2]) ? '' : x[2].startsWith('wiki:') ? '.nwiki' : TERMIN(x[2]) ? '.nref.nterm' : '.nref'), { 'data-u': x[2], 'data-wann': TERMIN(x[2]) ? A.nWann(x[2]) : null, title: /^https?:/.test(x[2]) ? x[2] : null }, k); return k; });
  // Ob sich eine Zeile neu zeichnen muss: ihr Text, und wann die Termine darin gerade sind
  const bild = (t) => JSON.stringify(t) + stuecke(t).map((x) => (TERMIN(x[2]) ? A.nWann(x[2]) : '')).join('');
  const maleText = (el, t) => {
    const l = stuecke(t), s = klar(t), letzt = l[l.length - 1];
    el.replaceChildren(...knoten(t));
    if (letzt && (letzt[2] || /[cm]/.test(letzt[1] || ''))) el.append(NULL); // hinter Code und Links lässt sich normal weiterschreiben
    if (s.endsWith('\n')) el.append(h('br', { 'data-ende': '' }));
    el.classList.toggle('leer', !s);
  };
  A.nZeile = (s) => knoten(pack(ausInline(String(s || ''))));
  // Folgt einem Verweis: nach draußen, zu einer Person, einem Artikel oder einer Seite, auch in einen Bereich davon („#seite/kurse“)
  A.folgeLink = (u) => {
    if (/^https?:/.test(u) && A.linkOk(u)) { const x = h('a', { href: u, target: '_blank', rel: 'noopener noreferrer' }); document.body.append(x); x.click(); x.remove(); }
    else if (u.startsWith('person:')) A.personAuf(u.slice(7));
    else if (TERMIN(u)) { if (A.z.termine[u.slice(7)]) A.terminFrage(u.slice(7)); else A.sag('Diesen Termin gibt es nicht mehr.'); }
    else if (u.startsWith('pdf:')) A.dateiAuf(u.slice(4).split('/')[0], { seite: +u.split('/')[1] || 1 });
    else if (u.startsWith('wiki:') && A.wikiAuf) A.wikiAuf(u.slice(5)); else if (u[0] === '#') { const [s, b, t] = u.slice(1).split('/'); if (A.seite(s)) { A.schliesse(); A.geh(s, b, t); } }
  };
  const lies = (el) => { const r = liesKnoten(el), l = el.lastChild; if (l && l.nodeName === 'BR' && !l.hasAttribute('data-ende') && r.length) r.pop(); return pack(r); };
  const lang = (s) => s.replace(/\u200b/g, '').length;
  const stelleVon = (el, k, n) => { const r = document.createRange(); r.selectNodeContents(el); try { r.setEnd(k, n); } catch (e) { return 0; } return lang(r.toString()); };
  const roh = (s, n) => { let i = 0; while (i < s.length && (n > 0 || s[i] === NULL)) { if (s[i] !== NULL) n -= 1; i += 1; } return i; };
  const punkt = (el, n) => {
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), l = []; while (w.nextNode()) l.push(w.currentNode);
    for (let i = 0; i < l.length; i += 1) { const L = lang(l[i].data); if (n < L || (n === L && !(l[i + 1] && l[i + 1].data[0] === NULL))) return [l[i], roh(l[i].data, n)]; n -= L; }
    return l.length ? [l[l.length - 1], l[l.length - 1].data.length] : [el, 0];
  };

  /* ---------- Der Editor ---------- */

  // Rückgängig je Notiz bleibt erhalten, wenn die Seite dazwischen neu gezeichnet wird
  const verlauf = {};
  A.beiMale = new Set(); // was nach dem Neuzeichnen der Seite mitziehen will, etwa ein offenes To-do

  A.nEditor = (o) => {
    const V = o.key ? (verlauf[o.key] = verlauf[o.key] || { r: [], v: [], td: new Map(), fort: new Map() }) : { r: [], v: [], td: new Map(), fort: new Map() }; // td: To-dos und Termine, die hier entstanden sind, Termine unter „termin:Nummer“. fort: Zeilen, die in eine andere Notiz umgezogen sind, samt Ziel.
    const api = {}, EL = new Map(), rueck = V.r, vor = V.v, wahl = new Set();
    const meine = new Set(); // Entwürfe, deren Titel hier entsteht. Tippt das andere Gerät gerade einen, geht er dieses nichts an.
    let B = [], popup = null, letzte = 0, letzteArt = '', stand = '';
    const liste = h('div.nliste'), root = h('div.nedit' + (o.klasse ? '.' + o.klasse : ''), { role: 'group', 'aria-label': o.name || 'Notiz', tabindex: -1 });
    const find = (i) => B.find((b) => b.i === i), idx = (b) => B.indexOf(b), txt = (i) => { const e = EL.get(i); return e ? e.querySelector('.ntext') : null; }, nLang = (b) => klar(b.t).length;
    const echt = (b) => !!A.nTodo(b), tot = (b) => b.a === 'tr' || echt(b) || istPdf(b), art = (b) => (echt(b) ? 'td' : istPdf(b) ? 'pdf' : b.a); // tot: Hier kann die Schreibmarke nicht stehen
    const unter = (b) => { const n = [], i = idx(b); for (let k = i + 1; k < B.length && (B[k].e || 0) > (b.e || 0); k += 1) n.push(B[k]); return n; };
    // Die Antwort auf eine offene Frage steht eingerückt darunter
    const antwort = (b) => unter(b).some((x) => x.a === 'bi' || x.a === 'ta' || klar(x.t).trim()), frageUeber = (b) => { if (b.a !== 'p' || !b.e) return null; for (let k = idx(b) - 1; k >= 0; k -= 1) if ((B[k].e || 0) < b.e) return B[k].a === 'fr' ? B[k] : null; return null; };
    const sichtbar = () => B.filter((b) => EL.get(b.i) && !EL.get(b.i).hidden);

    // frisch: Zeilen mit einem To-do nehmen dessen Titel und Haken mit. neu: Der Titel wird noch getippt.
    const form = (B, frisch) => { const l = B.map((b) => { const x = frisch && b.td ? A.nEcht(b) : b, k = { i: b.i, a: b.a, t: frisch && istPdf(b) && A.istPdf(b.u) ? A.istPdf(b.u).n : x.t }; if (b.e) k.e = b.e; if (x.ok) k.ok = 1; if (b.zu) k.zu = 1; if (b.u) { k.u = b.u; k.v = b.v; } if (b.a === 'ta') { k.z = b.z; if (b.k) k.k = 1; } if (b.td) k.td = b.td; if (b.neu) { k.neu = b.neu; if (b.w) k.w = b.w; } return k; }).filter((b) => (b.a !== 'bi' || b.u) && !(b.neu && !klar(b.t).trim())); while (l.length && l[l.length - 1].a === 'p' && !klar(l[l.length - 1].t).trim()) l.pop(); return l.length ? l : ''; };
    const merke = () => { const l = form(B, true), j = JSON.stringify(l); if (j === stand) return; stand = j; if (o.merke) o.merke(l); };
    const laden = (x, fern) => { B = A.klon(nbRoh(x)); B.forEach((b) => { if (!b.i) b.i = A.neu(); if (b.neu && !fern) meine.add(b.i); }); if (!B.length && !o.fest) B = [neuB('p')]; stand = JSON.stringify(form(B)); };

    /* Auswahl und Schreibmarke */
    const auswahl = () => { const s = getSelection(); if (!s || !s.rangeCount) return null; const r = s.getRangeAt(0), k = r.startContainer.nodeType === 1 ? r.startContainer : r.startContainer.parentElement, el = k && k.closest('.ntext'); if (!el || !root.contains(el) || !el.contains(r.endContainer)) return null; const b = find(el.dataset.i); return b ? { b: b, el: el, a: stelleVon(el, r.startContainer, r.startOffset), z: stelleVon(el, r.endContainer, r.endOffset), r: r } : null; };
    const setz = (i, a, z) => {
      const el = txt(i), b = find(i); if (b && b.a === 'ta') { zelleAuf(b, a === 'ende' ? b.z.length - 1 : 0, 0); return; } if (!el || !b) return; const n = nLang(b); a = a === 'ende' ? n : Math.max(0, Math.min(a || 0, n));
      el.focus({ preventScroll: true });
      const r = document.createRange(), p = punkt(el, a); r.setStart(p[0], p[1]); if (z != null && z !== a) { const q = punkt(el, Math.min(z, n)); r.setEnd(q[0], q[1]); } else r.collapse(true);
      const s = getSelection(); s.removeAllRanges(); s.addRange(r); EL.get(i).scrollIntoView({ block: 'nearest' });
    };

    // Schreibmarke hinter ein Stück mit Merkmal, damit es dort normal weitergeht
    const frei = (i, n) => { const el = txt(i); let k = punkt(el, n)[0]; if (k.parentNode === el) return; while (k.parentNode !== el) k = k.parentNode; const t = document.createTextNode(NULL); k.after(t); const s = getSelection(); s.collapse(t, 1); };

    /* Rückgängig: ein Bild der Notiz vor jeder Änderung, Tippen zählt in Schüben */
    const foto = () => { const s = auswahl(), c = zelle(); return { b: JSON.stringify(B), i: s && s.b.i, a: s && s.a, c: c && [c.b.i, c.y, c.x] }; };
    const schritt = (art) => { const j = Date.now(); if (art === 'tippen' && letzteArt === art && j - letzte < 900) { letzte = j; return; } rueck.push(foto()); if (rueck.length > 120) rueck.shift(); vor.length = 0; letzteArt = art || ''; letzte = j; };
    const spring = (von, nach) => {
      const f = von.pop(); if (!f) return; nach.push(foto()); const N = JSON.parse(f.b), nr = (l) => new Set(l.flatMap((b) => [b.td].concat(stuecke(b.t).map((x) => x[2]))).filter((i) => i && V.td.has(i))), ort = (z, k) => (TERMIN(k) ? [z.termine, k.slice(7)] : [z.todos, k]), hat = (k) => { const [l, i] = ort(A.z, k); return l[i]; }, war = nr(B), wird = nr(N), inN = new Set(N.map((b) => b.i)), her = N.filter((b) => V.fort.has(b.i) && !find(b.i)), hin = B.filter((b) => V.fort.has(b.i) && !inN.has(b.i)), zieht = nr(hin), frei = [...war].filter((k) => !wird.has(k) && !zieht.has(k) && hat(k)), weg = frei.filter((k) => JSON.stringify(hat(k)) === V.td.get(k).j), da = [...wird].filter((k) => !hat(k) && V.td.get(k).t); N.forEach((b) => { delete b.neu; delete b.vor; delete b.w; });
      const los = () => { B = N; letzteArt = ''; wahl.clear(); male(); if (f.i && find(f.i) && !tot(find(f.i))) setz(f.i, f.a); else if (f.c && find(f.c[0])) zelleAuf(find(f.c[0]), f.c[1], f.c[2]); merke(); };
      if (hin.some((b) => !A.stelle(V.fort.get(b.i)))) { nach.pop(); von.push(f); A.sag('Die andere Notiz gibt es nicht mehr.'); return; }
      const jeZiel = (l) => { const m = new Map(); l.forEach((b) => { const Z = V.fort.get(b.i); m.set(Z.dok, (m.get(Z.dok) || { Z: Z, l: [] })); m.get(Z.dok).l.push(b); }); return [...m.values()]; }, mich = o.aus ? o.aus() : '';
      // Was hier zum To-do oder Termin wurde, geht mit zurück und kommt mit wieder. Was umgezogen ist, kommt so zurück, wie es dort inzwischen aussieht.
      if (weg.length || da.length || her.length || hin.length) A.tu('Eingabe', (z) => {
        jeZiel(her).forEach((x) => { const dort = new Map(A.nHer(x.Z, new Set(x.l.map((b) => b.i)), mich).map((b) => [b.i, b])); x.l.forEach((b) => { const y = dort.get(b.i), e = b.e; if (!y) return; Object.keys(b).forEach((k) => delete b[k]); Object.assign(b, A.klon(y)); if (e) b.e = e; else delete b.e; }); }); jeZiel(hin).forEach((x) => A.nHin(x.Z, umzug(x.l), mich));
         weg.forEach((k) => { const [l, i] = ort(z, k); V.td.get(k).t = l[i]; delete l[i]; }); da.forEach((k) => { const [l, i] = ort(z, k); l[i] = V.td.get(k).t; }); los(); }); else los();
      if (frei.length > weg.length) A.sag((frei.some((k) => TERMIN(k) && !weg.includes(k)) ? 'Der Termin bleibt im Kalender' : 'Das To-do bleibt auf deiner Liste') + ', du hast daran schon etwas geändert.');
    };

    /* Tabelle: Jede Zelle ist ein eigenes Feld. Tab geht weiter und legt am Ende eine Zeile an, Enter geht nach unten. */
    let letzteZelle = null;
    const zelle = () => { const a = document.activeElement, el = a && a.closest && root.contains(a) ? a.closest('.nzelle') : null, b = el && find(el.dataset.t); return b ? { b: b, el: el, y: +el.dataset.y, x: +el.dataset.x } : null; };
    const zelleAuf = (b, y, x) => { const el = EL.get(b.i) && EL.get(b.i).querySelector('.nzelle[data-y="' + Math.max(0, Math.min(b.z.length - 1, y)) + '"][data-x="' + Math.max(0, Math.min(b.z[0].length - 1, x)) + '"]'); if (!el) return; el.focus({ preventScroll: true }); const r = document.createRange(); r.selectNodeContents(el); r.collapse(false); const s = getSelection(); s.removeAllRanges(); s.addRange(r); el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); };
    const tabelleUm = (b, was, y, x) => {
      schritt(); const n = b.z[0].length; let ny = y, nx = x;
      if (was === 'zeile') { b.z.splice(y + 1, 0, Array(n).fill('')); ny = y + 1; } else if (was === 'spalte') { if (n >= 12) return; b.z.forEach((r) => r.splice(x + 1, 0, '')); nx = x + 1; } else if (was === 'kopf') b.k = b.k ? 0 : 1;
      else if (was === 'zeileweg') { if (b.z.length < 2) { weg([b]); return; } b.z.splice(y, 1); ny = Math.max(0, y - 1); } else if (was === 'spalteweg') { if (n < 2) { weg([b]); return; } b.z.forEach((r) => r.splice(x, 1)); nx = Math.max(0, x - 1); }
      male(); zelleAuf(b, ny, nx); merke();
    };
    const zellTaste = (e) => {
      if (e.isComposing || e.keyCode === 229) return; const c = zelle(); if (!c) return; const k = e.key, strg = e.ctrlKey || e.metaKey, breit = c.b.z[0].length; e.stopPropagation();
      if (strg && k.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) spring(vor, rueck); else spring(rueck, vor); return; }
      if (strg && 'biue'.includes(k.toLowerCase())) { e.preventDefault(); const bef = { b: 'bold', i: 'italic', u: 'underline' }[k.toLowerCase()]; if (bef) document.execCommand(bef); return; }
      if (k === 'Tab') { e.preventDefault(); const n = c.y * breit + c.x + (e.shiftKey ? -1 : 1); if (n < 0) return; if (n >= c.b.z.length * breit) { tabelleUm(c.b, 'zeile', c.y, 0); zelleAuf(c.b, c.y + 1, 0); } else zelleAuf(c.b, Math.floor(n / breit), n % breit); return; }
      if (k === 'Enter' && !e.shiftKey) { e.preventDefault(); if (c.y === c.b.z.length - 1) tabelleUm(c.b, 'zeile', c.y, c.x); else zelleAuf(c.b, c.y + 1, c.x); return; }
      if (k === 'Escape') { e.preventDefault(); waehle([c.b.i]); return; }
      if ((k !== 'ArrowUp' && k !== 'ArrowDown') || e.shiftKey) return;
      const s = getSelection(), p = s.rangeCount ? stelleVon(c.el, s.getRangeAt(0).startContainer, s.getRangeAt(0).startOffset) : 0, t = klar(lies(c.el)), hoch = k === 'ArrowUp'; if ((hoch ? t.slice(0, p) : t.slice(p)).includes('\n')) return;
      e.preventDefault(); if (hoch ? c.y : c.y < c.b.z.length - 1) { zelleAuf(c.b, c.y + (hoch ? -1 : 1), c.x); return; }
      const l = sichtbar(), v = l.indexOf(c.b), z = hoch ? l.slice(0, v).filter((x) => !tot(x)).pop() : l.slice(v + 1).find((x) => !tot(x)); if (z) setz(z.i, hoch ? 'ende' : 0); else if (!hoch) { const n = neuB('p'); schritt(); B.splice(idx(c.b) + 1, 0, n); male(); setz(n.i, 0); }
    };
    // Aus einer Tabellenkalkulation eingefügt: Die Zellen legen sich ab der aktuellen nach rechts und unten
    const zellRein = (e) => {
      const c = zelle(), d = e.clipboardData; if (!c || !d) return; e.preventDefault(); e.stopPropagation(); const text = d.getData('text/plain'), html = d.getData('text/html'), l = html ? ausHtml(html) : []; schritt();
      const T = l.length === 1 && l[0].a === 'ta' ? l[0].z : /\t/.test(text) ? text.replace(/\r/g, '').replace(/\n$/, '').split('\n').map((r) => r.split('\t')) : null;
      if (!T) { document.execCommand('insertText', false, text.replace(/\s*\n\s*/g, ' ').trim()); return; }
      T.forEach((r, y) => { while (c.b.z.length <= c.y + y) c.b.z.push(Array(c.b.z[0].length).fill('')); r.forEach((t, x) => { if (c.x + x >= 12) return; while (c.b.z[0].length <= c.x + x) c.b.z.forEach((q) => q.push('')); c.b.z[c.y + y][c.x + x] = t; }); }); male(); zelleAuf(c.b, c.y, c.x); merke();
    };
    const baueTabelle = (b) => {
      const i = b.i, kn = (z, t, was) => h('button', { type: 'button', tabindex: -1, 'aria-label': (z === '+' ? 'Einfügen: ' : z ? 'Entfernen: ' : '') + t, onpointerdown: (e) => e.preventDefault(), onclick: () => { const c = zelle() || letzteZelle, x = find(i); if (x) tabelleUm(x, was, c && c.b === x ? c.y : x.z.length - 1, c && c.b === x ? c.x : x.z[0].length - 1); } }, z ? h('span', z) : '', t);
      const feld = (t, y, x) => { const z = h('div.nzelle', { contenteditable: o.fest ? null : 'true', role: o.fest ? null : 'textbox', 'aria-label': o.fest ? null : 'Zeile ' + (y + 1) + ', Spalte ' + (x + 1), 'data-t': i, 'data-y': y, 'data-x': x }); maleText(z, t); return z; };
      const kiste = h('div.ntab', h('div.ntabroll', h('table', b.z.map((r, y) => (o.fest && b.k && !y && !r.join('').trim() ? '' : h('tr', r.map((t, x) => h(b.k && !y ? 'th' : 'td', feld(t, y, x)))))))), o.fest ? '' : h('div.ntabfuss', kn('+', 'Zeile', 'zeile'), kn('+', 'Spalte', 'spalte'), kn('−', 'Zeile', 'zeileweg'), kn('−', 'Spalte', 'spalteweg'), kn('', b.k ? 'Kopfzeile aus' : 'Kopfzeile an', 'kopf')));
      if (o.fest) return kiste;
      kiste.addEventListener('keydown', zellTaste); kiste.addEventListener('paste', zellRein); kiste.addEventListener('focusin', () => { letzteZelle = zelle() || letzteZelle; });
      kiste.addEventListener('beforeinput', (e) => { if (/^history/.test(e.inputType)) e.preventDefault(); else schritt('tippen'); });
      kiste.addEventListener('input', () => { const c = zelle(); if (!c) return; c.b.z[c.y][c.x] = lies(c.el); EL.get(i).t0 = JSON.stringify([c.b.z, c.b.k || 0]); merke(); });
      return kiste;
    };

    /* Zeichnen: vorhandene Zeilen bleiben stehen, nur Neues kommt dazu */
    const baue = (b) => {
      const kn = (k, icon, t, tu) => h('button.' + k, { type: 'button', tabindex: -1, 'aria-label': t, title: t, onclick: tu }, ic(icon));
      const griff = o.fest ? '' : h('span.ngriff', kn('nplus', 'plus', 'Block darunter', () => { const x = find(b.i); schritt(); const n = neuB('p', '', x.e ? { e: x.e } : {}); B.splice(idx(x) + 1 + unter(x).length, 0, n); male(); setz(n.i, 0); oeffne('/', find(n.i), 0, true); }), h('button.nzieh', { type: 'button', tabindex: -1, 'aria-label': 'Verschieben oder umwandeln', title: 'Ziehen verschiebt, Klicken öffnet mehr', onpointerdown: (e) => greif(e, b.i) }, ic('grip-vertical')));
      const text = echt(b) ? h('div.ntd') : b.a === 'tr' ? h('hr') : h('div.ntext', { contenteditable: o.fest ? null : 'true', role: o.fest ? null : 'textbox', 'aria-multiline': o.fest ? null : 'true', 'aria-label': b.a === 'bi' ? 'Bildunterschrift' : (A.NARTEN.find((x) => x[0] === b.a) || ['', 'Text'])[1], 'data-i': b.i, 'data-platz': b.a === 'p' ? PLATZ : b.a === 'bi' ? 'Bildunterschrift' : b.a === 'co' ? 'Code' : (A.NARTEN.find((x) => x[0] === b.a) || ['', ''])[1], spellcheck: b.a === 'co' ? 'false' : null });
      const mach = o.fest || !o.seite || OHNET.includes(b.a) || echt(b) ? '' : h('button.nmach', { type: 'button', tabindex: -1, 'aria-label': 'To-do daraus', title: 'To-do daraus', onpointerdown: (e) => e.preventDefault(), onclick: () => { const x = find(b.i); todoAus([x], { weiter: jetzt() === x ? 'tipp' : '' }); } }, ic('circle-check'));
      const el = h('div.nb.n-' + b.a + (echt(b) ? '.n-td' : istPdf(b) ? '.n-pdf' : ''), { 'data-i': b.i }, griff, h('span.nvor'), istPdf(b) ? h('div.npdfp') : b.a === 'bi' ? h('figure', h('span.nbild'), text) : b.a === 'ta' ? h('div.ntabplatz') : text, mach);
      el.art = art(b); return el;
    };
    const male = () => {
      const nr = A.nNummern(B); let zuBis = null; const els = [];
      B.forEach((b) => {
        let el = EL.get(b.i); if (!el || el.art !== art(b)) { el = baue(b); EL.set(b.i, el); el.t0 = null; } const T = A.nTodo(b), da = b.a === 'fr' && antwort(b), ok = T ? !!T.ok : b.a === 'ck' || b.a === 'fr' ? da || !!b.ok : false;
        const e = b.e || 0; if (zuBis != null && e <= zuBis) zuBis = null;
        el.hidden = zuBis != null; if (zuBis == null && b.a === 'au' && b.zu) zuBis = e;
        el.style.setProperty('--e', e); el.classList.toggle('ok', ok); el.classList.toggle('gew', wahl.has(b.i)); el.classList.toggle('neu', !!b.neu);
        const v = el.querySelector('.nvor'), key = [b.a, ok, b.zu, nr.get(b), e % 3, b.neu ? b.w || 1 : 0, da].join();
        if (v.key !== key) {
          v.key = key;
          v.replaceChildren(T ? h('input', { type: 'checkbox', checked: ok, disabled: !!o.fest && !o.hakbar, 'aria-label': 'Erledigt: ' + T.t, onchange: () => A.hake(b.td) }) : b.neu ? (b.w ? ic(b.w === 't' ? 'calendar-plus' : 'hourglass') : h('input', { type: 'checkbox', disabled: true, 'aria-label': 'Noch nicht angelegt' })) : b.a === 'ck' ? h('input', { type: 'checkbox', checked: !!b.ok, disabled: !!o.fest && !o.hakbar, 'aria-label': 'Erledigt', onchange: () => { const x = find(b.i); schritt(); x.ok = x.ok ? 0 : 1; male(); merke(); } }) : b.a === 'li' ? h('i.np' + (e % 3)) : b.a === 'nr' ? h('span', nr.get(b) + '.') : b.a === 'au' ? h('button', { type: 'button', 'aria-label': b.zu ? 'Aufklappen' : 'Zuklappen', 'aria-expanded': String(!b.zu), onclick: () => { const x = find(b.i); x.zu = x.zu ? 0 : 1; male(); merke(); } }, ic('chevron-right')) : b.a === 'fr' ? (da || (o.fest && !o.hakbar) ? ic(ok ? 'circle-check' : 'circle-question-mark') : h('button', { type: 'button', 'aria-label': ok ? 'Beantwortet, wieder öffnen' : 'Beantwortet', title: ok ? 'Wieder offen' : 'Als beantwortet abhaken', 'aria-pressed': String(ok), onpointerdown: (e) => e.preventDefault(), onclick: () => { const x = find(b.i); schritt(); x.ok = x.ok ? 0 : 1; male(); merke(); } }, ic(ok ? 'circle-check' : 'circle-question-mark'))) : b.a === 'be' ? ic('scale') : b.a === 'hi' ? ic('lightbulb') : '');
        }
        if (T) { const p = o.seite ? o.seite() : '', j = A.todoKarteStand(b.td, p); if (el.t0 !== j) { el.t0 = j; el.querySelector('.ntd').replaceChildren(...A.todoKarte(b.td, !!o.fest, p).filter(Boolean)); } els.push(el); return; }
        if (istPdf(b)) { const j = b.u ? A.pdfStand(b.u) + klar(b.t) : 'neu'; if (el.t0 !== j) { el.t0 = j; el.querySelector('.npdfp').replaceChildren(A.pdfKarte(b.u, klar(b.t), () => pdfAuf(b.u, 0, b.i))); } els.push(el); return; }
        const D = b.a === 'bi' && HAND(b.u); if (b.a === 'bi') { el.classList.toggle('hand', !!D); el.querySelector('.ntext').dataset.platz = D ? 'Stichwort, zum Wiederfinden' : 'Bildunterschrift'; }
        if (D) { const f = el.querySelector('.nbild'); if (f.u !== D) { f.u = D; f.replaceChildren(o.fest ? A.handBild(D) : h('button', { type: 'button', tabindex: -1, title: 'Weiterschreiben', onpointerdown: (e) => e.preventDefault(), onclick: () => handAuf(find(b.i)) }, A.handBild(D))); } }
        else if (b.a === 'bi') { const f = el.querySelector('.nbild'), u = BILD(b.u); if (f.u !== u) { f.u = u; f.replaceChildren(u ? h('img', { src: u, alt: klar(b.t) || 'Bild', style: { aspectRatio: b.v ? String(1 / b.v) : 'auto' }, onclick: () => { if (o.fest) return; waehle([b.i]); } }) : h('span', ic('image'), 'Bild lädt …')); } }
        if (b.a === 'ta') { const j = JSON.stringify([b.z, b.k || 0]); if (el.t0 !== j) { el.t0 = j; el.querySelector('.ntabplatz').replaceChildren(baueTabelle(b)); } els.push(el); return; }
        const j = bild(b.t); if (b.a !== 'tr' && el.t0 !== j) { el.t0 = j; maleText(el.querySelector('.ntext'), b.t); }
        if (b.a === 'ck') el.querySelector('.ntext').dataset.platz = b.neu ? NEU[b.w || ''] : 'Checkbox'; else if (b.a === 'p') el.querySelector('.ntext').dataset.platz = frageUeber(b) ? 'Antwort. Noch mal Enter: nächste Frage' : PLATZ;
        els.push(el);
      });
      let k = liste.firstChild; els.forEach((e) => { if (e === k) k = k.nextSibling; else liste.insertBefore(e, k); }); while (k) { const n = k.nextSibling; k.remove(); k = n; }
      for (const i of [...EL.keys()]) if (!find(i)) EL.delete(i);
      leerPruefen();
    };
    const PLATZ = 'Schreib, oder tippe / für mehr', NEU = { '': 'Was ist zu tun, und bis wann?', w: 'Worauf wartest du, und bis wann?', t: 'Was steht an, und wann?' };
    const leerPruefen = () => { const g = B.length === 1 && B[0].a === 'p' && !klar(B[0].t), e = B[0] && B[0].a === 'p' && txt(B[0].i); root.classList.toggle('ganzleer', g); if (e) e.dataset.platz = g ? o.platz || PLATZ : PLATZ; };

    /* Eingabetaste, Rücktaste, Einzug, Verschieben */
    const enter = (b, a, z) => {
      if (b.neu) { // der Titel eines To-dos ist fertig. Leer heißt: doch keins, oder nach „Text /todo “ die Zeile davor
        const v = klar(b.t).trim() ? null : find(b.vor); if (!v && !klar(b.t).trim()) { schritt(); lass(b); male(); setz(b.i, 0); merke(); return; }
        schritt(); if (v) B.splice(idx(b), 1); mach(b.w, [v || b], { weiter: 'enter', schon: true }); return;
      }
      if (o.seite && b.a !== 'co' && a === nLang(b)) for (const [was, zu] of ZU) { const w = zu.exec(klar(b.t)); if (w) { ab(was, b, w.index, a - (w[1] || '').length, true); return; } } // „/todo Raum buchen“ am Stück, etwa diktiert
      const n = nLang(b), q = !n && frageUeber(b); schritt();
      // Unter einer Frage steht die Antwort. Bleibt sie leer, kommt mit der nächsten Eingabetaste die nächste Frage.
      if (q) { b.a = 'fr'; b.e = q.e || 0; if (!b.e) delete b.e; B.splice(idx(b), 1); B.splice(idx(q) + 1 + unter(q).length, 0, b); male(); setz(b.i, 0); merke(); return; }
      if (b.a === 'fr' && n && a === n && (b.e || 0) < MAXE) { let p = B[idx(b) + 1]; if (!p || p.a !== 'p' || klar(p.t) || (p.e || 0) !== (b.e || 0) + 1) { p = neuB('p', '', { e: (b.e || 0) + 1 }); B.splice(idx(b) + 1, 0, p); } male(); setz(p.i, 0); merke(); return; }
      if (/^(?:fr|be)$/.test(b.a) && !n) { b.a = 'p'; b.ok = 0; male(); setz(b.i, 0); merke(); return; }
      if (b.a === 'co') { if (a === n && /\n$/.test(klar(b.t))) { b.t = klar(b.t).replace(/\n$/, ''); const p = neuB('p'); B.splice(idx(b) + 1, 0, p); male(); setz(p.i, 0); } else { b.t = tausche(b.t, a, z, '\n'); male(); setz(b.i, a + 1); } merke(); return; }
      if (LISTE.includes(b.a) && !n) { if (b.e) b.e -= 1; else b.a = 'p'; b.ok = 0; male(); setz(b.i, 0); merke(); return; }
      if (a === 0 && z === 0 && n) { const p = neuB(LISTE.includes(b.a) ? b.a : 'p', '', b.e ? { e: b.e } : {}); B.splice(idx(b), 0, p); male(); setz(b.i, 0); merke(); return; }
      const rechts = pack(schneide(b.t, z, Infinity)), ende = !klar(rechts); b.t = pack(schneide(b.t, 0, a));
      const neu = b.a === 'au' && !b.zu ? neuB('p', rechts, { e: Math.min(MAXE, (b.e || 0) + 1) }) : neuB(LISTE.includes(b.a) ? b.a : ende || b.a === 'bi' ? 'p' : b.a, rechts, b.e ? { e: b.e } : {});
      B.splice(idx(b) + 1 + (b.a === 'au' && b.zu ? unter(b).length : 0), 0, neu); male(); setz(neu.i, 0); merke();
    };
    const rueckwaerts = (b) => {
      const i = idx(b), l = sichtbar(), v = l[l.indexOf(b) - 1]; schritt();
      if (b.a !== 'p' && b.a !== 'bi') { lass(b); b.a = 'p'; b.ok = 0; b.zu = 0; male(); setz(b.i, 0); merke(); return; }
      if (b.a === 'bi') { waehle([b.i]); return; }
      if (b.e && !unter(b).length && !(v && v.a === 'au' && (v.e || 0) < b.e && !klar(b.t))) { b.e -= 1; male(); setz(b.i, 0); merke(); return; }
      if (!v) { if (!klar(b.t) && B.length > 1) { B.splice(i, 1); male(); setz(B[0].i, 0); merke(); } else if (o.hoch) o.hoch(); return; }
      if (v.a === 'tr') { B.splice(idx(v), 1); male(); setz(b.i, 0); merke(); return; }
      if (v.a === 'bi' || v.a === 'ta' || echt(v)) { if (!klar(b.t) && B.length > 1) B.splice(i, 1); male(); waehle([v.i]); merke(); return; }
      const n = nLang(v); v.t = pack(stuecke(v.t).concat(stuecke(b.t))); unter(b).forEach((x) => { x.e = Math.max(0, (x.e || 0) - 1); }); B.splice(i, 1); male(); setz(v.i, n); merke();
    };
    const vorwaerts = (b) => { const l = sichtbar(), n = l[l.indexOf(b) + 1]; if (!n) return; if (n.a === 'ta' || echt(n) || istPdf(n)) { waehle([n.i]); return; } schritt(); const a = nLang(b); if (n.a === 'tr' || n.a === 'bi') B.splice(idx(n), 1); else { b.t = pack(stuecke(b.t).concat(stuecke(n.t))); B.splice(idx(n), 1); } male(); setz(b.i, a); merke(); };
    const einzug = (l, r) => { schritt(); l.forEach((b) => { const v = B[idx(b) - 1], alt = b.e || 0, neu = Math.max(0, Math.min(MAXE, r > 0 ? Math.min(alt + 1, v ? (v.e || 0) + 1 : 0) : alt - 1)), d = neu - alt; if (!d) return; unter(b).filter((x) => !l.includes(x)).forEach((x) => { x.e = Math.max(0, Math.min(MAXE, (x.e || 0) + d)); }); if (neu) b.e = neu; else delete b.e; }); male(); merke(); };
    const familie = (l) => { const s = new Set(); l.forEach((b) => { s.add(b); if (b.a === 'au' && b.zu) unter(b).forEach((x) => s.add(x)); }); return B.filter((b) => s.has(b)); };
    const schieb = (l, r) => { const f = new Set(l.flatMap((b) => [b].concat(unter(b)))), k = B.filter((b) => f.has(b)), i = idx(k[0]), n = B.filter((b) => !f.has(b)); let z; if (r < 0) { z = B[i - 1]; if (!z) return; while (z && (z.e || 0) > (k[0].e || 0) && idx(z) > 0) z = B[idx(z) - 1]; } else { const j = idx(k[k.length - 1]) + 1; if (!B[j]) return; const u = [B[j]].concat(unter(B[j])); z = B[idx(u[u.length - 1]) + 1]; } schritt(); n.splice(z ? n.indexOf(z) : n.length, 0, ...k); B = n; male(); merke(); };
    const wandle = (l, a) => { schritt(); l.forEach((b) => { if (OHNET.includes(b.a) || echt(b)) return; if (a === 'co') b.t = klar(b.t); delete b.neu; delete b.vor; delete b.w; if (a !== b.a) b.ok = 0; b.a = a; b.zu = 0; }); male(); merke(); };
    const weg = (l) => { schritt(); const f = new Set(familie(l)), i = idx(l[0]); if ([...f].some(echt)) A.sag('Nur aus der Notiz genommen. Das To-do bleibt auf deiner Liste.'); else if ([...f].some((b) => stuecke(b.t).some((x) => TERMIN(x[2]) && A.nWann(x[2])))) A.sag('Nur aus der Notiz genommen. Der Termin bleibt im Kalender.'); B = B.filter((b) => !f.has(b)); if (!B.length) B = [neuB('p')]; wahl.clear(); male(); const n = B[Math.min(i, B.length - 1)]; if (tot(n)) { root.focus({ preventScroll: true }); } else setz(n.i, i >= B.length ? 'ende' : 0); merke(); };
    // In die Notiz eines anderen Termins oder To-dos: Zeilen samt Eingerücktem, hier weg und dort unten angehängt. Beides ist ein Schritt.
    const umzug = (l) => { const e0 = Math.min(...l.map((b) => b.e || 0)); return A.nb(form(l.map((b) => Object.assign({}, b, { e: (b.e || 0) - e0 })), true)); };
    const verschieb = (l) => {
      if (l.some((b) => b.neu)) api.fertig(); const f = new Set(l.flatMap((b) => [b].concat(unter(b)))), k = B.filter((b) => f.has(b)), ids = new Set(k.map((b) => b.i)); if (!k.some((b) => !leereZ(b))) return;
      A.wohin({ neu: true, text: k.map((b) => klar(b.t)).join(' '), p: o.seite(), ohne: [o.aus ? o.aus() : ''].concat(k.filter(echt).map((b) => 't_' + b.td)), nimm: (Z) => {
        const n = B.filter((b) => ids.has(b.i)), i = idx(n[0]); if (!n.length || !A.stelle(Z)) return; schritt(); n.forEach((b) => V.fort.set(b.i, { dok: Z.dok, kal: Z.kal }));
        A.tu('Verschoben', () => { A.nHin(Z, umzug(n), o.aus ? o.aus() : ''); B = B.filter((b) => !ids.has(b.i)); if (!B.length) B = [neuB('p')]; wahl.clear(); male(); merke(); }, { sag: 'Steht jetzt in ' + A.zielName(Z) });
        const v = B[Math.min(i, B.length - 1)]; if (v && !tot(v) && matchMedia('(pointer:fine)').matches) setz(v.i, i >= B.length ? 'ende' : 0);
      } });
    };
    const doppelt = (l) => { schritt(); const f = familie(l), k = f.map((b) => { const x = Object.assign(A.klon(A.nEcht(b)), { i: A.neu() }); delete x.td; delete x.neu; delete x.vor; delete x.w; return x; }); B.splice(idx(f[f.length - 1]) + 1, 0, ...k); male(); merke(); return k; };

    /* Fett, kursiv und Links auf der Auswahl */
    const markiere = (m) => { const s = auswahl(); if (!s) return; if (s.a === s.z) { const b = { b: 'bold', i: 'italic', u: 'underline', s: 'strikeThrough' }[m]; if (b) document.execCommand(b); return; } schritt(); const an = !ueberall(s.b.t, s.a, s.z, m); s.b.t = umbau(s.b.t, s.a, s.z, (x) => [x[0], an ? (x[1] || '') + m : (x[1] || '').replace(m, ''), x[2]]); male(); setz(s.b.i, s.a, s.z); merke(); maleLeiste(); };
    const verlinke = (b, a, z, u) => { schritt(); b.t = umbau(b.t, a, z, (x) => [x[0], x[1], u]); male(); setz(b.i, a, z); merke(); };

    /* Kürzel beim Tippen: „- “, „[] “, „# “, **fett** */
    // Drei Wörter machen aus einer Zeile mehr: ein To-do, einen Termin (t) oder eins zum Nachfassen, wenn du auf jemanden wartest (w)
    const ZU = [['', 'to[- ]?dos?|aufgabe'], ['t', 'termin|meeting|event'], ['w', 'warten(?: auf)?|nachfassen|follow[- ]?up']].map(([was, w]) => [was, new RegExp('(?:^|\\s)\\/(?:' + w + ')(?:[\\s:]+(\\S.*))?\\s*$', 'i'), new RegExp('(?:^|\\s)\\/(?:' + w + ')\\s$', 'i')]);
    const WORTE = [['fr', /^(?:offene )?(?:frage|question): $/i], ['be', /^(?:beschluss|beschlossen|entscheidung|entschieden|decision|decided): $/i]];
    const KURZ = { '#': 'h1', '##': 'h2', '###': 'h3', '-': 'li', '*': 'li', '+': 'li', '[]': 'ck', '[ ]': 'ck', '[x]': 'ck', '1.': 'nr', '1)': 'nr', '>': 'au', '"': 'zi', '„': 'zi', '|': 'zi', '!': 'hi', '?': 'fr', '=': 'be' };
    const kuerzel = (b, taste) => {
      const s = auswahl(); if (!s || s.b !== b || s.a !== s.z || b.a === 'co' || b.neu) return false; const v = klar(b.t).slice(0, s.a);
      // „/todo “: Ab hier schreibst du den Titel. Was davor steht, bleibt Text. Steht schon etwas dahinter, wird das gleich zum To-do.
      if (taste === ' ' && o.seite) for (const [was, , nun] of ZU) { const w = nun.exec(v); if (w) { ab(was, b, w.index, s.a); return true; } }
      if (taste === ' ' && /^(?:p|li)$/.test(b.a)) { const w = WORTE.find((x) => x[1].test(v)); if (w) { schritt(); b.a = w[0]; b.t = pack(schneide(b.t, s.a, Infinity)); male(); setz(b.i, 0); merke(); return true; } } // „Frage: “ und „Beschluss: “
      if (taste === ' ' && v.length < 5) { const k = KURZ[v.slice(0, -1)]; if (k && v.endsWith(' ') && b.a !== k && b.a !== 'bi') { schritt(); b.a = k; b.t = pack(schneide(b.t, s.a, Infinity)); if (v[1] === 'x') b.ok = 1; male(); setz(b.i, 0); merke(); return true; } }
      if (v === '---' && nLang(b) === 3 && taste === '-') { schritt(); b.a = 'tr'; b.t = ''; const p = neuB('p'); B.splice(idx(b) + 1, 0, p); male(); setz(p.i, 0); merke(); return true; }
      if (v === '```') { schritt(); b.a = 'co'; b.t = klar(schneide(b.t, 3, Infinity)); male(); setz(b.i, 0); merke(); return true; }
      const M = { '*': [[/\*\*([^*]+)\*\*$/, 'b'], [/(?<!\*)\*([^*\s](?:[^*]*[^*\s])?)\*$/, 'i']], '`': [[/`([^`]+)`$/, 'c']], '~': [[/~~([^~]+)~~$/, 's']] }[taste] || [];
      for (const [re, m] of M) { const t = re.exec(v); if (!t) continue; schritt(); const r = (t[0].length - t[1].length) / 2, a = t.index, neu = schneide(b.t, a + r, s.a - r).map((x) => [x[0], (x[1] || '') + m, x[2]]); b.t = tausche(b.t, a, s.a, neu); male(); setz(b.i, a + t[1].length); frei(b.i, a + t[1].length); merke(); return true; }
      if (taste === ' ') { const t = /(?:^|\s)(https?:\/\/\S+) $/.exec(v); if (t) { const z = s.a - 1, a = z - t[1].length; if (!schneide(b.t, a, z).some((x) => x[2])) { schritt(); b.t = umbau(b.t, a, z, (x) => [x[0], x[1], t[1]]); male(); setz(b.i, s.a); merke(); return true; } } }
      return false;
    };

    /* Menü bei „/“ für Blöcke und bei „@“ für Personen, Seiten und Tage */
    const punkteZu = (art, q) => {
      const n = q.trim().toLowerCase(), hat = (...x) => !n || x.some((y) => String(y || '').toLowerCase().split(/\s+/).some((w) => w.startsWith(n)) || String(y || '').toLowerCase().includes(n) && n.length > 2);
      const vorn = (l) => l.filter((x) => /^(?:fr|be)$/.test(x[0])).concat(l.filter((x) => !/^(?:fr|be)$/.test(x[0]))), zeilen = () => (wahl.size ? B.filter((b) => wahl.has(b.i)) : [find(popup.i)]), drei = [['', 'To-do', 'circle-check', '/todo', 'todo aufgabe task anlegen to do'], ['t', 'Termin', 'calendar-plus', '/termin', 'meeting treffen event kalender call'], ['w', 'Warten auf', 'hourglass', '/warten', 'nachfassen antwort erinnern follow up']];
      if (art === 'arten') return (o.seite ? drei.filter((x) => x[0] !== 't' || zeilen().length === 1).map((x) => ({ icon: x[2], t: x[1], k: x[3], tu: () => { const l = zeilen(); zuP(); mach(x[0], l, { weiter: 'tipp' }); } })).concat(zeilen().some((b) => !leereZ(b)) && !popup.um ? [{ icon: 'arrow-right', t: 'Verschieben nach …', tu: () => { const l = zeilen(); zuP(); verschieb(l); } }] : []) : []).concat(zeilen().length === 1 && !popup.um ? [{ icon: 'at-sign', t: 'Person oder Seite', tu: () => { const b = zeilen()[0]; zuP(); erwaehne(b); } }] : []).concat(vorn(A.NARTEN).filter((x) => !OHNET.includes(x[0])).map((x) => ({ icon: x[2], t: x[1], k: x[3], tu: () => { const l = zeilen(); zuP(); wandle(l, x[0]); if (!wahl.size) setz(l[0].i, 'ende'); } })));
      const zeile = klar((find(popup.i) || {}).t).replace(/\/\S*\s?\S*$/, '').trim();
      const block = (l) => vorn(l).filter((x) => hat(x[1], x[4])).map((x) => ({ icon: x[2], t: x[1], k: x[3], tu: () => nimm(x[0]) })), oben = /^(?:fr|be|bi)$/, uhr = new Date().toTimeString().slice(0, 5), stempel = (o.tag && o.tag() === A.heute() ? '' : A.dat(A.heute()) + ', ') + uhr;
      if (art === '/') return (o.seite ? drei.filter((x) => hat(x[1], x[4])).map((x) => ({ icon: x[2], t: x[1] + (zeile && x[0] !== 'w' ? ' aus der Zeile' : ''), k: x[3], tu: () => { const b = find(popup.i); ersetzeP([]); mach(x[0], [b], { weiter: 'enter', schon: true }); } })).concat(zeile && hat('Verschieben nach', 'in eine andere notiz move umziehen') ? [{ icon: 'arrow-right', t: 'Verschieben nach …', tu: () => { const b = find(popup.i); ersetzeP([]); verschieb([b]); } }] : []) : []).concat(block(A.NARTEN.filter((x) => oben.test(x[0]))), [
        hat('Von Hand schreiben', 'hand handschrift stift skizze zeichnen malen pen') && { icon: 'signature', t: 'Von Hand schreiben', k: '/hand', tu: () => { const b = find(popup.i); ersetzeP([]); handAuf(null, b); } },
        hat('Jetzt', 'uhrzeit zeit stempel now') && { icon: 'clock', t: 'Jetzt', k: uhr, tu: () => ersetzeP([[stempel + ' ', '']]) }].filter(Boolean), block(A.NARTEN.filter((x) => !oben.test(x[0]))), [
        hat('Heutiges Datum', 'heute tag') && { icon: 'calendar-days', t: 'Heutiges Datum', tu: () => ersetzeP([[A.dat(A.heute()) + ' ', '']]) },
        hat('Person oder Seite', 'erwähnen verlinken') && { icon: 'at-sign', t: 'Person oder Seite', k: '@', tu: () => { ersetzeP([['@', '']]); const s = auswahl(); if (s) oeffne('@', s.b, s.a - 1); } }].filter(Boolean));
      return [0, 1, 7].map((k) => ({ icon: 'calendar-days', t: ['Heute', 'Morgen', 0, 0, 0, 0, 0, 'In einer Woche'][k], k: A.dat(A.plus(A.heute(), k)), tu: () => ersetzeP([[A.dat(A.plus(A.heute(), k)) + ' ', '']]) })).filter((x) => hat(x.t))
        .concat(Object.values(A.z.leute).filter((p) => hat(p.n, p.r)).sort((x, y) => !!x.fa - !!y.fa).slice(0, 6).map((p) => ({ el: h('span.av' + (p.fa ? '.avf' : ''), { 'aria-hidden': 'true' }, p.fa ? ic('building-2') : p.n.split(/\s+/).map((x) => x[0]).join('').slice(0, 2).toUpperCase()), t: p.n, k: p.r, lang: true, tu: () => ersetzeP([[p.n, '', 'person:' + p.id], [' ', '']]) })), A.wikiAlle ? A.wikiAlle().filter((a) => hat(a.t)).slice(0, 6).map((a) => ({ icon: 'book-open', t: a.t, k: 'Artikel', tu: () => ersetzeP([[a.t, '', 'wiki:' + a.id], [' ', '']]) })) : [], Object.values(A.z.seiten).filter((s) => s.status !== 'archiv' && hat(s.name)).slice(0, 6).map((s) => ({ el: h('i.dot.p-' + s.farbe), t: s.name, k: 'Seite', tu: () => ersetzeP([[s.name, '', '#' + s.id], [' ', '']]) })), neuePerson(q));
    };
    // Wer noch nicht im Kontaktbuch steht, kommt mit einem Tipp dazu. Mit Enter allein passiert das nie, sonst würde aus „@Tom kommt“ eine Person.
    const neuePerson = (q) => {
      const n = q.trim(), da = Object.values(A.z.leute).map((x) => A.einfach(x.n)); if (!o.seite || q !== q.trimStart() || !/^\p{Lu}[\p{L}'’.-]+(?: \p{Lu}[\p{L}'’.-]*){0,2}$/u.test(n) || da.some((x) => x.startsWith(A.einfach(n)) || x.split(/\s+/)[0] === A.einfach(n).split(/\s+/)[0])) return [];
      return [{ icon: 'user-plus', t: n, k: 'Neue Person', lang: true, still: true, tu: () => {
        const i = A.neu(), H = o.aus && A.herkunft(o.aus()), p = o.seite(); A.tu('Person angelegt', () => { A.z.leute[i] = { id: i, n: n, r: '', p: p && p !== 'home' ? p : A.seite('kont') ? 'kont' : 'home', takt: 0, zuletzt: '', wo: H && H.d ? H.t + ', ' + A.datJ(H.d) : '', ns: '', k: '', geb: '', u: '' }; ersetzeP([[n, '', 'person:' + i], [' ', '']]); }, { sag: n + ' steht jetzt im Kontaktbuch' });
      } }];
    };
    const zuP = () => { if (popup) { popup.el.remove(); popup = null; document.removeEventListener('pointerdown', nebenP, true); } }, nebenP = (e) => { if (popup && !popup.el.contains(e.target)) zuP(); };
    // Setzt ein @ an die Schreibmarke und öffnet das Menü dazu, für das Plus am Handy
    const erwaehne = (b) => { let s = auswahl(); if (!s || s.b !== b) { setz(b.i, 'ende'); s = auswahl(); } if (!s) return; const v = klar(b.t).slice(0, s.a), x = (v && !/\s$/.test(v) ? ' ' : '') + '@', n = s.a + x.length; schritt(); b.t = tausche(b.t, s.a, s.z, x); male(); setz(b.i, n); merke(); oeffne('@', b, n - 1); };
    const oeffne = (art, b, von, knopf, um) => {
      zuP(); const el = h('div.menue.nmenue.glas', { role: 'listbox', 'aria-label': art === '@' ? 'Erwähnen' : 'Blöcke', onpointerdown: (e) => e.preventDefault() });
      popup = { art: art, i: b.i, von: von, an: 0, el: el, knopf: knopf, um: um }; (root.closest('dialog[open]') || A.wurzel()).append(el); document.addEventListener('pointerdown', nebenP, true); maleP();
    };
    const maleP = () => {
      const b = find(popup.i), s = auswahl(); if (!b || !popup.el.isConnected) { zuP(); return; }
      let q = ''; if (popup.art !== 'arten' && !(popup.knopf && !klar(b.t))) { const t = klar(b.t); if (!s || s.b !== b || s.a <= popup.von || t[popup.von] !== popup.art) { zuP(); return; } q = t.slice(popup.von + 1, s.a); if (/\s{2}|\n/.test(q) || q.length > 22) { zuP(); return; } }
      const l = punkteZu(popup.art, popup.art === '@' ? q.trimEnd() : q.trim()); popup.l = l; popup.an = Math.min(popup.an, Math.max(0, l.length - 1)); if (!popup.pfeil) popup.an = l.length && l[0].still ? -1 : Math.max(0, popup.an); if (!l.length) { popup.el.hidden = true; return; } popup.el.hidden = false;
      popup.el.replaceChildren(...l.map((x, n) => h('button' + (x.lang ? '.nlang' : ''), { type: 'button', role: 'option', tabindex: -1, 'aria-selected': String(n === popup.an), onpointermove: () => { if (popup.an !== n) { popup.an = n; [...popup.el.children].forEach((c, m) => c.setAttribute('aria-selected', String(m === n))); } }, onclick: () => x.tu() }, x.el || ic(x.icon), h('span', x.t), x.k ? h('kbd', x.k) : '')));
      const r = (s && s.b === b && s.r.getClientRects()[0]) || EL.get(b.i).querySelector('.ntext,hr').getBoundingClientRect(), m = popup.el.getBoundingClientRect(), unten = r.bottom + 8 + m.height < innerHeight || r.top < m.height + 16;
      popup.el.style.left = Math.max(8, Math.min(innerWidth - m.width - 8, r.left)) + 'px'; popup.el.style.top = (unten ? Math.min(r.bottom + 8, innerHeight - m.height - 8) : r.top - m.height - 8) + 'px';
    };
    const ersetzeP = (neu) => { const b = find(popup.i), s = auswahl(), von = popup.von, leer = popup.knopf && !klar(b.t); zuP(); schritt(); const bis = s && s.b === b ? s.a : nLang(b); b.t = leer ? pack(neu) : tausche(b.t, von, bis, neu); male(); setz(b.i, (leer ? 0 : von) + klar(neu).length); merke(); };
    const nimm = (a) => {
      const b = find(popup.i); if (!(popup.knopf && !klar(b.t))) ersetzeP([]); else { zuP(); schritt(); }
      if (a === 'bi') { bildWahl(b); return; }
      if (a === 'ta') { const t = neuB('ta', '', { z: [['', '', ''], ['', '', ''], ['', '', '']], k: 1 }), i = idx(b); if (!klar(b.t)) B.splice(i, 1, t); else B.splice(i + 1, 0, t); if (B[B.length - 1] === t) B.push(neuB('p')); male(); zelleAuf(t, 0, 0); merke(); return; }
      if (a === 'tr') { const p = neuB('p'); if (!klar(b.t)) { b.a = 'tr'; B.splice(idx(b) + 1, 0, p); } else B.splice(idx(b) + 1, 0, neuB('tr'), p); male(); setz(p.i, 0); merke(); return; }
      if (!klar(b.t) || a === 'p') { b.a = a; male(); setz(b.i, 'ende'); } else { const n = neuB(a, '', b.e ? { e: b.e } : {}); B.splice(idx(b) + 1 + (b.zu ? unter(b).length : 0), 0, n); male(); setz(n.i, 0); }
      merke();
    };
    const tasteP = (e) => {
      const l = popup.l || []; if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); zuP(); return true; }
      if (!l.length) return false;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); popup.pfeil = true; popup.an = popup.an < 0 ? 0 : (popup.an + (e.key === 'ArrowDown' ? 1 : -1) + l.length) % l.length; [...popup.el.children].forEach((c, m) => { c.setAttribute('aria-selected', String(m === popup.an)); if (m === popup.an) c.scrollIntoView({ block: 'nearest' }); }); return true; }
      if ((e.key === 'Enter' || e.key === 'Tab') && l[popup.an]) { e.preventDefault(); l[popup.an].tu(); return true; }
      return false;
    };

    /* Ein echtes To-do aus einer Zeile. Solange du den Titel tippst, ist die Zeile ein Entwurf (neu: was sie vorher war, vor: die Zeile, hinter der „/todo “ stand). */
    const lass = (b) => { delete b.neu; delete b.vor; delete b.w; b.a = 'p'; b.ok = 0; }, entwirf = (b, was) => { meine.add(b.i); b.neu = b.a; if (was) b.w = was; b.a = 'ck'; b.ok = 0; b.zu = 0; male(); setz(b.i, 0); };
    // was: leer (To-do), t (Termin) oder w (To-do zum Nachfassen)
    const mach = (was, l, w) => (was === 't' ? terminDraus(l[0], w) : todoAus(l, was ? Object.assign({ warten: true }, w) : w));
    // „davor /todo dahinter“: Davor bleibt Text, dahinter ist der Titel. „davor /todo“ mit Enter meint die Zeile selbst.
    const ab = (was, b, von, bis, enter) => {
      zuP(); schritt(); const davor = pack(schneide(b.t, 0, von)), dahinter = pack(schneide(b.t, bis, Infinity)), D = klar(davor).trim(), H = klar(dahinter).trim(); let n = b;
      if (enter && D && !H) { b.t = davor; mach(was, [b], { weiter: 'enter', schon: true }); return; }
      if (D) { b.t = davor; n = neuB(LISTE.includes(b.a) && b.a !== 'au' ? b.a : 'p', '', b.e ? { e: b.e } : {}); B.splice(idx(b) + 1, 0, n); if (!H) n.vor = b.i; }
      n.t = dahinter; if (H) mach(was, [n], { weiter: 'enter', schon: true, getippt: true }); else { entwirf(n, was); merke(); }
    };
    // Wo es nach einer Zeile weitergeht, die zu etwas anderem wurde: in der nächsten, oder in einer neuen darunter
    const danach = (z, wie, w) => { if (!w.weiter) return null; const v = B[idx(z) + 1]; if (v && (w.weiter === 'tipp' ? !tot(v) && !OHNET.includes(v.a) && !EL.get(v.i).hidden : v.a === 'p' && !klar(v.t))) return v; const n = neuB(LISTE.includes(wie) && wie !== 'au' ? wie : 'p', '', z.e ? { e: z.e } : {}); B.splice(idx(z) + 1, 0, n); return n; };
    // Steht ein Tag in der Zeile, liegt der Termin sofort im Kalender. Sonst geht seine Seite auf, und du wählst ihn dort. In der Zeile bleibt der Verweis.
    const terminDraus = (b, w) => {
      if (!b || OHNET.includes(b.a) || echt(b)) return; if (!w.schon) schritt(); if (!klar(b.t).trim()) { entwirf(b, 't'); merke(); return; }
      const E = A.terminAusZeile(b.t, o.seite(), { aus: o.aus ? o.aus() : '', tag: o.tag ? o.tag() : '', getippt: w.getippt || !!b.neu, zeile: b.i }), wie = b.neu || b.a; wahl.clear();
      const rein = () => { const x = find(b.i), k = 'termin:' + E.id; if (!x) return; lass(x); x.a = wie; x.t = [[A.z.termine[E.id].t, '', k]]; V.td.set(k, { j: JSON.stringify(A.z.termine[E.id]) }); const n = danach(x, wie, w); male(); if (n) setz(n.i, w.weiter === 'tipp' ? 'ende' : 0); merke(); };
      if (E.d) { A.tu('Termin angelegt', () => { A.terminAus(E); rein(); }, { male: !w.still }); if (w.still) setTimeout(A.male, 350); return; }
      if (b.neu) { lass(b); b.a = wie; male(); merke(); } if (w.still) return; // ohne Tag bleibt es beim Text
      A.terminFrage(null, Object.assign(E, { d: A.heute(), bis: E.z && E.min ? A.uhr((A.min(E.z) + E.min) % 1440).padStart(5, '0') : '' }), (gut) => { if (gut && root.isConnected && A.z.termine[E.id]) { schritt(); rein(); } else if (find(b.i)) setz(b.i, 'ende'); });
    };
    // weiter: 'enter' schreibt in einer neuen Zeile darunter weiter, 'tipp' in der nächsten, die schon da ist. still: Die Seite zeichnet sich erst danach neu, sonst ginge der Klick verloren, der die Zeile verlassen hat.
    const todoAus = (l, w) => {
      l = l.filter((b) => b && !OHNET.includes(b.a) && !echt(b)); const voll = l.filter((b) => klar(b.t).trim()); if (!l.length) return; if (!w.schon) schritt();
      if (!voll.length) { entwirf(l[0], w.warten ? 'w' : ''); merke(); return; } const z = voll[voll.length - 1], wie = z.neu || z.a; wahl.clear();
      A.tu(voll.length > 1 ? voll.length + ' To-dos angelegt' : 'To-do angelegt', () => {
        voll.forEach((b, i) => { const ok = b.a === 'ck' && !b.neu && b.ok, id = A.todoAusZeile(b.t, o.seite(), { aus: o.aus ? o.aus() : '', tag: o.tag ? o.tag() : '', getippt: w.getippt || !!b.neu, nr: i, zeile: b.i, warten: w.warten }), t = A.z.todos[id]; if (ok) A.erledige(t); if (w.notiz) t.notiz = A.nb(t.notiz).concat(w.notiz); V.td.set(id, { j: JSON.stringify(t) }); lass(b); b.a = 'ck'; b.zu = 0; b.td = id; b.t = t.t; if (ok) b.ok = 1; });
        const n = danach(z, wie, w); male(); if (n) setz(n.i, w.weiter === 'tipp' ? 'ende' : 0); merke();
      }, { male: !w.still }); if (w.still) setTimeout(A.male, 350);
    };
    // Verlässt du die Zeile oder schließt die Seite, ist der Titel fertig
    api.fertig = () => B.filter((b) => b.neu && meine.has(b.i)).forEach((b) => { if (klar(b.t).trim()) { mach(b.w, [b], { still: true }); return; } if (find(b.vor)) B.splice(idx(b), 1); else lass(b); male(); merke(); });

    /* Bilder und PDFs */
    const leereZ = (b) => b && b.a === 'p' && !b.neu && !klar(b.t), rein = (b, nach) => { schritt(); B.splice(nach ? idx(nach) + (leereZ(nach) ? 0 : 1) : B.length, 0, b); if (B[B.length - 1] === b) B.push(neuB('p')); male(); return b; }, raus = (i) => { const x = find(i); if (!x) return; B.splice(idx(x), 1); if (!B.length) B = [neuB('p')]; male(); merke(); };
    const bildRein = (datei, nach) => { const b = rein(neuB('bi'), nach); A.bildHoch(datei).then((r) => { const x = find(b.i); if (x) { x.u = r.u; x.v = r.v; male(); merke(); } }).catch(() => { raus(b.i); A.sag('Das Bild ließ sich nicht speichern.'); }); return b; };
    const pdfRein = (datei, nach) => { const b = rein(neuB('bi', datei.name || 'Dokument.pdf', { v: 'pdf' }), nach); A.pdfNimm(datei, (u) => { const x = find(b.i); if (x) { x.u = u; male(); merke(); } }).catch((e) => { raus(b.i); A.sag(A.PDFWORT[e.message] || A.PDFWORT.nicht); }); return b; };
    const dateien = (l, nach) => { let v = nach || (leereZ(B[B.length - 1]) ? B[B.length - 1] : null); l.forEach((f) => { const p = f.type === 'application/pdf' || /\.pdf$/i.test(f.name || ''); if (!p && !/^image\//.test(f.type)) { A.sag(A.PDFWORT.art); return; } const b = (p ? pdfRein : bildRein)(f, v); if (!leereZ(v)) v = b; }); };
    // Ein PDF aus der Notiz, am Laptop liegt es daneben. Ein Zitat oder To-do daraus kommt unter seine Karte (i), hinter das, was von dort schon da ist, ohne Karte hinter das letzte Zitat.
    const pdfAuf = (u, seite, i) => {
      if (!u) return; const bei = root.closest('dialog.todob'), davon = (b) => JSON.stringify(b.t || '').includes('pdf:' + u), daneben = () => bei && bei.lesen;
      const unterK = () => { const x = i && find(i); let n = x ? idx(x) + 1 : B.reduce((m, b, j) => (davon(b) ? j + 1 : m), 0); if (!n) { n = B.length; while (n && leereZ(B[n - 1])) n -= 1; } while (B[n] && (B[n].td || (B[n].a === 'zi' && davon(B[n])))) n += 1; return n; };
      const rein2 = (z, danach) => { schritt(); B.splice(unterK(), 0, z); if (B[B.length - 1] === z) B.push(neuB('p')); male(); danach(); const e = daneben() && EL.get(z.i); if (e) e.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
      A.dateiAuf(u, Object.assign({ seite: seite, bei: bei }, o.fest ? {} : {
        zitat: (t, s) => rein2(A.pdfZitat(u, t, s), () => { merke(); if (!daneben()) A.sag('Steht jetzt in der Notiz'); }), // daneben siehst du es selbst
        todo: o.seite ? (t, s) => { const z = neuB('p', A.pdfTitel(t)); rein2(z, () => todoAus([z], { schon: true, getippt: true, notiz: [A.pdfZitat(u, t, s)] })); } : null }));
    };
    api.anhang = () => bildWahl(null); api.dateien = dateien;
    // Eine Änderung von außen in einem Schritt: f bekommt die Zeilen und gibt die neuen zurück. Es kommt keine Tastatur, nur der Blick geht dorthin, wo etwas dazukam.
    api.mach = (f) => {
      schritt(); const da = new Set(B.map((b) => b.i)); while (B.length > 1 && leereZ(B[B.length - 1])) B.pop(); if (B.length === 1 && leereZ(B[0])) B = [];
      B = f(B).map((b) => (b.i ? b : Object.assign({ i: A.neu() }, b))); if (!B.length) B = [neuB('p')]; wahl.clear(); male(); merke(); const n = B.find((b) => !da.has(b.i)), e = n && EL.get(n.i); if (e) e.scrollIntoView({ block: 'center', behavior: 'smooth' });
    };
    api.zurueck = () => spring(rueck, vor); api.wieder = () => spring(vor, rueck);
    // Zeilen von außen, unten an die Notiz. antworte: Die Schreibmarke steht danach in der ersten leeren Zeile, hinter einer Frage in ihrer Antwort.
    api.dazu = (l, antworte) => {
      schritt(); while (B.length && leereZ(B[B.length - 1])) B.pop(); const n = l.map((b) => Object.assign({}, b, { i: A.neu() })); B.push(...n); const f = n[n.length - 1]; let ziel = antworte && n.find((b) => b.a === 'p' && !klar(b.t));
      if (antworte && f.a === 'fr') { ziel = neuB('p', '', { e: (f.e || 0) + 1 }); B.push(ziel); } if (!ziel) { ziel = neuB('p'); B.push(ziel); } male(); setz(ziel.i, 0); merke();
    };
    // Von Hand: Ein neues Blatt kommt unter die Zeile, ein vorhandenes geht zum Weiterschreiben auf. Jedes Mal entsteht ein neues Dokument, so holt „Rückgängig“ das alte wieder.
    const handAuf = (b, nach) => {
      const nr = A.neu(), a = document.activeElement; let i = b && b.i, mein = b ? b.u : '', da = false; zuP(); if (a && root.contains(a)) a.blur();
      A.handBlatt(b && HAND(b.u), {
        merke: (D) => {
          let x = i && find(i); const fremd = x && x.u !== mein && x; if (fremd) { if (!D) return; x = null; } // Auf dem anderen Gerät ging es auch weiter: Dann bleiben beide Blätter
          if (!da) { schritt(); da = true; } if (D) A.z.x['bild_' + nr] = D; mein = nr;
          if (D && x) x.u = nr; else if (D) { x = neuB('bi', '', { u: nr }); i = x.i; const v = fremd || (nach && find(nach.i)), n = v ? idx(v) : B.length - 1, leer = B[n] && B[n].a === 'p' && !klar(B[n].t) && !B[n].neu; B.splice(leer ? n : n + 1, leer ? 1 : 0, x); if (B[B.length - 1] === x) B.push(neuB('p')); }
          else if (x) { B.splice(idx(x), 1); if (!B.length) B = [neuB('p')]; }
          male(); merke(); A.sichern();
        },
        zu: () => { const e = i && EL.get(i); if (e) e.scrollIntoView({ block: 'nearest' }); }
      });
    };
    api.stift = () => handAuf(null, null);
    const bildWahl = (b) => { const f = h('input', { type: 'file', accept: 'image/*,application/pdf', multiple: true, class: 'versteckt', onchange: () => { const l = [...f.files]; f.remove(); dateien(l, b && find(b.i)); } }); root.append(f); f.click(); };

    /* Ganze Blöcke auswählen, wie in Notion */
    const waehle = (ids) => { wahl.clear(); ids.forEach((i) => wahl.add(i)); getSelection().removeAllRanges(); root.focus({ preventScroll: true }); male(); maleLeiste(); };
    const bereich = (a, b) => { const l = sichtbar().map((x) => x.i), i = l.indexOf(a), j = l.indexOf(b); return l.slice(Math.min(i, j), Math.max(i, j) + 1); };
    const blockTaste = (e) => {
      const l = B.filter((b) => wahl.has(b.i)), s = sichtbar(), k = e.key, strg = e.ctrlKey || e.metaKey;
      if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); const b = l[l.length - 1]; wahl.clear(); male(); if (b && !tot(b)) setz(b.i, 'ende'); return; }
      if (k === 'Backspace' || k === 'Delete') { e.preventDefault(); weg(l); return; }
      if (k === 'Enter' && !strg) { e.preventDefault(); if (l.length === 1 && echt(l[0])) { A.todoFrage(l[0].td); return; } if (l.length === 1 && istPdf(l[0])) { pdfAuf(l[0].u, 0, l[0].i); return; } const b = l.find((x) => !tot(x)); wahl.clear(); male(); if (b) setz(b.i, 'ende'); return; }
      if (k === 'Enter' && o.seite && l.some((b) => klar(b.t).trim() && !OHNET.includes(b.a) && !echt(b))) { e.preventDefault(); todoAus(l, {}); return; }
      if (k === 'Tab') { e.preventDefault(); einzug(l, e.shiftKey ? -1 : 1); return; }
      if (strg && k.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) spring(vor, rueck); else spring(rueck, vor); return; }
      if (strg && k.toLowerCase() === 'd') { e.preventDefault(); waehle(doppelt(l).map((b) => b.i)); return; }
      if (strg && k.toLowerCase() === 'a') { e.preventDefault(); waehle(B.map((b) => b.i)); return; }
      if (k === 'ArrowUp' || k === 'ArrowDown') {
        e.preventDefault(); const r = k === 'ArrowUp' ? -1 : 1; if (strg && e.shiftKey) { schieb(l, r); return; }
        const rand = r < 0 ? l[0] : l[l.length - 1]; if (e.shiftKey) { api.kopf = api.kopf && wahl.has(api.kopf) ? api.kopf : rand.i; api.anker = api.anker && wahl.has(api.anker) ? api.anker : (r < 0 ? l[l.length - 1] : l[0]).i; const n = s[s.findIndex((b) => b.i === api.kopf) + r]; if (n) { api.kopf = n.i; waehle(bereich(api.anker, n.i)); } } else { const n = s[s.indexOf(rand) + r]; if (n) { api.anker = api.kopf = n.i; waehle([n.i]); } }
      }
    };

    /* Ziehen am Griff */
    const greif = (e, i) => {
      if (e.button) return; e.preventDefault(); const y0 = e.clientY, x0 = e.clientX, knopf = e.currentTarget; let an = false, ziel = null; const strich = h('div.nstrich');
      const l = wahl.has(i) && wahl.size > 1 ? B.filter((b) => wahl.has(b.i)) : [find(i)], f = new Set(l.flatMap((b) => [b].concat(unter(b)))), roller = root.closest('.blatt-in, .rolle, .wo, .inhalt');
      const zieh = (g) => {
        if (!an && Math.hypot(g.clientY - y0, g.clientX - x0) < 5) return;
        if (!an) { an = true; f.forEach((b) => { const el = EL.get(b.i); if (el) el.classList.add('zieht'); }); liste.append(strich); root.classList.add('schiebt'); }
        if (roller) { const r = roller.getBoundingClientRect(); if (g.clientY < r.top + 36) roller.scrollTop -= 9; else if (g.clientY > r.bottom - 36) roller.scrollTop += 9; }
        const s = sichtbar().filter((b) => !f.has(b)); let nach = null, o0 = liste.getBoundingClientRect().top, y = 0; s.forEach((b) => { const r = EL.get(b.i).getBoundingClientRect(); if (g.clientY > r.top + r.height / 2) { nach = b; y = r.bottom - o0; } });
        ziel = { nach: nach }; strich.style.top = (nach ? y : (s[0] ? EL.get(s[0].i).getBoundingClientRect().top - o0 : 0)) + 'px'; strich.style.setProperty('--e', nach ? (nach.a === 'au' && !nach.zu ? (nach.e || 0) + 1 : nach.e || 0) : 0);
      };
      const los = () => {
        removeEventListener('pointermove', zieh); removeEventListener('pointerup', los); removeEventListener('pointercancel', los); strich.remove(); root.classList.remove('schiebt'); f.forEach((b) => { const el = EL.get(b.i); if (el) el.classList.remove('zieht'); });
        if (!an) { mehrMenue(knopf, l); return; } if (!ziel) return;
        schritt(); const k = B.filter((b) => f.has(b)), n = B.filter((b) => !f.has(b)), v = ziel.nach, d = (v ? (v.a === 'au' && !v.zu ? (v.e || 0) + 1 : v.e || 0) : 0) - (k[0].e || 0);
        k.forEach((b) => { const x = Math.max(0, Math.min(MAXE, (b.e || 0) + d)); if (x) b.e = x; else delete b.e; }); let p = v ? n.indexOf(v) + 1 : 0; if (v && v.a === 'au' && v.zu) while (n[p] && (n[p].e || 0) > (v.e || 0)) p += 1; n.splice(p, 0, ...k); B = n; male(); merke();
      };
      addEventListener('pointermove', zieh); addEventListener('pointerup', los); addEventListener('pointercancel', los);
    };
    const mehrMenue = (knopf, l) => { const b = l[0], T = echt(b); A.menue(knopf, [T && { icon: 'circle-check', t: 'To-do öffnen', tu: () => A.todoFrage(b.td) }, istPdf(b) && { icon: 'file-text', t: 'PDF öffnen', tu: () => pdfAuf(b.u, 0, b.i) }, o.seite && !T && !OHNET.includes(b.a) && { icon: 'circle-check', t: l.length > 1 ? 'To-dos daraus' : 'To-do daraus', k: 'Strg ↵', tu: () => todoAus(l, {}) }, o.seite && !T && l.length < 2 && !OHNET.includes(b.a) && { icon: 'calendar-plus', t: 'Termin daraus', k: '/termin', tu: () => terminDraus(b, {}) }, o.seite && !T && !OHNET.includes(b.a) && { icon: 'hourglass', t: 'Warten auf', k: '/warten', tu: () => todoAus(l, { warten: true }) }, o.seite && { icon: 'arrow-right', t: 'Verschieben nach …', tu: () => verschieb(l) }, !T && !OHNET.includes(b.a) && { icon: 'type', t: 'Umwandeln in …', tu: () => { if (!wahl.size) setz(b.i, 'ende'); oeffne('arten', b, 0, false, true); } }, !T && !istPdf(b) && { icon: 'copy', t: 'Verdoppeln', k: 'Strg D', tu: () => { const k = doppelt(l); if (!tot(k[0])) setz(k[0].i, 'ende'); } }, { icon: 'arrow-up', t: 'Nach oben', tu: () => schieb(l, -1) }, { icon: 'arrow-down', t: 'Nach unten', tu: () => schieb(l, 1) }, '-', { icon: 'trash-2', t: T ? 'Aus der Notiz nehmen' : 'Löschen', rot: true, tu: () => weg(l) }]); };

    /* Leiste über markiertem Text */
    let leiste = null, linkAuf = null;
    const leisteWeg = () => { if (leiste) { leiste.remove(); leiste = null; linkAuf = null; } };
    const maleLeiste = () => {
      if (o.fest) return; const s = auswahl(); if (linkAuf) return;
      if (!s || s.a === s.z || !root.contains(document.activeElement) || s.b.a === 'co') { leisteWeg(); return; }
      if (!leiste) { leiste = h('div.nleiste.glas', { role: 'toolbar', 'aria-label': 'Text gestalten', onpointerdown: (e) => { if (!e.target.closest('input')) e.preventDefault(); } }); (root.closest('dialog[open]') || A.wurzel()).append(leiste); }
      const kn = (icon, t, tu, an) => h('button', { type: 'button', tabindex: -1, 'aria-label': t, title: t, 'aria-pressed': String(!!an), onclick: tu }, ic(icon)), hat = (m) => ueberall(s.b.t, s.a, s.z, m), link = (schneide(s.b.t, s.a, s.z).find((x) => x[2]) || [])[2];
      leiste.replaceChildren(kn('bold', 'Fett (Strg B)', () => markiere('b'), hat('b')), kn('italic', 'Kursiv (Strg I)', () => markiere('i'), hat('i')), kn('underline', 'Unterstrichen (Strg U)', () => markiere('u'), hat('u')), kn('strikethrough', 'Durchgestrichen', () => markiere('s'), hat('s')), kn('code', 'Code (Strg E)', () => markiere('c'), hat('c')), kn('highlighter', 'Markieren', () => markiere('m'), hat('m')), kn('link', 'Link (Strg K)', () => linkFeld(s, link), !!link));
      const r = s.r.getBoundingClientRect(), m = leiste.getBoundingClientRect(), grob = matchMedia('(pointer:coarse)').matches; leiste.style.left = Math.max(8, Math.min(innerWidth - m.width - 8, r.left + r.width / 2 - m.width / 2)) + 'px'; leiste.style.top = (grob || r.top < m.height + 14 ? Math.min(innerHeight - m.height - 8, r.bottom + 10) : r.top - m.height - 9) + 'px';
    };
    const linkFeld = (s, alt) => {
      linkAuf = s; const ein = h('input', { type: 'text', inputmode: 'url', placeholder: 'https://', 'aria-label': 'Adresse', value: /^https?:/.test(alt || '') ? alt : '', onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); fertig(); } if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); leisteWeg(); setz(s.b.i, s.a, s.z); } } });
      const fertig = () => { let u = ein.value.trim(); if (u && !/^https?:/i.test(u)) u = 'https://' + u; linkAuf = null; leisteWeg(); if (u && !A.linkOk(u)) { A.sag('Das ist keine Adresse.'); return; } verlinke(find(s.b.i), s.a, s.z, u); };
      leiste.replaceChildren(ein, h('button', { type: 'button', 'aria-label': 'Link setzen', title: 'Link setzen', onclick: fertig }, ic('check')), alt ? h('button', { type: 'button', 'aria-label': 'Link entfernen', title: 'Link entfernen', onclick: () => { linkAuf = null; leisteWeg(); verlinke(find(s.b.i), s.a, s.z, ''); } }, ic('unlink')) : ''); ein.focus();
    };

    /* Am Handy: eine Reihe Knöpfe statt der Kürzel */
    const jetzt = () => { const s = auswahl(); return s ? s.b : null; };
    const hand = o.fest ? '' : h('div.nhand', { role: 'toolbar', 'aria-label': 'Blöcke', onpointerdown: (e) => { if (e.target.closest('button')) e.preventDefault(); } }, (o.seite ? [['circle-check', 'To-do', (b) => { if (b.neu) { lass(b); male(); setz(b.i, 'ende'); merke(); } else todoAus([b], { weiter: 'tipp' }); }]] : []).concat([['plus', 'Mehr einfügen', (b) => oeffne('arten', b, 0)], ['signature', 'Von Hand schreiben', (b) => handAuf(null, b)], ['square-check', 'Checkbox', (b) => { wandle([b], b.a === 'ck' ? 'p' : 'ck'); setz(b.i, 'ende'); }], ['list', 'Aufzählung', (b) => { wandle([b], b.a === 'li' ? 'p' : 'li'); setz(b.i, 'ende'); }], ['heading-2', 'Überschrift', (b) => { wandle([b], b.a === 'h2' ? 'p' : 'h2'); setz(b.i, 'ende'); }], ['paperclip', 'Bild oder PDF', (b) => bildWahl(b)], ['undo-2', 'Rückgängig', () => spring(rueck, vor)], ['indent-increase', 'Einrücken', (b) => { const s = auswahl(); einzug([b], 1); setz(b.i, s ? s.a : 'ende'); }], ['indent-decrease', 'Ausrücken', (b) => { const s = auswahl(); einzug([b], -1); setz(b.i, s ? s.a : 'ende'); }]]).map((x) => h('button' + (x[1] === 'To-do' ? '.ntodo' : ''), { type: 'button', tabindex: -1, 'aria-label': x[1], title: x[1], onclick: () => { const b = jetzt() || B.filter((y) => !tot(y)).pop(); if (b) x[2](b); } }, ic(x[0]), x[1] === 'To-do' ? h('span', x[1]) : '')));

    /* Ereignisse */
    if (!o.fest) {
      root.addEventListener('beforeinput', (e) => {
        const s = auswahl(); if (!s) return; const t = e.inputType, b = s.b;
        if (t === 'insertParagraph') { e.preventDefault(); if (popup && popup.l && popup.l[popup.an]) { popup.l[popup.an].tu(); return; } zuP(); enter(b, s.a, s.z); return; }
        if (t === 'insertLineBreak') { e.preventDefault(); schritt(); b.t = tausche(b.t, s.a, s.z, '\n'); male(); setz(b.i, s.a + 1); merke(); return; }
        if (t === 'historyUndo' || t === 'historyRedo') { e.preventDefault(); if (t === 'historyUndo') spring(rueck, vor); else spring(vor, rueck); return; }
        if (/^format/.test(t)) { const m = { formatBold: 'b', formatItalic: 'i', formatUnderline: 'u', formatStrikeThrough: 's' }[t]; if (s.a !== s.z || !m) { e.preventDefault(); if (m) markiere(m); } return; }
        if (/^delete\w+Backward$/.test(t) && !s.a && !s.z) { e.preventDefault(); rueckwaerts(b); return; }
        if (/^delete\w+Forward$/.test(t) && s.a === s.z && s.a === nLang(b)) { e.preventDefault(); vorwaerts(b); return; }
        if (t === 'insertFromDrop') { e.preventDefault(); return; }
        if (t !== 'insertFromPaste') schritt('tippen');
      });
      const gelesen = (el, taste) => { const b = find(el.dataset.i); if (!b) return; const war = !klar(b.t).trim(); b.t = lies(el); EL.get(b.i).t0 = bild(b.t); el.classList.toggle('leer', !klar(b.t)); leerPruefen(); if (b.e && war !== !klar(b.t).trim()) male(); // eine Antwort: Die Frage darüber ist beantwortet
        if (taste != null) { if (kuerzel(b, taste)) return; const s = auswahl(), v = s && s.b === b ? klar(b.t).slice(0, s.a) : ''; if (popup && popup.art === 'arten') zuP(); if (popup) maleP(); else if (b.a !== 'co' && /(^|\s)[/@]$/.test(v) && ((taste === '/' && !b.neu) || taste === '@')) oeffne(v.slice(-1), b, s.a - 1); } merke(); };
      root.addEventListener('input', (e) => { const el = e.target.closest && e.target.closest('.ntext'); if (el) gelesen(el, e.isComposing ? null : (e.data || '').slice(-1)); }); // ein Vorschlag der Handytastatur kommt samt Leerzeichen am Stück
      root.addEventListener('compositionend', (e) => { const el = e.target.closest && e.target.closest('.ntext'); if (el) gelesen(el, (e.data || '').slice(-1)); });
      root.addEventListener('keydown', (e) => {
        if (e.isComposing || e.keyCode === 229) return;
        if (e.target.closest && e.target.closest('.nvor input, .nvor button')) return;
        if (popup && tasteP(e)) return;
        const strg = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
        if (wahl.size) { blockTaste(e); return; }
        const s = auswahl(); if (!s) return; const b = s.b, vis = sichtbar(), n = vis.indexOf(b);
        if (strg && !e.altKey && k === 'z') { e.preventDefault(); e.stopPropagation(); if (e.shiftKey) spring(vor, rueck); else spring(rueck, vor); return; }
        if (strg && !e.altKey && k === 'y') { e.preventDefault(); e.stopPropagation(); spring(vor, rueck); return; }
        if (strg && !e.altKey && !e.shiftKey && 'biue'.includes(k)) { e.preventDefault(); markiere(k === 'e' ? 'c' : k); return; }
        if (strg && e.shiftKey && (k === 's' || k === 'x')) { e.preventDefault(); markiere('s'); return; }
        if (strg && k === 'k' && s.a !== s.z) { e.preventDefault(); e.stopPropagation(); maleLeiste(); if (leiste) linkFeld(s, (schneide(b.t, s.a, s.z).find((x) => x[2]) || [])[2]); return; }
        if (strg && k === 'd') { e.preventDefault(); const d = doppelt([b]); setz(d[0].i, s.a); return; }
        if (strg && k === 'a' && (!nLang(b) || (s.a === 0 && s.z === nLang(b)))) { e.preventDefault(); waehle(B.map((x) => x.i)); return; }
        if (strg && k === 'enter' && o.seite && b.a !== 'au' && (b.a !== 'ck' || b.neu) && klar(b.t).trim()) { e.preventDefault(); mach(b.w, [b], { weiter: 'enter' }); return; }
        if (strg && k === 'enter') { if (b.a === 'ck' || b.a === 'au') { e.preventDefault(); schritt(); if (b.a === 'ck') b.ok = b.ok ? 0 : 1; else b.zu = b.zu ? 0 : 1; male(); merke(); } return; }
        if (strg && e.shiftKey && (k === 'arrowup' || k === 'arrowdown')) { e.preventDefault(); schieb([b], k === 'arrowup' ? -1 : 1); setz(b.i, s.a); return; }
        if (k === 'tab' && !strg && !e.altKey) { e.preventDefault(); einzug([b], e.shiftKey ? -1 : 1); setz(b.i, s.a); return; }
        if (k === 'backspace' && !s.a && !s.z) { e.preventDefault(); rueckwaerts(b); return; }
        if (strg || e.altKey) return;
        if (k === 'arrowleft' && !e.shiftKey && !s.a && !s.z) { const v = vis.slice(0, n).filter((x) => !tot(x)).pop(); if (v) { e.preventDefault(); setz(v.i, 'ende'); } return; }
        if (k === 'arrowright' && !e.shiftKey && s.a === s.z && s.a === nLang(b)) { const v = vis.slice(n + 1).find((x) => !tot(x)); if (v) { e.preventDefault(); setz(v.i, 0); } return; }
        if (k === 'arrowup' || k === 'arrowdown') {
          const q = s.r.cloneRange(); q.collapse(k === 'arrowup'); const c = q.getClientRects()[0], r = s.el.getBoundingClientRect(), zh = parseFloat(getComputedStyle(s.el).lineHeight) || 24, t = klar(b.t), hoch = k === 'arrowup';
          const rand = hoch ? (c ? c.top - r.top < zh * 0.8 : !t.slice(0, s.a).includes('\n')) : (c ? r.bottom - c.bottom < zh * 0.8 : !t.slice(s.z).includes('\n')); if (!rand) return;
          let z = hoch ? vis.slice(0, n).filter((x) => !tot(x)).pop() : vis.slice(n + 1).find((x) => !tot(x)); if (!z && !hoch && vis[n + 1] && !e.shiftKey) { z = neuB('p'); B.push(z); male(); } // unter dem letzten To-do geht es weiter
          if (e.shiftKey) { if (z) { e.preventDefault(); api.anker = b.i; api.kopf = z.i; waehle(bereich(b.i, z.i)); } return; }
          if (!z) { if (hoch && o.hoch) { e.preventDefault(); o.hoch(); } return; } e.preventDefault();
          if (z.a === 'ta') { setz(z.i, hoch ? 'ende' : 0); return; }
          const x = c ? c.left : r.left, ze = txt(z.i), zr = ze.getBoundingClientRect(), y = hoch ? zr.bottom - zh / 2 : zr.top + zh / 2, P = document.caretPositionFromPoint ? document.caretPositionFromPoint(x, y) : null, R = !P && document.caretRangeFromPoint ? document.caretRangeFromPoint(x, y) : null, kn = P ? P.offsetNode : R ? R.startContainer : null;
          if (kn && ze.contains(kn)) setz(z.i, stelleVon(ze, kn, P ? P.offset : R.startOffset)); else setz(z.i, x > zr.left + 40 ? 'ende' : 0);
        }
      });
      root.addEventListener('paste', (e) => {
        const c = e.clipboardData, s = auswahl(); if (!c || (!s && !wahl.size)) return; e.preventDefault(); const dl = [...(c.files || [])].filter((f) => /^image\/|\/pdf$/.test(f.type)), html = c.getData('text/html'), text = c.getData('text/plain');
        if (wahl.size) { const l = B.filter((b) => wahl.has(b.i)), i = idx(l[0]); if (dl.length && !text.trim()) { waehle([]); dateien(dl, l[l.length - 1]); return; } schritt(); B = B.filter((b) => !wahl.has(b.i)); const n = (html ? ausHtml(html) : A.nAusText(text)); B.splice(i, 0, ...(n.length ? n : [neuB('p')])); waehle([]); setz((n[n.length - 1] || B[i]).i, 'ende'); merke(); return; }
        const b = s.b; if (dl.length && !text.trim()) { dateien(dl, b); return; } schritt();
        if (b.a === 'co') { b.t = tausche(b.t, s.a, s.z, text); male(); setz(b.i, s.a + text.length); merke(); return; }
        if (s.a !== s.z && A.linkOk(text.trim())) { verlinke(b, s.a, s.z, text.trim()); return; }
        let l = html && ![...c.types].some((x) => /notion/i.test(x)) ? ausHtml(html) : []; if (!l.length) l = A.nAusText(text); if (!l.length) return;
        if (l.length === 1 && l[0].a === 'p') { const vorn = /^\s/.test(text) && !html ? ' ' : '', hinten = /\s$/.test(text) && !html ? ' ' : '', n = [[vorn, '']].concat(stuecke(l[0].t), [[hinten, '']]).filter((x) => x[0]); b.t = tausche(b.t, s.a, s.z, n); male(); setz(b.i, s.a + klar(n).length); merke(); return; }
        const rechts = pack(schneide(b.t, s.z, Infinity)), e0 = b.e || 0; b.t = pack(schneide(b.t, 0, s.a)); l.forEach((x) => { const y = Math.min(MAXE, (x.e || 0) + e0); if (y) x.e = y; });
        let i = idx(b) + 1; if (!klar(b.t)) { B.splice(idx(b), 1); i -= 1; } else if (l[0].a === 'p') { b.t = pack(stuecke(b.t).concat(stuecke(l.shift().t))); }
        B.splice(i, 0, ...l); const z = l[l.length - 1] || b, n = nLang(z); if (klar(rechts)) { if (OHNET.includes(z.a) || z.a === 'co') B.splice(idx(z) + 1, 0, neuB('p', rechts)); else z.t = pack(stuecke(z.t).concat(stuecke(rechts))); } male(); setz(z.i, n); merke(); if (o.rein) o.rein(l.length);
      });
      const kopiere = (e) => { if (!wahl.size) return; e.preventDefault(); const l = familie(B.filter((b) => wahl.has(b.i))).map(A.nEcht); e.clipboardData.setData('text/plain', A.nAlsText(l)); e.clipboardData.setData('text/html', alsHtml(l)); if (e.type === 'cut') weg(l); };
      root.addEventListener('copy', kopiere); root.addEventListener('cut', kopiere);
      root.addEventListener('dragover', (e) => { if ([...e.dataTransfer.types].includes('Files')) e.preventDefault(); });
      root.addEventListener('drop', (e) => { const l = [...e.dataTransfer.files]; e.preventDefault(); if (l.length) { const k = e.target.closest('.nb'); dateien(l, k ? find(k.dataset.i) : null); } });
      // Mit der Maus über mehrere Blöcke ziehen wählt ganze Blöcke
      root.addEventListener('pointerdown', (e) => {
        if (e.target.closest('.ngriff, .nvor, .nhand, .ntabfuss, .ntd, .nmach, .npdf, a, img')) return; if (wahl.size) { wahl.clear(); male(); }
        const k = e.target.closest('.nb'); if (!k) { if (e.target === root || e.target === liste) { const b = B[B.length - 1]; e.preventDefault(); if (b.a === 'p' && !klar(b.t)) setz(b.i, 0); else if (b.a !== 'p' || e.clientY > EL.get(b.i).getBoundingClientRect().bottom + 14) { const p = neuB('p'); B.push(p); male(); setz(p.i, 0); } else setz(b.i, 'ende'); } return; }
        if (e.pointerType !== 'mouse' || e.button) return; const von = k.dataset.i; let an = false;
        const zieh = (f) => { const u = document.elementFromPoint(f.clientX, f.clientY), z = u && u.closest && u.closest('.nb'); if (!z || !root.contains(z)) return; if (z.dataset.i !== von) an = true; if (an) { const l = bereich(von, z.dataset.i); api.anker = von; api.kopf = z.dataset.i; if (l.length !== wahl.size || !l.every((i) => wahl.has(i))) waehle(l); } };
        const los = () => { removeEventListener('pointermove', zieh); removeEventListener('pointerup', los); }; addEventListener('pointermove', zieh); addEventListener('pointerup', los);
      });
      root.addEventListener('focusout', () => setTimeout(() => { const a = document.activeElement; if (root.contains(a) || (leiste && leiste.contains(a)) || (popup && popup.el.contains(a))) return; if (!root.isConnected || a !== document.body || !popup) zuP(); leisteWeg(); if (wahl.size && a && a !== document.body) { wahl.clear(); male(); } root.classList.remove('dabei'); }, 0));
      // Ein Wechsel zu einem anderen Fenster zählt nicht, danach tippst du hier weiter
      root.addEventListener('focusout', (e) => { const el = e.target.closest && e.target.closest('.ntext'), b = el && find(el.dataset.i); if (b && b.neu && document.hasFocus() && !(e.relatedTarget && e.relatedTarget.closest('.verwirf'))) setTimeout(() => { if (b.neu && find(b.i) === b && root.isConnected && document.activeElement !== txt(b.i)) api.fertig(); }, 0); });
      root.addEventListener('focusin', () => root.classList.add('dabei'));
      const beob = () => { if (!root.isConnected) { document.removeEventListener('selectionchange', beob); beob.an = 0; leisteWeg(); zuP(); return; } if (root.contains(document.activeElement)) maleLeiste(); };
      api.hoere = () => { if (!beob.an) { beob.an = 1; document.addEventListener('selectionchange', beob); } }; root.addEventListener('focusin', api.hoere);
    }
    root.addEventListener('click', (e) => {
      const a = e.target.closest('a[data-u]'); if (!a || !getSelection().isCollapsed) return; e.preventDefault(); const u = a.dataset.u, [id, s] = u.startsWith('pdf:') ? u.slice(4).split('/') : [], p = id && B.find((b) => b.u === id);
      if (id) pdfAuf(id, +s || 1, p && p.i); else A.folgeLink(u);
    });

    api.el = root; api.fokus = (wo) => { if (o.fest) return; const l = B.filter((b) => !tot(b)); if (!l.length || (wo !== 'anfang' && tot(B[B.length - 1]))) { const p = neuB('p'); B.push(p); male(); setz(p.i, 0); } else if (wo === 'anfang') setz(l[0].i, 0); else setz(l[l.length - 1].i, 'ende'); };
    // Für das Neuzeichnen der Seite: wo die Schreibmarke steht, und wie sie wieder dorthin kommt
    api.wo = () => { const s = auswahl(), c = zelle(); return { w: [...wahl], i: s && s.b.i, n: s && idx(s.b), a: s && s.a, z: s && s.z, b: s && !klar(s.b.t) ? s.b : null, solo: B.length === 1, c: c && [c.b.i, c.y, c.x] }; };
    // Eine leere Zeile steht nicht im Gespeicherten. Stand die Schreibmarke gerade darin, kommt sie nach dem Zeichnen wieder.
    api.hin = (m) => { const w = m.w.filter(find); if (w.length) { waehle(w); return; } if (m.c) { const t = find(m.c[0]); if (t && t.a === 'ta') zelleAuf(t, m.c[1], m.c[2]); return; } if (m.b && !find(m.i)) { if (B.length === 1 && B[0].a === 'p' && !klar(B[0].t)) B = []; B.splice(m.solo ? B.length : Math.min(m.n, B.length), 0, Object.assign({}, m.b)); if (m.b.neu) meine.add(m.i); male(); } const b = find(m.i) || B[m.n]; if (b && !tot(b) && m.a != null) setz(b.i, m.a, m.z); };
    // Von außen geändert, etwa durch Rückgängig: neu laden, sofern sich wirklich etwas unterscheidet
    api.lade = (x) => { if (JSON.stringify(A.nb(x).length ? x : '') === stand || JSON.stringify(form(nbRoh(x))) === stand) { if (B.some((b) => b.td || istPdf(b) || stuecke(b.t).some((x) => TERMIN(x[2])))) male(); return; } const da = root.contains(document.activeElement), m = da && api.wo(); wahl.clear(); laden(x, true); male(); if (da) api.hin(m); };
    laden(o.b); if (hand && !o.unten) root.append(hand); api.hand = hand; root.append(liste); male(); root.nz = api;
    return root;
  };

  // Am Handy: Ist die Tastatur wieder zu, ist auch das Schreiben zu Ende. Dann stehen unten wieder die Knöpfe der Seite.
  let hoehe = innerHeight, breite = innerWidth;
  addEventListener('resize', () => { const a = document.activeElement, auf = innerWidth === breite && innerHeight - hoehe > 120; hoehe = innerHeight; breite = innerWidth; if (auf && matchMedia('(pointer:coarse)').matches && a && a.closest && a.closest('.nedit')) a.blur(); });

  /* ---------- Die Knöpfe unter dem Titel, bei To-dos, Terminen und Notizen. setz(Feld, Wert) ---------- */

  // Das echte Feld liegt unsichtbar über dem Knopf, so öffnet ein Tipp gleich den Kalender, die Uhr oder die Liste des Geräts
  const P = A.prop = {
    wahl: (k, name, icon, l, wert, setz, zahl) => {
      let w = l.find((x) => String(x[0]) === String(wert || '')); if (!w && wert && zahl) { w = [wert, A.dauer(wert)]; l = l.concat([w]).sort((a, b) => (+a[0] || 0) - (+b[0] || 0)); }
      return h('label.prop' + (wert ? '' : '.offen'), { title: name }, icon, h('span', wert && w ? w[1].replace(/^– /, '') : name), h('select', { 'aria-label': name, 'data-fk': 'pr' + k, onchange: (e) => setz(k, zahl ? +l[e.target.selectedIndex][0] || 0 : l[e.target.selectedIndex][0]) }, l.map((x) => h('option', { value: x[0], selected: String(x[0]) === String(wert || '') }, x[1]))));
    },
    feld: (k, name, icon, typ, wert, text, setz) => h('label.prop' + (wert ? '' : '.offen'), { title: name }, ic(icon), h('span', wert ? text : name), h('input', { type: typ, value: wert || '', 'aria-label': name, 'data-fk': 'pr' + k, onchange: (e) => setz(k, e.target.value) })),
    text: (k, name, icon, wert, setz, max) => { const breit = (t) => Math.max(name.length + 1, Math.min(max || 18, (t || '').length + 1)); return h('label.prop.wer' + (wert ? '' : '.offen'), { title: name }, ic(icon), h('input.kurz', { value: wert || '', placeholder: name, 'aria-label': name, size: breit(wert), 'data-fk': 'pr' + k, autocomplete: 'off', enterkeyhint: 'done', oninput: (e) => { e.target.size = breit(e.target.value); }, onkeydown: (e) => { if (A.pw(e)) e.target.blur(); }, onchange: (e) => setz(k, e.target.value.trim()) })); },
    // Der Name des Projekts führt auf seine Seite, der Pfeil daneben wechselt das Projekt. Die Inbox hat keine Seite, da bleibt es bei der Auswahl.
    projekt: (p, setz, zur, leer) => {
      const S = [['home', leer || 'Inbox']].concat(A.seitenWahl().filter((x) => x[0] !== 'home')); if (!S.some((x) => x[0] === p)) S.push([p, A.pname(p)]);
      const w = P.wahl('p', 'Projekt', h('i.dot'), S, p, setz); if (!zur || p === 'home' || !A.seite(p)) return w;
      return h('div.prop.zwei', h('button', { type: 'button', title: 'Zur Seite', 'data-fk': 'przu', onclick: zur }, h('i.dot'), h('span', A.pname(p)), ic('arrow-up-right')), h('label', { title: 'Projekt wechseln' }, ic('chevron-down'), w.querySelector('select')));
    },
    // Zeichnet neu und lässt den Fokus, wo er war
    mal: (kiste, ...l) => { const a = document.activeElement, fk = a && kiste.contains(a) ? a.dataset.fk : ''; kiste.replaceChildren(...l.filter(Boolean)); if (fk) { const e = [...kiste.querySelectorAll('[data-fk]')].find((x) => x.dataset.fk === fk); if (e) e.focus({ preventScroll: true }); } }
  };

  /* ---------- Ein To-do als Seite: Titel, Eigenschaften, Notiz ---------- */

  const MIN = [['', 'offen'], [5, '5 Minuten'], [10, '10 Minuten'], [15, '15 Minuten'], [30, '30 Minuten'], [45, '45 Minuten'], [60, '1 Stunde'], [90, '90 Minuten'], [120, '2 Stunden'], [180, '3 Stunden']], WDH = [['', 'nie'], ['tag', 'jeden Tag'], ['woche', 'jede Woche'], ['monat', 'jeden Monat']];
  A.todoFrage = (id, vor) => {
    if (id && A.schonOffen('t_' + id)) return null;
    const neu = !id, nr = id || A.neu(), entwurf = neu ? Object.assign({ t: '', p: 'home', d: '', z: '', min: 0, st: false, wdh: '', wer: '' }, vor || {}) : null, T = () => (neu ? entwurf : A.z.todos[id]);
    if (!T()) return null; let b, verworfen = false, alles = false;
    const setz = (k, v) => { if (neu) entwurf[k] = v; else A.tu('To-do geändert', () => { T()[k] = v; }); malP(); };
    const leise = (k, v) => { if (neu) entwurf[k] = v; else A.leise(k + id, () => { if (T()) { if (v === '' && k === 'notiz') delete T().notiz; else T()[k] = v; if (k === 'notiz') T().na = Date.now(); } }); }; // na: wann zuletzt an der Notiz geschrieben wurde
    const titel = h('textarea.tdtitel', { rows: 1, placeholder: 'Was ist zu tun?', 'aria-label': 'To-do', value: T().t, 'data-erst': neu ? 1 : null, oninput: (e) => { leise('t', e.target.value.replace(/\n/g, ' ')); hoch(); }, onkeydown: (e) => { if (e.isComposing) return; if (e.key === 'Enter') { e.preventDefault(); lies2(); if (e.ctrlKey || e.metaKey) { b.zu(); return; } ed.nz.fokus('anfang'); } else if (e.key === 'ArrowDown' && titel.selectionStart === titel.value.length) { e.preventDefault(); ed.nz.fokus('anfang'); } }, onblur: () => lies2() });
    const hoch = () => { titel.style.height = 'auto'; titel.style.height = titel.scrollHeight + 'px'; };
    // Beim Anlegen versteht der Titel „morgen 10 Uhr 30 min #uni“, sofern nichts von Hand gesetzt ist
    const lies2 = () => { if (!neu || !entwurf.t.trim()) return; const x = A.lies(entwurf.t, entwurf.p); if (x.t === entwurf.t.trim()) return; ['d', 'z', 'min', 'wdh'].forEach((k) => { if (x[k] && !entwurf[k]) entwurf[k] = x[k]; }); if (x.st) entwurf.st = true; if (x.zone && !entwurf.zone) entwurf.zone = x.zone; entwurf.p = x.p; entwurf.t = x.t; titel.value = x.t; hoch(); malP(); };
    const props = h('div.props', { role: 'group', 'aria-label': 'Eigenschaften' });
    const malP = () => {
      const t = T(); if (!t) { if (b) b.zu(); return; } if (b) b.el.className = b.el.className.replace(/ p-\w+/, ' p-' + A.farbe(t.p)); const da = (k) => alles || t[k];
      P.mal(props, P.projekt(t.p, setz, neu ? null : () => A.zumProjekt(T().p, { wort: 'Zurück zum To-do', auf: () => { if (T()) A.todoFrage(id); } })), P.feld('d', 'Tag', 'calendar-days', 'date', t.d, t.d ? (A.diff(t.d) >= 0 && A.diff(t.d) < 2 ? A.wann(t.d).replace(/^./, (x) => x.toUpperCase()) : A.dat(t.d)) : '', setz), da('z') ? P.feld('z', 'Uhrzeit', 'clock', 'time', t.z, t.z ? A.uhrText(t) + ' Uhr' : '', setz) : '', da('min') ? P.wahl('min', 'Dauer', ic('hourglass'), MIN, t.min, setz, true) : '', da('wdh') ? P.wahl('wdh', 'Wiederholen', ic('repeat'), WDH, t.wdh, setz) : '', da('wer') ? P.text('wer', 'Wer', 'user', t.wer, setz) : '',
        h('button.prop' + (t.st ? '.an' : '.offen'), { type: 'button', 'aria-pressed': String(!!t.st), 'data-fk': 'prst', onclick: () => { if (neu) { entwurf.st = !entwurf.st; malP(); } else { A.tu('To-do geändert', () => A.stern(T(), !T().st)); malP(); } } }, ic('star'), h('span', t.st ? 'Heute wichtig' : 'Heute')), A.vertretungChip(t), !alles && !(t.z && t.min && t.wdh && t.wer) ? h('button.prop.offen.ic', { type: 'button', 'aria-label': 'Mehr Eigenschaften', title: 'Uhrzeit, Dauer, Wiederholen, Wer', onclick: () => { alles = true; malP(); } }, ic('plus')) : '');
    };
    const ed = A.nEditor({ b: T().notiz, name: 'Notiz', unten: true, platz: A.breit() ? 'Notiz schreiben, / für Überschrift, Checkbox, Liste und mehr' : 'Notiz schreiben', seite: () => (T() ? T().p : 'home'), aus: () => 't_' + nr, merke: (l) => leise('notiz', l), hoch: () => { titel.focus(); titel.selectionStart = titel.value.length; } });
    const loesch = () => { const t = T(); b.zu(); A.tu('To-do entfernt', () => { A.wegwerfen('todo', t.t, t); delete A.z.todos[id]; }, { sag: 'To-do entfernt' }); };
    const mail = () => A.nachricht({ art: 'notiz', dok: 't_' + id, todo: id, da: () => T(), zu: () => b.zu() });
    const menue = (e) => A.menue(e.currentTarget, [{ icon: 'copy', t: 'Verdoppeln', tu: () => { const k = A.klon(T()); ['id', 'ok', 'cl', 'vt'].forEach((x) => delete k[x]); if (Array.isArray(k.notiz)) k.notiz = A.nLos(k.notiz); k.nr = Date.now(); A.tu('To-do verdoppelt', () => A.neuesTodo(k), { sag: 'Kopie angelegt' }); } }, { icon: 'mail', t: 'Als Mail oder Nachricht', tu: mail }, { icon: 'file-text', t: 'Notiz als Text kopieren', tu: () => A.kopiere('# ' + T().t + '\n\n' + A.nAlsText(T().notiz), 'Notiz') }, { icon: 'file-down', t: 'Als PDF sichern', tu: () => A.pdfTodo(id) }, { icon: 'history', t: 'Frühere Fassungen', tu: () => A.versionen('t_' + id) }, !A.nLeer(T().notiz) && A.pinPunkt('t_' + id), T().ablage ? { icon: 'archive-restore', t: 'Aus dem Archiv holen', tu: () => A.tu('To-do zurückgeholt', () => { delete T().ablage; }, { sag: 'Wieder offen' }) } : { icon: 'archive', t: 'Weglegen ins Archiv', tu: () => { b.zu(); A.tu('To-do weggelegt', () => { A.z.todos[id].ablage = A.heute(); }, { sag: 'Liegt im Archiv' }); } }, '-', { icon: 'trash-2', t: 'In den Papierkorb', rot: true, tu: loesch }]);
    const hilfe = neu ? null : A.hilfeKnopf({ todo: id, da: T, ed: ed, mail: mail }), leiste = neu ? null : A.sprechLeiste({ todo: id }, () => ed.nz.fokus('ende')), vonClaude = neu ? '' : A.entwurfKasten(id, () => b.zu());
    b = A.blatt({
      titel: neu ? 'Neues To-do' : 'To-do: ' + T().t, klasse: 'todob p-' + A.farbe(T().p), inhalt: [titel, props, A.herkunftZeile(T().aus), vonClaude, ed],
      kopf: (zu) => [neu ? h('h2', 'Neues To-do') : h('label.tdfertig', h('input', { type: 'checkbox', checked: !!T().ok, onchange: () => A.hake(id) }), h('span', T().ok ? 'Erledigt' : 'Offen')), h('span.sp'), neu || (A.u.uhr && A.u.uhr.id === id) ? '' : h('button.pill', { type: 'button', onclick: () => { zu(); A.fokusStart(id); } }, ic('play'), h('span', 'Fokus')), neu ? '' : h('button.pill.ic', { type: 'button', 'aria-label': 'Mehr', 'aria-haspopup': 'menu', onclick: menue }, ic('ellipsis')), h('button.pill.ic', { type: 'button', 'aria-label': 'Schließen', onclick: zu }, ic('x'))],
      fuss: [ed.nz.hand].concat(neu ? [h('button.lnk.verwirf', { type: 'button', onclick: () => { verworfen = true; ed.nz.fertig = () => {}; b.zu(); A.bleibtDa(entwurf.notiz); } }, 'Verwerfen'), h('span.sp'), h('button.pill.go', { type: 'button', onclick: () => { lies2(); if (!entwurf.t.trim() && A.nLeer(entwurf.notiz)) { A.sag('Bitte erst etwas eintragen.'); titel.focus(); return; } b.zu(); } }, 'Anlegen')] : [A.anhangKnopf(ed), A.stiftKnopf(ed), hilfe, leiste]),
      beimZu: () => { A.beiMale.delete(mit); if (leiste) leiste.zu(); if (neu && !verworfen) { lies2(); if (entwurf.t.trim() || !A.nLeer(entwurf.notiz)) { entwurf.t = entwurf.t.trim() || A.nKurz(entwurf.notiz) || 'Ohne Titel'; if (!entwurf.notiz) delete entwurf.notiz; A.tu('To-do angelegt', () => A.neuesTodo(entwurf, nr), { sag: 'To-do angelegt' }); return; } } if (!neu && T() && !T().t.trim()) T().t = 'Ohne Titel'; A.male(); }
    });
    const mit = () => { if (neu) return; if (!T()) { b.zu(); return; } if (document.activeElement !== titel && titel.value !== T().t) { titel.value = T().t; hoch(); } ed.nz.lade(T().notiz); vonClaude.frisch(); leiste.frisch(); hilfe.frisch(); const f = b.el.querySelector('.tdfertig'); f.firstChild.checked = !!T().ok; f.lastChild.textContent = T().ok ? 'Erledigt' : 'Offen'; malP(); };
    A.beiMale.add(mit); malP(); hoch(); if (!neu) { b.el.tabIndex = -1; b.el.focus({ preventScroll: true }); } if (document.fonts && document.fonts.ready) document.fonts.ready.then(hoch);
    b.el.dataset.dok = 't_' + nr; b.ed = ed; A.faengt(b.el, ed); return b;
  };

  // Zusatz in Listen: kleines Zeichen und der Stand der Checkboxen oder die erste Zeile
  A.nZeichen = (x, kurz) => { if (!x || A.nLeer(x)) return ''; const s = A.nKurz(x); return h('span.nz', ic('notebook-pen'), kurz && !/^\d+ von \d+$/.test(s) ? '' : h('span', s)); };
})();
