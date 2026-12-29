// Alex OS: der eigene Speicher. Ein Cloudflare Worker mit einer D1-Datenbank, beides im kostenlosen Tarif.
// Er bewahrt je Dokument die neueste Fassung auf und kennt die Geräte. Dazu klingelt er bei Erinnerungen (wecker.js),
// gibt dem Handy einen Kalender zum Abonnieren, versteht im Check-in, was gesprochen wurde (ki.js), und lässt Claude auf Wunsch mitarbeiten (claude.js, werkzeuge.js).
// Große Texte gehen ungelesen zwischen Gerät und Datenbank hindurch, denn ein Aufruf darf nur 10 ms rechnen.
import { MIN, IMMER, Halt, json, b64, ausB64, summe, zufall, code, glatt, kurz, einmal, bremse, danebengegriffen, URSPRUNG, appAdresse } from './kern.js';
import { HOLEN, LEGEN } from './ablage.js';
import { jedeMinute, weckerStand, weckerSetzen, faellig, stumm, feedLegen, feedHolen } from './wecker.js';
import { auskunft, anmelden, erlauben, claudeCode, token, mcp, weg as claudeWeg } from './claude.js';
import { ki } from './ki.js';

const FASSUNG = 4; // steht in /stand und im Abgleich, damit die App merkt, was dieser Speicher schon kann

const TABELLEN = [
  // rev zählt jede Änderung hoch. basis ist die rev, auf der die letzte Änderung aufbaute.
  'CREATE TABLE IF NOT EXISTS docs (id TEXT PRIMARY KEY, v TEXT, rev INTEGER NOT NULL, at INTEGER NOT NULL, geraet TEXT, basis INTEGER NOT NULL DEFAULT 0)',
  'CREATE INDEX IF NOT EXISTS docs_rev ON docs (rev)',
  'CREATE TABLE IF NOT EXISTS geraete (id TEXT PRIMARY KEY, name TEXT NOT NULL, art TEXT, schluessel TEXT NOT NULL UNIQUE, seit INTEGER NOT NULL, zuletzt INTEGER NOT NULL, gesperrt INTEGER)',
  'CREATE TABLE IF NOT EXISTS passkeys (id TEXT PRIMARY KEY, geraet TEXT, schluessel TEXT NOT NULL, alg INTEGER NOT NULL, seit INTEGER NOT NULL)',
  // Codes, Schlüssel auf Zeit und einzelne Werte. bis sagt, wie lange sie gelten.
  'CREATE TABLE IF NOT EXISTS einmal (k TEXT PRIMARY KEY, v TEXT, bis INTEGER NOT NULL)',
  // wecker: wohin der Weckruf eines Geräts geht.
  // listen: was die Geräte ausgerechnet haben. „wecker“ klingelt überall, „nur:…“ auf einem Gerät, „feed:…“ ist der Kalender fürs Handy.
  // naechste ist der Zeitpunkt vom Nächsten. An stand erkennt ein Gerät, ob seine Fassung hier schon liegt.
  'CREATE TABLE IF NOT EXISTS wecker (geraet TEXT PRIMARY KEY, ziel TEXT NOT NULL, seit INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS listen (k TEXT PRIMARY KEY, naechste INTEGER, stand TEXT, v TEXT)'
];

/* ---------- Wer darf? ---------- */

const erlaubt = (q, env) => { const o = q.headers.get('origin'); return !!o && (URSPRUNG(env).includes(o) || o === new URL(q.url).origin || (env.LOKAL === '1' && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o))); };
const kopfzeilen = (q, env) => { const o = q.headers.get('origin'); return erlaubt(q, env) ? { 'access-control-allow-origin': o, 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'GET, POST', 'access-control-max-age': '86400', vary: 'origin' } : { vary: 'origin' }; };

const geraetVon = async (q, env) => {
  const m = /^Bearer ([\w-]{40,60})$/.exec(q.headers.get('authorization') || ''); if (!m) throw new Halt(401, 'unbekannt');
  const g = await env.DB.prepare("SELECT id, gesperrt FROM geraete WHERE schluessel = ? AND art <> 'claude'").bind(await summe(m[1])).first();
  if (!g) throw new Halt(401, 'unbekannt');
  if (g.gesperrt) throw new Halt(403, 'gesperrt');
  return g.id;
};

