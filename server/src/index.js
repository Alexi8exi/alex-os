// Alex OS: der Server für den Abgleich. Ein Cloudflare Worker mit einer D1-Datenbank, beides im kostenlosen Tarif.
// Er bewahrt je Dokument die neueste Fassung auf und kennt die Geräte. Alles andere passiert auf den Geräten.
// Große Texte gehen ungelesen zwischen Gerät und Datenbank hindurch, denn ein Aufruf darf nur 10 ms rechnen.

const TABELLEN = [
  // rev zählt jede Änderung hoch. basis ist die rev, auf der die letzte Änderung aufbaute.
  'CREATE TABLE IF NOT EXISTS docs (id TEXT PRIMARY KEY, v TEXT, rev INTEGER NOT NULL, at INTEGER NOT NULL, geraet TEXT, basis INTEGER NOT NULL DEFAULT 0)',
  'CREATE INDEX IF NOT EXISTS docs_rev ON docs (rev)',
  'CREATE TABLE IF NOT EXISTS geraete (id TEXT PRIMARY KEY, name TEXT NOT NULL, art TEXT, schluessel TEXT NOT NULL UNIQUE, seit INTEGER NOT NULL, zuletzt INTEGER NOT NULL, gesperrt INTEGER)',
  'CREATE TABLE IF NOT EXISTS passkeys (id TEXT PRIMARY KEY, geraet TEXT, schluessel TEXT NOT NULL, alg INTEGER NOT NULL, seit INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS einmal (k TEXT PRIMARY KEY, v TEXT, bis INTEGER NOT NULL)'
];
const MIN = 60e3, IMMER = 9e15;

