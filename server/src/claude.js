// Alex OS: die Anbindung an Claude. Alex trägt die Adresse dieses Speichers einmal in Claude als Connector ein
// und erlaubt ihn mit einem Code aus der App. Danach spricht Claude hier das Model Context Protocol.
// Anmeldung: https://claude.com/docs/connectors/building/authentication, Protokoll: https://modelcontextprotocol.io/specification/2026-07-28
import { MIN, TAG, Halt, json, summe, zufall, code, glatt, kurz, html, einmal, leg, bremse, danebengegriffen } from './kern.js';
import { WERKZEUGE, HINWEIS, benutze } from './werkzeuge.js';

const herkunft = (q) => new URL(q.url).origin;
// Nur zu Claude führt der Weg zurück, nirgendwohin sonst
const ZURUECK = ['https://claude.ai/api/mcp/auth_callback', 'https://claude.com/api/mcp/auth_callback'];
const UMFANG = 'alexos offline_access';

/* ---------- Was Claude vor der Anmeldung wissen will ---------- */

export const auskunft = (q, weg) => {
  const o = herkunft(q);
  if (/^\/\.well-known\/oauth-protected-resource(\/mcp)?$/.test(weg)) return json({ resource: o + '/mcp', authorization_servers: [o], bearer_methods_supported: ['header'], scopes_supported: UMFANG.split(' '), resource_name: 'Alex OS' });
  if (/^\/\.well-known\/(oauth-authorization-server|openid-configuration)(\/mcp)?$/.test(weg)) return json({ issuer: o, authorization_endpoint: o + '/erlauben', token_endpoint: o + '/token', registration_endpoint: o + '/anmelden', scopes_supported: UMFANG.split(' '), response_types_supported: ['code'], response_modes_supported: ['query'], grant_types_supported: ['authorization_code', 'refresh_token'], code_challenge_methods_supported: ['S256'], token_endpoint_auth_methods_supported: ['none'], client_id_metadata_document_supported: true, authorization_response_iss_parameter_supported: true });
  return null;
};
// Wer sich selbst anmelden will, bekommt immer denselben Namen. Es zählt nur, wohin es zurückgeht.
export const anmelden = async (q) => {
  const o = await q.json().catch(() => ({})), u = Array.isArray(o.redirect_uris) ? o.redirect_uris : [];
  if (!u.length || u.some((x) => !ZURUECK.includes(x))) return json({ error: 'invalid_redirect_uri', error_description: 'Nur Claude darf sich verbinden.' }, 400);
  return json({ client_id: 'claude', client_id_issued_at: Math.floor(Date.now() / 1000), client_name: kurz(o.client_name, 60) || 'Claude', redirect_uris: u, grant_types: ['authorization_code', 'refresh_token'], response_types: ['code'], token_endpoint_auth_method: 'none', scope: UMFANG }, 201);
};

/* ---------- Die Seite, auf der Alex zustimmt ---------- */

