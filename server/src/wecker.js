// Alex OS: Erinnerungen und der Kalender fürs Handy.
// Was wann klingelt, rechnen die Geräte aus. Der Server hebt die eine Liste auf, schaut jede Minute nach und klingelt.
// Durch den Dienst des Browsers (bei Android ist das Google) geht dabei kein Text. Den holt sich das Gerät danach hier ab.
import { MIN, IMMER, Halt, json, b64, summe, leg, einmal, kurz, appAdresse } from './kern.js';

const text = (t) => b64(new TextEncoder().encode(t)), VERSPAETET = 20 * MIN;

/* ---------- Der Ausweis, mit dem sich der Server beim Dienst des Browsers meldet (VAPID) ---------- */

let ausweisDa = null;
const ausweis = async (env) => {
  if (ausweisDa) return ausweisDa;
  const da = () => env.DB.prepare("SELECT v FROM einmal WHERE k = 'ausweis'").first();
  let r = await da();
  if (!r) {
    const p = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    const v = JSON.stringify({ geheim: await crypto.subtle.exportKey('jwk', p.privateKey), offen: b64(await crypto.subtle.exportKey('raw', p.publicKey)) });
    await env.DB.prepare("INSERT OR IGNORE INTO einmal (k, v, bis) VALUES ('ausweis', ?, ?)").bind(v, IMMER).run(); r = await da();
  }
  const o = JSON.parse(r.v); ausweisDa = { offen: o.offen, geheim: await crypto.subtle.importKey('jwk', o.geheim, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']) };
  return ausweisDa;
};
const klingle = async (env, z) => {
  const a = await ausweis(env), was = text('{"typ":"JWT","alg":"ES256"}') + '.' + text(JSON.stringify({ aud: new URL(z.ziel).origin, exp: Math.floor(Date.now() / 1000) + 6 * 3600, sub: appAdresse(env) }));
  const marke = was + '.' + b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, a.geheim, new TextEncoder().encode(was)));
  for (let i = 0; i < 2; i += 1) {
    let r; try { r = await fetch(z.ziel, { method: 'POST', headers: { authorization: 'vapid t=' + marke + ', k=' + a.offen, ttl: '900', urgency: 'high', topic: 'erinnerung' }, signal: AbortSignal.timeout(10000) }); } catch (e) { continue; }
    if (r.body) await r.body.cancel();
    if (r.ok) return true;
    if (r.status === 404 || r.status === 410) { await env.DB.prepare('DELETE FROM wecker WHERE geraet = ? AND ziel = ?').bind(z.geraet, z.ziel).run(); return false; } // dort abbestellt
    if (r.status < 500 && r.status !== 429) { console.error('Push', r.status); return false; }
  }
  return false;
};

/* ---------- Jede Minute ---------- */

// Die Liste „wecker“ gilt für alle Geräte. „nur:“ und die Nummer eines Geräts ist seine eigene, etwa für das Ende der Fokuszeit.
// Was h trägt, etwa der Check-in, klingelt nur am Handy, sobald eines angemeldet ist.
export const jedeMinute = async (env) => {
  const t = Date.now() + 5000, r = await env.DB.prepare('SELECT k, v, naechste FROM listen WHERE naechste <= ?').bind(t).all(), wen = new Map();
  for (const z of r.results) {
    const l = JSON.parse(z.v), dran = l.filter((e) => e.w >= z.naechste && e.w <= t && e.w > t - VERSPAETET), weiter = l.find((e) => e.w > t);
    // Erst weiterstellen, dann klingeln. So klingelt nichts zweimal.
    const u = await env.DB.prepare('UPDATE listen SET naechste = ? WHERE k = ? AND naechste = ?').bind(weiter ? weiter.w : null, z.k, z.naechste).run();
    if (u.meta.changes && dran.length) wen.set(z.k, dran.every((e) => e.h) ? 'handy' : 'alle');
  }
  if (!wen.size) return;
  const g = await env.DB.prepare('SELECT w.geraet, w.ziel, g.art FROM wecker w JOIN geraete g ON g.id = w.geraet WHERE g.gesperrt IS NULL').all(), handy = g.results.some((x) => x.art === 'handy');
  await Promise.all(g.results.filter((x) => (wen.has('wecker') && (wen.get('wecker') === 'alle' || !handy || x.art === 'handy')) || wen.has('nur:' + x.geraet)).map((x) => klingle(env, x)));
};

/* ---------- Was die Geräte fragen und sagen ---------- */