/* ---------- Ein Gerät kommt dazu ---------- */

const neueRettung = async (env) => {
  const c = code(24);
  await env.DB.batch([env.DB.prepare("DELETE FROM einmal WHERE k LIKE 'rettung:%'"), env.DB.prepare('INSERT INTO einmal (k, v, bis) VALUES (?, ?, ?)').bind('rettung:' + (await summe(c)), String(Date.now()), IMMER)]);
  return c.replace(/(.{4})(?=.)/g, '$1-');
};

const LEER = ' WHERE NOT EXISTS (SELECT 1 FROM geraete) AND NOT EXISTS (SELECT 1 FROM docs)';
const beitritt = async (q, env) => {
  const o = await q.json(), t = Date.now(), id = code(10), schluessel = zufall(), werte = [id, kurz(o.name, 40) || 'Gerät', o.art2 === 'handy' ? 'handy' : 'laptop', await summe(schluessel), t];
  const rein = (bedingung) => env.DB.prepare('INSERT INTO geraete (id, name, art, schluessel, seit, zuletzt) SELECT ?1, ?2, ?3, ?4, ?5, ?5' + (bedingung || '')).bind(...werte);
  if (o.art === 'erst') { // nur solange der Speicher ganz leer ist. Sind alle Geräte abgemeldet, führt nur der Code für den Notfall zurück.
    const r = await rein(LEER).run(); if (!r.meta.changes) throw new Halt(409, 'vergeben');
    return json({ geraet: id, schluessel, rettung: await neueRettung(env) });
  }
  await bremse(env);
  if (o.art === 'code') { if ((await einmal(env, 'code:' + (await summe(glatt(o.code))))) === null) await danebengegriffen(env, 'code'); await rein().run(); return json({ geraet: id, schluessel }); }
  if (o.art === 'rettung') { if ((await einmal(env, 'rettung:' + (await summe(glatt(o.code))))) === null) await danebengegriffen(env, 'code'); await rein().run(); return json({ geraet: id, schluessel, rettung: await neueRettung(env) }); }
  if (o.art === 'passkey') { await pruefePasskey(o.passkey || {}, env, q.headers.get('origin')); await rein().run(); return json({ geraet: id, schluessel }); }
  throw new Halt(400, 'art');
};

/* ---------- Passkeys ---------- */

// Die Unterschrift eines Passkeys (DER) in die Form, die WebCrypto erwartet: r und s mit je 32 Byte
const roheUnterschrift = (d) => {
  let i = d[1] & 0x80 ? 2 + (d[1] & 0x7f) : 2; const aus = new Uint8Array(64);
  for (const n of [0, 32]) { const l = d[i + 1]; let z = d.subarray(i + 2, i + 2 + l); while (z.length > 32 && z[0] === 0) z = z.subarray(1); aus.set(z, n + 32 - z.length); i += 2 + l; }
  return aus;
};
// Die Aufgabe ist die Uhrzeit. So klappt die Anmeldung, bevor das Gerät die Adresse des Servers kennt.
const pruefePasskey = async (p, env, herkunft) => {
  const k = await env.DB.prepare('SELECT schluessel, alg FROM passkeys WHERE id = ?').bind(String(p.id || '')).first(); if (!k) await danebengegriffen(env, 'passkey');
  const daten = ausB64(p.daten), wer = ausB64(p.wer), unterschrift = ausB64(p.unterschrift), c = JSON.parse(new TextDecoder().decode(daten));
  const zeit = +new TextDecoder().decode(ausB64(c.challenge)).replace(/^alex-os:/, ''), rp = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(new URL(herkunft).hostname));
  const gut = c.type === 'webauthn.get' && c.origin === herkunft && Math.abs(Date.now() - zeit) < 5 * MIN && b64(rp) === b64(wer.slice(0, 32)) && (wer[32] & 5) === 5; // Mensch da und erkannt
  if (!gut) await danebengegriffen(env, Math.abs(Date.now() - zeit) < 5 * MIN ? 'passkey' : 'uhr');
  const unterschrieben = new Uint8Array(wer.length + 32); unterschrieben.set(wer); unterschrieben.set(new Uint8Array(await crypto.subtle.digest('SHA-256', daten)), wer.length);
  const art = k.alg === -257 ? { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' } : { name: 'ECDSA', namedCurve: 'P-256', hash: 'SHA-256' };
  const schluessel = await crypto.subtle.importKey('spki', ausB64(k.schluessel), art, false, ['verify']);
  if (!(await crypto.subtle.verify(art, schluessel, k.alg === -257 ? unterschrift : roheUnterschrift(unterschrift), unterschrieben))) await danebengegriffen(env, 'passkey');
  // Jede Unterschrift gilt genau einmal
  const r = await env.DB.prepare('INSERT OR IGNORE INTO einmal (k, v, bis) VALUES (?, ?, ?)').bind('gesehen:' + (await summe(unterschrift)), '', Date.now() + 15 * MIN).run();
  if (!r.meta.changes) await danebengegriffen(env, 'passkey');
};

