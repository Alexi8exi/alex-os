/* Alex OS: Zeitzonen. Jede Uhrzeit gehört zu einem Ort. Steht keiner dabei, ist es die Heimatstadt.
   Gezeigt wird die Zeit dieses Geräts, daneben die am Ort selbst, sobald sich beide unterscheiden. */
'use strict';

// Danach zu fragen dauert, und jeder Termin fragt. Zwei Sekunden lang gilt deshalb die letzte Antwort, eine Reise merkt die App trotzdem sofort.
let zoneDa = '', zoneAm = 0;
const geraeteZone = () => { const n = Date.now(); if (Math.abs(n - zoneAm) > 2000) { zoneAm = n; try { zoneDa = new Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { zoneDa = ''; } } return zoneDa; };
A.heimZone = () => (A.STAEDTE.find((s) => s[1] === ((A.z && A.z.x.einst) || {}).stadt) || A.STAEDTE[0])[0];
A.hierZone = () => geraeteZone() || A.heimZone();
A.zoneName = (zone) => (A.STAEDTE.find((s) => s[0] === zone) || [zone, String(zone || '').split('/').pop().replace(/_/g, ' ')])[1];

const zonenUhr = new Map(); // Formate sind teuer, deshalb je Zone nur eines
const uhrIn = (zone) => {
  if (!zonenUhr.has(zone)) { let f = null; try { f = new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }); } catch (e) { /* unbekannte Zone */ } zonenUhr.set(zone, f); }
  return zonenUhr.get(zone);
};
// Welcher Tag und welche Uhrzeit an einem Ort gerade gelten
A.dort = (ms, zone) => { const f = uhrIn(zone); if (!f) return null; const p = f.formatToParts(ms).reduce((a, x) => { a[x.type] = x.value; return a; }, {}); return { d: p.year + '-' + zwei(+p.month) + '-' + zwei(+p.day), z: zwei(+p.hour) + ':' + zwei(+p.minute) }; };
// Tag und Uhrzeit an einem Ort als Zeitpunkt. Zweimal gerechnet, damit es auch am Tag der Zeitumstellung stimmt.
A.augenblick = (d, z, zone) => {
  const [j, m, t] = d.split('-').map(Number), soll = Date.UTC(j, m - 1, t, 0, A.min(z) || 0), weltzeit = (o) => { const [a, b, c] = o.d.split('-').map(Number); return Date.UTC(a, b - 1, c, 0, A.min(o.z)); };
  let ms = soll; for (let i = 0; i < 2; i += 1) { const o = A.dort(ms, zone); if (!o) return new Date(j, m - 1, t, 0, A.min(z) || 0).getTime(); ms += soll - weltzeit(o); }
  return ms;
};
const andereZone = (t) => { const o = t.zone || A.heimZone(), h0 = A.hierZone(); return o !== h0 && uhrIn(o) && uhrIn(h0) ? [o, h0] : null; };
const schonDa = new Map();
// Ein Termin in der Zeit dieses Geräts. ort steht dabei, wenn die Uhr am Ort des Termins anders geht.
A.oertlich = (t) => {
  const Z = t.z && t.d ? andereZone(t) : null; if (!Z) return t;
  const k = [Z.join(), t.d, t.z, t.bis, t.de].join('|'); let r = schonDa.get(k);
  if (!r) {
    const um = (d, z) => A.dort(A.augenblick(d, z, Z[0]), Z[1]), a = um(t.d, t.z), b = t.bis ? um(t.de || (A.min(t.bis) < A.min(t.z) ? A.plus(t.d, 1) : t.d), t.bis) : null;
    r = a.d === t.d && a.z === t.z ? {} : { d: a.d, z: a.z, bis: b ? (b.d === a.d || t.de ? b.z : '23:59') : '', uhrDort: t.z.replace(/^0/, '') + ' in ' + A.zoneName(Z[0]) };
    if (r.d && t.de) r.de = b ? b.d : t.de;
    if (schonDa.size > 900) schonDa.clear();
    schonDa.set(k, r);
  }
  return r.d ? Object.assign({}, t, r) : t;
};
// Bei einer Frist zählt der Tag am Ort. Hier steht nur, um wie viel Uhr das auf diesem Gerät ist.
A.uhrText = (t) => { const z = String(t.z || '').replace(/^0/, ''), Z = z && t.d ? andereZone(t) : null; if (!Z) return z; const o = A.dort(A.augenblick(t.d, t.z, Z[0]), Z[1]); return o.z === t.z && o.d === t.d ? z : z + ' in ' + A.zoneName(Z[0]) + ', hier ' + (o.d === t.d ? '' : A.WT[A.tag(o.d).getDay()] + ' ') + o.z.replace(/^0/, ''); };
// Ein Termin aus A.termine() steht schon in der Zeit dieses Geräts. Hier kommt nur noch dazu, wie spät es am Ort ist.
A.terminUhr = (t) => String(t.z || '').replace(/^0/, '') + (t.uhrDort ? ', ' + t.uhrDort : '');
// Womit Neues beginnt: die Zone der Seite, sonst die des Geräts. Die Heimatstadt braucht keinen Eintrag.
A.neueZone = (p) => { const s = A.seite(p), z = (s && (s.zone || (s.eltern && (A.seite(s.eltern) || {}).zone))) || A.hierZone(); return z === A.heimZone() ? '' : z; };
// Nur dann nach dem Ort fragen, wenn es mehr als einen gibt
A.zonenFeld = (t) => { const l = new Set([A.heimZone(), A.hierZone(), t.zone, A.neueZone(t.p)].concat(Object.values(A.z.seiten).map((s) => s.zone)).filter(Boolean)); return l.size > 1 ? { k: 'zone', l: 'Uhrzeit gilt in', t: 'wahl', w: [...l].map((z) => [z === A.heimZone() ? '' : z, A.zoneName(z)]) } : null; };

/* ---------- Was vorbei ist ---------- */

const jetztUm = () => { const d = new Date(); return zwei(d.getHours()) + ':' + zwei(d.getMinutes()); };
// Ein Termin ohne Ende gilt eine Stunde, ein ganztägiger bis Mitternacht
A.vorbei = (t) => { const h0 = A.heute(), ende = t.de || t.d; if (ende !== h0) return ende < h0; if (!t.z) return false; if (t.de && !t.bis) return false; const z = t.bis || A.uhr(Math.min(1439, A.min(t.z) + 60)).padStart(5, '0'); return z <= jetztUm() && !(t.bis && !t.de && A.min(t.bis) < A.min(t.z)); };
