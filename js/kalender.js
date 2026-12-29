/* Alex OS: Kalender im Abo, nur lesen. Der Server holt den Text, gelesen wird er hier.
   Die Links stehen in x.kalender und gelten auf allen Geräten. Die Termine selbst merkt sich jedes Gerät, damit sie ohne Internet da sind. */
'use strict';
(() => {
  const VOR = 30, NACH = 430; // so viele Tage zurück und voraus
  const K = A.kal = { l: new Map(), am: {}, fehler: {}, laeuft: false }; // l: Nummer des Kalenders → Termine

  /* ---------- Zeit ---------- */

  // Outlook nennt Zeitzonen anders
  const ZONEN = { 'W. Europe Standard Time': 'Europe/Berlin', 'Central Europe Standard Time': 'Europe/Berlin', 'Central European Standard Time': 'Europe/Berlin', 'Romance Standard Time': 'Europe/Paris', 'GMT Standard Time': 'Europe/London', 'China Standard Time': 'Asia/Shanghai', 'Eastern Standard Time': 'America/New_York', 'Pacific Standard Time': 'America/Los_Angeles' };
  const formate = new Map();
  const format = (zone) => {
    if (formate.has(zone)) return formate.get(zone);
    const m = /([A-Z][A-Za-z_]+\/[A-Za-z_/+-]+)$/.exec(zone || ''); let f = null;
    try { f = new Intl.DateTimeFormat('en-US', { timeZone: ZONEN[zone] || (m ? m[1] : zone), hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }); } catch (e) { /* unbekannte Zone: wie auf diesem Gerät */ }
    formate.set(zone, f); return f;
  };
  const versatz = (f, ms) => { const p = {}; for (const x of f.formatToParts(ms)) p[x.type] = +x.value; return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(ms / 1000) * 1000; };
  const TAG = 864e5, nr = (iso) => Date.UTC(+iso.slice(0, 4), iso.slice(5, 7) - 1, +iso.slice(8, 10)) / TAG, ausNr = (n) => new Date(n * TAG).toISOString().slice(0, 10);
  // Ein Zeitpunkt: Tag (als Nummer) und Minuten in seiner Zone. zone '' heißt: gilt überall gleich, 'Z' ist Weltzeit.
  const punkt = (n, min, zone) => {
    if (zone === 'Z') return n * TAG + min * 6e4;
    const f = zone && format(zone), w = n * TAG + min * 6e4;
    if (!f) return new Date(ausNr(n) + 'T00:00:00').setHours(0, min, 0, 0);
    const u = w - versatz(f, w); return w - versatz(f, u);
  };
  const zeitwert = (e) => { // aus DTSTART, DTEND, EXDATE, …
    const m = /^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)?(Z)?)?/.exec(e.v); if (!m) return null;
    return { n: Date.UTC(+m[1], m[2] - 1, +m[3]) / TAG, min: m[4] == null ? null : m[4] * 60 + +m[5], zone: m[7] ? 'Z' : e.p.TZID || '' };
  };
  const dauer = (t) => { const m = /^([+-]?)P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:\d+S)?)?$/.exec(t || ''); return m ? ((+m[2] || 0) * 7 + (+m[3] || 0)) * 1440 + (+m[4] || 0) * 60 + (+m[5] || 0) : null; };

  /* ---------- Wiederholungen ---------- */

  const WT = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'], wt = (n) => (n + 4) % 7; // der 1.1.1970 war ein Donnerstag
  const monatsTage = (j, m) => Date.UTC(j, m + 1, 0) / TAG - Date.UTC(j, m, 1) / TAG + 1;
  // Gibt die Tage zurück, an denen etwas beginnt. s: erster Tag, ende: letzter Tag, vorbei(n): Regel zu Ende
  const folge = (regel, s, ende, vorbei) => {
    const R = {}; regel.toUpperCase().split(';').forEach((x) => { const i = x.indexOf('='); if (i > 0) R[x.slice(0, i)] = x.slice(i + 1); });
    const iv = Math.max(1, +R.INTERVAL || 1), wieOft = +R.COUNT || Infinity, zahlen = (k) => (R[k] ? R[k].split(',').map(Number) : null), tage = R.BYDAY ? R.BYDAY.split(',').map((x) => { const m = /^([+-]?\d+)?(SU|MO|TU|WE|TH|FR|SA)$/.exec(x); return m ? [+m[1] || 0, WT.indexOf(m[2])] : null; }).filter(Boolean) : null;
    const monate = zahlen('BYMONTH'), mtage = zahlen('BYMONTHDAY'), platz = zahlen('BYSETPOS'), d0 = new Date(s * TAG), j0 = d0.getUTCFullYear(), m0 = d0.getUTCMonth(), t0 = d0.getUTCDate();
    const imMonat = (j, m) => {
      const erst = Date.UTC(j, m, 1) / TAG, n = monatsTage(j, m); let l;
      if (mtage) { l = mtage.map((x) => (x < 0 ? n + x + 1 : x)).filter((x) => x > 0 && x <= n).map((x) => erst + x - 1); if (tage) l = l.filter((x) => tage.some((t) => t[1] === wt(x))); } else if (tage) {
        l = tage.flatMap(([k, w]) => { const e = erst + ((w - wt(erst) + 7) % 7), alle = []; for (let x = e; x < erst + n; x += 7) alle.push(x); return !k ? alle : k > 0 ? alle.slice(k - 1, k) : alle.slice(k, k === -1 ? undefined : k + 1); });
      } else l = t0 <= n ? [erst + t0 - 1] : [];
      return l;
    };
    const aus = []; let gezaehlt = 0;
    for (let k = 0; k < 20000; k += 1) {
      let l, anfang;
      if (R.FREQ === 'DAILY') { anfang = s + k * iv; l = [anfang].filter((x) => (!tage || tage.some((t) => t[1] === wt(x))) && (!monate || monate.includes(new Date(x * TAG).getUTCMonth() + 1)) && (!mtage || mtage.includes(new Date(x * TAG).getUTCDate()))); } else if (R.FREQ === 'WEEKLY') {
        const b = Math.max(0, WT.indexOf(R.WKST || 'MO')), w0 = s - ((wt(s) - b + 7) % 7) + k * iv * 7; anfang = w0; l = (tage || [[0, wt(s)]]).map((t) => w0 + ((t[1] - b + 7) % 7));
      } else if (R.FREQ === 'MONTHLY') { const m = m0 + k * iv; anfang = Date.UTC(j0, m, 1) / TAG; const d = new Date(anfang * TAG); l = monate && !monate.includes(d.getUTCMonth() + 1) ? [] : imMonat(d.getUTCFullYear(), d.getUTCMonth()); } else if (R.FREQ === 'YEARLY') { const j = j0 + k * iv; anfang = Date.UTC(j, 0, 1) / TAG; l = (monate ? monate.map((x) => x - 1) : [m0]).flatMap((m) => imMonat(j, m)); } else return [s];
      if (anfang > ende) break;
      l.sort((a, b) => a - b); if (platz) l = platz.map((p) => l[p < 0 ? l.length + p : p - 1]).filter((x) => x != null).sort((a, b) => a - b);
      for (const n of l) { if (n < s) continue; if (gezaehlt >= wieOft || vorbei(n)) return aus; gezaehlt += 1; if (n > ende) return aus; aus.push(n); }
    }
    return aus;
  };

  /* ---------- Den Text eines Kalenders lesen ---------- */

  const klar = (t) => String(t || '').replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1');
  // Beschreibungen kommen oft als HTML oder als Vorlage mit leeren Feldern
  const text = (t, titel) => klar(t).replace(/<br\s*\/?>|<\/(p|li|div)>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
    .split('\n').map((z) => z.trim()).filter((z, i, l) => z && !/^[-_=–\s]+$/.test(z) && !/^[^:]{2,24}:$/.test(z) && !(titel && z.toLowerCase().endsWith(titel.toLowerCase()) && z.length < titel.length + 60) && l.indexOf(z) === i).join('\n').slice(0, 900);
  const beitritt = (l) => { const alle = l.join(' ').match(/https:\/\/[^\s<>"')\]]+/g) || []; return alle.find((u) => /zoom|teams\.(microsoft|live)|meet\.google|webex|whereby/i.test(u)) || alle[0] || ''; };
  const titelKlar = (t) => klar(t).replace(/\s+/g, ' ').trim().replace(/^[A-Z]{2,6}(?:-[A-Z0-9]{2,6}){1,3} - (?=\S)/, ''); // ohne Kursnummer davor

  // Kurze feste Nummer aus der UID und bei einer Reihe dem Tag. Sie ist auf jedem Gerät dieselbe und bleibt, wenn sich ein Termin verschiebt.
  const nummer = (s) => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i += 1) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); };

  A.liesKalender = (ics, heute) => {
    const heuteNr = nr(heute || A.heute()), von = heuteNr - VOR, bis = heuteNr + NACH;
    const zeilen = ics.replace(/\r?\n[ \t]/g, '').split(/\r?\n/), roh = []; let name = '', e = null, tief = 0;
    for (const z of zeilen) {
      if (z.startsWith('BEGIN:')) { if (z === 'BEGIN:VEVENT') { e = { ex: [] }; tief = 0; } else tief += 1; continue; }
      if (z.startsWith('END:')) { if (z === 'END:VEVENT') { if (e && e.DTSTART) roh.push(e); e = null; } else tief -= 1; continue; }
      const m = /^([\w-]+)((?:;[\w-]+=(?:"[^"]*"|[^:;"]*))*):(.*)$/.exec(z); if (!m) continue;
      if (!e) { if (m[1] === 'X-WR-CALNAME') name = klar(m[3]); continue; }
      if (tief) continue; // Erinnerungen im Termin
      const p = {}; m[2].split(';').slice(1).forEach((x) => { const i = x.indexOf('='); p[x.slice(0, i).toUpperCase()] = x.slice(i + 1).replace(/^"|"$/g, ''); });
      const w = { v: m[3], p: p }; if (m[1] === 'EXDATE') m[3].split(',').forEach((v) => e.ex.push({ v: v, p: p })); else e[m[1]] = w;
    }
    const wert = (x, k) => (x[k] ? x[k].v : ''), ersetzt = new Map();
    roh.forEach((x) => { const r = x['RECURRENCE-ID'] && zeitwert(x['RECURRENCE-ID']); if (r) { const u = wert(x, 'UID'); if (!ersetzt.has(u)) ersetzt.set(u, new Set()); ersetzt.get(u).add(r.min == null ? r.n : punkt(r.n, r.min, r.zone)); } });
    const aus = [];
    roh.forEach((x) => {
      if (/CANCELLED/i.test(wert(x, 'STATUS'))) return;
      const a = zeitwert(x.DTSTART); if (!a) return;
      const ganz = a.min == null, b = x.DTEND && zeitwert(x.DTEND), start = ganz ? 0 : punkt(a.n, a.min, a.zone);
      const lang = b ? (ganz || b.min == null ? Math.max(1, b.n - a.n) * 1440 : Math.max(0, (punkt(b.n, b.min, b.zone) - start) / 6e4)) : dauer(wert(x, 'DURATION')) || (ganz ? 1440 : 0);
      let tage = [a.n];
      if (x.RRULE && !x['RECURRENCE-ID']) {
        const u = /UNTIL=(\d{8}(?:T\d{6}Z?)?)/i.exec(x.RRULE.v), g = u && zeitwert({ v: u[1], p: x.DTSTART.p }), grenze = g && g.min != null && !ganz ? punkt(g.n, g.min, g.zone) : null;
        tage = folge(x.RRULE.v, a.n, bis, (n) => !!g && (grenze != null ? punkt(n, a.min, a.zone) > grenze : n > g.n));
        const weg = new Set(x.ex.map(zeitwert).filter(Boolean).map((t) => (ganz ? t.n : t.min == null ? 'T' + t.n : punkt(t.n, t.min, t.zone)))), neu = ersetzt.get(wert(x, 'UID')) || new Set();
        tage = tage.filter((n) => { const k = ganz ? n : punkt(n, a.min, a.zone); return !weg.has(k) && !weg.has('T' + n) && !neu.has(k); });
      }
      tage.forEach((n) => {
        if (n + lang / 1440 < von - 1 || n > bis) return;
        const o = { t: '', d: '', z: '' };
        if (ganz) { o.d = ausNr(n); if (lang > 1440) o.de = ausNr(n + Math.round(lang / 1440) - 1); } else {
          const s = new Date(punkt(n, a.min, a.zone)), f = new Date(s.getTime() + lang * 6e4), uhr = (t) => String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0');
          o.d = A.iso(s); o.z = uhr(s); const fd = A.iso(f);
          if (fd === o.d) { if (lang) o.bis = uhr(f); } else if (lang > 1200) o.de = uhr(f) === '00:00' ? A.plus(fd, -1) : fd; else o.bis = '23:59';
          if (o.de === o.d) { delete o.de; o.bis = '23:59'; }
        }
        o.t = titelKlar(wert(x, 'SUMMARY')) || 'Termin'; const uid = wert(x, 'UID'), statt = x['RECURRENCE-ID'] && zeitwert(x['RECURRENCE-ID']); if (uid) o.k = nummer(uid + (statt ? '|' + ausNr(statt.n) : x.RRULE ? '|' + ausNr(n) : ''));
        const ort = klar(wert(x, 'LOCATION')).replace(/\s*\n\s*/g, ', ').trim(), info = text(wert(x, 'DESCRIPTION'), o.t), u = beitritt([wert(x, 'URL'), ort, klar(wert(x, 'DESCRIPTION'))]);
        if (ort && !/^https?:/.test(ort)) o.ort = ort.length > 90 ? ort.slice(0, 88).replace(/[,\s]+\S*$/, '') + ' …' : ort;
        if (info) o.info = info; if (u) o.u = u.replace(/[.,;]+$/, '');
        aus.push(o);
      });
    });
    return { name: name, l: aus.sort((p, q) => (p.d + p.z).localeCompare(q.d + q.z)).slice(0, 3000) };
  };

  /* ---------- Einen Kalender schreiben ---------- */

  const icsWort = (t) => String(t || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  const falte = (z) => { const e = new TextEncoder(), aus = []; let s = '', n = 0; for (const c of z) { const l = e.encode(c).length; if (n + l > 73) { aus.push(s); s = ' '; n = 1; } s += c; n += l; } aus.push(s); return aus.join('\r\n'); };
  // tage: [{t: Titel, d: iso, de, z: 'HH:MM', bis, i: Text, ort, vorher: Tage für die Erinnerung}], Uhrzeiten gelten dort, wo man gerade ist.
  // Oder mit festem Zeitpunkt {t, a: Beginn, e: Ende in ms, vor: Minuten für die Erinnerung}. id hält einen Eintrag über mehrere Fassungen zusammen.
  A.icsText = (name, tage, abo) => {
    const nu = (iso) => iso.replace(/-/g, ''), weltzeit = (ms) => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, ''), stempel = abo ? '20260101T000000Z' : weltzeit(Date.now()), nummer = A.neu();
    const uhr = (iso, z, mehr) => { const m = A.min(z) + (mehr || 0), d = m >= 1440 ? A.plus(iso, 1) : iso; return nu(d) + 'T' + String(Math.floor(m / 60) % 24).padStart(2, '0') + String(m % 60).padStart(2, '0') + '00'; };
    const l = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Alex OS//DE', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:' + icsWort(name)].concat(abo ? ['REFRESH-INTERVAL;VALUE=DURATION:PT1H', 'X-PUBLISHED-TTL:PT1H'] : []);
    tage.forEach((t, i) => {
      l.push('BEGIN:VEVENT', 'UID:' + (t.id || nummer + '-' + i) + '@alex-os', 'DTSTAMP:' + stempel);
      if (t.a) l.push('DTSTART:' + weltzeit(t.a), 'DTEND:' + weltzeit(Math.max(t.a, t.e || t.a)));
      else if (t.z) l.push('DTSTART:' + uhr(t.d, t.z), 'DTEND:' + (t.bis && A.min(t.bis) > A.min(t.z) ? uhr(t.d, t.bis) : uhr(t.d, t.z, 60)));
      else l.push('DTSTART;VALUE=DATE:' + nu(t.d), 'DTEND;VALUE=DATE:' + nu(A.plus(t.de && t.de > t.d ? t.de : t.d, 1)), 'TRANSP:TRANSPARENT');
      l.push('SUMMARY:' + icsWort(t.t)); if (t.i) l.push('DESCRIPTION:' + icsWort(t.i)); if (t.ort) l.push('LOCATION:' + icsWort(t.ort));
      const wann = t.vor != null ? (t.vor ? '-PT' + t.vor + 'M' : 'PT0S') : t.vorher != null ? (t.vorher ? '-P' + t.vorher + 'D' : 'PT9H') : ''; if (wann) l.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsWort(t.t), 'TRIGGER:' + wann, 'END:VALARM');
      l.push('END:VEVENT');
    });
    return l.concat('END:VCALENDAR').map(falte).join('\r\n') + '\r\n';
  };

  /* ---------- Was die App davon sieht ---------- */

  // Erst gilt, was du einmal festgelegt hast, dann der Name eines Projekts im Titel, sonst das Projekt des Kalenders.
  // „Treffen 4“ und „Treffen 5“ gelten als derselbe Termin.
  const art = A.terminArt = (titel) => String(titel || '').toLowerCase().replace(/\d+/g, '#').trim();
  const projekt = (titel, sonst) => {
    const n = titel.toLowerCase(), z = (A.z.x.terminzu || {})[art(titel)]; if (z && (z === 'home' || A.seite(z))) return z;
    return (Object.values(A.z.seiten).filter((s) => s.id !== 'home' && s.status === 'aktiv' && s.name.length > 3 && n.includes(s.name.toLowerCase())).sort((a, b) => b.name.length - a.name.length)[0] || { id: A.seite(sonst) ? sonst : 'home' }).id;
  };
  let fertig = null, stempel = '';
  const eigenes = () => A.z.x.kalender || {};
  const alle = () => { // die Zuordnung hängt an den Seiten, deshalb wird sie nur bei Änderungen neu gebaut
    const s = JSON.stringify([eigenes(), A.z.x.terminzu, Object.values(A.z.seiten).map((x) => [x.id, x.name, x.status]), Object.values(K.am), A.meetingStempel()]);
    if (fertig && s === stempel) return fertig;
    stempel = s; const nach = new Map(), titel = new Set();
    for (const id in eigenes()) (K.l.get(id) || []).forEach((t, i) => { const e = Object.assign({ g: 0.5 }, t, { id: 'k_' + id + '_' + i, p: projekt(t.t, eigenes()[id].p), kal: id }); nach.set(e.id, e); titel.add(art(e.t)); });
    const l = [...nach.values()], notiz = A.meetingFinder(l); l.forEach((e) => { const n = notiz(e); if (n) Object.assign(e, n); });
    fertig = { nach: nach, l: l, titel: titel };
    return fertig;
  };
  A.termin = (id) => A.z.termine[id] || alle().nach.get(id) || null;
  // Eigene Termine und die aus den Kalendern. Kopien aus der Startdatei verschwinden, sobald ihr Kalender verbunden ist.
  A.alleTermine = () => {
    const eigene = Object.values(A.z.termine).map(A.oertlich), k = alle(); if (!k.l.length) return eigene;
    const doppelt = (t) => t.kopie && k.titel.has(art(t.t)), da = new Set(eigene.filter(doppelt).map((t) => t.kopie));
    return eigene.filter((t) => !(t.kopie && da.has(t.kopie))).concat(k.l);
  };

  /* ---------- Holen ---------- */

  const merke = (id) => A.db.merk('kal_' + id, { am: K.am[id], l: K.l.get(id) });
  const hole = async (id, link) => {
    const t = await A.serverRuf('/kalender', { link: link }, { text: true, frist: 40000 });
    if (!/^\s*BEGIN:VCALENDAR/i.test(t.slice(0, 200))) throw new Error('keinkal');
    const r = A.liesKalender(t); if (id) { K.l.set(id, r.l); K.am[id] = Date.now(); delete K.fehler[id]; merke(id); }
    return r;
  };
  A.kalenderHole = async (sofort) => {
    if (K.laeuft || ['aus', 'gesperrt'].includes(A.abgleich.stand) || navigator.onLine === false) return;
    const l = Object.values(eigenes()).filter((k) => sofort || Date.now() - (K.am[k.id] || 0) > 18e5); if (!l.length) return;
    K.laeuft = true; let neu = false;
    for (const k of l) { const war = JSON.stringify(K.l.get(k.id)); try { await hole(k.id, k.u); if (JSON.stringify(K.l.get(k.id)) !== war) neu = true; } catch (e) { K.fehler[k.id] = e.message; } }
    K.laeuft = false; if (neu && A.bereit) A.male();
  };
  A.kalenderStart = async () => {
    for (const id in eigenes()) { const c = await A.db.lies('meta', 'kal_' + id).catch(() => null); if (c) { K.l.set(id, c.l || []); K.am[id] = c.am; } }
    if (K.l.size && A.bereit) A.male();
    setTimeout(() => A.kalenderHole(), 2500); setInterval(() => { if (document.visibilityState === 'visible') A.kalenderHole(); }, 6e4);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') A.kalenderHole(); });
  };

  /* ---------- Ein Termin aus dem Kalender: ansehen, nicht ändern ---------- */

  A.kalTermin = (id) => {
    const t = Object.assign({}, A.termin(id)); if (!t.id) return;
    const k = eigenes()[t.kal] || {}, wann = A.WTL[A.tag(t.d).getDay()] + ', ' + A.datJ(t.d) + (t.de ? ' bis ' + A.datJ(t.de) : t.z ? ', ' + t.z.replace(/^0/, '') + (t.bis ? ' bis ' + t.bis.replace(/^0/, '') : '') + ' Uhr' : '');
    const zu = A.feld({ k: 'p', t: 'seite', l: 'Projekt' }, t.p, (p) => { if (p !== A.termin(id).p) A.tu('Projekt des Termins', (z) => { z.x.terminzu = z.x.terminzu || {}; z.x.terminzu[art(t.t)] = p; }); });
    // Die Notiz gehört dir und bleibt in Alex OS. Was du schreibst, gilt sofort.
    const notiz = () => { const e = A.termin(id); return e && e.k === t.k && e.d === t.d ? e.notiz : t.notiz; }, knopf = A.meetingKnopf(t, () => t.notiz), ed = A.nEditor({ b: t.notiz, klasse: 'kasten', name: 'Notiz', platz: 'Notiz schreiben oder einfügen', seite: () => t.p, merke: (l) => { t.notiz = l; A.leise('kn' + id, () => A.notizAn(t, l)); knopf.frisch(); } }), mit = () => { t.notiz = notiz(); ed.nz.lade(t.notiz); knopf.frisch(); };
    const b = A.blatt({
      titel: t.t, klasse: 'klein.kalb', beimZu: () => { A.beiMale.delete(mit); A.male(); },
      inhalt: [h('p', wann), t.ort ? h('p.s.ort', ic('map-pin'), t.ort) : '', h('div.feld', ed, A.letzteNotiz(t)), t.info ? h('p.s.info', t.info) : '', zu, h('p.x', 'Aus deinem Kalender' + (k.n ? ' „' + k.n + '“' : '') + '. Ändern kannst du ihn dort, die Notiz bleibt hier.')],
      fuss: [knopf, A.begonnen(t) ? '' : h('button.pill', { type: 'button', onclick: () => { b.zu(); A.todoFrage(null, { t: t.t + ' vorbereiten', p: A.termin(id).p, d: t.d }); } }, ic('plus'), 'To-do dazu'), h('span.sp'), t.u ? h('button.pill.go', { type: 'button', onclick: () => A.oeffne(t.u) }, /zoom|teams|meet\.google|webex|whereby/i.test(t.u) ? 'Beitreten' : 'Link öffnen', ic('external-link')) : '']
    });
    A.beiMale.add(mit); if (A.begonnen(t) && matchMedia('(pointer:fine)').matches) ed.nz.fokus(A.vorbei(t) ? 'anfang' : 'ende');
  };

  /* ---------- Das Fenster „Kalender“ ---------- */

  const WO = ['Google: Öffne calendar.google.com am Laptop, dann Einstellungen, links den Kalender, „Kalender integrieren“. Kopiere dort die „Privatadresse im iCal-Format“.', 'Stundenplan der Uni: Nimm den Link, mit dem du ihn in Google abonniert hast. Er endet oft auf .ics.'];
  const zahl = (id) => { const h0 = A.heute(), n = (K.l.get(id) || []).filter((t) => (t.de || t.d) >= h0).length; return n === 1 ? 'ein kommender Termin' : n + ' kommende Termine'; };
  const vorhin = (id) => { const m = Math.round((Date.now() - (K.am[id] || 0)) / 6e4); return !K.am[id] ? 'noch nicht geholt' : m < 2 ? 'gerade geholt' : m < 60 ? 'vor ' + m + ' Minuten geholt' : 'geholt ' + A.wann(A.iso(new Date(K.am[id]))); };
  const bearbeite = (k, dann) => A.frage({
    titel: k.id ? k.n : 'Kalender hinzufügen', okT: k.id ? 'Fertig' : 'Hinzufügen', pflicht: 'u', werte: { u: k.u || '', n: k.n || '', p: k.p || 'home' },
    felder: [{ k: 'u', l: 'Link zum Abonnieren', breit: true, p: 'https://…/basic.ics' }].concat(k.id ? [{ k: 'n', l: 'Name' }] : [], [{ k: 'p', l: 'Projekt', t: 'seite', i: 'Steht ein anderes Projekt im Titel, landet der Termin dort.' }]),
    ok: async (w) => {
      const u = w.u.trim().replace(/^webcals?:/i, 'https:'), id = k.id || A.neu(); let r = null;
      if (u !== k.u) { A.sag('Kalender wird geholt …'); try { r = await hole(id, u); } catch (e) { K.fehler[id] = e.message; A.sag(A.serverWort(e)); if (!k.id) { bearbeite(Object.assign({}, k, w), dann); return; } } }
      const n = (w.n || (r && !/@/.test(r.name) ? r.name : '') || 'Mein Kalender').slice(0, 60);
      A.tu(k.id ? 'Kalender geändert' : 'Kalender hinzugefügt', (z) => { z.x.kalender = z.x.kalender || {}; z.x.kalender[id] = { id: id, n: n, u: u, p: w.p }; });
      if (r) A.sag(n + ': ' + zahl(id)); dann();
    },
    weg: k.id ? () => { A.tu('Kalender entfernt', (z) => { delete z.x.kalender[k.id]; }, { sag: 'Kalender entfernt' }); dann(); } : null
  });
  A.kalenderBlatt = () => {
    const l = Object.values(eigenes()), aus = A.abgleich.stand === 'aus', nochmal = () => A.kalenderBlatt();
    const b = A.blatt({
      titel: 'Kalender', klasse: 'klein',
      inhalt: aus && !l.length ? [h('p', 'Deine Termine kommen von selbst in den Tagesplan, sobald Alex OS deine Kalender lesen darf. Dafür braucht es den kleinen Speicher im Netz, der auch Laptop und Handy abgleicht.')]
        : [l.length ? h('div.geraete', l.map((k) => A.zeile({ class: 'p-' + A.farbe(k.p), onclick: () => { b.zu(); bearbeite(k, nochmal); } }, h('i.dot'), h('span', h('b', k.n), h('small' + (K.fehler[k.id] ? '.fehl' : ''), K.fehler[k.id] ? A.serverWort({ message: K.fehler[k.id] }) : zahl(k.id) + ', ' + vorhin(k.id))), ic('chevron-right')))) : h('p', 'Alex OS liest deine Kalender nur. Neues und Geändertes ist nach spätestens einer halben Stunde da.'),
          h('details.mehr', { open: !l.length }, h('summary', 'Wo finde ich den Link?', ic('chevron-down')), WO.map((t) => h('p.s', t)))],
      fuss: aus && !l.length ? [h('span.sp'), h('button.pill.go', { type: 'button', onclick: () => { b.zu(); A.geraete(); } }, 'Speicher einrichten')] : [l.length ? h('button.lnk', { type: 'button', onclick: async () => { b.zu(); A.sag('Kalender werden geholt …'); await A.kalenderHole(true); A.sag('Kalender sind auf dem neuesten Stand'); nochmal(); } }, 'Jetzt holen') : '', h('span.sp'), h('button.pill.go', { type: 'button', onclick: () => { b.zu(); bearbeite({}, nochmal); } }, ic('plus'), 'Kalender')]
    });
  };
})();