/* ---------- Abgleich ---------- */

const abgleich = async (q, env, g) => {
  const text = await q.text(); if (text.length > 1.8e6) throw new Halt(413, 'zugross');
  const [holen, legen, wecker] = await env.DB.batch([env.DB.prepare(HOLEN).bind(text), env.DB.prepare(LEGEN).bind(text, g), env.DB.prepare("SELECT (SELECT count(*) FROM wecker) AS n, (SELECT stand FROM listen WHERE k = 'wecker') AS liste, (SELECT stand FROM listen WHERE k LIKE 'feed:%') AS feed"), env.DB.prepare('UPDATE geraete SET zuletzt = ? WHERE id = ?').bind(Date.now(), g),
    // In welcher Zeitzone Alex gerade ist. Claude muss wissen, was „heute“ heißt.
    env.DB.prepare("INSERT OR REPLACE INTO einmal (k, v, bis) SELECT 'zone', json_extract(?1, '$.zone'), ?2 WHERE json_extract(?1, '$.zone') IS NOT NULL AND NOT EXISTS (SELECT 1 FROM einmal WHERE k = 'zone' AND v = json_extract(?1, '$.zone'))").bind(text, IMMER)]);
  const h = holen.results[0], mehr = h.bis > 0 && h.bis < h.ende;
  return new Response('{"docs":' + h.l + ',"mehr":' + mehr + ',"bis":' + (mehr ? h.bis : h.ende) + ',"fest":' + JSON.stringify(legen.results.map((r) => [r.id, r.rev])) + ',"wecker":' + JSON.stringify(Object.assign({ f: FASSUNG, ki: env.AI ? 1 : 0 }, wecker.results[0])) + ',"zeit":' + Date.now() + '}', { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
};

/* ---------- Geräte, Codes, Kalender ---------- */

const geraete = async (env, g) => {
  const [l, p, r] = await env.DB.batch([env.DB.prepare('SELECT id, name, art, seit, zuletzt, gesperrt FROM geraete ORDER BY seit'), env.DB.prepare('SELECT geraet FROM passkeys'), env.DB.prepare("SELECT v FROM einmal WHERE k LIKE 'rettung:%'")]);
  return json({ ich: g, geraete: l.results, passkeys: p.results.map((x) => x.geraet), rettung: r.results.length ? +r.results[0].v : 0 });
};
const geraetAendern = async (q, env, g) => {
  const o = await q.json();
  const ohne = (id) => [env.DB.prepare('DELETE FROM passkeys WHERE geraet = ?').bind(id), ...stumm(env, id)];
  if (o.sperren) { if (o.sperren === g) throw new Halt(400, 'selbst'); await env.DB.batch([env.DB.prepare('UPDATE geraete SET gesperrt = ? WHERE id = ?').bind(Date.now(), o.sperren), ...ohne(o.sperren)]); }
  else if (o.claudeWeg) await env.DB.batch(claudeWeg(env, String(o.claudeWeg)));
  else if (o.abmelden) await env.DB.batch([env.DB.prepare('DELETE FROM geraete WHERE id = ?').bind(g), ...ohne(g)]);
  else if (o.vergessen) await env.DB.prepare('DELETE FROM geraete WHERE id = ? AND gesperrt IS NOT NULL').bind(o.vergessen).run();
  else if (o.name) await env.DB.prepare('UPDATE geraete SET name = ? WHERE id = ?').bind(kurz(o.name, 40), g).run();
  return o.abmelden ? json({ gut: 1 }) : geraete(env, g);
};
const neuerCode = async (env) => {
  const c = code(8), bis = Date.now() + 10 * MIN;
  await env.DB.batch([env.DB.prepare("DELETE FROM einmal WHERE bis < ? OR k LIKE 'code:%'").bind(Date.now()), env.DB.prepare('INSERT INTO einmal (k, v, bis) VALUES (?, ?, ?)').bind('code:' + (await summe(c)), '', bis)]);
  return json({ code: c, bis });
};
const neuerPasskey = async (q, env, g) => {
  const o = await q.json(); if (![-7, -257].includes(o.alg) || !o.id || !o.schluessel) throw new Halt(400, 'passkey');
  await crypto.subtle.importKey('spki', ausB64(o.schluessel), o.alg === -257 ? { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' } : { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  await env.DB.prepare('INSERT OR REPLACE INTO passkeys (id, geraet, schluessel, alg, seit) VALUES (?, ?, ?, ?, ?)').bind(String(o.id).slice(0, 1500), g, String(o.schluessel).slice(0, 3000), o.alg, Date.now()).run();
  return json({ gut: 1 });
};
// Abo-Links von Kalendern darf der Browser nicht selbst lesen, deshalb reicht der Server den Text durch
const kalender = async (q) => {
  let u; try { u = new URL(String((await q.json()).link).trim().replace(/^webcals?:/i, 'https:')); } catch (e) { throw new Halt(400, 'kallink'); }
  if (u.protocol !== 'https:') throw new Halt(400, 'kallink');
  let r; try { r = await fetch(u, { headers: { accept: 'text/calendar, text/plain;q=0.9, */*;q=0.1', 'user-agent': 'Kalender-Abo' }, redirect: 'follow', signal: AbortSignal.timeout(20000) }); } catch (e) { throw new Halt(502, 'kalweg'); }
  if (!r.ok) throw new Halt(502, [401, 403, 404, 410].includes(r.status) ? 'kaltot' : 'kalweg');
  return new Response(r.body, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
};

/* ---------- Wege ---------- */

const seite = (q, env, frei) => {
  const app = appAdresse(env), host = new URL(q.url).host;
  return new Response('<!DOCTYPE html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>Alex OS, Abgleich</title><style>:root{color-scheme:light dark}body{font:17px/1.5 system-ui,sans-serif;display:grid;place-content:center;min-height:90vh;margin:0;padding:24px;text-align:center}a{display:inline-block;margin-top:12px;padding:14px 26px;border-radius:30px;background:CanvasText;color:Canvas;text-decoration:none;font-weight:600}</style><h1>' + (frei ? 'Dein Speicher ist bereit' : 'Der Abgleich läuft') + '</h1><p>' + (frei ? 'Noch ist kein Gerät verbunden.' : 'Neue Geräte verbindest du in der App.') + '</p><p><a href="' + app + (frei ? '#server=' + host : '') + '">' + (frei ? 'Mit Alex OS verbinden' : 'Zu Alex OS') + '</a></p></html>', { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'", 'referrer-policy': 'no-referrer' } });
};
// Unter einer eigenen Adresse liefert der Speicher auch die App aus. Aus China ist GitHub nur manchmal erreichbar.
const eigen = (u, env) => !u.hostname.endsWith('.workers.dev') && !(env.LOKAL === '1' && /^(localhost|127\.0\.0\.1)$/.test(u.hostname));
const app = async (q, env, u) => {
  const kopf = {}; ['accept', 'if-none-match', 'if-modified-since'].forEach((k) => { if (q.headers.get(k)) kopf[k] = q.headers.get(k); });
  const r = await fetch(appAdresse(env) + u.pathname.replace(/^\/+/, ''), { headers: kopf, cf: { cacheTtl: 60 } }), aus = new Headers();
  ['content-type', 'etag', 'last-modified', 'cache-control'].forEach((k) => { if (r.headers.get(k)) aus.set(k, r.headers.get(k)); });
  aus.set('x-content-type-options', 'nosniff'); return new Response(r.body, { status: r.status, headers: aus });
};
// Diese Wege brauchen den Schlüssel eines Geräts
const GERAET = {
  'POST /abgleich': abgleich, 'GET /geraete': (q, env, g) => geraete(env, g), 'POST /geraete': geraetAendern, 'POST /code': (q, env) => neuerCode(env), 'POST /rettung': async (q, env) => json({ rettung: await neueRettung(env) }), 'POST /passkey': neuerPasskey, 'POST /kalender': kalender,
  'GET /wecker': (q, env, g) => weckerStand(env, g), 'POST /wecker': weckerSetzen, 'GET /faellig': (q, env, g) => faellig(env, g), 'POST /feed': feedLegen, 'POST /claude': claudeCode, 'POST /ki': ki
};
const wege = async (q, env) => {
  const u = new URL(q.url), p = u.pathname, weg = q.method + ' ' + p;
  // Wer die eigene Adresse ohne https eintippt, landet trotzdem auf der sicheren Seite. Ohne https gäbe es weder Passkey noch Betrieb ohne Netz.
  if (u.protocol === 'http:' && q.headers.get('x-forwarded-proto') !== 'https' && eigen(u, env) && ['GET', 'HEAD'].includes(q.method)) return new Response(null, { status: 301, headers: { location: 'https://' + u.host + p + u.search } });
  if (weg === 'GET /stand' || (weg === 'GET /' && !eigen(u, env))) { const frei = !!(await env.DB.prepare('SELECT 1 AS ja' + LEER).first()); return p === '/' ? seite(q, env, frei) : json({ alexos: 1, fassung: FASSUNG, frei, zeit: Date.now() }); }
  // Claude meldet sich ohne die App, deshalb ohne deren Herkunft
  if (p === '/mcp') return mcp(q, env);
  if (weg === 'POST /token') return token(q, env);
  if (weg === 'POST /anmelden') return anmelden(q);
  if (p === '/erlauben' && ['GET', 'POST'].includes(q.method)) return erlauben(q, env);
  const f = /^\/kalender\/([\w-]{40,60})\.ics$/.exec(p); if (f && ['GET', 'HEAD'].includes(q.method)) return feedHolen(q, env, f[1]);
  if (q.method === 'GET' && p.startsWith('/.well-known/')) { const a = auskunft(q, p); if (a) return a; }
  if (q.method === 'POST' && !erlaubt(q, env)) throw new Halt(403, 'herkunft');
  if (weg === 'POST /beitritt') return beitritt(q, env);
  if (Object.prototype.hasOwnProperty.call(GERAET, weg)) return GERAET[weg](q, env, await geraetVon(q, env));
  if (['GET', 'HEAD'].includes(q.method) && eigen(u, env)) return app(q, env, u);
  throw new Halt(404, 'weg');
};

let bereit = null; // die Tabellen legt der erste Aufruf an
const vorbereiten = (env) => { bereit = bereit || env.DB.batch(TABELLEN.map((t) => env.DB.prepare(t))); return bereit; };
export default {
  async fetch(q, env) {
    const kopf = kopfzeilen(q, env); if (q.method === 'OPTIONS') return new Response(null, { status: 204, headers: kopf });
    let r;
    try {
      await vorbereiten(env); r = await wege(q, env);
    } catch (e) {
      if (!(e instanceof Halt)) { bereit = null; console.error(e && e.stack); }
      r = json({ fehler: e instanceof Halt ? e.message : 'server' }, e instanceof Halt ? e.status : 500);
    }
    for (const k in kopf) r.headers.set(k, kopf[k]);
    return r;
  },
  async scheduled(anlass, env) { try { await vorbereiten(env); await jedeMinute(env); } catch (e) { bereit = null; throw e; } }
};
