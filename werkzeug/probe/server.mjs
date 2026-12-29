// Zwei kleine Server für die Proben: einer liefert die App, einer ist der eigene Speicher. Der Speicher läuft mit dem echten Code aus server/, nur die Datenbank von Cloudflare ist nachgestellt.
import http from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const WURZEL = fileURLToPath(new URL('../../', import.meta.url)), ARTEN = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', png: 'image/png', svg: 'image/svg+xml', woff2: 'font/woff2', webmanifest: 'application/manifest+json; charset=utf-8' };
const horche = (tu) => new Promise((ja) => { const s = http.createServer(tu); s.listen(0, '127.0.0.1', () => ja(s)); }), adresse = (s) => 'http://127.0.0.1:' + s.address().port + '/', zu = (s) => { s.close(); s.closeAllConnections(); };

// Jedes Gerät bekommt einen eigenen. Mit an = false ist das Netz weg, auch für den Dienst, der die App ohne Internet startet.
export const appServer = async () => {
  const o = { an: true }, s = await horche((q, a) => {
    if (!o.an) { q.socket.destroy(); return; }
    let d = decodeURIComponent(q.url.split('?')[0]); if (d.endsWith('/')) d += 'index.html'; const f = path.join(WURZEL, d);
    if (!f.startsWith(WURZEL) || !existsSync(f)) { a.writeHead(404); a.end(); return; }
    a.writeHead(200, { 'content-type': ARTEN[f.split('.').pop()] || 'text/plain', 'cache-control': 'no-store' }); a.end(readFileSync(f));
  });
  return Object.assign(o, { url: adresse(s), zu: () => zu(s) });
};

let nr = 0;
export const speicher = async () => {
  process.removeAllListeners('warning'); // Node nennt seine eingebaute Datenbank noch einen Versuch, das muss nicht jedes Mal dastehen
  const { DatabaseSync } = await import('node:sqlite'), { default: arbeiter } = await import('../../server/src/index.js?' + (nr += 1)), db = new DatabaseSync(':memory:');
  const satz = (sql, werte = []) => { // eine Anfrage, wie Cloudflare sie kennt: bind, all, first, run
    let i = 0; const text = sql.replace(/\?(\d+)?/g, (m, n) => ':p' + (n || (i += 1))), tu = () => { const p = db.prepare(text), o = Object.fromEntries(werte.map((w, n) => ['p' + (n + 1), w === undefined ? null : w]).filter(([k]) => new RegExp(':' + k + '\\b').test(text))); const lesend = /^\s*(SELECT|WITH)|RETURNING/i.test(text), r = lesend ? p.all(o) : p.run(o); return { success: true, results: lesend ? r : [], meta: { changes: lesend ? r.length : Number(r.changes) } }; };
    return { tu, bind: (...w) => satz(sql, w), all: async () => tu(), run: async () => tu(), first: async (k) => { const z = tu().results[0]; return z ? (k ? z[k] : z) : null; } };
  };
  const DB = { prepare: (sql) => satz(sql), batch: async (l) => { db.exec('BEGIN'); try { const r = l.map((x) => x.tu()); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } } };
  const s = await horche(async (q, a) => {
    try {
      const teile = []; for await (const t of q) teile.push(t);
      const r = await arbeiter.fetch(new Request('http://' + q.headers.host + q.url, { method: q.method, headers: q.headers, body: /^(GET|HEAD)$/.test(q.method) ? undefined : Buffer.concat(teile) }), { DB, URSPRUNG: 'https://example.org', PFAD: '/', LOKAL: '1' }, {});
      a.writeHead(r.status, Object.fromEntries(r.headers)); a.end(Buffer.from(await r.arrayBuffer()));
    } catch (e) { a.writeHead(500); a.end(String(e.message)); }
  });
  return { url: 'http://localhost:' + s.address().port, zu: () => { zu(s); db.close(); } }; // unter diesem Namen lässt die App einen Speicher ohne https zu
};
