/* Alex OS: Meeting-Notizen. Einmal einfügen: Deine Aufgaben werden To-dos, die der anderen nicht, und der ganze Text liegt beim Termin oder beim Projekt.
   Zuerst ordnen feste Regeln, das geht auch ohne Netz. Fehlt dem Text die Gliederung, liest das Sprachmodell im eigenen Speicher mit.
   An einem Termin aus Google lässt sich nichts ändern. Seine Notiz liegt deshalb daneben, in x.meeting_…: {id, k: Nummer im Kalender, t, d, z, p, b: Blöcke, am}. */
'use strict';
(() => {
  /* ---------- Wer ist gemeint? ---------- */

  const ICH = /^(?:ich|mir|mich|me|myself|i|alex|alexand(?:er|ra))$/i, ALLE = /^(?:alle|all|jede[rs]?|everyone|everybody|(?:das |the )?team|wir|we|(?:die |the )?(?:gruppe|group)|gemeinsam|zusammen)$/i;
  // Häufige Vornamen, damit „Jonas: Logos einsammeln“ auch ohne Netz nicht bei dir landet. Dazu kommen deine Kontakte und wer im Text als Teilnehmer steht.
  const NAMEN = new Set(('aaron adrian ahmed aisha ali alice alina amelie amir amy ana andre andrea andreas andrew angela anja ann anna anne annika anthony antje anton antonia antonio arjun armin arne arthur ashley astrid axel barbara bastian beate ben benedikt benjamin bernd bernhard bettina birgit björn boris brian brigitte bruno carina carl carla carlos carolin caroline carsten celina charles charlotte chen chiara chris christian christiane christina christine christoph christopher clara claudia claus clemens constantin cornelia cornelius dan daniel daniela daria david deepak denise dennis diana diego dieter dirk dominic dominik doris elena elif elisa elisabeth elizabeth ella emil emilia emily emma emre enrico eric erik esther eva fabian fabio fatima felix ferdinand fernando finn finja florian francesca francesco frank franz franziska frederic frederik frederike frieda friederike friedrich fritz gabi gabriel gabriele georg gerd gerhard giulia greta gregor günter günther hanna hannah hannes hans harald harry hassan heike heiko heiner heinrich helena helene helge hendrik henning henri henrik henry holger horst ibrahim ida ines inga ingrid irina isabel isabell isabella isabelle ivan jack jacob jakob james jan jana janina janis jannik jannis jasmin jason javier jens jennifer jessica jim joachim joel johann johanna johannes john jonah jonas jonathan jörg jörn jorge josef joseph josephine joshua juan jule julia julian juliane julien julius jürgen justin justus kai karin karina karl karla karolin karsten kaspar katarina katharina kathrin katja katrin kevin kerstin kilian kim klara klaus konrad konstantin kristin kristina kumar lara larissa lars lasse laura laurenz lea lena leni lenard lennard lennart leo leon leonard leonhard leonie leopold levin liam lilly lina linda linh linus lisa lorenz lotta lotte louis louisa luca lucas lucia lucie ludwig luis luisa luise luka lukas lutz magdalena magnus maja malte mandy manfred manuel manuela mara marc marcel marco marcus mareike maren margarete maria mariam marie marina mario marion marius markus marlene marlon marta martha martin martina marvin mateo mathias mathilda mats matteo matthew matthias matthis maurice max maximilian maya mehmet mei melanie melina melissa merle mia michael michaela michel michelle miguel mika mike mila milan mina miriam mirko mohamed mohammed monika moritz murat mustafa nadine nadja nancy natalia natalie nathan neha nele nicholas nicklas niclas nico nicolas nicole niels niklas nikolai nikolas nils nina noah nora norbert olaf ole oliver olivia omar oscar oskar otto pablo pascal patricia patrick paul paula pauline pedro peter petra phil philip philipp pia pierre priya rachel rafael rahul ralf ralph raphael raj ravi rebecca regina reinhard renate rené ricardo richard robert robin roland rolf roman ronja rosa ruben rüdiger rudolf ryan sabine sabrina sam samantha samuel sandra sara sarah sascha scott sean sebastian selin selina severin silke silvia simon simone sina sofia sofie sonja sophia sophie stefan stefanie steffen steffi stella stephan stephanie steve steven susan susanne sven svenja tabea tamara tanja tarek tatjana teresa theresa thea thilo thomas thorben thorsten till tilman tim timo timon tina tobias tom tomas torben torsten tristan ulrich ulrike ursula ute uwe valentin valentina valerie vanessa vera verena veronika victor victoria viktor viktoria vincent volker walter wei werner wilhelm william wolfgang xaver yannick yannik yasmin yuki yusuf yvonne zeynep zoe').split(' '));
  const NAME = /^@?\p{Lu}[\p{L}'’-]*(?:\s+\p{Lu}[\p{L}.'’-]*){0,2}$/u, erst = (x) => x.replace(/^@/, '').trim().split(/\s+/)[0].toLowerCase(), ich = (x) => ICH.test(x) || (NAME.test(x) && ICH.test(erst(x))), eigen = (x) => ich(x) || ALLE.test(x);
  const teile = (s) => s.split(/\s*(?:[,;&+/()[\]]|\bund\b|\band\b)\s*/i).map((x) => x.replace(/\?$/, '').trim()).filter(Boolean), istName = (x) => ICH.test(x) || ALLE.test(x) || NAME.test(x);
  const mensch = (x, K) => /^@/.test(x) || eigen(x) || K.leute.has(erst(x)) || NAMEN.has(erst(x)), klein = (t) => (/^\p{Lu}\p{Ll}/u.test(t) ? t[0].toLowerCase() + t.slice(1) : t), istSeite = (x) => { const n = A.name2(x), s = A.seiteNach(x); return !!s && [s.name, s.id].concat(s.auch || []).some((y) => A.name2(y) === n); };
  A.vorname = (w) => NAMEN.has(String(w).toLowerCase()) || kontakte().has(String(w).toLowerCase());
  const kontakte = () => { const s = new Set(); Object.values(A.z.leute).forEach((p) => { const v = String(p.n || '').trim().split(/\s+/)[0]; if (v.length > 2 && /^\p{Lu}/u.test(v)) s.add(v.toLowerCase()); }); return s; };
  const nurZeit = (s) => { const x = s.replace(/^(?:frist|deadline|due|fällig|datum|date|wann)\s*:?\s*/i, ''), o = A.lies('x ' + x); return o.t === 'X' && (o.d || o.z) ? x : ''; };
  const zuKlein = /^(?:nicht|jetzt|erst|zuerst|sonst|selbst|direkt|vielleicht|mit|seit|samt|fast|bereits|zurzeit|gut|weit|laut)$/, SOLL = /^(?:to|will|should|must|soll|sollte|sollen|muss|müssen|möchte|wird|werde|werden)$/, IST = /^(?:kann|können|darf|dürfen|ist|sind|hat|haben|hatte|hatten|war|waren|has|have|had|is|are|was|were|does|did)$/;
  // „Mara meint“ und „Jonas kommt“ erzählen nur. Außerhalb der Aufgaben wird daraus keine.
  const REDET = /^(?:kann|können|darf|dürfen|ist|sind|hat|haben|hatte|hatten|war|waren|has|have|had|is|are|was|were|does|did|sagt|meint|meinte|findet|glaubt|denkt|berichtet|erzählt|erklärt|erläutert|zeigt|kennt|weiß|mag|erwähnt|betont|schlägt|fehlt|kommt|kommen|geht|gehen|bleibt|bleiben|steht|stehen|sitzt|heißt|braucht|brauchen|freut|wünscht|hofft|sieht|sehen|hält|liegt|wartet|warten|startet|starten|beginnt|beginnen|endet|läuft|verweist|bedankt|lobt|stimmt|stimmen|lehnt|warnt|wohnt|treffen|trifft|started|asked|confirmed|said|mentioned|agreed|noted|reported|thinks|suggested)$/;

  // „Alex, bis Freitag“, „Mara und Jonas“: nur Namen und Zeit, sonst null. offen: Auch ein unbekannter Name zählt.
  const werWann = (s, K, offen) => {
    const wer = [], zeit = [];
    for (const x of teile(s.replace(/^(?:wer|who|owner|verantwortlich(?:e[rn]?)?|zuständig|assignee|assigned to|by|von|durch|für|for)\s*:?\s+/i, ''))) {
      const z = nurZeit(x), m = z ? null : /^(\S+(?:\s\p{Lu}\S*)?)\s+(.+)$/u.exec(x); if (z) { zeit.push(z); continue; }
      if (istName(x) && (mensch(x, K) || (offen && !istSeite(x)))) wer.push(x); else if (m && istName(m[1]) && mensch(m[1], K) && nurZeit(m[2])) { wer.push(m[1]); zeit.push(nurZeit(m[2])); } else return null;
    }
    return wer.length && wer.length < 6 ? { wer: wer, zeit: zeit.length ? ' ' + zeit.join(' ') : '' } : null;
  };
  // Sucht in einer Zeile, wer etwas tun soll. K.vorn und K.hinten: In diesem Text stehen Namen immer an dieser Stelle, dann zählt auch ein unbekannter.
  const werIn = (t, K) => {
    let m, r; const gib = (rest, wo) => ({ wer: r.wer, t: (String(rest || '').trim() + r.zeit).trim(), wo: wo });
    if ((m = /^(.*?\S)[\s,;(–—|-]+(?:wer|who|owner|verantwortlich(?:e[rn]?)?|zuständig|assignee|assigned to)\s*:?\s+([^()]{2,60}?)\)?\s*\.?$/iu.exec(t)) && (r = werWann(m[2], K, true))) return gib(m[1], 'hinten');
    for (const offen of [false, true]) {
      if (!offen || K.vorn) for (const re of [/^\[([^\]]{2,60})\]\s*:?\s*(\S.*)$/u, /^(.{2,60}?)\s*(?::|->|→|=>|\s[–—-](?=\s))\s*(\S.*)$/u]) if ((m = re.exec(t)) && (r = werWann(m[1], K, offen))) return gib(m[2], 'vorn');
      if (!offen || K.hinten) for (const re of [/^(.*\S)\s*[([]([^()[\]]{1,60})[)\]]\s*[.!]?()$/u, /^(.*\S)\s*[([]([^()[\]]{1,60})[)\]]\s*(\S.*)$/u, /^(.*\S)\s*(?:->|→|=>|:|\||\s[–—-]\s)\s*([^–—>→:|]{2,60})()$/u]) if ((m = re.exec(t)) && (!m[3] || nurZeit(m[3])) && (r = werWann(m[2], K, offen))) { if (m[3]) r.zeit += ' ' + nurZeit(m[3]); return gib(m[1], 'hinten'); }
    }
    const l = (t.match(/(?:^|\s)@\p{L}[\p{L}.'’-]*/gu) || []).map((x) => x.trim()); if (l.length) return { wer: l, t: l.reduce((s, x) => s.replace(x, ' '), t).replace(/\s+/g, ' ').trim(), wo: 'hinten' };
    m = /^((?:\p{Lu}[\p{L}'’-]*|ich|wir)(?:\s+\p{Lu}[\p{L}'’-]*)?(?:\s*(?:,|und|and|&)\s*(?:\p{Lu}[\p{L}'’-]*(?:\s+\p{Lu}[\p{L}'’-]*)?|ich))*)\s+(\p{Ll}\p{L}*)(?:\s+(\S.*))?$/u.exec(t);
    if (m) { const w = teile(m[1]), v = m[2], ichs = w.every(ich) && /^(?:ich|i)$/i.test(w[0]); if (w.length && w.every(istName) && w.some((x) => mensch(x, K)) && !zuKlein.test(v) && (SOLL.test(v) || IST.test(v) || /^needs?$/.test(v) || (ichs ? /e$/ : w.length > 1 || /^wir$/i.test(w[0]) ? /(?:en|ern|eln)$/ : /[^aeiou]t$|(?:e|ie|ü|ä|u|a)t$/).test(v))) return { wer: w, t: (m[3] && (SOLL.test(v) || /^needs?$/.test(v)) ? m[3].replace(/^to\s+/, '').replace(/^(?:noch|dann|auch)\s+/, '') : t), satz: m[3] && SOLL.test(v) ? '' : m[1], verb: v, wo: 'satz' }; }
    return (m = /^(?:ich|wir|man|we|i)\s+(?:müssen|muss|sollten|sollte|sollen|soll|werden|werde|wollen|will|möchten|möchte|need to|should|have to|must)\s+(?:(?:noch|dann|auch|nochmal)\s+)*(\S.*)$/i.exec(t)) ? { wer: ['ich'], t: m[1], verb: 'soll', wo: 'satz' } : null;
  };

  /* ---------- Welcher Abschnitt ist das? ---------- */

  const art = (s) => new RegExp('^(?:(?:die|der|das|unsere?|meine?|deine?|neue|offene|weitere|wichtigste|konkrete|alle|open|new|my|our|key|your|main|suggested|recommended|agreed|vorgeschlagene|vereinbarte)\\s+)*(?:' + s + ')(?:\\s*(?:und|and|&|/|\\+|für|bis|aus|von|nach|im|in|from|for|until|by)\\s.*)?$', 'i');
  const TUN = art('aufgaben?(?:liste|verteilung)?|arbeitspakete|hausaufgaben|to-?dos?(?:[ -]?liste?)?|to do(?: list)?|action ?(?:items?|points?|plan)|actions|next ?steps?|nächste[rn]? schritte?|naechste schritte|follow[ -]?up(?:s|[ -]?tasks?| items?)?|folgeaufgaben|zu (?:tun|erledigen|klären)|was zu tun ist|ma(?:ß|ss)nahmen(?:plan)?|wer (?:macht|tut|übernimmt) was|tasks?|offene punkte|verantwortlichkeiten|zuständigkeiten|responsibilities|commitments|deliverables');
  const FEST = art('beschl(?:u|ü|ue)ss(?:e|en)?|beschlossen(?:es)?|entscheidung(?:en)?|entschieden|(?:key )?decisions?(?: made)?|decided|agreed|agreements?|vereinbart(?:es)?|vereinbarung(?:en)?|festgelegt(?:es)?'), LOSE = art('ergebnisse?|outcomes?|resultate?');
  const DABEI = /^(?:teilnehm\w*(?:[:*]innen)?|teilgenommen|anwesen\w*|abwesen\w*|entschuldigt|fehlt|dabei|attendees|participants|present|absent|apologies|people|invited|eingeladen|gäste)$/i;
  const FREI = art('notizen|notes|protokoll|mitschrift|minutes|diskussion|discussion|besprochen(?:es)?|sonstiges|verschiedenes|misc|updates?|status|stand|details|meeting(?:[ -]?(?:notes|notizen|minutes))?'), NIE = art('agenda|tagesordnung|themen?|topics?|zusammenfassung|(?:quick |executive )?(?:summary|recap)|overview|überblick|hintergrund|kontext|context|(?:offene |open )?(?:fragen|questions)|infos?|information(?:en)?|ideen|ideas|parkplatz|parking lot|risiken|risks|nächste[rs]? (?:treffen|termin|meeting|runde|call|sitzung|besprechung)|next (?:meeting|call|sync)|links?|anhang|anhänge|attachments|meeting records|(?:key )?(?:points|takeaways|insights|highlights)|(?:key )?discussion points|feedback|rückblick|retro|fazit|transcript|transkript|ort|location|dauer|duration');
  // tun, fest (beschlossen), lose (Ergebnisse, gilt nur zusammen mit anderem), beides, dabei (Leute), frei (jede Zeile für sich) oder nie (keine Aufgaben)
  const abschnitt = (s) => { const x = s.replace(/^[^\p{L}\d]+/u, '').replace(/^\d{1,2}[.)]\s+/, '').replace(/\s*[([].*[)\]]\s*$/, '').replace(/[\s:.–-]+$/, '').trim(); if (!x || x.split(/\s+/).length > 7) return ''; if (/^(?:top|agendapunkt|tagesordnungspunkt)\s*\d+/i.test(s)) return 'frei'; const b = FEST.test(x); return TUN.test(x) ? (b || (/\s(?:und|and|&|\/)\s/.test(x) && x.split(/\s(?:und|and|&|\/)\s/).some((y) => FEST.test(y))) ? 'beides' : 'tun') : b ? (x.split(/\s(?:und|and|&|\/)\s/).some((y) => TUN.test(y)) ? 'beides' : 'fest') : LOSE.test(x) ? 'lose' : DABEI.test(x) ? 'dabei' : FREI.test(x) ? 'frei' : NIE.test(x) ? 'nie' : ''; };
  const RUNDE = /meeting|treffen|besprechung|\bcall\b|\bsync\b|jour ?fixe?|\bjf\b|weekly|daily|stand-?up|kick-?off|\bretro\b|sitzung|protokoll|minutes|1:1|1on1|workshop|\w*runde\b/i;

  /* ---------- Eine Zeile sauber machen ---------- */

  const PUNKT = /^\s*(?:(?:[-*+•–—‣▪◦·●○➢➤►→]|->|=>|\d{1,2}[.)]|\\?\[[ xX]?\\?\]|☐|☑|☒|✓|✔️?|✅|🔲|⬜️?)\s+)+/u, ZEIT = /^[([]?\d{1,2}:\d\d(?::\d\d)?[)\]]?\s*[-–|]?\s*/;
  const schlicht = (s) => s.replace(/\\([[\]_*#-])/g, '$1').replace(/\[([^\]]+)\]\((?:https?:|mailto:)[^)]*\)/g, '$1').replace(/\*\*|__|`|~~/g, '').replace(/^\*(\S.*\S)\*$/, '$1').replace(/<br\s*\/?>/gi, ' ').replace(/\s+/g, ' ').trim();
  const ohneKlammer = (t) => t.replace(/\s*[([]([^()[\]]{2,30})[)\]]/g, (a, s) => { const z = nurZeit(s); return z ? ' ' + z : a; });
  // „Tue, 22 Dec 26“, „12/22/2026“ und „22.12.“ ohne Jahr: Ein Meeting liegt nicht Monate voraus
  const tagIn = (s) => {
    const x = s.replace(/\b(\d{1,2})\/(\d{1,2})\/(\d{4}|\d\d)\b/, (a, m, t, j) => { const J = j.length === 2 ? '20' + j : j, us = J + '-' + zwei(+m) + '-' + zwei(+t), eu = J + '-' + zwei(+t) + '-' + zwei(+m); return +m > 12 || (+t < 13 && us > A.heute()) ? eu : us; }).replace(/(\d{1,2}(?:\.|st|nd|rd|th)?\s+\p{L}{3,9}\.?,?\s+)(\d\d)(?=$|[\s,·|)])/u, '$120$2').replace(/(\p{L}{3,9}\.?\s+\d{1,2}(?:st|nd|rd|th)?,\s*)(\d\d)(?=$|[\s,·|)])/u, '$120$2');
    const o = A.lies('x ' + ohneKlammer(x).replace(/\b(daily|weekly|monthly|täglich|wöchentlich|monatlich)/gi, '$1\u2060')); o.t = o.t.replace(/\u2060/g, ''); if (o.d && A.diff(o.d) > 45 && !/\d{4}/.test(x)) o.d = +o.d.slice(0, 4) - 1 + o.d.slice(4); return o;
  };
  const TAT = /(?:^|\s)[a-zäöüß]{2,}(?:en|ern|eln|tun)$/, FERTIG = /(?:^|\s)(?:(?:an|ab|auf|aus|ein|mit|nach|vor|zu|um|weg|los|fest|zurück|statt|fertig)?ge(?!ben|hen|stalten|nehmigen|winnen|währen)[a-zäöüß]{3,}en|(?:be|ver|ent|er|zer)[a-zäöüß]*(?:oss|och|ob|ied|rieb|omm|unk)en|offen|morgen|zusammen|dagegen|oben|unten|vorhanden|zufrieden|einverstanden|verschieden|worden|sieben|wegen|haben|werden|können|müssen|sollen|wollen|dürfen|neben|zwischen|gegen|wochen|stunden|minuten|personen|leuten|allen|ihnen|innen)$/, SATZ = /\s(?:sind|ist|war|waren|haben|hat|hatte|hatten|wird|wurde|wurden|bleibt|bleiben|gibt|geht|läuft|kommt|kommen|are|is|was|were|has|have|will be)\s/i;
  const ENGL = /^(?:please\s+)?(?:send|share|ask|check|confirm|book|buy|order|prepare|write|draft|review|update|create|call|email|schedule|set up|follow up|finali[sz]e|organi[sz]e|collect|contact|reach out|submit|sign|invite|print|design|publish|research|fix|clarify|define|find|upload|add|translate|arrange|coordinate|align|decide|look into|complete|finish|provide|compile|gather|register|apply|pay|remind)\s/i;
  const nachTat = (t) => { const x = t.replace(/\s+#[\p{L}\d_-]+/gu, '').replace(/[.!]+$/, ''); return /\s/.test(x) && !SATZ.test(' ' + x + ' ') && ((TAT.test(x) && !FERTIG.test(x)) || ENGL.test(x)); };
  const VOR = [[/^(?:todo|to-do|aufgabe|task|action(?: item)?|ap|ai)\s*(?::|->|→|\s[–-]\s)\s*/i, 'tun'], [/^(?:beschluss|beschlossen|entscheidung|entschieden|decision|decided|agreed|vereinbart)\s*(?::|->|→|\s[–-]\s)\s*/i, 'fest'], [/^(?:info|fyi|frage|question|idee|idea|notiz|note|status|update|hinweis)\s*:\s*/i, 'nie']];

  // „Alex bestätigt Raum 4“ und „Ich bereite die Folien vor“ stehen als To-do besser so da: „Raum 4 bestätigen“, „Die Folien vorbereiten“. Was nicht eindeutig ist, bleibt stehen.
  const STARK = { spricht: 'sprechen', gibt: 'geben', nimmt: 'nehmen', liest: 'lesen', trifft: 'treffen', sieht: 'sehen', hält: 'halten', lädt: 'laden', trägt: 'tragen', hilft: 'helfen', wirft: 'werfen', fährt: 'fahren', schlägt: 'schlagen', lässt: 'lassen', läuft: 'laufen', tritt: 'treten' };
  const grundform = (v) => { if (/(?:en|ern|eln)$/.test(v)) return v; const m = /^(be|ver|über|ent|er|unter)?(spricht|gibt|nimmt|liest|trifft|sieht|hält|lädt|trägt|hilft|wirft|fährt|schlägt|lässt|läuft|tritt)$/.exec(v); if (m) return (m[1] || '') + STARK[m[2]]; if (/e$/.test(v)) return /[^aeiouäöülh]le$/.test(v) ? v.slice(0, -2) + 'eln' : /[^i]ere$/.test(v) ? v.slice(0, -3) + 'ern' : v + 'n'; return /[^l]elt$/.test(v) && !/[eh]elt$/.test(v) ? v.slice(0, -1) + 'n' : /ert$/.test(v) && (!/iert$/.test(v) || /eiert$/.test(v)) ? v.slice(0, -1) + 'n' : /et$/.test(v) ? v.slice(0, -1) + 'n' : v.slice(0, -1) + 'en'; };
  const tatForm = (t, vorn, verb) => {
    if (IST.test(verb) || REDET.test(verb) || /[,:;?]|\s(?:dass|ob|weil|wenn|sobald|damit|falls|bis|oder|sowie|uns)(?:\s|$)|\s(?:und|and)\s+(?!(?:der|die|das|den|dem|des|eine?[nmrs]?|unsere?n?|alle[ns]?|mit|an|für)\b)\p{Ll}/u.test(t.slice(vorn.length))) return t;
    let w = t.slice(vorn.length).trim().split(/\s+/).slice(1), g = grundform(verb); if (/^(?:sich|mich)$/.test(w[0])) w = w.slice(1);
    if (w.length && /^(?:ab|an|auf|aus|bei|ein|fest|her|hin|los|mit|nach|um|vor|weg|weiter|zu|zurück|zusammen|frei|fertig|durch|sicher|bereit)$/.test(w[w.length - 1])) g = w.pop() + g; return w.concat(g).join(' ');
  };

  // Eine Tabelle mit „Aufgabe | Wer | Bis“ liest sich wie eine Liste
  const zellen = (r) => (/^\s*\|/.test(r) ? r.trim().replace(/^\||\|$/g, '').split('|') : r.split('\t')).map((x) => schlicht(x));
  const ohneTabellen = (roh) => {
    const aus = roh.slice(); let K = null;
    roh.forEach((r, i) => {
      if (!/^\s*\|.*\|/.test(r) && !/\S\t+\S/.test(r)) { K = null; return; } const c = zellen(r); if (c.every((x) => /^[:\s-]*$/.test(x))) { aus[i] = ''; return; }
      if (!K) { const f = (re) => c.findIndex((x) => re.test(x)), was = f(/^(?:aufgaben?|tasks?|to-?dos?|action(?: items?)?|ma(?:ß|ss)nahmen?|was|what|punkt)$/i); K = { was: was, wer: f(/^(?:wer|who|owner|verantwortlich\w*|zuständig\w*|assignee|person|name)$/i), wann: f(/^(?:bis(?: wann)?|wann|frist|due(?: date)?|deadline|when|datum|date|fällig)$/i), stand: f(/^(?:status|stand|erledigt|done)$/i) }; if (was < 0 || (K.wer < 0 && K.wann < 0)) K = { was: -1 }; else aus[i] = 'Aufgaben:'; return; }
      if (K.was < 0) return; const ok = K.stand >= 0 && /^(?:done|erledigt|fertig|x|✓|✔|✅|ja|yes|abgeschlossen|completed?)/i.test(c[K.stand] || ''), wann = c[K.wann] || '';
      aus[i] = c[K.was] ? '- ' + (ok ? '[x] ' : '') + c[K.was] + (wann && nurZeit(wann) ? ' bis ' + nurZeit(wann).replace(/^bis\s+/i, '') : '') + (c[K.wer] && c[K.wer] !== '-' ? ' (' + c[K.wer] + ')' : '') : '';
    });
    return aus;
  };

  /* ---------- Den ganzen Text lesen ---------- */

  const eintrag = (r, p, am) => {
    const fremd = (r.wer || []).filter((x) => !eigen(x)).map((x) => x.replace(/^@/, '')), o = A.liesVon(ohneKlammer(r.t).replace(/^(?:bitte|please)\s+(?=\S)/i, ''), p, am);
    if (/[.]\s*$/.test(r.t) && !/(?:usw|etc|evtl|bzw|ca)\.$/i.test(o.t)) o.t = o.t.replace(/([^.])\.$/, '$1');
    if (r.satz && (r.wer.some(ich) || /^wir$/i.test(r.satz))) o.t = tatForm(o.t, r.satz, r.verb).replace(/^./, (x) => x.toUpperCase());
    if (fremd.length) o.wer = fremd.slice(0, 3).join(', '); return o;
  };
  // Steht so schon auf der Liste? Dann kommt es nicht noch einmal.
  const steht = (o) => { const n = A.name2(o.t); return n.length > 3 && Object.values(A.z.todos).some((t) => A.name2(t.t) === n); };
  const seiteIn = (titel) => { const n = titel.toLowerCase(), s = Object.values(A.z.seiten).filter((s) => s.id !== 'home' && s.status === 'aktiv' && [s.name].concat(s.auch || []).some((x) => String(x).length > 2 && new RegExp('(^|[^\\p{L}\\d])' + String(x).toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\p{L}\\d])', 'u').test(n))).sort((a, b) => b.name.length - a.name.length)[0]; return s ? s.id : ''; };
  const VORNE = /^(?:(?:ai|ki)[ -])?(?:(?:meeting|team|call|besprechungs)[ -]?)?(?:notes|notizen?|minutes|summary|recap|protokoll|mitschrift|zusammenfassung|mom)\b\s*(?:(?:zum|zur|zu|vom|von|of|from|for|für|der|des)\s+)*[:–|-]?\s*/i;

  // Titel, Datum und Leute stehen oben, vor dem ersten Abschnitt. n: So viele Zeilen gehören dazu.
  const kopfVon = (Z, roh, K) => {
    const o = { t: '', d: '', z: '', p: '', n: 0, dabei: false, weg: [] };
    for (; o.n < Math.min(9, Z.length - 1); o.n += 1) {
      const z = Z[o.n], w = Z[o.n + 1], m = /^([^:]{3,20}?)\s*:\s*(.+)$/.exec(z.t) || /^(invited|eingeladen|attachments|anhänge|meeting records)\s+(.+)$/i.exec(z.t), a = abschnitt(m ? m[1] : z.t); if (z.punkt || VOR.some((x) => x[0].test(z.t))) break;
      if (m && a === 'dabei') { if (!/^(?:entschuldigt|fehlt|abwes|absent|apolog)/i.test(m[1])) o.dabei = true; teile(m[2]).forEach((x) => { if (NAME.test(x) && !eigen(x)) K.leute.add(erst(x)); }); continue; }
      const T = tagIn(z.t.replace(/^(?:datum|date|wann|when|uhrzeit|zeit|time|am)\s*:?\s*/i, '')), rest = T.t.replace(/^X\b|\S+@\S+/g, '').replace(/\buhr\b/i, ''), wann = T.d && !/\p{L}{3}/u.test(rest);
      if (wann || (T.z && !/\p{L}{3}/u.test(rest) && /^(?:uhrzeit|zeit|time)/i.test(z.t))) { o.d = o.d || T.d; o.z = o.z || T.z; o.weg.push(z.nr); continue; }
      if (m && !o.t && /^(?:thema|betreff|titel|title|subject|topic|meeting|termin|besprechung)$/i.test(m[1])) { o.t = m[2]; o.weg.push(z.nr); continue; } if (m && a === 'nie') continue; if (!o.t && !m && a === 'frei' && !(w.punkt || roh[z.nr + 1] === '')) continue; // „Notes“ als erste Zeile
      if (a && !m && !VORNE.test(z.t)) break; const vorn = z.md || z.dick || roh[z.nr + 1].trim() === '' || w.punkt || w.md || abschnitt(w.t) || /^(?:invited|eingeladen|teilnehm|anwesen|attendees|participants|datum|date)\b/i.test(w.t) || !/\p{L}{3}/u.test(tagIn(w.t).t.replace(/^X\b/, '')) || (o.n === 0 && ((T.d && T.d <= A.heute()) || RUNDE.test(z.t)));
      if (o.t || !vorn || z.t.length > 110 || (/[.!?]$/.test(z.t) && !T.d) || (!z.md && !RUNDE.test(z.t) && (nachTat(T.t.replace(/^X\s*/, '')) || werIn(z.t, K)))) break;
      o.t = (T.d ? T.t.replace(/^X\s*/, '') : z.t).replace(VORNE, '').replace(/^[^\p{L}\d]+|[\s:,–|·(-]+$/gu, '').replace(VORNE, '').replace(/^./, (x) => x.toUpperCase()); o.weg.push(z.nr); o.p = T.p !== 'home' ? T.p : ''; if (T.d) { o.d = o.d || T.d; o.z = o.z || T.z; }
    }
    if (o.d && A.diff(o.d) > 30) o.d = ''; if (/^(?:meeting|call|termin|besprechung|treffen)$/i.test(o.t)) o.t = ''; o.p = o.p || seiteIn(o.t); return o;
  };

  // Gibt {t: Titel, d: Tag, z, p: Projekt, l: Zeilen, sicher, mitschrift, weg: Zeilen nur mit Titel und Datum, koepfe: Überschriften} zurück, null heißt kein Meeting.
  // l: {art: tun, andere, fest oder info, t, o: der Eintrag, wer, da: steht schon auf der Liste, ok: abgehakt, nr: Zeile}
  // w.immer: auch wenn nichts auf ein Meeting hindeutet. w.p: dieses Projekt gilt. w.d: Tag des Termins, falls im Text keiner steht.
  A.liesMeeting = (text, seite, w) => {
    const immer = !!(w && w.immer), koepfe = [];
    const roh = String(text || '').replace(/\r/g, '').split('\n'), Z = [];
    ohneTabellen(roh).forEach((r, nr) => { const punkt = PUNKT.exec(r), md = /^\s*(#{1,6})\s+/.exec(r), t = schlicht(r.replace(md ? md[0] : PUNKT, '')); if (/[\p{L}\d]/u.test(t)) Z.push({ nr: nr, t: t, e: /^\s*/.exec(r)[0].replace(/\t/g, '    ').length, punkt: punkt && !md ? punkt[0] : '', md: md ? md[1].length : 0, dick: /^\s*\*\*[^*]+\*\*:?\s*$/.test(r) }); });
    if (Z.length < (immer ? 1 : 2)) return null; const K = { leute: kontakte(), vorn: false, hinten: false }, kopf = kopfVon(Z, roh, K), rest = Z.slice(kopf.n), basis = Math.min(...rest.map((z) => z.e)), liste = rest.filter((z) => z.punkt).length > 1, p = (w && w.p) || kopf.p, tag = kopf.d || (w && w.d) || '', am = tag ? A.tag(tag).getTime() : 0;
    rest.forEach((z) => { z.e -= basis; }); // Sekunden aus einer Aufnahme sind keine Uhrzeit
    const STEMPEL = /\s*[([]\d{1,2}(?::\d\d){1,2}[)\]]$/, st = rest.filter((z) => STEMPEL.test(z.t)); if (st.length > 1 && st.some((z) => +/(\d)\D*$/.exec(z.t)[1] % 5)) st.forEach((z) => { z.t = z.t.replace(STEMPEL, ''); });
    const spricht = rest.filter((z) => !z.punkt && /^(?:\p{Lu}[\p{L}.'’-]*(?:\s\p{Lu}[\p{L}.'’-]*){0,2}|(?:Speaker|Sprecher(?:in)?) \d+)\s*(?:[([]?\d{1,2}:\d\d(?::\d\d)?[)\]]?)?\s*(?::(?:\s|$)|$)/u.test(z.t.replace(ZEIT, '')) && !abschnitt(z.t.split(':')[0]) && !VOR.some((x) => x[0].test(z.t))).map((z) => z.t.replace(ZEIT, '').split(/\s*[:([\d]/)[0]), mitschrift = rest.length > 7 && spricht.length > rest.length * 0.3 && new Set(spricht).size < spricht.length * 0.7 && !liste && !rest.some((z) => /^(?:tun|beides)$/.test(abschnitt(z.t)));
    // Stehen Namen in diesem Text immer vorn oder immer hinten und ist einer bekannt, sind es alle
    if (!mitschrift) ['vorn', 'hinten'].forEach((w) => { const da = rest.filter((z) => { const r = werIn(z.t, K); return r && r.wo === w; }).length; K[w] = da > 0; if (da && rest.filter((z) => { const r = werIn(z.t, K); return r && r.wo === w; }).length < 2) K[w] = false; });
    const kopfzeile = (z, w) => { const a = z.t.length < 70 && !/[.!?]$/.test(z.t) ? abschnitt(z.t) : '', folgt = w && w.punkt && (!z.punkt || w.e > z.e); return { a: a, ja: !!(z.md || z.dick || (a && (!z.punkt || folgt)) || (/:$/.test(z.t) && !z.punkt && z.t.length < 60) || (/^(?:top|agendapunkt)\s*\d+\b/i.test(z.t) && z.t.length < 80) || (liste && !z.punkt && folgt && z.t.length < 70 && !/[.!?]$/.test(z.t))) }; };
    const abs = rest.some((z, i) => { const h0 = kopfzeile(z, rest[i + 1]); return h0.ja && /^(?:tun|beides)$/.test(h0.a); });

    const l = [], namen = (t) => { const x = teile(t.replace(/:$/, '')); return x.length && x.length < 4 && x.every(istName) && x.some((y) => mensch(y, K)) && !x.some(istSeite) ? x : null; }; let teil = '', unter = '', projekt = p, ebene = 9, leer = true, wer = null, werE = -1, marken = 0, oben = null, thema = null; const knapp = [];
    rest.forEach((z, i) => {
      const w = rest[i + 1], folgt = w && w.punkt && (!z.punkt || w.e > z.e), H = kopfzeile(z, w), a = H.a, m = !z.punkt && /^([^:]{3,40}?)\s*:\s+(\S.*)$/.exec(z.t), ma = m ? abschnitt(m[1]) : '', luft = i > 0 && z.nr - rest[i - 1].nr > 1; let y = teil;
      if (oben && !z.md && !z.dick && z.e >= oben.e + 2) { oben.x.unter.push((z.punkt ? '- ' : '') + z.t); return; } oben = null; // eingerückt heißt: gehört zur Zeile darüber
      const N = (y === 'tun' || y === 'beides') && namen(z.t); if (N && (folgt || !z.punkt || /:$/.test(z.t))) { wer = N; werE = z.punkt ? z.e : -1; return; } // nur ein Name: Was darunter steht, ist seine Sache
      if (ma === 'dabei') { teile(m[2]).forEach((x) => { if (NAME.test(x) && !eigen(x)) K.leute.add(erst(x)); }); marken += 1; return; }
      if (ma === 'nie') { l.push({ art: 'info', t: z.t, nr: z.nr, unter: [] }); return; }
      if (H.ja && !(ma === 'tun' || ma === 'fest')) {
        const tief = z.md || (z.dick ? 7 : 8); koepfe.push(z.nr); if (a) marken += 1; else projekt = istSeite(z.t.replace(/:$/, '')) ? A.seiteNach(z.t.replace(/:$/, '')).id : p; const sorte = tief + (/:$/.test(z.t) ? ':' : ''); if (!a && y === 'tun' && (tief > ebene || leer || sorte === unter)) { if (leer) unter = sorte; wer = null; werE = -1; return; } // eine Zwischenüberschrift in den Aufgaben
        teil = a; ebene = tief; leer = true; unter = ''; wer = null; werE = -1; return;
      }
      if (werE >= 0 && z.e <= werE) { wer = null; werE = -1; } const pfeil = /(?:->|=>|→)\s+$/.test(z.punkt), v = VOR.find((x) => x[0].test(z.t)), s = v ? z.t.replace(v[0], '') : ma === 'tun' || ma === 'fest' ? m[2] : z.t, haken = /\[[ xX]?\\?\]|☐|☑|☒|🔲|⬜/u.test(z.punkt), ok = /\[[xX]\\?\]|☑|☒|✓|✔|✅/u.test(z.punkt); leer = false;
      if (y === 'dabei') { teile(s).forEach((x) => { if (NAME.test(x) && !eigen(x)) K.leute.add(erst(x)); }); return; }
      let r = mitschrift ? null : werIn(s, K); const klar = v || haken || ma === 'tun' || ma === 'fest'; if (klar) { y = v ? v[1] : haken ? 'tun' : ma; marken += 1; } else if (y === 'tun' && liste && !z.punkt && luft && !r && !nachTat(s)) y = 'nie'; // „Chat with meeting transcript“ unter der Liste
      const tat = r && (r.wo !== 'satz' ? !SATZ.test(' ' + r.t + ' ') : !REDET.test(r.verb) && !(r.satz && /^wir$/i.test(r.satz)) && !/,\s*(?:ob|dass|wie|wann|wer|wo|warum|if|that)\s/.test(r.t)), mein = !r || r.wer.some(eigen);
      if (y === 'beides') y = tat || (!r && nachTat(ohneKlammer(s))) ? 'tun' : 'fest'; else if (y === '' || y === 'frei') y = mitschrift ? 'nie' : r && r.wo === 'hinten' && tat ? 'tun' : abs ? 'nie' : tat && !(r.wer.every((x) => ALLE.test(x)) && r.wo === 'satz') ? 'tun' : !r && (nachTat(A.lies(ohneKlammer(s)).t) || (pfeil && TAT.test(s))) ? 'tun' : 'nie';
      if (thema && z.e <= thema.e) thema = null; const T = thema; if (z.punkt && folgt && !r && s.split(/\s+/).length < 4) thema = { e: z.e, t: s.replace(/[:.]$/, '') };
      if (y === 'tun' && !r && wer) r = { wer: wer, t: s }; const x = { art: 'info', t: s, nr: z.nr, unter: [], satz: !!(r && r.wo === 'satz') };
      // In den Aufgaben: „Catering“ mit eigenen Aufgaben darunter ist nur eine Überschrift
      if (y === 'tun' && folgt && !r && !nachTat(s) && s.split(/\s+/).length < 5) { const u = []; for (let j = i + 1; j < rest.length && rest[j].e > z.e; j += 1) u.push(rest[j]); if (u.some((q) => werIn(q.t, K) || nachTat(A.lies(ohneKlammer(q.t)).t))) return; }
      if (y === 'tun') { const o = eintrag(r || { t: s }, projekt || seite || 'home', am), auch = r ? r.wer.some(eigen) : mein; if (T) { const k = o.t.split(/\s+/).length; if (k < 2) o.t = T.t + ' ' + klein(o.t); else if (k < 4) o.t = T.t + ': ' + o.t; } // „Catering“ und darunter „Mara fragt nach“: Allein sagt die Zeile zu wenig
        Object.assign(x, { art: auch ? 'tun' : 'andere', o: o, t: o.t, ok: ok, wer: r ? r.wer.filter((q) => !eigen(q)).map((q) => q.replace(/^@/, '')).join(', ') : '' }); } else if (y === 'fest' || y === 'lose') { x.art = 'fest'; x.lose = y === 'lose'; }
      l.push(x); if (x.art !== 'info') oben = { e: z.e, x: x }; else if (z.punkt && !z.e && !abs && !klar && !folgt && !r && /^(?:|frei)$/.test(teil) && s.split(/\s+/).length < 4 && !/[\d:?]/.test(s) && !SATZ.test(' ' + s + ' ')) knapp.push([x, projekt]);
    });
    // Besteht die Liste sonst fast nur aus Aufgaben, ist auch „Folien“ eine
    if (knapp.length && l.filter((x) => x.o).length >= Math.max(4, knapp.length * 4)) knapp.forEach(([x, q]) => { const o = eintrag({ t: x.t }, q || seite || 'home', am); Object.assign(x, { art: 'tun', o: o, t: o.t, ok: false, wer: '' }); });
    l.forEach((x) => { if (!x.o) return; if (x.unter.length) x.o.notiz = x.unter.join('\n'); x.da = x.art === 'tun' && steht(x.o); });
    const T = l.filter((x) => x.art === 'tun'), F = l.filter((x) => x.art === 'andere'), V = F.filter((x) => nachTat(x.t) || x.satz).length, B = l.filter((x) => x.art === 'fest' && !x.lose), I = l.filter((x) => x.art === 'info'), gross = !!kopf.t && !istSeite(kopf.t);
    const ist = immer || mitschrift || kopf.dabei || (B.length && l.length > 1) || V > 1 || (abs && T.length + F.length > 0 && (F.length || I.length)) || (gross && l.length > 1 && ((kopf.d && (abs || (liste && I.length))) || (RUNDE.test(kopf.t) && (abs || I.length || kopf.d)) || A.meetingTermin({ t: kopf.t, d: kopf.d, z: kopf.z, p: p }, true)));
    return ist ? { t: kopf.t, d: kopf.d, z: kopf.z, p: p, l: l, weg: kopf.weg, koepfe: koepfe, mitschrift: mitschrift, sicher: !mitschrift && ((abs && T.length + F.length > 0) || marken > 1), text: String(text) } : null;
  };
  // Dasselbe für das, was ein Sprachmodell aus einer Mitschrift liest
  A.meetingEintrag = (wer, text, p, am) => { const l = teile(wer || ''), r = { wer: l, t: text }, auch = !l.length || l.some(eigen), o = eintrag(r, p, am); return { art: auch ? 'tun' : 'andere', o: o, t: o.t, wer: l.filter((x) => !eigen(x)).join(', '), da: auch && steht(o), unter: [] }; };
})();
