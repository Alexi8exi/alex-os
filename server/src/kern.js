// Alex OS: kleine Helfer für alle Teile des Servers.

export const MIN = 60e3, TAG = 864e5, IMMER = 9e15;

export class Halt extends Error { constructor(status, grund) { super(grund); this.status = status; } }
export const json = (o, status, kopf) => new Response(JSON.stringify(o), { status: status || 200, headers: Object.assign({ 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }, kopf) });

export const b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const ausB64 = (t) => Uint8Array.from(atob(String(t).replace(/-/g, '+').replace(/_/g, '/')), (z) => z.charCodeAt(0));
export const summe = async (t) => b64(await crypto.subtle.digest('SHA-256', typeof t === 'string' ? new TextEncoder().encode(t) : t));
export const zufall = () => b64(crypto.getRandomValues(new Uint8Array(32)));

// Codes ohne verwechselbare Zeichen (kein I, L, O, U, 0, 1)
const ZEICHEN = '23456789ABCDEFGHJKMNPQRSTVWXYZ';
export const code = (n) => { let t = ''; while (t.length < n) for (const b of crypto.getRandomValues(new Uint8Array(n))) if (b < 240 && t.length < n) t += ZEICHEN[b % 30]; return t; };
export const glatt = (t) => String(t || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
export const kurz = (t, n) => String(t || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
export const html = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (z) => '&#' + z.charCodeAt(0) + ';');

export const URSPRUNG = (env) => String(env.URSPRUNG || '').split(',').map((x) => x.trim().replace(/\/$/, '')).filter(Boolean);
export const appAdresse = (env) => URSPRUNG(env)[0] + (env.PFAD || '/');

/* ---------- Codes, die nur einmal gelten ---------- */

// Löst etwas ein und gibt den Wert zurück, danach ist es weg. Null heißt: gibt es nicht oder ist abgelaufen.
export const einmal = async (env, k) => { const r = (await env.DB.prepare('DELETE FROM einmal WHERE k = ? AND bis > ? RETURNING v').bind(k, Date.now()).all()).results; return r.length ? r[0].v : null; };
export const leg = (env, k, v, bis) => env.DB.prepare('INSERT OR REPLACE INTO einmal (k, v, bis) VALUES (?, ?, ?)').bind(k, v, bis);
// Mehr als 20 falsche Codes in einer Stunde: dann ist eine Stunde Pause
export const bremse = async (env) => { const f = await env.DB.prepare("SELECT v FROM einmal WHERE k = 'fehler' AND bis > ?").bind(Date.now()).first(); if (f && +f.v >= 20) throw new Halt(429, 'zuviel'); };
export const danebengegriffen = async (env, grund) => {
  const t = Date.now();
  await env.DB.prepare("INSERT INTO einmal (k, v, bis) VALUES ('fehler', '1', ?1) ON CONFLICT(k) DO UPDATE SET v = CASE WHEN bis > ?2 THEN CAST(v AS INTEGER) + 1 ELSE '1' END, bis = CASE WHEN bis > ?2 THEN bis ELSE ?1 END").bind(t + 60 * MIN, t).run();
  throw new Halt(403, grund);
};

/* ---------- Tage und Uhrzeiten an einem Ort ---------- */

const zwei = (n) => String(n).padStart(2, '0'), uhren = new Map();
const uhrIn = (zone) => {
  if (!uhren.has(zone)) { let f; try { f = new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }); } catch (e) { f = uhrIn('Europe/Berlin'); } uhren.set(zone, f); }
  return uhren.get(zone);
};
export const dort = (ms, zone) => { const p = uhrIn(zone).formatToParts(ms).reduce((a, x) => { a[x.type] = x.value; return a; }, {}); return { d: p.year + '-' + zwei(+p.month) + '-' + zwei(+p.day), z: zwei(+p.hour) + ':' + zwei(+p.minute) }; };
const roh = (d, z) => { const [j, m, t] = d.split('-').map(Number), [s, n] = (z || '00:00').split(':').map(Number); return Date.UTC(j, m - 1, t, s, n); };
// Zweimal gerechnet, damit es auch am Tag der Zeitumstellung stimmt
export const augenblick = (d, z, zone) => { const soll = roh(d, z); let ms = soll; for (let i = 0; i < 2; i += 1) { const o = dort(ms, zone); ms += soll - roh(o.d, o.z); } return ms; };
export const plus = (d, n) => new Date(roh(d) + n * TAG).toISOString().slice(0, 10);
export const wochentag = (d) => ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'][new Date(roh(d)).getUTCDay()];
export const tagGut = (d) => /^\d{4}-\d\d-\d\d$/.test(d || '') && !isNaN(roh(d)) && new Date(roh(d)).toISOString().slice(0, 10) === d;
export const uhrGut = (z) => /^([01]\d|2[0-3]):[0-5]\d$/.test(z || '');
