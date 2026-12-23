// Alex OS: Dokumente holen und ablegen. Der Abgleich der Geräte und Claude benutzen dieselbe Ablage.
import { zufall } from './kern.js';

// Zuerst alles lesen, was seit dem letzten Mal neu ist, dann die Änderungen des Geräts ablegen. Beides in einem Zug.
// Abgelegt wird nur, was auf der neuesten Fassung aufbaut. Alles andere führt das Gerät zusammen und schickt es noch einmal.
export const HOLEN = `SELECT json_group_array(json_object('id', id, 'v', v, 'rev', rev, 'at', at)) AS l, coalesce(max(rev), 0) AS bis, (SELECT coalesce(max(rev), 0) FROM docs) AS ende
  FROM (SELECT id, v, rev, at, sum(length(coalesce(v, '')) + 80) OVER (ORDER BY rev) AS g, row_number() OVER (ORDER BY rev) AS n FROM docs WHERE rev > CAST(json_extract(?1, '$.seit') AS INTEGER) ORDER BY rev LIMIT 500)
  WHERE g < 900000 OR n = 1`;
export const LEGEN = `INSERT INTO docs (id, v, rev, at, geraet, basis)
  SELECT json_extract(j.value, '$.id'), json_extract(j.value, '$.v'), (SELECT coalesce(max(rev), 0) FROM docs) + j.key + 1, json_extract(j.value, '$.at'), ?2, json_extract(j.value, '$.basis')
  FROM json_each(?1, '$.docs') AS j WHERE json_extract(j.value, '$.id') IS NOT NULL
  ON CONFLICT(id) DO UPDATE SET v = excluded.v, rev = excluded.rev, at = excluded.at, geraet = excluded.geraet, basis = excluded.basis WHERE docs.rev = excluded.basis
  RETURNING id, rev`;

// JSON mit sortierten Feldern, genau wie in der App: derselbe Inhalt ergibt immer denselben Text
export const alsJson = (o) => JSON.stringify(o, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v).sort().reduce((a, x) => { a[x] = v[x]; return a; }, {}) : v));
export const neueNr = () => zufall().replace(/[^a-z0-9]/g, '').slice(0, 10).padEnd(6, '0');

// ids → Map mit {o: Inhalt, rev}. Gelöschtes fehlt.
export const lies = async (env, ids) => {
  const r = await env.DB.prepare('SELECT id, v, rev FROM docs WHERE id IN (SELECT value FROM json_each(?))').bind(JSON.stringify(ids)).all();
  return new Map(r.results.map((x) => [x.id, { o: x.v == null ? null : JSON.parse(x.v), rev: x.rev }]));
};
// liste: [{id, o, rev}]. Gibt zurück, was abgelegt wurde. Was inzwischen ein Gerät geändert hat, fehlt darin.
export const lege = async (env, g, liste) => {
  const at = Date.now(), text = JSON.stringify({ docs: liste.map((x) => ({ id: x.id, v: alsJson(x.o), at: at, basis: x.rev || 0 })) });
  return new Set((await env.DB.prepare(LEGEN).bind(text, g).all()).results.map((x) => x.id));
};
// Liest, ändert und legt ab. Kommt ein Gerät dazwischen, beginnt es noch einmal mit dem neuen Stand.
export const aendere = async (env, g, ids, f) => {
  let offen = [...new Set(ids)]; const fertig = new Map();
  for (let i = 0; i < 4 && offen.length; i += 1) {
    const da = await lies(env, offen), neu = [];
    for (const id of offen) { const x = da.get(id), o = f(id, x ? x.o : null); if (o) neu.push({ id: id, o: o, rev: x ? x.rev : 0 }); }
    const gut = neu.length ? await lege(env, g, neu) : new Set();
    neu.forEach((x) => { if (gut.has(x.id)) fertig.set(x.id, x.o); });
    offen = neu.filter((x) => !gut.has(x.id)).map((x) => x.id);
  }
  return fertig;
};
