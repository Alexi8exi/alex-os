/* Alex OS: Der Knopf mit den Funken unter einer Notiz. Das Sprachmodell im eigenen Speicher teilt ein To-do in Schritte, fasst zusammen, räumt auf und übersetzt.
   Heraus kommt immer erst ein Vorschlag. In die Notiz kommt er mit einem Tipp, und der lässt sich zurücknehmen.
   Zahlen, Tage und Namen, die nicht in der Notiz stehen, sind im Vorschlag markiert. Ohne Netz sagt das Fenster, woran es liegt. */
'use strict';
(() => {
  const TEIL = 24000, gemerkt = new Map(), wort = { type: 'string' }, ding = (p) => ({ type: 'object', properties: p, required: Object.keys(p), additionalProperties: false }), reihe = (i) => ({ type: 'array', items: i });

  /* ---------- Hat das Modell etwas dazuerfunden? ---------- */

  const ZAHL = 'null eins zwei drei vier fünf sechs sieben acht neun zehn elf zwölf'.split(' '), NUMMER = 'zero one two three four five six seven eight nine ten eleven twelve'.split(' ');
  // Jeder Tag und Monat hat eine Nummer, gleich ob er ausgeschrieben ist oder abgekürzt, Deutsch oder Englisch
  const TAGE = [['montag', 'mo', 'monday', 'mon'], ['dienstag', 'di', 'tuesday', 'tue'], ['mittwoch', 'mi', 'wednesday', 'wed'], ['donnerstag', 'do', 'thursday', 'thu'], ['freitag', 'fr', 'friday', 'fri'], ['samstag', 'sa', 'sonnabend', 'saturday', 'sat'], ['sonntag', 'so', 'sunday', 'sun'], ['heute', 'today'], ['morgen', 'tomorrow'], ['übermorgen'], ['gestern', 'yesterday'],
    ['januar', 'jan', 'january'], ['februar', 'feb', 'february'], ['märz', 'mär', 'march', 'mar'], ['april', 'apr'], ['mai', 'may'], ['juni', 'jun', 'june'], ['juli', 'jul', 'july'], ['august', 'aug'], ['september', 'sep', 'sept'], ['oktober', 'okt', 'october', 'oct'], ['november', 'nov'], ['dezember', 'dez', 'december', 'dec']], TAG = new Map(TAGE.flatMap((l, i) => l.map((w) => [w, i])));
  const ziffern = (t) => (String(t).match(/\d+/g) || []).map((x) => x.replace(/^0+(?=\d)/, ''));
  // Gibt zurück, was in text an Zahlen, Tagen und Vornamen steht, aber nicht in quelle. nurZahlen: für Übersetzungen
  A.fakten = (quelle, text, nurZahlen) => {
    const q = String(quelle).toLowerCase(), W = new Set((String(quelle).match(/\p{L}+/gu) || []).filter((w) => w.length > 3 || !TAG.has(w.toLowerCase()) || /^\p{Lu}/u.test(w)).map((w) => w.toLowerCase())), Z = new Set(ziffern(q)); W.forEach((w) => { [ZAHL, NUMMER].forEach((l) => { const i = l.indexOf(w); if (i >= 0) Z.add(String(i)); }); if (/^eine?[nmrs]?$/.test(w)) Z.add('1'); });
    const monat = new Set((q.match(/\d{1,2}\.\s?(\d{1,2})\./g) || []).map((x) => 10 + +x.split('.')[1].trim())), T = new Set([...W].map((w) => TAG.get(w)).filter((i) => i != null)), aus = [];
    const roh = String(text).replace(/^\s*\d{1,2}[.)]\s/gm, ''); // eine Nummerierung am Zeilenanfang zählt nicht
    (roh.match(/\d+(?:[.,:]\d+)*/g) || []).forEach((x) => { if (ziffern(x).some((n) => n !== '0' && !Z.has(n))) aus.push(x); });
    if (!nurZahlen) (roh.match(/\p{L}+/gu) || []).forEach((w) => { const k = w.toLowerCase(), i = TAG.get(k); if (i != null && k.length > 3 ? !T.has(i) && !monat.has(i) : /^\p{Lu}/u.test(w) && A.vorname(k) && !W.has(k) && !W.has(k.replace(/s$/, ''))) aus.push(w); });
    return [...new Set(aus)].slice(0, 8);
  };
  const markiert = (t, l) => { if (!l.length) return [t]; const re = new RegExp('(' + l.slice().sort((a, b) => b.length - a.length).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')'); return String(t).split(re).filter(Boolean).map((x) => (l.includes(x) ? h('mark', x) : x)); };
  const hinweis = (l) => (l.length ? h('p.vsh', ic('circle-question-mark'), h('span', 'Bitte prüfen, das steht so nicht in der Vorlage: ' + l.join(', '))) : '');

  /* ---------- Fragen und zeigen ---------- */

  const frag = async (name, auftrag, text, S, max, gut, warm) => { const wie = { warm: warm }, x = await A.frageModell(name, auftrag, text, S, max, gut, 60000, wie); if (!x) throw new Error(wie.grund || 'ki'); return x; };
  // o: {titel, k(): woran ein fertiger Vorschlag wiederzuerkennen ist, laeuft: Satz, frag(warm), zeig(x): Inhalt, fuss(x, zu, neu): Knöpfe, oben(neu): fest über dem Vorschlag}
  const fenster = (o) => {
    const oben = h('div.vso'), kiste = h('div.vsch'), fuss = h('div.vsf'); let nr = 0, weg = false;
    const zeig = (inhalt, knoepfe) => { A.prop.mal(kiste, ...inhalt); A.prop.mal(fuss, ...knoepfe); };
    const los = async (warm) => {
      const n = nr += 1, k = o.k(); let x = warm ? null : gemerkt.get(k); if (o.oben) A.prop.mal(oben, o.oben(() => los()));
      if (!x) {
        zeig([h('p.vsl', { role: 'status' }, ic('sparkles'), h('span', o.laeuft))], []);
        try { if (navigator.onLine === false) throw new Error('netz'); x = await o.frag(warm); gemerkt.set(k, x); if (gemerkt.size > 20) gemerkt.delete(gemerkt.keys().next().value); } catch (e) { if (n === nr && !weg) zeig([h('p.vsl.aus', { role: 'status' }, A.serverWort(e))], [h('span.sp'), h('button.pill', { type: 'button', 'data-fk': 'vsn', onclick: () => los() }, 'Noch einmal')]); return; }
      }
      if (n !== nr || weg) return; const neu = () => zeig(o.zeig(x, neu), [h('button.pill.ic', { type: 'button', 'data-fk': 'vsn', 'aria-label': 'Noch einmal fragen', title: 'Noch einmal fragen', onclick: () => los(true) }, ic('refresh-cw')), h('span.sp')].concat(o.fuss(x, () => B.zu()))); neu();
    };
    const B = A.blatt({ titel: o.titel, klasse: 'mittel.vsb', inhalt: [oben, kiste], fuss: [fuss], beimZu: () => { weg = true; } }); los(); return B;
  };
  // Eine Änderung an der Notiz mit dem Weg zurück. Hat sie sich inzwischen geändert, gilt der Vorschlag nicht mehr.
  const rein = (Q, was, f) => { const z = Q.ed.nz; z.mach(f); A.sag(was, { knopf: 'Rückgängig', tu: () => z.zurueck() }); };

  /* ---------- In Schritte teilen ---------- */

  const SCHRITTE = `Du hilfst Alex, mit einer Aufgabe anzufangen, und antwortest nur mit JSON.

schritte: 3 bis 6 kleine Schritte, die zusammen die Aufgabe erledigen, in der Reihenfolge, in der man sie tut.
Der erste Schritt dauert höchstens zehn Minuten und geht sofort, ohne auf jemanden zu warten.
Jeder Schritt hat höchstens neun Wörter und endet mit einem Verb. In einer englischen Notiz beginnt er mit dem Verb.
Nimm nur, was zu dieser Aufgabe gehört. Was in der Notiz schon erledigt ist oder schon als Schritt dasteht, kommt nicht noch einmal vor.
Erfinde keine Namen, Zahlen, Tage oder Orte. Schreib in der Sprache der Aufgabe.

Beispiel
Aufgabe: Sommerfest planen
Notiz: Im Hof oder im Park. Letztes Jahr waren es 40 Leute.
Antwort: {"schritte":["Hof und Park vergleichen","Wunschtermin mit den anderen abstimmen","Genehmigung für den Ort anfragen","Einladung schreiben und verschicken","Einkaufsliste für 40 Leute machen"]}`;
  const schritte = (Q) => {
    const t = Q.da(), text = 'Aufgabe: ' + t.t + '\nNotiz: ' + (A.nAlsText(t.notiz).trim().slice(0, TEIL) || 'keine'), da = new Set(A.nb(t.notiz).map((b) => A.name2(A.nKlar(b.t)))), aus = new Set();
    fenster({
      titel: 'In Schritte teilen', k: () => 's' + text, laeuft: 'Das Sprachmodell teilt die Aufgabe auf …',
      frag: (warm) => { aus.clear(); return frag('schritte', SCHRITTE, text, ding({ schritte: reihe(wort) }), 900, (o) => { const l = [...new Set((Array.isArray(o.schritte) ? o.schritte : []).map((s) => String(s || '').replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').replace(/\s+/g, ' ').replace(/\.$/, '').trim()))].filter((s) => s.length > 2 && s.length < 140 && !da.has(A.name2(s))); return l.length > 1 ? l.slice(0, 7) : null; }, warm); },
      zeig: (l, neu) => { const f = A.fakten(text, l.join('\n')); return [h('div.vsz', { role: 'group', 'aria-label': 'Schritte' }, l.map((s, i) => h('label' + (aus.has(i) ? '.aus' : ''), h('input', { type: 'checkbox', checked: !aus.has(i), 'data-fk': 'vs' + i, onchange: (e) => { if (e.target.checked) aus.delete(i); else aus.add(i); neu(); } }), h('span', markiert(s, f))))), hinweis(f)]; },
      fuss: (l, zu) => { const n = l.filter((s, i) => !aus.has(i)); return [h('button.pill.go', { type: 'button', 'data-fk': 'vsgo', disabled: !n.length, onclick: () => { zu(); rein(Q, n.length === 1 ? 'Der Schritt steht in der Notiz' : n.length + ' Schritte stehen in der Notiz', (B) => B.concat(n.map((s) => ({ a: 'ck', t: s })))); } }, ic('list-checks'), 'In die Notiz')]; }
    });
  };

  /* ---------- Kurz zusammenfassen, die Notiz oder ein PDF daraus ---------- */

  const KURZ = (was) => `Du fasst ${was} für Alex zusammen und antwortest nur mit JSON.

kurz: zwei bis vier kurze Sätze. Zuerst das Ergebnis oder worum es geht, dann, was noch offen ist oder als Nächstes kommt.
Lass weg, was nur am Rand steht. Erfinde nichts dazu und bewerte nichts.
Namen, Zahlen, Tage und Uhrzeiten bleiben genau so, wie sie im Text stehen. Schreib in der Sprache des Textes.`;
  const kurzFassen = async (text, was, warm) => {
    const eins = (t) => frag('kurz', KURZ(was), t, ding({ kurz: wort }), 800, (o) => { const s = String(o.kurz || '').replace(/\s+/g, ' ').trim(); return s.length > 15 ? { t: s.slice(0, 1500) } : null; }, warm).then((x) => x.t);
    if (text.length <= TEIL) return eins(text); const l = []; for (let i = 0; i < text.length && l.length < 6; i += TEIL) l.push(await eins(text.slice(i, i + TEIL))); return eins(l.join('\n'));
  };
  // Die Kurzfassung steht als Hinweis oben. Eine frühere macht ihr Platz.
  const istKurz = (b) => b.a === 'hi' && /^(?:Kurz|In short): /.test(A.nKlar(b.t));
  const kurz = (Q, pdf) => {
    const D = pdf && A.istPdf(pdf.u), quelle = () => (D ? String(D.x || '') : (Q.da().t || '') + '\n' + A.nAlsText(A.nb(Q.da().notiz).filter((b) => !istKurz(b)))), text = quelle();
    fenster({
      titel: D ? 'PDF zusammenfassen' : 'Kurz zusammenfassen', k: () => 'k' + text, laeuft: D ? 'Das Sprachmodell liest „' + D.n + '“ …' : 'Das Sprachmodell liest die Notiz …', frag: (warm) => kurzFassen(text, D ? 'ein Dokument' : 'eine Notiz', warm),
      zeig: (s) => { const f = A.fakten(text, s); return [h('p.vstx', markiert(s, f)), hinweis(f)]; },
      fuss: (s, zu) => [h('button.pill', { type: 'button', 'data-fk': 'vsk', onclick: () => A.kopiere(s, 'Kurzfassung') }, ic('copy'), 'Kopieren'), h('button.pill.go', { type: 'button', 'data-fk': 'vsgo', onclick: () => {
        zu(); rein(Q, D ? 'Steht jetzt unter dem PDF' : 'Steht jetzt oben in der Notiz', (B) => { const n = { a: 'hi', t: [['Kurz: ', 'b'], [s, '']] }; if (!D) return [n].concat(B.filter((b) => !istKurz(b))); const i = B.findIndex((b) => b.i === pdf.i) + 1; return B.slice(0, i).concat(n, B.slice(B[i] && istKurz(B[i]) ? i + 1 : i)); });
      } }, D ? 'Unter das PDF' : 'Oben in die Notiz')]
    });
  };

  /* ---------- Aufräumen ---------- */

  const ORDNUNG = `Du räumst eine Notiz auf und antwortest nur mit JSON. Jede Zeile der Notiz hat eine Nummer.

abschnitte: die Zeilen nach Themen geordnet, höchstens fünf Abschnitte.
- titel: die Überschrift, ein bis vier Wörter. Leer, wenn die ganze Notiz nur ein Thema hat. Überschriften, die es schon gibt, behältst du.
- zeilen: jede Zeile genau einmal.
  - nr: ihre Nummer.
  - t: ihr Text. Verbessere nur Tippfehler, Groß- und Kleinschreibung und Satzzeichen und lass Füllwörter weg. Der Sinn, Namen, Zahlen, Tage und Uhrzeiten bleiben genau gleich.
  - art: "punkt" für einen Gedanken, "tun" für etwas, das noch zu tun ist, "frage" für eine offene Frage, "beschluss" für etwas, das schon entschieden ist.
Zeilen mit [eckigen Klammern] am Anfang ordnest du nur ein, ihr Text bleibt.
Lass keine Zeile weg und schreib keine neue dazu.

Beispiel
1: raum im hof oder drinnen
2: wer holt getränke
3: hof ist zu laut
4: budget 200 euro
5: tom noch fragen wegen musik
Antwort: {"abschnitte":[{"titel":"Ort","zeilen":[{"nr":1,"t":"Raum im Hof oder drinnen","art":"punkt"},{"nr":3,"t":"Hof ist zu laut","art":"punkt"}]},{"titel":"Planung","zeilen":[{"nr":4,"t":"Budget 200 Euro","art":"punkt"},{"nr":2,"t":"Wer holt Getränke?","art":"frage"},{"nr":5,"t":"Tom noch wegen der Musik fragen","art":"tun"}]}]}`;
  const MARKE = { bi: '[Bild]', ta: '[Tabelle]', co: '[Code]', au: '[Aufklapper]', zi: '[Zitat]' }, WIRD = { punkt: 'li', tun: 'ck', frage: 'fr', beschluss: 'be' };
  // Eine Zeile und alles Eingerückte darunter bleiben zusammen. Überschriften und Trennlinien ordnet das Modell neu.
  const einheiten = (l) => { const aus = []; let u = null; l.forEach((b) => { if (u && (b.e || 0) > (u[0].e || 0)) { u.push(b); return; } u = null; if (/^h\d$/.test(b.a) || b.a === 'tr' || istKurz(b) || (b.a === 'p' && !A.nKlar(b.t).trim())) return; u = [b]; aus.push(u); }); return aus; };
  const fest = (b) => !!(b.td || b.neu || MARKE[b.a]), glatt = (b) => typeof b.t === 'string'; // nur einfachen Text darf das Modell verbessern, ein Link ginge sonst verloren
  const aufraeumen = (Q) => {
    const L = A.klon(A.nb(Q.da().notiz)), U = einheiten(L), vor = JSON.stringify(A.nb(Q.da().notiz)), koepfe = L.filter((b) => /^h\d$/.test(b.a) && A.nKlar(b.t).trim());
    const zeile = (b) => (b.td ? '[To-do] ' : b.a === 'bi' && A.istPdf(b.u) ? '[PDF] ' : MARKE[b.a] ? MARKE[b.a] + ' ' : '') + A.nKlar(b.t).replace(/\s+/g, ' ').trim().slice(0, 600), unter = (u) => (u.length > 1 ? ' (darunter: ' + u.slice(1).map((b) => A.nKlar(b.t).trim()).filter(Boolean).join('; ').slice(0, 300) + ')' : '');
    let i = 0; const text = L.map((b) => { const u = U[i]; if (u && u[0] === b) { i += 1; return i + ': ' + zeile(b) + unter(u); } return koepfe.includes(b) ? '## ' + A.nKlar(b.t).trim() : ''; }).filter(Boolean).join('\n');
    // Ändert das Modell mehr als Tippfehler, bleibt die Zeile, wie sie war
    const treu = (alt, neu) => { const a = A.kern(alt), b = A.kern(neu), z = (x) => ziffern(x).sort().join(); return neu.length > 1 && z(alt) === z(neu) && a.filter((w) => !b.includes(w)).length <= a.length / 3 && b.filter((w) => !a.includes(w)).length <= Math.max(1, a.length / 3); };
    const bauen = (o) => {
      const da = new Set(), aus = [], A5 = (Array.isArray(o.abschnitte) ? o.abschnitte : []).slice(0, 8), eins = A5.length < 2; let n = 0;
      A5.forEach((a) => {
        const l = []; (Array.isArray(a && a.zeilen) ? a.zeilen : []).forEach((z) => { const k = +(z || {}).nr - 1, u = U[k]; if (!u || da.has(k)) return; da.add(k); n += 1; const b = Object.assign({}, u[0]), t = String(z.t || '').replace(/\s+/g, ' ').trim(); if (!fest(b)) { if (glatt(b) && treu(b.t, t)) b.t = t; if (/^(?:p|li)$/.test(b.a) && WIRD[z.art] && !(z.art === 'frage' && !/\?|^(?:wer|was|wann|wo|wie|warum|wieso|welche|ob|who|what|when|where|how|why|which)/i.test(b.t))) b.a = WIRD[z.art]; } l.push(b, ...u.slice(1)); });
        const titel = String((a || {}).titel || '').replace(/\s+/g, ' ').trim().slice(0, 60); if (!l.length) return; if (titel && !(eins && !koepfe.length)) { const alt = koepfe.find((b) => A.name2(A.nKlar(b.t)) === A.name2(titel) && !aus.includes(b)); aus.push(alt || { a: koepfe.length ? koepfe[0].a : 'h3', t: titel }); } aus.push(...l);
      });
      if (n < U.length / 2) return null; const rest = U.filter((u, k) => !da.has(k)).flat(); // ausgelassene Zeilen stehen am Ende
      return { b: L.filter(istKurz).concat(aus, rest.length ? [{ a: koepfe.length ? koepfe[0].a : 'h3', t: 'Weiteres' }].concat(rest) : []) };
    };
    if (text.length > 14000) { A.sag('Die Notiz ist zu lang zum Aufräumen. Teil sie vorher auf.'); return; }
    const satz = ding({ nr: { type: 'integer' }, t: wort, art: { type: 'string', enum: Object.keys(WIRD) } });
    fenster({
      titel: 'Aufräumen', k: () => 'a' + vor, laeuft: 'Das Sprachmodell ordnet die Notiz …', frag: (warm) => frag('aufraeumen', ORDNUNG, text, ding({ abschnitte: reihe(ding({ titel: wort, zeilen: reihe(satz) })) }), 6000, bauen, warm),
      zeig: (x) => { const weg = koepfe.filter((b) => !x.b.some((y) => A.name2(A.nKlar(y.t)) === A.name2(A.nKlar(b.t)))).map((b) => A.nKlar(b.t).trim()); return [A.nEditor({ b: A.klon(x.b).map((b) => (b.i ? b : Object.assign({ i: A.neu() }, b))), fest: true, name: 'Vorschlag' }), h('p.vsh', ic('circle-check'), h('span', 'Alle ' + U.length + ' Zeilen sind noch da.' + (weg.length ? ' Diese Überschriften fallen weg: ' + weg.join(', ') : '')))]; },
      fuss: (x, zu) => [h('button.pill.go', { type: 'button', 'data-fk': 'vsgo', onclick: () => { if (JSON.stringify(A.nb(Q.da().notiz)) !== vor) { A.sag('Die Notiz hat sich gerade geändert. Räum sie noch einmal auf.'); zu(); return; } zu(); rein(Q, 'Aufgeräumt', () => A.klon(x.b)); } }, 'Übernehmen')]
    });
  };

  /* ---------- Übersetzen ---------- */

  const SPRACHEN = [['en', 'Englisch', 'ins Englische'], ['de', 'Deutsch', 'ins Deutsche, per Du'], ['zh', 'Chinesisch', 'in vereinfachtes Chinesisch, höflich und so, wie man es in Shanghai im Alltag schreibt']];
  const uebersetzen = (Q) => {
    const Z = A.nb(Q.da().notiz).filter((b) => b.a !== 'bi' && b.a !== 'ta' && b.a !== 'tr' && b.a !== 'co' && A.nKlar(b.t).trim()), text = Z.map((b, i) => i + 1 + ': ' + A.nKlar(b.t).replace(/\s+/g, ' ').trim()).join('\n'), quelle = Z.map((b) => A.nKlar(b.t)).join('\n'); let ziel = A.englisch(quelle) ? 'de' : A.hier.lies('uebersetzt', 'en');
    if (text.length > 12000) { A.sag('Die Notiz ist zu lang zum Übersetzen. Teil sie vorher auf.'); return; }
    const S = () => SPRACHEN.find((s) => s[0] === ziel), alsText = (l) => l.map((x) => (/^(?:li|ck|nr)$/.test(x.a) ? '- ' : '') + x.t).join('\n');
    fenster({
      titel: 'Übersetzen', k: () => 'u' + ziel + text, laeuft: 'Das Sprachmodell übersetzt …',
      oben: (neu) => h('div.seg.kleinseg', { role: 'group', 'aria-label': 'Sprache' }, SPRACHEN.map((s) => h('button', { type: 'button', 'aria-pressed': String(s[0] === ziel), 'data-fk': 'vss' + s[0], onclick: () => { if (ziel === s[0]) return; ziel = s[0]; if (ziel !== 'de') A.hier.merk('uebersetzt', ziel); neu(); } }, s[1]))),
      frag: (warm) => frag('uebersetzen', `Du übersetzt eine Notiz ${S()[2]} und antwortest nur mit JSON. Jede Zeile hat eine Nummer.

zeilen: jede Zeile genau einmal, mit ihrer Nummer nr und der Übersetzung t.
Übersetz den Sinn, nicht Wort für Wort. Namen, Zahlen, Tage, Uhrzeiten und Links bleiben genau gleich. Lass nichts weg und schreib nichts dazu.`, text, ding({ zeilen: reihe(ding({ nr: { type: 'integer' }, t: wort })) }), 5000, (o) => { const m = new Map((Array.isArray(o.zeilen) ? o.zeilen : []).map((z) => [+(z || {}).nr, String((z || {}).t || '').replace(/^\s*\d+:\s*/, '').trim()])), l = Z.map((b, i) => ({ a: b.a, e: b.e, t: m.get(i + 1) || '' })); return l.filter((x) => x.t).length >= Math.ceil(l.length * 0.8) ? l.map((x, i) => (x.t ? x : Object.assign(x, { t: A.nKlar(Z[i].t) }))) : null; }, warm),
      zeig: (l) => { const f = A.fakten(quelle, alsText(l), true); return [h('div.vstx', { lang: ziel }, l.map((x) => h('p' + (/^h\d$/.test(x.a) ? '.k' : /^(?:li|ck|nr)$/.test(x.a) ? '.l' : ''), x.e ? { style: { marginLeft: x.e * 18 + 'px' } } : null, markiert(x.t, f)))), hinweis(f)]; },
      fuss: (l, zu) => { const t = alsText(l), zh = ziel === 'zh' && t.length < 160, eng = zh && !A.breit(); return [zh ? h('button.pill' + (eng ? '.ic' : ''), { type: 'button', 'aria-label': 'Groß zeigen', title: 'Groß zeigen, zum Hinhalten', 'data-fk': 'vsg', onclick: () => A.zeigGross(l.map((x) => x.t).join('\n'), '') }, ic('maximize-2'), eng ? '' : 'Groß zeigen') : '', h('button.pill' + (eng ? '.ic' : ''), { type: 'button', 'aria-label': 'Kopieren', title: 'Kopieren', 'data-fk': 'vsk', onclick: () => A.kopiere(t, 'Übersetzung') }, ic('copy'), eng ? '' : 'Kopieren'), h('button.pill.go', { type: 'button', 'data-fk': 'vsgo', onclick: () => { zu(); rein(Q, 'Steht jetzt unter der Notiz', (B) => B.concat({ a: 'au', t: S()[1], zu: 1 }, l.map((x) => Object.assign({ a: x.a, t: x.t, e: Math.min(5, (x.e || 0) + 1) }, x.a === 'au' ? { zu: 1 } : {})))); } }, 'Unter die Notiz')].filter(Boolean); }
    });
  };

  /* ---------- Der Knopf ---------- */

  // Q: {todo: Nummer oder nichts, da(): {t, p, notiz}, ed: der Editor, mail(): öffnet die Nachricht}. Im Menü steht nur, was bei dieser Notiz etwas bringt.
  const punkte = (Q) => {
    const t = Q.da(), l = A.nb(t.notiz), n = A.nKlar(A.nAlsText(l.filter((b) => b.a !== 'bi'))).trim().length, pdf = l.filter((b) => b.a === 'bi' && (A.istPdf(b.u) || {}).x).slice(0, 3);
    return [Q.todo && { icon: 'list-checks', t: 'In Schritte teilen', tu: () => schritte(Q) }, { icon: 'mail', t: 'Als Mail oder Nachricht', tu: Q.mail }, n > 220 && { icon: 'text-quote', t: 'Kurz zusammenfassen', tu: () => kurz(Q) }, einheiten(l).length > 3 && { icon: 'wand-sparkles', t: 'Aufräumen', tu: () => aufraeumen(Q) }, n > 2 && { icon: 'languages', t: 'Übersetzen', tu: () => uebersetzen(Q) }]
      .concat(pdf.map((b) => ({ icon: 'file-text', t: pdf.length === 1 ? 'PDF zusammenfassen' : 'Zusammenfassen: ' + A.dateiName(b).replace(/\.pdf$/i, '').slice(0, 28), tu: () => kurz(Q, b) })));
  };
  A.hilfeKnopf = (Q) => {
    const k = h('button.pill.ic.vsk', { type: 'button', 'aria-label': 'Daraus machen', 'aria-haspopup': 'menu', title: 'Zusammenfassen, übersetzen, als Mail und mehr', onclick: () => A.menue(k, punkte(Q)) }, ic('sparkles'));
    k.frisch = () => { const t = Q.da(); k.hidden = !t || !A.modellDa() || (!Q.todo && A.nLeer(t.notiz)); }; k.frisch(); return k;
  };
})();