class Halt extends Error { constructor(status, grund) { super(grund); this.status = status; } }
const json = (o, status) => new Response(JSON.stringify(o), { status: status || 200, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const ausB64 = (t) => Uint8Array.from(atob(String(t).replace(/-/g, '+').replace(/_/g, '/')), (z) => z.charCodeAt(0));
const summe = async (t) => b64(await crypto.subtle.digest('SHA-256', typeof t === 'string' ? new TextEncoder().encode(t) : t));
// Codes ohne verwechselbare Zeichen (kein I, L, O, U, 0, 1)
const ZEICHEN = '23456789ABCDEFGHJKMNPQRSTVWXYZ';
const code = (n) => { let t = ''; while (t.length < n) for (const b of crypto.getRandomValues(new Uint8Array(n))) if (b < 240 && t.length < n) t += ZEICHEN[b % 30]; return t; };
const glatt = (t) => String(t || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
const kurz = (t, n) => String(t || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);

/* ---------- Wer darf? ---------- */

const URSPRUNG = (env) => String(env.URSPRUNG || '').split(',').map((x) => x.trim().replace(/\/$/, '')).filter(Boolean);
const erlaubt = (o, env) => !!o && (URSPRUNG(env).includes(o) || (env.LOKAL === '1' && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o)));
const kopfzeilen = (q, env) => { const o = q.headers.get('origin'); return erlaubt(o, env) ? { 'access-control-allow-origin': o, 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'GET, POST', 'access-control-max-age': '86400', vary: 'origin' } : { vary: 'origin' }; };

const geraetVon = async (q, env) => {
  const m = /^Bearer ([\w-]{40,60})$/.exec(q.headers.get('authorization') || ''); if (!m) throw new Halt(401, 'unbekannt');
  const g = await env.DB.prepare('SELECT id, gesperrt FROM geraete WHERE schluessel = ?').bind(await summe(m[1])).first();
  if (!g) throw new Halt(401, 'unbekannt');
  if (g.gesperrt) throw new Halt(403, 'gesperrt');
  return g.id;
};

/* ---------- Ein Gerät kommt dazu ---------- */

// Mehr als 20 falsche Codes in einer Stunde: dann ist eine Stunde Pause
const bremse = async (env) => { const f = await env.DB.prepare("SELECT v FROM einmal WHERE k = 'fehler' AND bis > ?").bind(Date.now()).first(); if (f && +f.v >= 20) throw new Halt(429, 'zuviel'); };
const danebengegriffen = async (env, grund) => {
  const t = Date.now();
  await env.DB.prepare("INSERT INTO einmal (k, v, bis) VALUES ('fehler', '1', ?1) ON CONFLICT(k) DO UPDATE SET v = CASE WHEN bis > ?2 THEN CAST(v AS INTEGER) + 1 ELSE '1' END, bis = CASE WHEN bis > ?2 THEN bis ELSE ?1 END").bind(t + 60 * MIN, t).run();
  throw new Halt(403, grund);
};
const neueRettung = async (env) => {
  const c = code(24);
  await env.DB.batch([env.DB.prepare("DELETE FROM einmal WHERE k LIKE 'rettung:%'"), env.DB.prepare('INSERT INTO einmal (k, v, bis) VALUES (?, ?, ?)').bind('rettung:' + (await summe(c)), String(Date.now()), IMMER)]);
  return c.replace(/(.{4})(?=.)/g, '$1-');
};

const LEER = ' WHERE NOT EXISTS (SELECT 1 FROM geraete) AND NOT EXISTS (SELECT 1 FROM docs)';
const beitritt = async (q, env) => {
  const o = await q.json(), t = Date.now(), id = code(10), schluessel = b64(crypto.getRandomValues(new Uint8Array(32))), werte = [id, kurz(o.name, 40) || 'Gerät', o.art2 === 'handy' ? 'handy' : 'laptop', await summe(schluessel), t];
  const rein = (bedingung) => env.DB.prepare('INSERT INTO geraete (id, name, art, schluessel, seit, zuletzt) SELECT ?1, ?2, ?3, ?4, ?5, ?5' + (bedingung || '')).bind(...werte);
  const einmal = async (k) => (await env.DB.prepare('DELETE FROM einmal WHERE k = ? AND bis > ? RETURNING v').bind(k, t).all()).results.length > 0;
  if (o.art === 'erst') { // nur solange der Speicher ganz leer ist. Sind alle Geräte abgemeldet, führt nur der Code für den Notfall zurück.
    const r = await rein(LEER).run(); if (!r.meta.changes) throw new Halt(409, 'vergeben');
    return json({ geraet: id, schluessel, rettung: await neueRettung(env) });
  }
  await bremse(env);
  if (o.art === 'code') { if (!(await einmal('code:' + (await summe(glatt(o.code)))))) await danebengegriffen(env, 'code'); await rein().run(); return json({ geraet: id, schluessel }); }
  if (o.art === 'rettung') { if (!(await einmal('rettung:' + (await summe(glatt(o.code)))))) await danebengegriffen(env, 'code'); await rein().run(); return json({ geraet: id, schluessel, rettung: await neueRettung(env) }); }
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

// Zuerst alles lesen, was seit dem letzten Mal neu ist, dann die Änderungen des Geräts ablegen. Beides in einem Zug.
// Abgelegt wird nur, was auf der neuesten Fassung aufbaut. Alles andere führt das Gerät zusammen und schickt es noch einmal.
const HOLEN = `SELECT json_group_array(json_object('id', id, 'v', v, 'rev', rev, 'at', at)) AS l, coalesce(max(rev), 0) AS bis, (SELECT coalesce(max(rev), 0) FROM docs) AS ende
  FROM (SELECT id, v, rev, at, sum(length(coalesce(v, '')) + 80) OVER (ORDER BY rev) AS g, row_number() OVER (ORDER BY rev) AS n FROM docs WHERE rev > CAST(json_extract(?1, '$.seit') AS INTEGER) ORDER BY rev LIMIT 500)
  WHERE g < 900000 OR n = 1`;
const LEGEN = `INSERT INTO docs (id, v, rev, at, geraet, basis)
  SELECT json_extract(j.value, '$.id'), json_extract(j.value, '$.v'), (SELECT coalesce(max(rev), 0) FROM docs) + j.key + 1, json_extract(j.value, '$.at'), ?2, json_extract(j.value, '$.basis')
  FROM json_each(?1, '$.docs') AS j WHERE json_extract(j.value, '$.id') IS NOT NULL
  ON CONFLICT(id) DO UPDATE SET v = excluded.v, rev = excluded.rev, at = excluded.at, geraet = excluded.geraet, basis = excluded.basis WHERE docs.rev = excluded.basis
  RETURNING id, rev`;
const abgleich = async (q, env, g) => {
  const text = await q.text(); if (text.length > 1.8e6) throw new Halt(413, 'zugross');
  const [holen, legen] = await env.DB.batch([env.DB.prepare(HOLEN).bind(text), env.DB.prepare(LEGEN).bind(text, g), env.DB.prepare('UPDATE geraete SET zuletzt = ? WHERE id = ?').bind(Date.now(), g)]);
  const h = holen.results[0], mehr = h.bis > 0 && h.bis < h.ende;
  return new Response('{"docs":' + h.l + ',"mehr":' + mehr + ',"bis":' + (mehr ? h.bis : h.ende) + ',"fest":' + JSON.stringify(legen.results.map((r) => [r.id, r.rev])) + ',"zeit":' + Date.now() + '}', { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
};

/* ---------- Geräte, Codes, Kalender ---------- */

const geraete = async (env, g) => {
  const [l, p, r] = await env.DB.batch([env.DB.prepare('SELECT id, name, art, seit, zuletzt, gesperrt FROM geraete ORDER BY seit'), env.DB.prepare('SELECT geraet FROM passkeys'), env.DB.prepare("SELECT v FROM einmal WHERE k LIKE 'rettung:%'")]);
  return json({ ich: g, geraete: l.results, passkeys: p.results.map((x) => x.geraet), rettung: r.results.length ? +r.results[0].v : 0 });
};
const geraetAendern = async (q, env, g) => {
  const o = await q.json();
  if (o.sperren) { if (o.sperren === g) throw new Halt(400, 'selbst'); await env.DB.batch([env.DB.prepare('UPDATE geraete SET gesperrt = ? WHERE id = ?').bind(Date.now(), o.sperren), env.DB.prepare('DELETE FROM passkeys WHERE geraet = ?').bind(o.sperren)]); }
  else if (o.abmelden) await env.DB.batch([env.DB.prepare('DELETE FROM geraete WHERE id = ?').bind(g), env.DB.prepare('DELETE FROM passkeys WHERE geraet = ?').bind(g)]);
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
  const app = URSPRUNG(env)[0] + (env.PFAD || '/'), host = new URL(q.url).host;
  return new Response('<!DOCTYPE html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>Alex OS, Abgleich</title><style>:root{color-scheme:light dark}body{font:17px/1.5 system-ui,sans-serif;display:grid;place-content:center;min-height:90vh;margin:0;padding:24px;text-align:center}a{display:inline-block;margin-top:12px;padding:14px 26px;border-radius:30px;background:CanvasText;color:Canvas;text-decoration:none;font-weight:600}</style><h1>' + (frei ? 'Dein Speicher ist bereit' : 'Der Abgleich läuft') + '</h1><p>' + (frei ? 'Noch ist kein Gerät verbunden.' : 'Neue Geräte verbindest du in der App.') + '</p><p><a href="' + app + (frei ? '#server=' + host : '') + '">' + (frei ? 'Mit Alex OS verbinden' : 'Zu Alex OS') + '</a></p></html>', { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'", 'referrer-policy': 'no-referrer' } });
};
const wege = async (q, env) => {
  const weg = q.method + ' ' + new URL(q.url).pathname;
  if (weg === 'GET /' || weg === 'GET /stand') { const frei = !!(await env.DB.prepare('SELECT 1 AS ja' + LEER).first()); return weg === 'GET /' ? seite(q, env, frei) : json({ alexos: 1, frei, zeit: Date.now() }); }
  if (q.method === 'POST' && !erlaubt(q.headers.get('origin'), env)) throw new Halt(403, 'herkunft');
  if (weg === 'POST /beitritt') return beitritt(q, env);
  const alle = ['POST /abgleich', 'GET /geraete', 'POST /geraete', 'POST /code', 'POST /rettung', 'POST /passkey', 'POST /kalender']; if (!alle.includes(weg)) throw new Halt(404, 'weg');
  const g = await geraetVon(q, env);
  if (weg === 'POST /abgleich') return abgleich(q, env, g);
  if (weg === 'GET /geraete') return geraete(env, g);
  if (weg === 'POST /geraete') return geraetAendern(q, env, g);
  if (weg === 'POST /code') return neuerCode(env);
  if (weg === 'POST /rettung') return json({ rettung: await neueRettung(env) });
  if (weg === 'POST /passkey') return neuerPasskey(q, env, g);
  return kalender(q);
};

let bereit = null; // die Tabellen legt der erste Aufruf an
export default {
  async fetch(q, env) {
    const kopf = kopfzeilen(q, env); if (q.method === 'OPTIONS') return new Response(null, { status: 204, headers: kopf });
    let r;
    try {
      bereit = bereit || env.DB.batch(TABELLEN.map((t) => env.DB.prepare(t))); await bereit;
      r = await wege(q, env);
    } catch (e) {
      if (!(e instanceof Halt)) { bereit = null; console.error(e && e.stack); }
      r = json({ fehler: e instanceof Halt ? e.message : 'server' }, e instanceof Halt ? e.status : 500);
    }
    for (const k in kopf) r.headers.set(k, kopf[k]);
    return r;
  }
};
