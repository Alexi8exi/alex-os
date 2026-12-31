/* Alex OS: Aus einer Tabelle, einer Liste oder eingefügtem Text werden Firmen und Personen. Feste Regeln, ohne Netz.
   Ein Eintrag: {n: Name, r: Rolle und Firma, fa: 1 für eine Firma ohne Person, k: Mail und Telefon, u: Link, as: Stand, notiz: [[Spalte, Text]], g: Überschrift darüber}. */
'use strict';

(() => {
  const MAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/, TEL = /(?:\+|\b0)\d[\d\s()/-]{6,}\d/, LINK = /https?:\/\/[^\s<>"')\]]+|(?:www\.)?linkedin\.com\/[^\s<>"')\]]+/i, OFFENEPOST = /@(?:gmail|googlemail|gmx|web|outlook|hotmail|live|icloud|me|yahoo|proton|protonmail|t-online|posteo|mailbox)\./i, AMT = /^(?:info|contact|kontakt|hello|hallo|hi|support|office|team|mail|post|jobs?|careers?|karriere|hr|presse|press|sales|events?|partner(?:ships)?)$/i;
  const FIRMA = /(?:^|[\s.-])(?:gmbh|ag|se|kg|ug|e\.? ?v\.?|inc|ltd|llc|plc|group|gruppe|bank|capital|ventures?|partners?|labs?|technolog\w*|software|systems?|solutions|health|hub|club|cent(?:er|re)|zentrum|institut\w*|universit\w+|hochschule|school|stiftung|foundation|accelerator|academy|akademie|media|holding|consulting|fund|fonds|verein|company|network|garage|startups?|innovation|digital|data|cloud|energy|airlines?|insurance|versicherung\w*|agentur|agency|studios?|werke?|college|incubator|kanzlei|management)(?=$|[\s.,&)-])/i;
  const DING = /^(?:the|trade|red|black|white|blue|green|open|smart|global|root|better|new|next|first|radical|deep|project|social|young|founders?|start|munich|münchen|berlin|hamburg|bavaria|bayern|europe\w*|deutsche?|german|american|united|general|royal|super|big|little|hyper|air|sun|solar)\s/i; // so heißen Firmen, keine Menschen
  const TITEL = /^(?:(?:prof|dr|dipl|ing|h\.? ?c|med|jur|phil|rer|nat)(?:\.|(?=\s))(?:-\w+\.?)?\s*)+/i, ROLLE = /\b(?:co-?)?(?:founder|gründer\w*|ceo|cto|coo|cfo|cmo|chro|hr|head|manager\w*|lead|leiter\w*|leitung|director|direktor\w*|partnerships?|speaker|mentor\w*|student\w*|professor\w*|berater\w*|investor\w*|analyst\w*|recruiter\w*|recruiting|talent|people|sales|marketing|founder’s|associate|assistant|assisten\w*|vorstand\w*|president|präsident\w*|chef\w*|mitglied\w*|ansprech\w*|kontakt|gast|idee|anfrage)\b/i;
  const LEER = /^(?:[-–—?.]*|n\/?a|tbd|offen|unbekannt|(?:name )?fehlt(?: noch)?|noch offen)$/i;
  // Eine Zeile, die nur sagt, was darunter kommt: „Speaker“, „Unsere Sponsoren:“
  const DARUEBER = /^(?:[^:@]{2,60}:|(?:(?:die|meine|unsere|mögliche|weitere|alle)\s+)?(?:speaker|sponsor(?:en|s)|partner|firmen|unternehmen|companies|kontakte|contacts|personen|people|leute|gäste|guests|mentor(?:en|s|innen)|jury|startups|investor(?:en|s|innen)|namen|liste|aussteller|teilnehmer\w*))$/i;
  // Woran man einen Stand erkennt. Die Reihenfolge zählt: „noch nicht angeschrieben“ ist offen, „noch keine Antwort“ heißt geschrieben.
  const STAND = [['nein', /\b(?:abgesagt|absage|abgelehnt|declined|rejected|kein(?:e)? interesse|nicht anschreiben)\b/i], ['offen', /\b(?:noch nicht|nicht angeschrieben|not contacted|noch offen)\b/i], ['raus', /\b(?:keine antwort|no (?:reply|answer|response))\b/i], ['ja', /\b(?:zugesagt|zusage|confirmed|bestätigt)\b/i], ['da', /\b(?:geantwortet|antwort da|antwort erhalten|replied|im gespräch|in gesprächen|in talks)\b/i], ['raus', /\b(?:angeschrieben|angefragt|kontaktiert|geschrieben|contacted|reached out|sent|nachgefasst)\b/i], ['offen', /^(?:offen|open|to-?do|neu|new)$/i]];
  const standVon = (t) => (STAND.find((s) => s[1].test(t)) || [''])[0];
  const glatt = (t) => String(t || '').replace(/[\u200b\u00a0]/g, ' ').replace(/\s+/g, ' ').trim(), gross = (w) => (w ? w[0].toUpperCase() + w.slice(1) : ''), vonSlug = (s) => { try { s = decodeURIComponent(s); } catch (e) { /* bleibt */ } return s.split(/[-_.]+/).filter((w) => w && !/^\d+$/.test(w)).map(gross).join(' '); };
  const sicher = (u) => (/^https?:/i.test(u) ? u : 'https://' + u).replace(/[.,;]+$/, '');

  // Sieht ein Text nach einem Menschen aus? 1 ja, 0 nein, 0,5 lässt sich nicht sagen
  const mensch = (t) => {
    const x = glatt(t).replace(/\([^)]*\)/g, '').replace(TITEL, '').trim(), w = x.split(/\s+/); if (!x || /\d|[@/]/.test(x) || FIRMA.test(x) || DING.test(x)) return 0; if (TITEL.test(glatt(t)) && w.length > 1) return 1;
    if (w.length > 1 && w.length < 6 && A.vorname(w[0].split('-')[0])) return 1; if (w.length === 1) return A.vorname(w[0]) ? 0.6 : 0;
    return w.length < 5 && w.every((y) => /^(?:von|van|der|de|den|zu|zur|bin|al|el|la|da|di|du|le|ter|ten)$|^\p{Lu}[\p{L}'’.-]*$/u.test(y)) && w.filter((y) => /\p{Ll}/u.test(y)).length > 1 ? 0.5 : 0;
  };
  // jana.beispiel@nordwerk.de: Name und Firma stecken in der Adresse
  const ausMail = (m) => { const [vor, bei] = m.split('@'), w = vor.split(/[._-]/).filter((x) => x.length > 1 && !/\d/.test(x)); return { n: !AMT.test(vor) && w.length > 1 ? w.map(gross).join(' ') : '', f: OFFENEPOST.test('@' + bei) ? '' : gross(bei.split('.').slice(-2)[0]) }; };
  const ausLink = (u) => { const m = /linkedin\.com\/(in|pub|company|school|showcase)\/([^/?#]+)/i.exec(u); if (!m) return null; if (/^(?:in|pub)$/i.test(m[1])) { const c = A.leseCode(sicher(u)); return c ? { n: c.n, u: c.u } : null; } return { f: vonSlug(m[2]), u: sicher(u).replace(/[?#].*$/, '') }; };

  // o: {person, firma, rolle, mail, tel, link, stand, rest}. Ohne Name und Firma wird nichts daraus.
  const baue = (o) => {
    const M = o.mail ? ausMail(o.mail) : null, L = o.link ? ausLink(o.link) : null; let n = LEER.test(glatt(o.person)) ? '' : glatt(o.person), f = LEER.test(glatt(o.firma)) ? '' : glatt(o.firma).replace(/\s*\((?:[^)]*)\)$/, (x) => (x.length < 30 ? x : '')); if (!n && !f) { n = (L && L.n) || (M && M.n) || ''; f = (L && L.f) || (M && M.f) || ''; } else if (n && !f && M) f = M.f; if (!n && !f) return null;
    const e = { n: (n || f).slice(0, 90), r: [glatt(o.rolle), n ? f : ''].filter(Boolean).join(', ').slice(0, 120), k: [o.mail, o.tel].filter(Boolean).join(' · '), u: L ? L.u : o.link ? sicher(o.link) : '', as: o.stand || '', notiz: (o.rest || []).filter((x) => glatt(x[1]) && !LEER.test(glatt(x[1]))).map((x) => [glatt(x[0]), glatt(x[1]).slice(0, 400)]) };
    if (!n) e.fa = 1; return e;
  };

  /* ---------- Tabellen ---------- */

  const SPALTE = [['firma', /^(?:firm|unternehmen|compan|sponsor|startup|organi[sz]ation|partner|kund|arbeitgeber|verein|hochschule|uni|fonds|aussteller|exhibitor|employer)/i], ['vor', /^(?:vorname|first ?name)/i], ['nach', /^(?:nachname|last ?name|surname|familienname)/i], ['person', /^(?:name|person|kontakt|ansprech|contact|speaker|gast|gäste|wer$|mentor|redner|people$)/i], ['rolle', /^(?:rolle|position|funktion|role|title|job ?title|titel)$/i], ['mail', /^e?-?mail/i], ['tel', /^(?:tel|phone|mobil|handy)/i], ['link', /^(?:link|url|profil|web)/i], ['stand', /^(?:status|stand)$/i]];
  const zelle = (t) => { const s = A.nStuecke(t), v = s.find((x) => /^https?:/.test(x[2] || '')), roh = glatt(A.nKlar(t)), frei = LINK.exec(roh); return { t: glatt(roh.replace(LINK, ' ')), u: v ? v[2] : frei ? sicher(frei[0]) : '' }; };
  const ausTabelle = (z, kopfDa, g) => {
    const R = z.map((r) => r.map(zelle)).filter((r) => r.some((c) => c.t || c.u)); if (!R.length) return []; const breite = Math.max(...R.map((r) => r.length)), koepfe = R[0].map((c) => (SPALTE.find((s) => s[1].test(c.t)) || [''])[0]);
    const mitKopf = koepfe.some((k) => ['firma', 'person', 'vor', 'nach'].includes(k)) && R.length > 1 && R[0].every((c) => c.t.length < 40 && !c.u); if (kopfDa && !mitKopf) return []; const S = {}, K = mitKopf ? R[0].map((c) => c.t) : [], Z = mitKopf ? R.slice(1) : R; koepfe.forEach((k, i) => { if (mitKopf && k && S[k] === undefined) S[k] = i; });
    const spalte = (i) => Z.map((r) => r[i] || { t: '', u: '' }), anteil = (l, f) => { const v = l.filter((c) => c.t || c.u); return v.length ? v.reduce((n, c) => n + +f(c), 0) / v.length : 0; };
    if (!mitKopf) { // Ohne Kopfzeile verrät der Inhalt, was in welcher Spalte steht
      const frei = []; for (let i = 0; i < breite; i += 1) { const l = spalte(i); if (S.mail === undefined && anteil(l, (c) => MAIL.test(c.t)) > 0.5) S.mail = i; else if (S.tel === undefined && anteil(l, (c) => TEL.test(c.t)) > 0.5) S.tel = i; else if (S.link === undefined && anteil(l, (c) => c.u && !c.t) > 0.5) S.link = i; else if (S.stand === undefined && anteil(l, (c) => c.t.length < 40 && !!standVon(c.t)) > 0.6) S.stand = i; else frei.push(i); }
      const P = frei.map((i) => [i, anteil(spalte(i), (c) => mensch(c.t))]).sort((a, b) => b[1] - a[1])[0]; if (P && P[1] >= 0.5) S.person = P[0]; const F = frei.find((i) => i !== S.person && anteil(spalte(i), (c) => c.t.length < 45) > 0.8); if (F !== undefined) { if (S.person !== undefined && anteil(spalte(F), (c) => ROLLE.test(c.t)) > 0.5) S.rolle = F; else S.firma = F; } if (S.rolle !== undefined && S.firma === undefined) { const F2 = frei.find((i) => i !== S.person && i !== S.rolle && anteil(spalte(i), (c) => c.t.length < 45) > 0.8); if (F2 !== undefined) S.firma = F2; }
    }
    // Unter „Name“ stehen manchmal nur Firmen
    if (S.person !== undefined && S.firma === undefined && anteil(spalte(S.person), (c) => mensch(c.t) < 0.5) > 0.6) { S.firma = S.person; delete S.person; }
    const benutzt = new Set(Object.values(S));
    return Z.map((r) => {
      const c = (k) => (S[k] === undefined ? '' : (r[S[k]] || {}).t || ''), alle = r.map((x) => x.t).join(' · '), l = [r[S.link], r[S.person], r[S.firma]].map((x) => (x || {}).u).find(Boolean) || '', mail = (MAIL.exec(c('mail')) || MAIL.exec(alle) || [])[0], tel = S.tel === undefined ? '' : (TEL.exec(c('tel')) || [])[0];
      const e = baue({ person: c('person') || [c('vor'), c('nach')].filter(Boolean).join(' '), firma: c('firma'), rolle: c('rolle'), mail: mail, tel: tel, link: l, stand: standVon(c('stand')), rest: r.map((x, i) => (benutzt.has(i) ? null : [K[i] || '', x.t.replace(mail || '\u0000', '').replace(/^[\s,·]+|[\s,·]+$/g, '')])).filter(Boolean) }); if (e && g) e.g = g; return e;
    }).filter(Boolean);
  };

  /* ---------- Listen und einzelne Zeilen ---------- */

  // „Jana Beispiel, HR, Nordwerk, jana@nordwerk.de“, „Nordwerk: Jana Beispiel“ oder nur ein Name
  const ausText = (t) => {
    let x = glatt(t).replace(/^(?:[-*•–]|\d+[.)])\s+/, '').replace(/^\[[ x]?\]\s*/i, ''); if (!x) return null; const mail = (MAIL.exec(x) || [])[0] || '', link = (LINK.exec(x) || [])[0] || ''; x = x.replace(link || '\u0000', ' ').replace(/<?(?:mailto:)?[\w.+-]+@[\w-]+(?:\.[\w-]+)+>?/, ' '); const tel = (TEL.exec(x) || [])[0] || ''; x = x.replace(tel || '\u0000', ' ');
    const o = { mail: mail, link: link, tel: tel, rest: [] }; x = x.replace(/\(([^)]*)\)/g, (m, y) => { if (!glatt(y) || /^(?:kontakt|link|linkedin|profil)$/i.test(glatt(y))) return ' '; if (!o.klammer) o.klammer = glatt(y); else o.rest.push(['', y]); return ' '; });
    const T = x.split(/\t|\s*[,;|·]\s*|\s+[–—-]+\s+|:\s+/).map(glatt).filter((y) => y && (!LEER.test(y) || standVon(y))), P = []; T.forEach((y, i) => { const s = i && y.length < 60 ? standVon(y) : ''; if (s && !o.stand) { o.stand = s; if (y.split(' ').length > 3) o.rest.push(['', y]); } else P.push(y); });
    const [a, b, ...mehr] = P, ma = a ? mensch(a) : 0, mb = b ? mensch(b) : 0;
    if (a && ma >= 0.5 && ma >= mb) { o.person = a; const l = [b, ...mehr].filter(Boolean); if (l.length === 1) { if (ROLLE.test(l[0]) && !FIRMA.test(l[0])) o.rolle = l[0]; else o.firma = l[0]; } else if (l.length) { const i = l.findIndex((y) => !ROLLE.test(y) && y.length < 45); if (i >= 0) o.firma = l.splice(i, 1)[0]; if (l.length && ROLLE.test(l[0]) && l[0].length < 45) o.rolle = l.shift(); l.forEach((y) => o.rest.push(['', y])); } } else if (b && mb >= 0.5) { o.firma = a; o.person = b; mehr.forEach((y, i) => { if (!i && ROLLE.test(y) && y.length < 45) o.rolle = y; else o.rest.push(['', y]); }); } else if (a) { o.firma = a; [b, ...mehr].filter(Boolean).forEach((y) => o.rest.push(['', y])); }
    if (o.klammer) { if (o.person && !o.firma && o.klammer.length < 45) o.firma = o.klammer; else o.rest.push(['', o.klammer]); } const e = baue(o); if (e) e.roh = ma === 0.5 && !b && !link && !mail; return e; // roh: Mensch oder Firma, das ist hier nur geraten
  };
  A.leuteZeile = ausText;
  // Eine Zeile einer Liste in einer Notiz: Der verlinkte Name zählt, was dahinter steht, gehört dazu
  const ausPunkt = (b) => { const s = A.nStuecke(b.t), i = s.findIndex((x) => /^https?:/.test(x[2] || '')), v = i >= 0 && i < 2 && !glatt(s.slice(0, i).map((x) => x[0]).join('')) ? s[i] : null; if (!v) return ausText(A.nKlar(b.t)); const e = ausText(v[0] + (/^\s*[,(]/.test(s.slice(i + 1).map((x) => x[0]).join('')) ? '' : ', ') + s.slice(i + 1).filter((x) => !/^https?:/.test(x[2] || '')).map((x) => x[0]).join('')); if (e && !e.u) { const l = ausLink(v[2]); e.u = l ? l.u : v[2]; if (l && l.n && e.fa) { delete e.fa; } } return e; };

  // Text, HTML-Blöcke oder eine Notiz. streng: nur Tabellen und Listen, die wirklich nach Firmen oder Personen aussehen, für Artikel
  A.leuteAus = (was, streng) => {
    let B = was; if (typeof was === 'string') { const t = was.replace(/\r/g, ''); if (/\t/.test(t)) B = [{ a: 'ta', z: t.replace(/\n+$/, '').split('\n').filter((r) => r.trim()).map((r) => r.split('\t')) }]; else { const m = t.split('\n').flatMap((z) => ((z.match(/@/g) || []).length > 1 ? z.split(/[,;]\s*(?=[^,;]*@)/) : [z])); B = /^\s*\|.*\|\s*$/m.test(t) || /\]\(https?:/.test(t) ? A.nb(A.nAusText(t)) : m.filter((z) => z.trim()).map((z) => (DARUEBER.test(z.trim()) ? { a: 'h3', t: z.trim().replace(/:$/, '') } : { a: 'p', t: z })); } }
    const aus = []; let kopf = '', gruppe = [];
    const listeZu = () => { const l = gruppe.map((b) => ausPunkt(b)).filter(Boolean); gruppe = []; if (streng && (l.length < 3 || l.filter((e) => /linkedin\.com\/(?:in|pub|company)/i.test(e.u) || e.as).length < l.length * 0.6)) return; l.forEach((e) => { if (kopf) e.g = kopf; aus.push(e); }); };
    B.forEach((b) => { if (/^(?:li|nr|ck)$/.test(b.a) || (!streng && b.a === 'p' && A.nKlar(b.t).trim())) { if (!(streng && b.e)) gruppe.push(b); return; } listeZu(); if (/^h\d$/.test(b.a)) kopf = glatt(A.nKlar(b.t)); else if (b.a === 'ta') aus.push(...ausTabelle(b.z, streng || !!b.k, kopf)); }); listeZu();
    // Geratenes folgt der Mehrheit: In einer Liste voller Personen ist auch ein ungewohnter Name eine
    const sicherP = aus.filter((e) => !e.roh && !e.fa).length, sicherF = aus.filter((e) => e.fa).length; aus.forEach((e) => { if (e.roh && sicherF > sicherP) e.fa = 1; delete e.roh; });
    const da = new Set(); return aus.filter((e) => { const k = A.name2(e.n) + '|' + (e.fa ? '' : A.name2(e.r)); if (da.has(k)) return false; da.add(k); return true; }).slice(0, 400);
  };
  // Steht der Eintrag schon im Kontaktbuch? Link, Adresse oder der ganze Name
  A.leuteDa = (e) => { const m = MAIL.exec(e.k || ''), u = (x) => String(x || '').toLowerCase().replace(/^https?:\/\/(?:[a-z]{2,3}\.)?/, '').replace(/[/?#]+$/, ''), n = A.name2(e.n); return Object.values(A.z.leute).find((x) => (e.u && x.u && u(e.u) === u(x.u)) || (m && A.post.adresse(x).toLowerCase() === m[0].toLowerCase()) || (n.length > 2 && A.name2(x.n) === n)) || null; };
  // Womit du jemanden anredest: der Vorname, ohne Titel und ohne Kürzel. Eine Firma hat keinen.
  A.rufname = (x) => { if (!x || x.fa) return ''; const t = glatt(x.n).replace(/\([^)]*\)/g, '').replace(TITEL, '').trim(), k = /^([^,]+),\s*(\S.*)$/.exec(t), w = (k ? k[2] : t).split(/\s+/).filter((y) => !/^\p{L}\.?$/u.test(y)); return (w[0] || '').replace(/[,;.]+$/, ''); };
  // Die Firma einer Person, wenn sie bei „Rolle oder Firma“ steht: „HR, Nordwerk“, „Partnerships bei Qora“, „Lumo“
  A.firmaVon = (x) => { if (x.fa) return x.n; const r = glatt(x.r), m = /(?:\bbei(?: der| dem)?|\bat|@)\s*([^,;()]{2,40})$/i.exec(r); if (m) return m[1].trim(); const t = r.split(/\s*[,|·]\s*/).filter(Boolean), l = t.filter((y) => !ROLLE.test(y) || FIRMA.test(y)); return t.length > 1 ? l[l.length - 1] || '' : l[0] || ''; };
  // Wen du bei einer Firma schon kennst. „Nordwerk SE“ und „Nordwerk“ sind dieselbe.
  const kern = (f) => A.name2(glatt(f).replace(/[\s,]+(?:se|ag|gmbh|kg|ug|inc|ltd|llc|plc|e\.? ?v\.?|co)\.?(?=\s|$)/gi, ''));
  A.leuteBei = (x) => { const f = kern(x.n); return f.length < 3 ? [] : Object.values(A.z.leute).filter((y) => !y.fa && y.id !== x.id && kern(A.firmaVon(y)) === f).sort((a, b) => a.n.localeCompare(b.n, 'de')); };
  // Menschen, ohne die Firmen, bei denen noch niemand eingetragen ist
  A.menschen = () => Object.values(A.z.leute).filter((x) => !x.fa);
})();