export const weckerStand = async (env, g) => json({ schluessel: (await ausweis(env)).offen, an: !!(await env.DB.prepare('SELECT 1 AS ja FROM wecker WHERE geraet = ?').bind(g).first()) });
const saubere = (l) => l.filter((e) => e && e.w > 0 && e.t).slice(0, 200).map((e) => Object.assign({ w: Math.round(e.w), t: kurz(e.t, 160), x: kurz(e.x, 160), u: kurz(e.u, 80), id: kurz(e.id, 60) }, e.h ? { h: 1 } : {})).sort((a, b) => a.w - b.w);
const legeListe = (env, k, l, stand) => { const n = l.find((e) => e.w > Date.now() - MIN); return env.DB.prepare('INSERT OR REPLACE INTO listen (k, naechste, stand, v) VALUES (?, ?, ?, ?)').bind(k, n ? n.w : null, kurz(stand, 60), JSON.stringify(l)); };
export const stumm = (env, g) => [env.DB.prepare('DELETE FROM wecker WHERE geraet = ?').bind(g), env.DB.prepare('DELETE FROM listen WHERE k = ?').bind('nur:' + g)];
export const weckerSetzen = async (q, env, g) => {
  const o = await q.json(), tun = [];
  if (o.aus) tun.push(...stumm(env, g));
  if (o.ziel) { let u; try { u = new URL(o.ziel); } catch (e) { throw new Halt(400, 'ziel'); } if (u.protocol !== 'https:' || o.ziel.length > 1500) throw new Halt(400, 'ziel'); tun.push(env.DB.prepare('INSERT OR REPLACE INTO wecker (geraet, ziel, seit) VALUES (?, ?, ?)').bind(g, o.ziel, Date.now())); }
  if (Array.isArray(o.liste)) tun.push(legeListe(env, 'wecker', saubere(o.liste), o.stand));
  if (Array.isArray(o.eigene)) tun.push(legeListe(env, 'nur:' + g, saubere(o.eigene)));
  if (tun.length) await env.DB.batch(tun);
  if (o.probe) {
    const z = await env.DB.prepare('SELECT geraet, ziel FROM wecker WHERE geraet = ?').bind(g).first(); if (!z) throw new Halt(409, 'keinziel');
    await leg(env, 'probe:' + g, '', Date.now() + 3 * MIN).run(); if (!(await klingle(env, z))) throw new Halt(502, 'pushweg');
  }
  return json({ gut: 1 });
};
// Das hat geklingelt: danach fragt das Gerät, sobald der leere Weckruf ankommt
export const faellig = async (env, g) => {
  const t = Date.now(), [r, wo] = await env.DB.batch([env.DB.prepare("SELECT v FROM listen WHERE k IN ('wecker', ?)").bind('nur:' + g), env.DB.prepare("SELECT (SELECT art FROM geraete WHERE id = ?) <> 'handy' AND EXISTS (SELECT 1 FROM wecker w JOIN geraete g ON g.id = w.geraet WHERE g.art = 'handy' AND g.gesperrt IS NULL) AS stumm").bind(g)]);
  const l = r.results.flatMap((x) => JSON.parse(x.v)).filter((e) => e.w <= t + MIN && e.w > t - VERSPAETET && !(e.h && wo.results[0].stumm));
  if ((await einmal(env, 'probe:' + g)) !== null) l.push({ w: t, t: 'Erinnerungen kommen an', x: 'So meldet sich Alex OS auf diesem Gerät.', u: '', id: 'probe' });
  return json({ l: l });
};
// Claude hat etwas mit Uhrzeit angelegt. Es steht schon einmal in der Liste, ohne Stand, damit das nächste Gerät sie frisch schickt.
export const weckDazu = async (env, neu) => {
  const r = neu.length && (await env.DB.prepare("SELECT v FROM listen WHERE k = 'wecker'").first()); if (!r) return;
  const weg = new Set(neu.map((e) => e.id)); await legeListe(env, 'wecker', JSON.parse(r.v).filter((e) => !weg.has(e.id)).concat(neu.filter((e) => e.w > Date.now())).sort((a, b) => a.w - b.w).slice(0, 200)).run();
};

/* ---------- Der Kalender fürs Handy: ein Abo-Link, den nur kennt, wer ihn hat ---------- */

export const feedLegen = async (q, env) => {
  const o = await q.json(); if (o.aus) { await env.DB.prepare("DELETE FROM listen WHERE k LIKE 'feed:%'").run(); return json({ gut: 1 }); }
  if (!/^[\w-]{40,60}$/.test(o.marke || '') || !/^BEGIN:VCALENDAR\r?\n[^]*END:VCALENDAR\s*$/.test(o.text || '') || o.text.length > 9e5) throw new Halt(400, 'feed');
  const k = 'feed:' + (await summe(o.marke));
  await env.DB.batch([env.DB.prepare("DELETE FROM listen WHERE k LIKE 'feed:%' AND k <> ?").bind(k), env.DB.prepare('INSERT OR REPLACE INTO listen (k, stand, v) VALUES (?, ?, ?)').bind(k, kurz(o.stand, 60), o.text)]);
  return json({ gut: 1 });
};
export const feedHolen = async (q, env, marke) => {
  const r = await env.DB.prepare('SELECT v FROM listen WHERE k = ?').bind('feed:' + (await summe(marke))).first(); if (!r) throw new Halt(404, 'weg');
  const etag = '"' + (await summe(r.v)) + '"', kopf = { etag: etag, 'cache-control': 'private, no-cache' };
  if ((q.headers.get('if-none-match') || '').includes(etag)) return new Response(null, { status: 304, headers: kopf });
  return new Response(q.method === 'HEAD' ? null : r.v, { headers: Object.assign({ 'content-type': 'text/calendar; charset=utf-8', 'content-disposition': 'inline; filename="alex-os.ics"' }, kopf) });
};
