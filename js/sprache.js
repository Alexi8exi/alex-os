/* Alex OS: Sprache. Hört zu, schreibt mit und macht aus dem Gesagten Einträge.
   Das Aufschreiben und Einordnen übernehmen freie Modelle im eigenen Speicher bei Cloudflare, das geht auch in China.
   Ohne Speicher hört der Browser zu, und feste Regeln sortieren. Heraus kommen immer nur Vorschläge. */
'use strict';
(() => {
  const G = A.abgleich, LAENGE = 300; // höchstens fünf Minuten am Stück
  const OHR = '@cf/openai/whisper-large-v3-turbo', KOEPFE = ['@cf/google/gemma-4-26b-a4b-it', '@cf/meta/llama-3.3-70b-instruct-fp8-fast'];
  const Erkenner = window.SpeechRecognition || window.webkitSpeechRecognition, nimmtAuf = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);

  // Ob der Speicher Sprache versteht, weiß das Gerät auch ohne Netz noch vom letzten Abgleich
  const speicherKann = () => { if (G.stand === 'aus') return false; if (G.wecker) A.hier.merk('ki', G.wecker.ki ? 1 : null); return !!A.hier.lies('ki'); };
  // speicher: aufnehmen und dort aufschreiben lassen. browser: seine eigene Erkennung, bei Chrome über Google. tasten: nur das Textfeld.
  A.sprachWeg = () => (nimmtAuf && speicherKann() ? 'speicher' : Erkenner && !A.inChina() && navigator.onLine !== false ? 'browser' : 'tasten');

  /* ---------- Zuhören: gibt stopp(), weg() und ende zurück. o.pegel, o.zeit und o.text melden, was gerade ankommt. ---------- */

  const aufnehmen = async (o) => {
    const strom = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    const art = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'].find((t) => MediaRecorder.isTypeSupported(t)) || '', rec = new MediaRecorder(strom, Object.assign({ audioBitsPerSecond: 24000 }, art ? { mimeType: art } : {})), teile = [], t0 = Date.now();
    let weg = false, laut = 0, ton = null, bild = 0;
    const stopp = () => { if (rec.state !== 'inactive') rec.stop(); }, verdeckt = () => { if (document.hidden) stopp(); }; // ein Anruf kommt dazwischen: Was bis dahin gesagt ist, bleibt
    try { // wie laut es ist, bewegt die Perle
      ton = new (window.AudioContext || window.webkitAudioContext)(); const m = ton.createAnalyser(), b = new Float32Array(512); m.fftSize = 512; ton.createMediaStreamSource(strom).connect(m);
      const schau = () => { m.getFloatTimeDomainData(b); let s = 0; for (const x of b) s += x * x; const p = Math.min(1, Math.sqrt(s / b.length) * 7); laut = Math.max(laut, ton.state === 'running' ? p : 1); o.pegel(p); bild = requestAnimationFrame(schau); }; schau();
    } catch (e) { laut = 1; }
    const uhr = setInterval(() => { const s = Math.floor((Date.now() - t0) / 1000); o.zeit(s, LAENGE); if (s >= LAENGE) stopp(); }, 250);
    rec.ondataavailable = (e) => { if (e.data && e.data.size) teile.push(e.data); };
    const ende = new Promise((gut) => { rec.onstop = () => { clearInterval(uhr); cancelAnimationFrame(bild); document.removeEventListener('visibilitychange', verdeckt); strom.getTracks().forEach((t) => t.stop()); if (ton) ton.close().catch(() => {}); gut(weg ? null : { blob: new Blob(teile, { type: rec.mimeType || art }), still: laut < 0.02 }); }; });
    strom.getTracks().forEach((t) => { t.onended = stopp; }); document.addEventListener('visibilitychange', verdeckt); rec.start(1000);
    return { stopp: stopp, weg: () => { weg = true; stopp(); }, ende: ende };
  };
  // Am Handy hört die Erkennung nach jeder Pause auf und wird neu gestartet, bis du fertig bist
  const browserHoert = (o) => {
    let text = '', neu = '', aus = false, weg = false, fehler = '', leer = 0, r = null, gib = null; const t0 = Date.now(), ende = new Promise((gut) => { gib = gut; });
    const uhr = setInterval(() => { const s = Math.floor((Date.now() - t0) / 1000); o.zeit(s, LAENGE); if (s >= LAENGE) stopp(); }, 250), stopp = () => { aus = true; try { r.stop(); } catch (e) { /* schon still */ } };
    const los = () => {
      neu = ''; r = new Erkenner(); r.lang = 'de-DE'; r.interimResults = true; r.continuous = !/Android/.test(navigator.userAgent);
      r.onresult = (e) => { leer = 0; let vorab = ''; neu = ''; for (let i = 0; i < e.results.length; i += 1) { const x = e.results[i], t = x[0].transcript.trim(); if (!t) continue; if (x.isFinal) neu += t + (/[.!?]$/.test(t) ? ' ' : '. '); else vorab += t + ' '; } o.text((text + neu + vorab).trim()); };
      r.onspeechstart = () => o.pegel(0.45); r.onspeechend = () => o.pegel(0);
      r.onerror = (e) => { if (/not-allowed|service|audio-capture/.test(e.error)) fehler = 'mikro'; else if (e.error === 'network') fehler = 'netz'; };
      r.onend = () => { text += neu; leer += neu ? 0 : 1; if (!aus && !weg && !fehler && leer < 4) { try { los(); return; } catch (e) { /* dann ist es zu Ende */ } } clearInterval(uhr); gib(weg ? null : { text: text.trim(), fehler: text.trim() ? '' : fehler }); };
      r.start();
    };
    los(); return { stopp: stopp, weg: () => { weg = true; stopp(); }, ende: ende };
  };
  A.hoere = async (o) => {
    try { return A.sprachWeg() === 'speicher' ? await aufnehmen(o) : browserHoert(o); } catch (e) { throw new Error(/NotAllowed|Security/.test(e.name) ? 'mikro' : 'keinmikro'); }
  };

  /* ---------- Aufschreiben ---------- */

  const b64 = (blob) => new Promise((gut, weg) => { const r = new FileReader(); r.onload = () => gut(String(r.result).split(',')[1] || ''); r.onerror = () => weg(r.error); r.readAsDataURL(blob); });
  const wav = (d) => {
    const b = new DataView(new ArrayBuffer(44 + d.length * 2)), wort = (p, t) => { for (let i = 0; i < t.length; i += 1) b.setUint8(p + i, t.charCodeAt(i)); };
    wort(0, 'RIFF'); b.setUint32(4, 36 + d.length * 2, true); wort(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 16000, true); b.setUint32(28, 32000, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); wort(36, 'data'); b.setUint32(40, d.length * 2, true);
    for (let i = 0; i < d.length; i += 1) b.setInt16(44 + i * 2, Math.max(-1, Math.min(1, d[i])) * 32767, true);
    return new Blob([b.buffer], { type: 'audio/wav' });
  };
  // Stücke von höchstens 28 Sekunden, geschnitten an der leisesten Stelle davor
  const alsWav = async (blob) => {
    const R = 16000, d = (await new OfflineAudioContext(1, 1, R).decodeAudioData(await blob.arrayBuffer())).getChannelData(0), aus = [];
    for (let von = 0; von < d.length;) {
      let bis = Math.min(d.length, von + 28 * R);
      if (bis < d.length) { let wenig = Infinity, wo = bis; for (let i = bis - 6 * R; i + 1600 < bis; i += 800) { let s = 0; for (let j = i; j < i + 1600; j += 8) s += Math.abs(d[j]); if (s < wenig) { wenig = s; wo = i + 800; } } bis = wo; }
      aus.push(wav(d.subarray(von, bis))); von = bis;
    }
    return aus;
  };
  // Mit den Namen der Seiten schreibt das Modell sie richtig
  const hilfe = () => 'Check-in mit To-dos und Terminen. Projekte: ' + A.aktive().filter((s) => s.id !== 'home').map((s) => s.name).join(', ').slice(0, 300) + '.';
  const hoerZu = async (blob, fein) => { const r = await A.serverRuf('/ki', { modell: OHR, eingabe: Object.assign({ audio: await b64(blob), language: 'de' }, fein ? { task: 'transcribe', initial_prompt: hilfe(), vad_filter: true, condition_on_previous_text: false } : {}) }, { frist: 120000 }); return String((r.aus || {}).text || '').trim(); };
  // Was das Modell bei Stille gern dazuerfindet
  const GEISTER = /\s*(?:Untertitel(?:ung)?(?:\s+(?:im Auftrag|der|des|von|aufgrund))[^.!?]*[.!?]?|(?:Vielen|Herzlichen) Dank f(?:ü|u)r(?:['’]?s| das| Ihre?) (?:Zuschauen|Zuhören|Aufmerksamkeit)[.!]?|Copyright [A-ZÄÖÜ]+ \d{4})\s*/gi;
  const KLAR = /^(?:netz|kivoll|kiweg|weg|zugross|gesperrt|unbekannt)$/;
  // Zuerst geht die Aufnahme so hin, wie sie ist, dann ohne Zusätze, zuletzt als WAV. Was auf diesem Gerät klappt, merkt es sich für einen Monat.
  A.schreibAuf = async (blob) => {
    const war = A.hier.lies('ohr', null), wege = [async () => [[blob], true], async () => [[blob], false], async () => [await alsWav(blob), false]]; let fehler = null;
    for (let i = war && Date.now() - war.am < 30 * 864e5 ? war.i : 0; i < 3; i += 1) {
      try { const [l, fein] = await wege[i](), t = []; for (const s of l) t.push(await hoerZu(s, fein)); A.hier.merk('ohr', i ? { i: i, am: Date.now() } : null); return t.join(' ').replace(GEISTER, ' ').replace(/\s+/g, ' ').trim(); } catch (e) { fehler = e; if (KLAR.test(e.message)) break; }
    }
    throw KLAR.test(fehler.message) ? fehler : new Error('ki');
  };

  /* ---------- Gesprochene Zeiten so schreiben, wie A.lies sie versteht: „halb elf“, „Viertel nach 9“, „eine halbe Stunde“ ---------- */

  const ZW = { ein: 1, eins: 1, eine: 1, einer: 1, zwei: 2, zwo: 2, drei: 3, vier: 4, 'fünf': 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, 'zwölf': 12, dreizehn: 13, vierzehn: 14, 'fünfzehn': 15, sechzehn: 16, siebzehn: 17, achtzehn: 18, neunzehn: 19, zwanzig: 20, einundzwanzig: 21, zweiundzwanzig: 22, dreiundzwanzig: 23, 'dreißig': 30, vierzig: 40, 'fünfundvierzig': 45, 'fünfzig': 50 };
  const zw = Object.keys(ZW).sort((a, b) => b.length - a.length).join('|'), Z = '(\\d{1,2}|' + zw + ')', wert = (x) => (/^\d/.test(x) ? +x : ZW[x.toLowerCase()]), V = '(^|[\\s,(])', E = '(?=[\\s,.;:!?)]|$)', re = (s) => new RegExp(V + s + E, 'gi');
  A.gesprochen = (text) => {
    const uhr = (h0, m) => zwei((h0 + 24) % 24) + ':' + zwei(m) + ' Uhr';
    let t = String(text || '')
      .replace(re('(?:eine\\s+)?dreiviertel\\s?stunde'), '$145 min').replace(re('(?:eine\\s+)?viertel\\s?stunde'), '$115 min').replace(re('(?:eine\\s+)?halbe\\s+stunde'), '$130 min').replace(re('(?:anderthalb|eineinhalb|1[,.]5)\\s+stunden?'), '$190 min')
      .replace(re(Z + '\\s+(stunden?|minuten?)'), (a, v, n, w) => v + wert(n) + (/^s/i.test(w) ? ' h' : ' min'))
      .replace(re('(?:um\\s+)?halb\\s+' + Z + '(?:\\s+uhr)?'), (a, v, n) => (wert(n) < 13 ? v + uhr(wert(n) - 1, 30) : a))
      .replace(re('(?:um\\s+)?dreiviertel\\s+' + Z + '(?:\\s+uhr)?'), (a, v, n) => (wert(n) < 13 ? v + uhr(wert(n) - 1, 45) : a))
      .replace(re('(?:um\\s+)?(viertel|fünf|zehn|zwanzig|5|10|15|20)\\s+(nach|vor)\\s+' + Z + '(?:\\s+uhr)?'), (a, v, m, w, n) => { const x = /^v/i.test(m) ? 15 : wert(m); return wert(n) > 24 ? a : v + (/^n/i.test(w) ? uhr(wert(n), x) : uhr(wert(n) - 1, 60 - x)); })
      .replace(re('(?:um\\s+)?' + Z + '\\s+uhr\\s+' + Z + '(?!\\s*(?:h|min|uhr|bis|st))'), (a, v, n, m) => (wert(n) < 24 && wert(m) < 60 ? v + uhr(wert(n), wert(m)) : a))
      .replace(re('(' + zw + ')\\s+uhr'), (a, v, n) => v + wert(n) + ' Uhr')
      .replace(new RegExp(V + '(um|ab|bis|gegen)\\s+' + Z + '(?=\\s*(?:[,.;!?]|$)|\\s+(?:mit|bei|beim|im|in|zum|zur|zu|nachmittags|abends|morgens|vormittags|früh|am|ist|habe|hab|treffe|kommt|geht|der|die|das|den|ein|eine|bis)\\s)', 'gi'), (a, v, w, n) => (wert(n) < 24 ? v + (/^gegen/i.test(w) ? 'um' : w) + ' ' + wert(n) + ' Uhr' : a));
    // „um 7 abends“, „heute Abend um 8“, „nachmittags um 3“
    const spaet = /(?:nachmittag|abend)s?(?=[\s,.;!?)]|$)/i.test(t); if (spaet) t = t.replace(/(^|[^\d:.])(\d{1,2})((?::\d\d)?\s+Uhr)/gi, (a, v, h0, r) => (+h0 > 0 && +h0 < 12 ? v + (+h0 + 12) + r : a));
    return t.replace(/\s+/g, ' ').trim();
  };
  // Nachts um eins meint „morgen“ den Tag, der schon begonnen hat
  const nacht = () => new Date().getHours() < 5, nachts = (t) => (nacht() ? String(t || '').replace(/(^|[^a-zäöüß])(über)?morgen(?![a-zäöüß])/gi, (a, v, ue, wo, s) => (/(?:heute|gestern|guten|am|jeden|diesen)$/i.test(s.slice(0, wo).trim()) ? a : v + (ue ? 'morgen' : 'heute'))) : t);
  // Was jemand über den Tag erzählt, passiert selten vor sechs Uhr morgens
  const wach = (z, text) => (z && +z.slice(0, 2) > 0 && +z.slice(0, 2) < 6 && !/früh|nacht|morgens/i.test(text) ? zwei(+z.slice(0, 2) + 12) + z.slice(2) : z);

  /* ---------- Einordnen ---------- */

  // Was das Modell und die Regeln schon kennen: Seiten und die nächsten To-dos, was heute dran ist zuerst
  const kontext = () => {
    const heute = A.fuerHeute(), bald = A.plus(A.heute(), 14), rest = A.offeneTodos().filter((t) => !heute.includes(t)), nah = rest.filter((t) => t.d && t.d <= bald), neu = rest.filter((t) => !nah.includes(t)).sort((a, b) => (b.nr || 0) - (a.nr || 0));
    return { seiten: A.aktive().filter((s) => s.id !== 'home' && A.lebt(s.id)), todos: heute.concat(nah, neu).slice(0, 60) };
  };
  const satz = (s) => { s = String(s || '').replace(/\s+/g, ' ').trim().replace(/^[\s,;:–-]+|[\s,;:.!–-]+$/g, ''); return s.replace(/^./, (x) => x.toUpperCase()); };
  const TAGWORT = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'], tagname = (d) => TAGWORT[A.tag(d).getDay()];

  const REGELN = `Du ordnest einen gesprochenen Check-in ein und antwortest nur mit JSON.

Teile den Text in einzelne Punkte. Lass nichts weg, erfinde nichts dazu.
Geht es bei einem Punkt um ein bekanntes To-do, kommt er unter "bekannt" mit dessen Nummer und nicht noch einmal unter "neu". Alles andere kommt unter "neu".

bekannt:
- was: "erledigt" ist geschafft. "heute" soll heute dran sein. "verschieben" an einen anderen Tag, dann "tag" füllen. "spaeter" irgendwann. "streichen" nicht mehr nötig. "notiz" heißt, es kommen nur Einzelheiten dazu.
- notiz: was zu diesem To-do neu gesagt wurde, je Zeile ein kurzer Stichpunkt in sinnvoller Reihenfolge. Sonst leer.

neu:
- art: "todo" ist etwas, das zu tun ist. "termin" findet zu einer festen Zeit statt, etwa Treffen, Kurs oder Arzt. "idee" ist ein Gedanke ohne Aufgabe. "geschafft" ist schon erledigt.
- titel: höchstens fünf Wörter. Ein To-do endet mit einem Verb. Ohne Tag, Uhrzeit und Projektnamen.
- projekt: die Nummer des Projekts, wenn es genannt ist oder eindeutig dazugehört. Sonst "P0".
- wann: die Worte für Tag und Uhrzeit genau so, wie sie gesagt wurden. Leer, wenn keine fielen.
- tag: derselbe Tag als Datum JJJJ-MM-TT, sonst leer. uhrzeit: SS:MM mit 24 Stunden, sonst leer.
- minuten: nur, wenn eine Dauer gesagt wurde. "kurz", "schnell" oder "nur eine Mail" sind 5. Sonst 0.
- notiz: Einzelheiten, die im Titel keinen Platz haben, je Zeile ein Stichpunkt. Sonst leer.
- wichtig: nur true, wenn es ausdrücklich so gesagt wurde, höchstens dreimal.

Füllwörter, Versprecher und Wiederholungen fallen weg. Bei einer Korrektur zählt das Letzte.

Beispiel mit heute = Montag 2026-03-02, P1 = Uni, P2 = Band, B1 = Mia zurückrufen, B2 = Sommerfest planen
Text: Also, Mia hab ich angerufen. Zum Sommerfest, da brauchen wir noch einen Grill, und die Einladung muss zuerst raus. Ähm, bis Donnerstag muss ich noch das Essay für die Uni abgeben, 1500 Wörter mit drei Quellen. Freitag um 19 Uhr ist Probe mit der Band. Vielleicht wäre auch mal ein Livestream cool.
Antwort: {"bekannt":[{"nr":"B1","was":"erledigt","tag":"","notiz":""},{"nr":"B2","was":"notiz","tag":"","notiz":"Zuerst die Einladung verschicken\\nGrill besorgen"}],"neu":[{"art":"todo","titel":"Essay abgeben","projekt":"P1","wann":"bis Donnerstag","tag":"2026-03-05","uhrzeit":"","minuten":0,"notiz":"1500 Wörter\\nDrei Quellen","wichtig":false},{"art":"termin","titel":"Probe","projekt":"P2","wann":"Freitag um 19 Uhr","tag":"2026-03-06","uhrzeit":"19:00","minuten":0,"notiz":"","wichtig":false},{"art":"idee","titel":"Livestream ausprobieren","projekt":"P2","wann":"","tag":"","uhrzeit":"","minuten":0,"notiz":"","wichtig":false}]}`;
  const lage = (text, was, K) => {
    const h0 = nacht() ? A.plus(A.heute(), -1) : A.heute(), d = new Date();
    return ['Heute: ' + tagname(h0) + ' ' + h0 + ', ' + (nacht() ? 'spät in der Nacht' : zwei(d.getHours()) + ':' + zwei(d.getMinutes()) + ' Uhr') + ({ m: ', Check-in am Morgen', a: ', Check-in am Abend' }[was] || ''),
      'Die nächsten Tage: ' + Array.from({ length: 13 }, (_, i) => A.plus(h0, i + 1)).map((x, i) => (i ? '' : 'morgen, ') + tagname(x) + ' ' + x).join('; '),
      'Projekte: P0 = Inbox' + K.seiten.map((s, i) => '; P' + (i + 1) + ' = ' + s.name + ((s.auch || []).length ? ' (auch ' + s.auch.slice(0, 3).join(', ') + ')' : '')).join(''),
      'Bekannte To-dos: ' + (K.todos.length ? K.todos.map((t, i) => '\nB' + (i + 1) + ' = ' + String(t.t).slice(0, 90) + ' (' + A.pname(t.p) + (t.d ? ', ' + (t.d <= h0 ? 'heute' : t.d) : t.st ? ', heute' : '') + ')').join('') : 'keine'),
      'Text: ' + text].join('\n\n');
  };
  const WAS = ['erledigt', 'heute', 'verschieben', 'spaeter', 'streichen', 'notiz'];
  const schema = (K) => {
    const wort = { type: 'string' }, aus = (l) => ({ type: 'string', enum: l }), ding = (p) => ({ type: 'object', properties: p, required: Object.keys(p), additionalProperties: false });
    return ding({ bekannt: { type: 'array', items: ding({ nr: K.todos.length ? aus(K.todos.map((t, i) => 'B' + (i + 1))) : wort, was: aus(WAS), tag: wort, notiz: wort }) },
      neu: { type: 'array', items: ding({ art: aus(['todo', 'termin', 'idee', 'geschafft']), titel: wort, projekt: aus(['P0'].concat(K.seiten.map((s, i) => 'P' + (i + 1)))), wann: wort, tag: wort, uhrzeit: wort, minuten: { type: 'integer' }, notiz: wort, wichtig: { type: 'boolean' } }) } });
  };
  const antwort = (r) => {
    let t = r && (r.response !== undefined ? r.response : ((r.choices || [])[0] || {}).message ? r.choices[0].message.content : ''); if (t && typeof t === 'object') return t;
    t = String(t || '').replace(/<think>[^]*?<\/think>/g, ''); const a = t.indexOf('{'), b = t.lastIndexOf('}'); try { return JSON.parse(t.slice(a, b + 1)); } catch (e) { return null; }
  };
  A.modellDa = speicherKann; // auch ohne Netz: Dieser Speicher hat ein Sprachmodell
  A.modellKann = () => speicherKann() && navigator.onLine !== false;
  // Fragt erst das eine Modell, dann das zweite. gut prüft die Antwort und gibt sie zurück, null heißt: unbrauchbar. Kommt nichts heraus, ist es null.
  // wie.warm: lieber etwas anderes als beim letzten Mal. wie.grund sagt hinterher, woran es lag.
  A.frageModell = async (name, auftrag, text, S, max, gut, frist, wie) => {
    wie = wie || {}; for (const modell of KOEPFE) { try {
      const gemma = /gemma/.test(modell), r = await A.serverRuf('/ki', { modell: modell, eingabe: Object.assign({ messages: [{ role: 'system', content: auftrag }, { role: 'user', content: text }], temperature: wie.warm ? 0.7 : 0.1, response_format: { type: 'json_schema', json_schema: gemma ? { name: name, strict: true, schema: S } : S } }, gemma ? { max_completion_tokens: max, chat_template_kwargs: { enable_thinking: false } } : { max_tokens: max }) }, { frist: frist });
      const o = antwort(r.aus), x = o && gut(o); if (x) return x; wie.grund = 'ki';
    } catch (e) { wie.grund = KLAR.test(e.message) ? e.message : 'ki'; if (KLAR.test(e.message)) break; } }
    return null;
  };
  const tagGut = (d) => { d = String(d || ''); return /^\d{4}-\d\d-\d\d$/.test(d) && A.tag(d) && A.iso(A.tag(d)) === d && A.diff(d) >= -1 && A.diff(d) < 740 ? d : ''; };
  // Den Tag rechnen unsere eigenen Regeln aus den gesagten Worten aus. Nur wenn sie die nicht kennen, gilt das Datum des Modells.
  const zeit = (x, text) => {
    const wann = A.gesprochen(nachts(x.wann)), o = wann ? A.lies('x ' + wann) : { t: 'X', d: '', z: '', min: 0, wdh: '' }, ganz = o.t === 'X', u = /^([01]?\d|2[0-3]):[0-5]\d$/.test(x.uhrzeit || '') ? String(x.uhrzeit).padStart(5, '0') : '';
    return { d: (ganz && o.d) || tagGut(x.tag) || o.d, z: wach(o.z || u, wann + ' ' + (o.z ? '' : text)), min: o.min || (x.minuten > 0 && x.minuten <= 600 ? Math.round(x.minuten) : 0), wdh: o.wdh };
  };
  // Stichpunkte, einer je Zeile, ohne Zeichen davor
  const zeilen = (s) => String(s || '').replace(/\\n/g, '\n').split('\n').map((z) => z.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, '').trim().replace(/^./, (x) => x.toUpperCase())).filter(Boolean).join('\n').slice(0, 2000);
  // Kommt ein To-do zweimal vor, sammeln sich die Notizen. Sonst zählt, was zuletzt gesagt wurde.
  const dazu = (nach, id, was, d, notiz) => { const alt = nach.get(id) || {}, n = [...new Set([alt.notiz, notiz].filter(Boolean).join('\n').split('\n'))].filter(Boolean).join('\n'), w = was === 'notiz' && alt.was ? alt : { was: was, d: d }; nach.set(id, Object.assign({ id: id, was: w.was, d: w.d }, n ? { notiz: n } : {})); };
  const pruefe = (o, K, text) => {
    if (!o || !(Array.isArray(o.neu) || Array.isArray(o.bekannt))) return null;
    const nach = new Map(), arten = ['todo', 'termin', 'idee', 'geschafft'];
    (Array.isArray(o.bekannt) ? o.bekannt : []).forEach((x) => { const t = K.todos[+String((x || {}).nr || '').replace(/^B/i, '') - 1], d = tagGut((x || {}).tag), n = zeilen((x || {}).notiz); if (!t || !WAS.includes(x.was) || (x.was === 'notiz' && !n)) return; dazu(nach, t.id, x.was === 'verschieben' && !d ? 'spaeter' : x.was, d, n); });
    const neu = (Array.isArray(o.neu) ? o.neu : []).slice(0, 40).map((x) => { const t = satz((x || {}).titel); if (!t) return null; const s = K.seiten[+String(x.projekt || '').replace(/^P/i, '') - 1] || (x.projekt && !/^P\d+$/i.test(x.projekt) && A.seiteNach(x.projekt)) || null; return Object.assign({ art: arten.includes(x.art) ? x.art : 'todo', t: t.slice(0, 140), p: s ? s.id : 'home', notiz: String(x.notiz || '').replace(/\\n/g, '\n').trim().slice(0, 2000), st: x.wichtig === true }, zeit(x, text)); }).filter(Boolean);
    return { neu: neu, bekannt: [...nach.values()], von: 'modell' };
  };
  const frage = async (modell, text, was) => {
    const K = kontext(), S = schema(K), gemma = /gemma/.test(modell);
    const r = await A.serverRuf('/ki', { modell: modell, eingabe: Object.assign({ messages: [{ role: 'system', content: REGELN }, { role: 'user', content: lage(text, was, K) }], temperature: 0.1, response_format: { type: 'json_schema', json_schema: gemma ? { name: 'checkin', strict: true, schema: S } : S } }, gemma ? { max_completion_tokens: 4000, chat_template_kwargs: { enable_thinking: false } } : { max_tokens: 4000 }) }, { frist: 75000 });
    return pruefe(antwort(r.aus), K, text);
  };

  /* ---------- Ohne Modell: feste Regeln. Gröber, aber ohne Netz. ---------- */

  const FUELL = /^(?:also|ja|nein|ähm?|öhm?|hm+|so|okay|ok|gut|na ja|naja|genau|und|oder|aber|dann|danach|außerdem|zudem|zusätzlich|ach ja|ach so|ach|ich glaube|ich denke|sonst|ansonsten|bitte|noch|auch|heute noch(?= ))(?:[,.!\s]+|$)/i, LEER = /^(?:(?:sonst |mehr )?(?:gibt es |ist |habe ich |hab ich )?nichts(?: neues| weiter| mehr| besonderes)?|mehr nicht|das (?:war|wars|war['’]?s)(?: (?:für heute|alles|schon|erst ?mal))*|das ist alles|fertig)[.!\s]*$/i;
  const WILL = '(?:muss|müssen|müsste|müssten|soll|sollte|sollten|sollen|will|wollen|wollte|möchte|möchten|kann|könnte|könnten|werde|werden|würde|würden)', NOCH = '(?:(?:noch|unbedingt|auch|mal|dringend|gerne?|endlich|dann|eigentlich|ja|so|halt)\\s+)*';
  const VOLL = new Set('dass aber auch noch dann wenn oder und eine einen einem einer der die das den dem des ich wir mich mir uns sich heute morgen übermorgen gestern montag dienstag mittwoch donnerstag freitag samstag sonntag woche später irgendwann habe haben hatte bin ist sind war wird werden muss müssen soll sollte will möchte kann nicht mehr schon jetzt ganz sehr mal für mit von bei zum zur nach über unter machen mache gemacht fertig erledigt geschafft kommt kommen brauche brauchen verschiebe verschieben verschoben schiebe streiche streichen warten vergessen verpasst'.split(' '));
  // „angefragt“ und „anfragen“ sollen dasselbe sein, ebenso „geschickt“ und „schicken“
  const kern = (t) => [...new Set((String(t).toLowerCase().match(/[a-zäöüß0-9]{4,}/g) || []).filter((w) => !VOLL.has(w)).map((w) => w.replace(/^(an|ab|auf|aus|ein|mit|nach|vor|zu|um|weg|los|fest|zurück|vorbei|fertig)ge(?=[a-zäöüß]{3})/, '$1').replace(/^ge(?=[a-zäöüß]{4})/, '').slice(0, 6)))];
  const GETAN = /(?:^|\s)(?:[a-zäöüß]*ge[a-zäöüß]{2,}(?:t|en)|(?:be|ver|er|ent|zer|über|unter)[a-zäöüß]{3,}t|[a-zäöüß]{3,}iert|überwiesen|besprochen|entschieden|unterschrieben|bekommen|erhalten)(?=[\s,.!?]|$)/i;
  const KNAPP = /\s(?:[a-zäöüß]*ge[a-zäöüß]{2,}(?:t|en)|(?:be|ver|er|ent|zer|über|unter)[a-zäöüß]{3,}t|überwiesen|besprochen|unterschrieben)[.!\s]*$/; // „Rechnung bezahlt“
  const TERMIN = /treffen|termin(?!.*(?:machen|ausmachen|vereinbaren|buchen|absagen|verschieben))|meeting|\bcall\b|arzt|zahnarzt|vorlesung|seminar|workshop|essen\b|kaffee|geburtstag|konzert|\bflug\b|\bzug\b|\bprobe\b|party|besuch|verabred|interview/i;
  const trenne = (text) => (/\n/.test(text.trim()) ? text.split('\n') : text.replace(/(\d)\.(?=\s+(?:[a-zäöü]|(?:Jan|Feb|Mär|Apr|Mai|Jun|Jul|Aug|Sep|Okt|Nov|Dez)))/g, '$1\u2024').split(/(?<=[.!?;])\s+|,?\s+(?:und\s+)?(?:dann|danach|außerdem|ach ja|als nächstes|des weiteren)\s+(?=\S)|,\s+(?=(?:ich|wir|und)\s)|\s+und\s+(?=(?:ich|wir|morgen|übermorgen|heute|am\s+(?:mo|di|mi|do|fr|sa|so)\w*tag|bis)\s)/i)).map((x) => x.replace(/\u2024/g, '.').replace(/^\s*(?:[-*•]|\d+[.)])\s+/, '').trim()).filter((x) => /[a-zäöüß0-9]{2}/i.test(x)); // „am 30. abholen“ bleibt ein Satz
  const glatt = (s) => {
    s = s.replace(/\s*(?:,\s*)?\b(?:nicht vergessen|denk(?:en)?\s+(?:bitte\s+)?(?:dran|daran)|erinner[en]*\s+mich(?:\s+bitte)?(?:\s+(?:dran|daran))?)\b[,:]?\s*/gi, ' ').trim();
    for (let n = 0; n < 8; n += 1) { const k = s.replace(FUELL, ''); if (k === s) break; s = k; }
    return s.replace(new RegExp('^(?:ich|wir|man)\\s+' + WILL + '\\s+' + NOCH, 'i'), '').replace(new RegExp('(^|\\s)' + WILL + '\\s+(?:ich|wir|man)\\s+' + NOCH, 'i'), '$1').replace(new RegExp('\\s+(?:machen\\s+)?' + WILL + '(?=[\\s.!]*$)', 'i'), '').trim();
  };
  // „für die Uni“, „bei der Firma“ oder nur der Name. Mit „für“ davor fällt er aus dem Titel weg.
  const projektIn = (s, K) => {
    const l = K.seiten.flatMap((x) => [x.name].concat(x.auch || []).filter((n) => String(n).length > 2).map((n) => [n, x])).sort((a, b) => b[0].length - a[0].length);
    for (const [n, x] of l) { const m = new RegExp('(^|[\\s,(])((?:für|bei|beim|im|in|zu|zum|zur|von|vom|an|am)\\s+(?:den\\s+|die\\s+|das\\s+|der\\s+|dem\\s+)?)?' + String(n).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=[\\s,.;:!?)]|$)', 'i').exec(s); if (m) return { p: x.id, s: m[2] ? s.replace(m[0], m[1]) : s }; }
    return { p: 'home', s: s };
  };
  // „Zum Umzug: Kartons, Klebeband“, „Für die Folien brauchen wir noch ein Logo“, „Notiz zum Umzug: …“ oder „Folien: Logo einbauen“ ergänzt ein To-do, das es schon gibt.
  const AUF = /^((?:notiz|notiere?|ergänz(?:e|ung)?|füge?|schreibe?|packe?|hänge?|setze?)\s+(?:(?:bitte|noch|mir|mal|auch)\s+)*)?(?:(?:noch\s+)?(?:(?:et)?was\s+)?(zu|zum|zur|bei|beim|für|fürs|an|ans|in|im)\s+(?:(?:dem|den|der|die|das|meine[mrn]?|unsere[mrn]?|unser)\s+)?)?(?:(?:to-?do|aufgabe|punkt|thema)\s+)?/i;
  const FEHLT = /^[\s,]*(?:(?:da|dafür|dazu|dabei|hier)\s+)?(?:brauch(?:e|en|t)|fehl(?:t|en)|muss|müssen|soll|sollen|sollte|sollten|gehört|gehören|kommt|kommen|darf|denk|wichtig|noch|nicht vergessen)(?=[\s,:])/i;
  const NEUES = /^(?:(?:und|so|ok|okay|gut|dann|also)[\s,]+)*(?:außerdem|sonst|ansonsten|ich|neue[rs]?\s|idee|vielleicht|erinner)/i;
  const stamm = (wort) => kern(wort)[0] || '';
  const auftakt = (s, M) => {
    for (let n = 0; n < 4; n += 1) s = s.replace(FUELL, ''); if (/^(?:eine?\s+)?(?:neue\s+)?idee/i.test(s)) return null;
    const a = AUF.exec(s), kopf = a ? a[0].length : 0; let i = kopf, gut = null, K = [];
    for (let n = 0; n < 6; n += 1) { const m = /^\s*([^\s:,]+)/.exec(s.slice(i)); if (!m) break; const k = stamm(m[1]); if (k) K.push(k); const t = K.length && M.find((x) => K.every((w) => x[1].includes(w))); if (K.length && !t) break; i += m[0].length; if (t && k) gut = { t: t[0], bis: i }; if (/^[:,]/.test(s.slice(i))) break; }
    if (!gut) return null; const rest = s.slice(gut.bis), da = /[a-zäöüß0-9]{3}/i.test(rest);
    return (da && (a[1] || /^\s*:/.test(rest) || (a[2] && (/^\s*,/.test(rest) || FEHLT.test(rest))))) || (!da && a[2]) ? { t: gut.t, rest: da ? rest : '' } : null;
  };
  // Eine Aufzählung wird zu einzelnen Punkten, ein ganzer Satz bleibt einer
  const einzeln = (s) => {
    s = s.replace(/^[\s:,–-]+/, '').replace(/^(?:hinzu|dazu|dran|rein|an)?[\s,:]*dass\s+(?:(?:ich|wir|man)\s+)?(.+?)(?:\s+(?:brauche?n?|muss|müssen|sollen?|sollten?|will|wollen))?([.!\s]*)$/i, '$1$2').replace(/^(?:da|dafür|dazu|dabei|hier)\s+/i, '').replace(/^(?:(?:ich|wir|man)\s+)?brauch(?:e|en|t)\s+(?:(?:ich|wir|man|noch|auch|unbedingt)\s+)*/i, '').replace(/^(?:muss|müssen|soll|sollen|sollte|sollten)\s+(?:(?:ich|wir|man|noch|auch|unbedingt|mal)\s+)*/i, '').replace(/^fehl(?:t|en)\s+(?:(?:noch|auch|mir|uns)\s+)*/i, 'Fehlt noch: ');
    const l = s.split(/,\s+(?:und\s+)?|\s+und\s+/i).map((x) => x.trim()).filter(Boolean), tut = l.map((x) => /\s[a-zäöüß]{2,}(?:en|ern|eln)[.!\s]*$/.test(x)); // „Obst und Brot kaufen“ bleibt ein Punkt
    return (!/^fehlt noch:/i.test(s) && l.length > 1 && !(tut[l.length - 1] && !tut.slice(0, -1).includes(true)) && l.every((x) => x.split(/\s+/).length < 6 && /[a-zäöüß]{4}/i.test(x)) ? l : [s]).map((x) => satz(glatt(x))).filter(Boolean);
  };
  const nachRegeln = (text, was) => {
    const K = kontext(), nach = new Map(), neu = [], morgen = nacht() ? A.heute() : A.plus(A.heute(), 1), M = K.todos.map((t) => [t, kern(t.t)]).filter((x) => x[1].length);
    // Ein halber Treffer zählt nur, wenn der Satz sonst nichts sagt: „Das Protokoll kommt morgen“ meint „Protokoll verschicken“
    // Sagt er nur Worte aus einem einzigen Titel, ist das gemeint: „Die Folien sind fertig“
    const bekannt = (s) => { const W = new Set(kern(s)), l = M.filter(([, k]) => { const n = k.filter((w) => W.has(w)).length, q = n / k.length; return n && (n > 2 || q > 0.6 || (q >= 0.5 && W.size === n)) && (k.length > 1 || k[0].length > 4); }), P = projektIn(s, K).p, nur = l.length || !W.size ? [] : M.filter(([t, k]) => [...W].every((w) => k.includes(w)) && (P === 'home' || t.p === 'home' || P === t.p)); return (nur.length === 1 ? nur : l).map((x) => x[0]); };
    let zuletzt = null; // nach „Zum Umzug: …“ gehören die nächsten kurzen Sätze meist noch dazu
    // „Rechnung bezahlt, Kurse angemeldet“: Meint jedes Stück ein anderes To-do, zählt jedes für sich
    const stuecke = (s) => { const l = s.split(/,\s+(?:und\s+)?|\s+und\s+/), b = l.map((x) => bekannt(x)); return l.length > 1 && b.every((x) => x.length === 1) && new Set(b.map((x) => x[0])).size === l.length ? l : [s]; };
    trenne(text).flatMap(stuecke).forEach((roh) => {
      const blank = glatt(roh); if (!blank || LEER.test(blank)) return;
      const auf = auftakt(roh, M); if (auf) { const r = einzeln(auf.rest); if (r.length) dazu(nach, auf.t.id, 'notiz', '', r.join('\n')); if (r.length || !auf.rest) { zuletzt = auf.t.id; return; } }
      const da = bekannt(roh), nicht = /\bnicht\b|\bkein|\bvergessen\b|\bverpasst\b/i.test(roh), fertig = /\b(?:erledigt|geschafft|abgehakt|fertig)\b(?!\s*(?:machen|stellen|schreiben|werden|bekommen))/i.test(roh) || (/\b(?:hab|habe|haben|ist|sind|wurde|wurden)\b/i.test(roh) && GETAN.test(roh)) || (da.length === 1 && KNAPP.test(roh)), o = A.lies(A.gesprochen(nachts(blank)));
      if (zuletzt && !da.length && !o.d && !o.z && !fertig && !NEUES.test(roh) && projektIn(roh, K).p === 'home') { dazu(nach, zuletzt, 'notiz', '', einzeln(blank).join('\n')); return; } zuletzt = null;
      if (da.length) {
        const w = /nicht mehr nötig|brauche?n? (?:ich|wir) nicht|hat sich erledigt|kann weg|streich|fällt (?:weg|aus)|abgesagt/i.test(roh) ? 'streichen' : fertig && !nicht ? 'erledigt' : o.d ? (o.d === A.heute() ? 'heute' : 'verschieben') : /irgendwann|später|kann warten/i.test(roh) ? 'spaeter' : '';
        // Sagt der Satz mehr als den Titel, kommt er in die Notiz. Sagt er sonst nichts, bleibt es dabei.
        const eigen = new Set(M.filter((x) => da.includes(x[0])).flatMap((x) => x[1])), neues = (s) => kern(s).filter((x) => !eigen.has(x) && !/^(?:nötig|streic|abgesa|irgend|melden?)$/.test(x)).length, teile = o.t.split(/,\s+/); while (teile.length > 1 && !neues(teile[0])) teile.shift();
        const mehr = neues(roh) > 1 ? satz(glatt(teile.join(', '))) : '';
        da.forEach((t) => { const v = w || (mehr ? 'notiz' : was === 'a' ? 'verschieben' : 'heute'); dazu(nach, t.id, v, v === 'verschieben' ? o.d || morgen : '', mehr); }); return;
      }
      const idee = /^\s*(?:(?:eine?\s+)?idee\b[,:]?|vielleicht\b|man könnte|es wäre|was wäre|wie wäre|cool wäre)/i.test(roh.replace(FUELL, '')), kurz = /\b(?:kurz|schnell)\b/i.test(roh), P = projektIn(o.t, K);
      let titel = (/^\s*[a-zäöüß]+[.!\s]*$/.test(P.s) ? o.t : P.s).replace(o.z ? /\s*\b(?:morgens|vormittags|mittags|nachmittags|abends)\b/gi : /$^/, ''), rest = '';
      if (idee) titel = satz(titel.replace(/^(?:eine?\s+)?idee\s*[,:]?\s*/i, ''));
      else {
        titel = titel.replace(/^(?:dringend|(?:sehr |ganz )?wichtig)\s*[:,]\s*/i, '').replace(/^(?:ist|sind|habe? ich|haben wir|gibt es|brauche? ich|ich brauche?)\s+/i, '').replace(/^(?:treffe ich mich|ich treffe mich|treffen wir uns)\s+/i, 'Treffen ').replace(/^(?:ich treffe|treffe ich)\s+/i, 'Treffen mit ').replace(/^(?:die|der|das|den|dem|ein|eine|einen)\s+/i, ''); if (kurz) titel = titel.replace(/\b(?:nur |mal )?(?:kurz|schnell)\b\s*/i, '');
        const m = /^([^,]{6,60}),\s+(.{3,})$/.exec(titel); if (m && /\s/.test(m[1].trim())) { titel = m[1]; rest = m[2].split(/,\s+/).map(satz).join('\n'); } titel = satz(titel); // was nach dem Komma kommt, ist Beiwerk
      }
      if (!titel) return; const lang = titel.length > 70;
      neu.push({ art: idee ? 'idee' : fertig && !nicht ? 'geschafft' : (o.z || o.d) && TERMIN.test(roh) && !/(?:anrufen|schreiben|schicken|abgeben|vorbereiten|buchen|machen)$/i.test(titel) ? 'termin' : 'todo', t: lang ? titel.slice(0, 60).replace(/\s+\S*$/, '') + ' …' : titel, p: P.p !== 'home' ? P.p : o.p, notiz: lang ? titel : rest, st: o.st || /\bwichtig\b|\bdringend\b/i.test(roh), d: o.d, z: wach(o.z, roh), min: o.min || (kurz ? 5 : 0), wdh: o.wdh });
    });
    return { neu: neu, bekannt: [...nach.values()], von: 'regeln' };
  };

  /* ---------- Eine gesprochene Notiz zu einem To-do in Stichpunkte bringen ---------- */

  const ORDNEN = `Du bringst eine gesprochene Notiz zu einem To-do in Ordnung und antwortest nur mit JSON.

punkte: kurze Stichpunkte, einer je Gedanke, in sinnvoller Reihenfolge. Was zuerst getan werden muss, steht oben.
Lass nichts weg, erfinde nichts dazu. Namen, Zahlen, Tage und Uhrzeiten bleiben genau so, wie sie gesagt wurden.
Füllwörter, Versprecher und Wiederholungen fallen weg. Bei einer Korrektur zählt das Letzte.

Beispiel
To-do: Sommerfest planen
Text: Also wir brauchen noch einen Grill und zwei Zelte, nee, drei Zelte. Und ähm die Einladung muss als Erstes raus, bis Freitag.
Antwort: {"punkte":["Zuerst die Einladung verschicken, bis Freitag","Grill besorgen","Drei Zelte besorgen"]}`;
  const ZAEHL = /(^|[.;:,!?]\s*|\s+und\s+)(?:erstens|zweitens|drittens|viertens|fünftens|punkt (?:eins|zwei|drei|vier|fünf|\d)|als (?:erstes|zweites|drittes|nächstes|letztes))[\s,:]+/gi;
  const punkteRegeln = (text) => { const l = String(text).replace(ZAEHL, '\n').split('\n').flatMap((z) => trenne(z)).filter((x) => !LEER.test(glatt(x))).flatMap((x) => einzeln(glatt(x))); return l.length ? l : [satz(text)].filter(Boolean); };
  // Hat das Modell viel weggelassen oder dazuerfunden, gelten die Regeln
  const treu = (text, l) => { const a = kern(text), b = kern(l.join(' ')); return a.filter((x) => !b.includes(x)).length <= a.length / 2 && b.filter((x) => !a.includes(x)).length <= Math.max(3, a.length * 0.6); };
  A.stichpunkte = async (text, titel) => {
    const R = punkteRegeln(text); if (!speicherKann() || navigator.onLine === false || (R.length < 2 && text.length < 70)) return R;
    const S = { type: 'object', properties: { punkte: { type: 'array', items: { type: 'string' } } }, required: ['punkte'], additionalProperties: false };
    return (await A.frageModell('notiz', ORDNEN, 'To-do: ' + titel + '\nText: ' + text, S, 2000, (o) => { const l = Array.isArray(o.punkte) ? zeilen(o.punkte.join('\n')).split('\n').filter(Boolean) : []; return l.length && treu(text, l) ? l : null; }, 45000)) || R;
  };

  // Erst das Modell, dann das zweite, sonst die Regeln. grund sagt, warum es die Regeln waren.
  A.ordneEin = async (text, was) => {
    let grund = '';
    if (speicherKann()) for (const k of KOEPFE) { if (navigator.onLine === false) { grund = 'netz'; break; } try { const r = await frage(k, text, was); if (r) return r; grund = 'ki'; } catch (e) { grund = e.message; if (KLAR.test(grund)) break; } }
    return Object.assign(nachRegeln(text, was), { grund: grund });
  };
  A.kern = kern;
  A.sprache = { regeln: nachRegeln, pruefe: pruefe, kontext: kontext, lage: lage, schema: schema, alsWav: alsWav, REGELN: REGELN, punkte: punkteRegeln, treu: treu }; // für die Prüfungen
})();
