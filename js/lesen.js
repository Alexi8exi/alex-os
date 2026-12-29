/* Alex OS: versteht, was du tippst. „Raum anrufen morgen 10 Uhr 30 min #uni *“ oder „call Sam friday 3pm“.
   Feste Regeln in zwei Sprachen, kein Netz, keine KI. */
'use strict';
(() => {
  const TAGE = { montag: 1, dienstag: 2, mittwoch: 3, donnerstag: 4, freitag: 5, samstag: 6, sonnabend: 6, sonntag: 0, monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6, sunday: 0 };
  const KURZ = { mo: 1, di: 2, mi: 3, do: 4, fr: 5, sa: 6, so: 0, mon: 1, tue: 2, tues: 2, wed: 3, thu: 4, thur: 4, thurs: 4, fri: 5, sat: 6, sun: 0 };
  const MONATE = { jan: 1, feb: 2, 'mär': 3, mar: 3, mrz: 3, apr: 4, mai: 5, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, okt: 10, oct: 10, nov: 11, dez: 12, dec: 12 };
  const tage = Object.keys(TAGE).join('|'), kurz = Object.keys(KURZ).join('|');
  const monate = 'januar|jan|februar|feb|märz|maerz|mär|mrz|april|apr|mai|juni|jun|juli|jul|august|aug|september|sept|sep|oktober|okt|november|nov|dezember|dez|january|february|march|mar|may|june|july|october|oct|december|dec';
  const monat = (w) => MONATE[w.toLowerCase().slice(0, 4)] || MONATE[w.toLowerCase().replace('maerz', 'mär').slice(0, 3)];
  const ZAHL = { ein: 1, einem: 1, einer: 1, einen: 1, a: 1, an: 1, one: 1, zwei: 2, two: 2, drei: 3, three: 3, vier: 4, four: 4, 'fünf': 5, five: 5, sechs: 6, six: 6 };
  const zahl = (w) => ZAHL[w.toLowerCase()] || +w, zahlen = '\\d{1,3}|' + Object.keys(ZAHL).join('|');
  const vor = '(?:(?:am|an|bis|zum|ab|spätestens|fällig|due|by|until|till|on|from)\\s+){0,3}'; // steht vor einem Tag und fällt mit weg
  const ende = '(?=[\\s,;:!?)]|\\.(?:\\s|$))';
  const R = (s) => new RegExp('\\s' + s, 'i');
  const naechster = (n) => { let d = A.plus(A.heute(), 1); while (A.tag(d).getDay() !== n) d = A.plus(d, 1); return d; };
  const datum = (t, m, j) => { const jetzt = new Date().getFullYear(); let d = (j || jetzt) + '-' + zwei(m) + '-' + zwei(t); if (!A.tag(d) || m < 1 || m > 12 || t < 1 || t > 31) return ''; if (!j && A.diff(d) < -30) d = (jetzt + 1) + d.slice(4); return A.iso(A.tag(d)); };

  // Auch andere Namen einer Seite zählen: Was früher anders hieß, findet man weiter unter beiden
  A.seiteNach = (wort) => {
    const k = A.name2(wort); if (!k) return null;
    const l = Object.values(A.z.seiten).filter((s) => s.status !== 'archiv').sort((a, b) => (a.nr || 0) - (b.nr || 0)), alle = (s) => [s.name, s.id].concat(s.auch || []).map(A.name2);
    return l.find((s) => alle(s).includes(k)) || l.find((s) => alle(s).some((n) => n.startsWith(k))) || (k.length > 3 && l.find((s) => String(s.name).split(/\s+/).some((n) => A.name2(n).startsWith(k)))) || null;
  };

  A.lies = (text, seite) => {
    const o = { t: '', p: seite || 'home', d: '', z: '', min: 0, st: false, wdh: '' };
    let r = ' ' + text + ' ', dann = '';
    const nimm = (re, f) => { r = r.replace(re, (...a) => (f(a) === false ? a[0] : ' ')); };
    const uhr = (s, m) => (s < 24 && m < 60 ? zwei(s) + ':' + zwei(m) : '');
    nimm(/\s#([\wäöüß-]+)/i, (a) => { const s = A.seiteNach(a[1]); if (!s) return false; o.p = s.id; return true; }); // ein unbekanntes Wort bleibt stehen
    nimm(/\s(\*|!)(?=\s)/, () => { o.st = true; });
    nimm(R('(?:jeden?|jede|every|each)\\s+(tag|day|woche|week|monat|month|' + tage + ')' + ende), (a) => { const k = a[1].toLowerCase(); o.wdh = /^(tag|day)$/.test(k) ? 'tag' : /^mon(at|th)$/.test(k) ? 'monat' : 'woche'; o.d = k in TAGE && new Date().getDay() !== TAGE[k] ? naechster(TAGE[k]) : A.heute(); });
    if (!o.wdh) nimm(R('(täglich|wöchentlich|monatlich|daily|weekly|monthly)' + ende), (a) => { o.wdh = /^(t|d)/i.test(a[1]) ? 'tag' : /^w/i.test(a[1]) ? 'woche' : 'monat'; });
    nimm(/\s(\d+)\s*(?:min|mins|minuten|minutes?)\b\.?/i, (a) => { o.min = +a[1]; });
    nimm(/\s(\d+(?:[.,]\d)?)\s*(?:h|std|stunden?|hours?|hrs?)\b\.?/i, (a) => { o.min = Math.round(A.zahl(a[1].replace('.', ',')) * 60); });
    // „Fr 14 Uhr“, „fri 3pm“: die Kürzel gelten nur vor einer Uhrzeit, sonst wäre „so“ ein Sonntag
    nimm(R(vor + '(' + kurz + ')[.,]?(?=\\s+(?:um\\s+|at\\s+|@\\s*)?\\d{1,2}(?::\\d\\d|\\s*(?:bis|-|–)\\s*\\d{1,2}(?::\\d\\d|\\s*uhr)|\\s*uhr|(?::\\d\\d)?\\s*[ap]\\.?m\\b))'), (a) => { o.d = naechster(KURZ[a[1].toLowerCase()]); });
    // Von und bis: „14-16 Uhr“, „14:00 bis 15:30“, „3-4pm“. Das Ende wird zur Dauer.
    const spanne = (v, b) => { if (!v || !b) return false; o.z = v; const n = A.min(b) - A.min(v); if (n > 0 && !o.min) o.min = n; return true; };
    nimm(/\s(?:um\s+|von\s+|from\s+|at\s+|@\s*)?(\d{1,2})(?::(\d\d))?\s*(?:-|–|bis|to|until)\s*(\d{1,2})(?::(\d\d))?(\s*uhr)?(?=[\s,;!?)]|\.\s)/i, (a) => (a[5] || (a[2] && a[4]) ? spanne(uhr(+a[1], +(a[2] || 0)), uhr(+a[3], +(a[4] || 0))) : false));
    const engl = (s, m, p) => (s < 1 || s > 12 ? '' : uhr((s % 12) + (/p/i.test(p) ? 12 : 0), m));
    if (!o.z) nimm(/\s(?:from\s+|at\s+|@\s*)?(\d{1,2})(?::(\d\d))?\s*(?:([ap])\.?m\.?)?\s*(?:-|–|to|until)\s*(\d{1,2})(?::(\d\d))?\s*([ap])\.?m\b\.?/i, (a) => spanne(engl(+a[1], +(a[2] || 0), a[3] || a[6]), engl(+a[4], +(a[5] || 0), a[6])));
    // „3 am Montag“ ist Deutsch und keine Uhrzeit
    if (!o.z) nimm(new RegExp('\\s(?:at\\s+|by\\s+|@\\s*)?(\\d{1,2})(?::(\\d\\d))?\\s*(?:(p)\\.?m\\b|(a)\\.?m\\b(?!\\s+(?:\\d|' + tage.split('|').slice(0, 8).join('|') + ')))\\.?', 'i'), (a) => { const z = engl(+a[1], +(a[2] || 0), a[3] || a[4]); if (!z) return false; o.z = z; return true; });
    if (!o.z) nimm(/\s(?:um\s+|at\s+|ab\s+|bis\s+|by\s+|@\s*)?(\d{1,2})[:.](\d\d)\s*uhr(?=[\s,;!?)]|\.\s)/i, (a) => { const z = uhr(+a[1], +a[2]); if (!z) return false; o.z = z; return true; });
    if (!o.z) nimm(/\s(?:um\s+|at\s+|ab\s+|bis\s+|by\s+|@\s*)?(\d{1,2}):(\d\d)(?=[\s,;!?)]|\.\s)/i, (a) => { const z = uhr(+a[1], +a[2]); if (!z) return false; o.z = z; return true; });
    if (!o.z) nimm(/\s(?:um\s+|ab\s+|bis\s+)?(\d{1,2})\s*uhr(?=[\s,;!?)]|\.\s)/i, (a) => { const z = uhr(+a[1], 0); if (!z) return false; o.z = z; return true; });
    // Ein Datum: 15.1., 15. Januar, Jan 15, 2027-01-15
    const tagsetz = (d) => { if (!d) return false; o.d = d; return true; };
    nimm(R(vor + '(?:(?:' + tage + '|' + kurz + ')[.,]?\\s+)?(?:den\\s+|the\\s+)?(\\d{4})-(\\d\\d)-(\\d\\d)' + ende), (a) => tagsetz(datum(+a[3], +a[2], +a[1])));
    if (!o.d || o.wdh) {
      nimm(R(vor + '(?:(?:' + tage + '|' + kurz + ')[.,]?\\s+)?(?:den\\s+)?(\\d{1,2})\\.\\s?(\\d{1,2})\\.(\\d{4}|\\d\\d(?!\\d))?(?=[\\s,;:!?)]|$)'), (a) => tagsetz(datum(+a[1], +a[2], a[3] ? (a[3].length === 2 ? 2000 + +a[3] : +a[3]) : 0)));
      if (!o.d) nimm(R(vor + '(?:(?:' + tage + '|' + kurz + ')[.,]?\\s+)?(?:den\\s+|the\\s+)?(\\d{1,2})(?:\\.|st|nd|rd|th)?\\s+(?:of\\s+)?(' + monate + ')\\.?(?:,?\\s+(\\d{4}))?' + ende), (a) => tagsetz(datum(+a[1], monat(a[2]), +a[3] || 0)));
      if (!o.d) nimm(R(vor + '(?:(?:' + tage + '|' + kurz + ')[.,]?\\s+)?(' + monate + ')\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s+(\\d{4}))?' + ende), (a) => tagsetz(datum(+a[2], monat(a[1]), +a[3] || 0)));
    }
    if (!o.d) nimm(R('in\\s+(' + zahlen + ')\\s+(tag|tagen|days?|woche|wochen|weeks?|monat|monaten|months?)' + ende), (a) => { const n = zahl(a[1]); if (/^m/i.test(a[2])) { const d = A.tag(A.heute()), t = d.getDate(); d.setMonth(d.getMonth() + n); if (d.getDate() !== t) d.setDate(0); o.d = A.iso(d); } else o.d = A.plus(A.heute(), n * (/^w/i.test(a[2]) ? 7 : 1)); });
    const mo = A.montag(A.heute());
    if (!o.d) nimm(R(vor + '(?:ende|end)\\s+(?:der|of\\s+the|of|diese[rs]?)\\s+(woche|week|monats?|month)' + ende), (a) => { const fr = A.plus(mo, 4), d = A.tag(A.heute()); o.d = /^w/i.test(a[1]) ? (fr >= A.heute() ? fr : A.plus(fr, 7)) : A.iso(new Date(d.getFullYear(), d.getMonth() + 1, 0, 12)); });
    if (!o.d) nimm(R(vor + '(?:ende\\s+des\\s+monats|monatsende)' + ende), () => { const d = A.tag(A.heute()); o.d = A.iso(new Date(d.getFullYear(), d.getMonth() + 1, 0, 12)); });
    const inWoche = (tag, w) => A.plus(mo, (/^über/i.test(w) ? 14 : 7) + ((TAGE[tag.toLowerCase()] + 6) % 7));
    if (!o.d) nimm(R(vor + '(übernächste|nächste|kommende|next)\\s+(?:woche|week)\\s+(?:am\\s+|on\\s+)?(' + tage + ')' + ende), (a) => { o.d = inWoche(a[2], a[1]); });
    if (!o.d) nimm(R(vor + '(' + tage + ')\\s+(übernächste|nächste|kommende|next)\\s+(?:woche|week)' + ende), (a) => { o.d = inWoche(a[1], a[2]); });
    if (!o.d) nimm(R(vor + '(übernächste[nrs]?|week\\s+after\\s+next|(?:der\\s+|the\\s+)?(?:nächste[nrs]?|kommende[nrs]?|next))\\s*(woche|week|monat|month)?' + ende), (a) => { const w = (a[2] || '').toLowerCase(); if (!w && !/^week/i.test(a[1])) return false; if (/^m/.test(w)) { const d = A.tag(A.heute()); o.d = A.iso(new Date(d.getFullYear(), d.getMonth() + (/^über/i.test(a[1]) ? 2 : 1), 1, 12)); } else o.d = A.plus(mo, /^(über|week)/i.test(a[1]) ? 14 : 7); return true; });
    if (!o.d) nimm(R(vor + '(?:diese\\s+woche|this\\s+week)' + ende), () => { const fr = A.plus(mo, 4); o.d = fr >= A.heute() ? fr : A.plus(mo, 6); });
    if (!o.d) nimm(R('(?:(?:am|dieses|das|this|on\\s+the|at\\s+the|next|nächstes)\\s+)?(?:wochenende|weekend)' + ende), () => { const sa = A.plus(mo, 5); o.d = sa > A.heute() ? sa : A.plus(sa, A.heute() === sa ? 0 : 7); });
    if (!o.d) nimm(R(vor + '(?:(?:nächste[nrs]?|kommende[nrs]?|diese[nrs]?|next|this|the)\\s+)?(heute|übermorgen|morgen|today|tonight|day\\s+after\\s+tomorrow|tomorrow|tmrw|' + tage + ')(?:\\s+(früh|vormittag|mittag|nachmittag|abend)(?=[\\s,;!?)]|\\.\\s))?' + ende), (a) => { const k = a[1].toLowerCase(); if (a[2] && !/früh/i.test(a[2])) dann = a[2].toLowerCase() + 's'; o.d = /^(heute|today|tonight)$/.test(k) ? A.heute() : /^(morgen|tomorrow|tmrw)$/.test(k) ? A.plus(A.heute(), 1) : /^(übermorgen|day)/.test(k) ? A.plus(A.heute(), 2) : naechster(TAGE[k]); });
    // „bis Do“, „am Fr“, „by Wed“: Mit dem Wort davor ist auch ohne Uhrzeit klar, dass ein Tag gemeint ist
    if (!o.d) for (const re of [/\s(?:(?:[Ss]pätestens|[Ff]ällig|[Bb]is|[Aa]m|[Aa]b)\s+)+(Mo|Di|Mi|Do|Fr|Sa|So)\.?(?=[\s,;!?)])/, /\s(?:(?:[Bb]y|[Dd]ue|[Uu]ntil|[Oo]n)\s+)+(Mon|Tues?|Wed|Thu(?:rs?)?|Fri|Sat|Sun)\.?(?=[\s,;!?)])/, new RegExp('\\s(?:(?:spätestens|fällig|bis|am|ab|by|due|until|on)\\s+)+(' + kurz + ')\\.?(?=\\s*$)', 'i')]) if (!o.d) nimm(re, (a) => { o.d = naechster(KURZ[a[1].toLowerCase()]); });
    if (o.d && !o.z) nimm(/\sum\s+(\d{1,2})\s*$/i, (a) => { const z = uhr(+a[1], 0); if (!z) return false; o.z = z; return true; }); // „morgen um 10“
    if (o.wdh && !o.d) o.d = A.heute();
    if (o.z) { const n = A.neueZone(o.p); if (n) o.zone = n; }
    if (dann) r += dann;
    o.t = r.replace(/\s+/g, ' ').trim().replace(/\s+([,;:!?.])/g, '$1').replace(/[\s,;:–-]+$/, '').replace(/^[\s,;:–-]+/, '').replace(/^./, (x) => x.toUpperCase()) || text.trim();
    return o;
  };

  // „Morgen“ meint den Tag nach dem, an dem es geschrieben wurde, auch wenn der Gedanke erst später einsortiert wird
  A.liesVon = (text, seite, am) => {
    const d = am ? A.iso(new Date(am)) : '', echt = A.heute; if (!d || d === echt()) return A.lies(text, seite);
    A.heute = () => d; try { return A.lies(text, seite); } finally { A.heute = echt; }
  };

  /* ---------- Viele Zeilen auf einmal ---------- */

  const PUNKT = /^\s*(?:(?:[-*+•–—‣▪◦·●○]|\d{1,2}[.)]|\[[ xX]?\]|☐|☑|☒|✓|✔|✅)\s+)+/;
  // Jede Zeile wird ein To-do. Eingerückte Zeilen sind Notizen zur Zeile darüber, ein Projektname für sich gilt für alles danach.
  A.liesViele = (text, seite) => {
    const zeilen = String(text || '').replace(/\r/g, '').split('\n').filter((z) => z.trim()), liste = zeilen.filter((z) => PUNKT.test(z)).length > 1, einzug = (z) => /^[\s]*/.exec(z)[0].replace(/\t/g, '    ').length, basis = Math.min(...zeilen.map(einzug)), aus = []; let p = seite || 'home';
    zeilen.forEach((roh, i) => {
      const punkt = PUNKT.exec(roh), t = roh.replace(PUNKT, '').trim(), letzt = aus[aus.length - 1]; if (!t) return;
      if (einzug(roh) - basis >= 2 && letzt && !letzt.kopf) { letzt.notiz = (letzt.notiz ? letzt.notiz + '\n' : '') + (punkt ? '- ' : '') + t; return; }
      const kopf = /^#{1,4}\s+(.+)$/.exec(t) || /^#?([^:]{2,40}):$/.exec(t) || (/^#[\wäöüß-]+$/i.test(t) && [0, t.slice(1)]) || (!punkt && t.length < 30 && [0, t]), s = kopf && A.seiteNach(kopf[1].trim()), genau = s && [s.name, s.id].concat(s.auch || []).some((n) => A.name2(n) === A.name2(kopf[1]));
      if (genau || (s && /^#/.test(t))) { p = s.id; return; }
      const o = A.lies(t, p); o.roh = t;
      if (/^#{1,4}\s|:$/.test(t) || (liste && !punkt && zeilen[i + 1] && PUNKT.test(zeilen[i + 1]))) { o.t = t.replace(/^#+\s*/, '').replace(/:$/, ''); o.kopf = true; } // eine Überschrift ist noch keine Aufgabe
      if (/\[[xX]\]|☑|☒|✓|✔|✅/.test(punkt ? punkt[0] : '')) o.fertig = true;
      aus.push(o);
    });
    return aus;
  };
})();