const FELDER = ['client_id', 'redirect_uri', 'code_challenge', 'state', 'resource', 'scope'];
const blatt = (inhalt, status) => new Response('<!DOCTYPE html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>Claude mit Alex OS verbinden</title><style>:root{color-scheme:light dark}*{box-sizing:border-box}body{font:17px/1.5 system-ui,sans-serif;display:grid;place-content:center;min-height:92vh;margin:0;padding:24px}main{max-width:26rem}h1{font-size:1.5rem;line-height:1.2;margin:0 0 .6em}ul{padding-left:1.2em;margin:.6em 0}li{margin:.25em 0}label{display:block;margin:1.4em 0 .4em;font-weight:600}input[name=code]{font:600 1.5rem/1 ui-monospace,monospace;letter-spacing:.12em;text-transform:uppercase;width:100%;padding:14px 16px;border-radius:14px;border:1.5px solid GrayText;background:Canvas;color:CanvasText}.r{display:flex;gap:10px;margin-top:1.2em}button{font:600 1rem system-ui,sans-serif;padding:14px 24px;border-radius:30px;border:1.5px solid CanvasText;background:Canvas;color:CanvasText;cursor:pointer}button.ja{background:CanvasText;color:Canvas;flex:1}small{display:block;margin-top:1.4em;opacity:.75}.f{color:#c0271d;font-weight:600}@media(prefers-color-scheme:dark){.f{color:#ff9a91}}</style><main>' + inhalt + '</main></html>', { status: status || 200, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', 'x-frame-options': 'DENY', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self' https://claude.ai https://claude.com; frame-ancestors 'none'; base-uri 'none'" } });
const frageBlatt = (p, satz, status) => blatt('<h1>Claude mit Alex OS verbinden</h1><p>Claude darf dann</p><ul><li>Seiten, To&#8209;dos, Termine und Whiteboards lesen,</li><li>To&#8209;dos und Termine anlegen und To&#8209;dos ändern.</li></ul><p>Claude löscht und verschickt nichts. Interviews und der Text deiner Thesis bleiben zu, Kontakte auch, solange du sie nicht freigibst.</p><form method="post" action="/erlauben">' + FELDER.map((k) => '<input type="hidden" name="' + k + '" value="' + html(p[k]) + '">').join('') + '<label for="c">Code aus Alex OS</label><input id="c" name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" autofocus aria-describedby="w">' + (satz ? '<p class="f" role="alert">' + html(satz) + '</p>' : '') + '<div class="r"><button class="ja" name="tun" value="ja">Erlauben</button><button name="tun" value="nein" formnovalidate>Abbrechen</button></div><small id="w">Den Code zeigt Alex OS unter „Verbindungen“, „Claude“. Danach geht es zurück zu ' + html(new URL(p.redirect_uri).host) + '.</small></form>', status);
const pruefeAnfrage = (p) => {
  if (!ZURUECK.includes(p.redirect_uri)) return blatt('<h1>Das geht nicht</h1><p>Diese Anfrage kommt nicht von Claude. Schließ die Seite und beginne in Claude noch einmal.</p>', 400);
  if ((p.client_id !== 'claude' && !/^https:\/\/([\w-]+\.)*(claude\.ai|claude\.com|anthropic\.com)\//.test(p.client_id || '')) || !/^[\w-]{43,128}$/.test(p.code_challenge || '')) return blatt('<h1>Das geht nicht</h1><p>Die Anfrage ist unvollständig. Beginne in Claude noch einmal.</p>', 400);
  return null;
};
const zurueck = (p, mehr) => { const u = new URL(p.redirect_uri); for (const k in mehr) u.searchParams.set(k, mehr[k]); if (p.state) u.searchParams.set('state', p.state); return new Response(null, { status: 302, headers: { location: u.href, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' } }); };

export const erlauben = async (q, env) => {
  const post = q.method === 'POST', d = post ? await q.formData() : new URL(q.url).searchParams, p = {}; FELDER.forEach((k) => { p[k] = String(d.get(k) || '').slice(0, 2000); });
  const falsch = pruefeAnfrage(p); if (falsch) return falsch;
  if (!post) return (d.get('response_type') || 'code') !== 'code' ? zurueck(p, { error: 'unsupported_response_type', iss: herkunft(q) }) : (d.get('code_challenge_method') || 'plain') !== 'S256' ? zurueck(p, { error: 'invalid_request', error_description: 'PKCE mit S256', iss: herkunft(q) }) : frageBlatt(p);
  if (d.get('tun') === 'nein') return zurueck(p, { error: 'access_denied', iss: herkunft(q) });
  try { await bremse(env); if ((await einmal(env, 'claude:' + (await summe(glatt(d.get('code')))))) === null) await danebengegriffen(env, 'code'); } catch (e) { if (!(e instanceof Halt)) throw e; return frageBlatt(p, e.message === 'zuviel' ? 'Zu viele Versuche. In einer Stunde geht es weiter.' : 'Der Code stimmt nicht oder ist abgelaufen. Hol dir in Alex OS einen neuen.', 403); }
  const c = zufall(); await leg(env, 'oauth:' + (await summe(c)), JSON.stringify({ c: p.client_id, r: p.redirect_uri, h: p.code_challenge }), Date.now() + 5 * MIN).run();
  return zurueck(p, { code: c, iss: herkunft(q) });
};
// Der Code für diese Seite, zehn Minuten lang. Er taugt nicht, um ein Gerät zu verbinden, und umgekehrt.
export const claudeCode = async (q, env) => {
  const c = code(8), bis = Date.now() + 10 * MIN;
  await env.DB.batch([env.DB.prepare("DELETE FROM einmal WHERE bis < ? OR k LIKE 'claude:%'").bind(Date.now()), leg(env, 'claude:' + (await summe(c)), '', bis)]);
  return json({ code: c, bis: bis, adresse: herkunft(q) + '/mcp' });
};

/* ---------- Zugang auf Zeit ---------- */

const nein = (e, satz) => json({ error: e, error_description: satz }, 400);
const zugang = async (env, g) => {
  const a = zufall(), b = zufall(), t = Date.now();
  await env.DB.batch([env.DB.prepare('DELETE FROM einmal WHERE bis < ?').bind(t), leg(env, 'zugriff:' + (await summe(a)), g, t + 61 * MIN), leg(env, 'erneuern:' + (await summe(b)), g, t + 180 * TAG)]);
  return json({ access_token: a, token_type: 'Bearer', expires_in: 3600, refresh_token: b, scope: UMFANG });
};
export const weg = (env, g) => [env.DB.prepare("DELETE FROM einmal WHERE (k LIKE 'zugriff:%' OR k LIKE 'erneuern:%') AND v = ?").bind(g), env.DB.prepare("DELETE FROM geraete WHERE id = ? AND art = 'claude'").bind(g)];
export const token = async (q, env) => {
  let d; try { d = (q.headers.get('content-type') || '').includes('json') ? new Map(Object.entries(await q.json())) : await q.formData(); } catch (e) { return nein('invalid_request', 'Das ist kein Formular.'); }
  const art = d.get('grant_type');
  if (art === 'authorization_code') {
    const v = await einmal(env, 'oauth:' + (await summe(String(d.get('code') || '')))), o = v && JSON.parse(v);
    if (!o || o.r !== d.get('redirect_uri') || (d.get('client_id') && o.c !== d.get('client_id')) || (await summe(String(d.get('code_verifier') || ''))) !== o.h) return nein('invalid_grant', 'Der Code gilt nicht mehr.');
    // Claude steht als eigene Zeile bei den Geräten und lässt sich dort trennen. Eine neue Verbindung ersetzt die alte.
    const g = code(10), t = Date.now(), alt = (await env.DB.prepare("SELECT id FROM geraete WHERE art = 'claude'").all()).results;
    await env.DB.batch(alt.flatMap((x) => weg(env, x.id)).concat(env.DB.prepare("INSERT INTO geraete (id, name, art, schluessel, seit, zuletzt) VALUES (?1, 'Claude', 'claude', ?2, ?3, ?3)").bind(g, 'claude:' + zufall(), t)));
    return zugang(env, g);
  }
  if (art === 'refresh_token') {
    // Der alte Schlüssel gilt noch zwei Minuten, falls die Antwort unterwegs verloren geht
    const r = await env.DB.prepare('UPDATE einmal SET bis = min(bis, ?1) WHERE k = ?2 AND bis > ?3 RETURNING v').bind(Date.now() + 2 * MIN, 'erneuern:' + (await summe(String(d.get('refresh_token') || ''))), Date.now()).all();
    const g = r.results.length && (await env.DB.prepare("SELECT id FROM geraete WHERE id = ? AND art = 'claude' AND gesperrt IS NULL").bind(r.results[0].v).first());
    return g ? zugang(env, g.id) : nein('invalid_grant', 'Die Verbindung ist beendet.');
  }
  return nein('unsupported_grant_type', 'Unbekannt.');
};

/* ---------- Das Gespräch mit Claude (MCP) ---------- */

const NEU = '2026-07-28', ALT = ['2025-11-25', '2025-06-18', '2025-03-26'], META = 'io.modelcontextprotocol/', SERVER = { name: 'alex-os', title: 'Alex OS', version: '2.0.0' };
const antwort = (id, r) => json({ jsonrpc: '2.0', id: id, result: r }), fehler = (id, c, m, status, data) => json({ jsonrpc: '2.0', id: id == null ? null : id, error: Object.assign({ code: c, message: m }, data ? { data: data } : {}) }, status || 200);
const kopfWert = (t) => { const m = /^=\?base64\?(.*)\?=$/.exec(t || ''); if (!m) return t; try { return new TextDecoder().decode(Uint8Array.from(atob(m[1]), (z) => z.charCodeAt(0))); } catch (e) { return null; } };
const werIst = async (q, env) => {
  const m = /^Bearer ([\w-]{40,60})$/i.exec(q.headers.get('authorization') || ''); if (!m) return null;
  const g = await env.DB.prepare("SELECT g.id, g.zuletzt FROM einmal e JOIN geraete g ON g.id = e.v WHERE e.k = ? AND e.bis > ? AND g.art = 'claude' AND g.gesperrt IS NULL").bind('zugriff:' + (await summe(m[1])), Date.now()).first();
  if (g && g.zuletzt < Date.now() - 5 * MIN) await env.DB.prepare('UPDATE geraete SET zuletzt = ? WHERE id = ?').bind(Date.now(), g.id).run();
  return g && g.id;
};
export const mcp = async (q, env) => {
  const o = q.headers.get('origin'); if (o && !['https://claude.ai', 'https://claude.com', herkunft(q)].includes(o)) return fehler(null, -32600, 'Origin not allowed', 403);
  if (q.method !== 'POST') return new Response(null, { status: 405, headers: { allow: 'POST' } });
  const g = await werIst(q, env);
  if (!g) return json({ error: 'invalid_token', error_description: 'Bitte anmelden.' }, 401, { 'www-authenticate': 'Bearer ' + (q.headers.get('authorization') ? 'error="invalid_token", ' : '') + 'resource_metadata="' + herkunft(q) + '/.well-known/oauth-protected-resource/mcp", scope="' + UMFANG + '"' });
  let a; try { a = await q.json(); } catch (e) { return fehler(null, -32700, 'Parse error', 400); }
  if (!a || Array.isArray(a) || a.jsonrpc !== '2.0' || typeof a.method !== 'string') return fehler(a && a.id, -32600, 'Invalid Request', 400);
  if (a.id === undefined) return new Response(null, { status: 202 }); // eine Mitteilung braucht keine Antwort
  const p = a.params && typeof a.params === 'object' ? a.params : {}, imKopf = q.headers.get('mcp-protocol-version'), imText = (p._meta || {})[META + 'protocolVersion'], neu = !!imText || (!!imKopf && !ALT.includes(imKopf));
  if (neu) { // seit Juli 2026 steht alles in jeder Anfrage, und Kopf und Inhalt müssen zusammenpassen
    const v = imText || imKopf; if (imKopf !== imText) return fehler(a.id, -32020, 'Header mismatch: MCP-Protocol-Version', 400);
    if (v !== NEU) return fehler(a.id, -32022, 'Unsupported protocol version', 400, { supported: [NEU].concat(ALT), requested: v });
    if (q.headers.get('mcp-method') !== a.method) return fehler(a.id, -32020, 'Header mismatch: Mcp-Method', 400);
    if (a.method === 'tools/call' && kopfWert(q.headers.get('mcp-name')) !== p.name) return fehler(a.id, -32020, 'Header mismatch: Mcp-Name', 400);
  }
  const fertig = (r) => antwort(a.id, neu ? Object.assign({ resultType: 'complete' }, r) : r), haltbar = neu ? { ttlMs: 3600000, cacheScope: 'private' } : {};
  if (a.method === 'server/discover' && neu) return fertig(Object.assign({ supportedVersions: [NEU].concat(ALT), capabilities: { tools: {} }, _meta: { [META + 'serverInfo']: SERVER }, instructions: HINWEIS }, haltbar));
  if (a.method === 'initialize' && !neu) return fertig({ protocolVersion: ALT.includes(p.protocolVersion) ? p.protocolVersion : ALT[0], capabilities: { tools: {} }, serverInfo: SERVER, instructions: HINWEIS });
  if (a.method === 'ping' && !neu) return fertig({});
  if (a.method === 'tools/list') return fertig(Object.assign({ tools: WERKZEUGE }, haltbar));
  if (a.method === 'tools/call') { const r = await benutze(env, g, p.name, p.arguments); return r ? fertig({ content: [{ type: 'text', text: r.text }], isError: !!r.fehler }) : fehler(a.id, -32602, 'Unknown tool: ' + kurz(p.name, 60)); }
  return fehler(a.id, -32601, 'Method not found', neu ? 404 : 200);
};
