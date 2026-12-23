// Alex OS: Sprache aufschreiben und einordnen, für den Check-in. Die Modelle laufen bei Cloudflare und kosten nichts:
// Der kostenlose Tarif enthält ein Kontingent für jeden Tag, danach ist Pause bis zum nächsten.
// Modell und Auftrag schickt die App mit. So lernt sie dazu, ohne dass sich hier etwas ändert.
import { Halt, json } from './kern.js';

const WARUM = [[/\b(3036|4006)\b|free allocation/i, 429, 'kivoll'], [/\b3006\b|too large/i, 413, 'zugross'], [/\b(5007|5016|5018|5028|5035|3041|3042)\b|no such model|paid plan/i, 400, 'kimodell']];
export const ki = async (q, env) => {
  if (!env.AI) throw new Halt(501, 'kiweg');
  const text = await q.text(); if (text.length > 4e6) throw new Halt(413, 'zugross');
  let o; try { o = JSON.parse(text); } catch (e) { throw new Halt(400, 'ki'); }
  if (!/^@cf\/[\w.-]+\/[\w.-]+$/.test(o.modell || '')) throw new Halt(400, 'kimodell');
  try { return json({ aus: await env.AI.run(o.modell, o.eingabe || {}) }); } catch (e) {
    const t = String((e && e.message) || e), w = WARUM.find((x) => x[0].test(t)); console.error('KI', o.modell, t.slice(0, 200));
    throw w ? new Halt(w[1], w[2]) : new Halt(502, 'ki');
  }
};
