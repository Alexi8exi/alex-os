// Alex OS: macht aus Dokumenten lesbaren Text und aus Text Notizen in Blöcken, so wie die App sie speichert.
import { plus, wochentag, tagGut } from './kern.js';
import { neueNr } from './ablage.js';

/* ---------- Notizen lesen ---------- */

const stuecke = (t) => (Array.isArray(t) ? t : t ? [[String(t), '']] : []);
const klar = (t) => stuecke(t).map((x) => x[0]).join('');
const mitLinks = (t) => stuecke(t).map((x) => (/^https?:/.test(x[2] || '') ? '[' + x[0] + '](' + x[2] + ')' : (x[1] || '').includes('b') ? '**' + x[0] + '**' : x[0])).join('');
export const notizText = (n) => {
  if (!n) return ''; if (!Array.isArray(n)) return String(n);
  let nr = 0;
  return n.filter((b) => b && b.a).map((b) => {
    nr = b.a === 'nr' ? nr + 1 : 0; const vor = '    '.repeat(b.e || 0);
    if (b.a === 'tr') return '---'; if (b.a === 'bi') return '[Bild]';
    if (b.a === 'ta') return (b.z || []).map((r) => '| ' + r.map((z) => mitLinks(z).replace(/\n/g, ' ')).join(' | ') + ' |').join('\n');
    return vor + ({ h1: '# ', h2: '## ', h3: '### ', li: '- ', au: '- ', zi: '> ', hi: '> ', ck: '- [' + (b.ok ? 'x' : ' ') + '] ', nr: nr + '. ' }[b.a] || '') + mitLinks(b.t);
  }).join('\n');
};

/* ---------- Notizen schreiben: Überschriften, Listen, Haken, Zitate, fett und Links ---------- */

const inline = (s) => {
  const aus = []; let n = 0;
  for (const m of s.matchAll(/\*\*(.+?)\*\*|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<>"]*[^\s<>".,;:!?)\]])/g)) {
    if (m.index > n) aus.push([s.slice(n, m.index), '']);
    aus.push(m[1] ? [m[1], 'b'] : m[2] ? [m[2], '', m[3]] : [m[4].replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''), '', m[4]]); n = m.index + m[0].length;
  }
  if (!aus.length) return s; if (n < s.length) aus.push([s.slice(n), '']); return aus;
};
export const bloecke = (text) => {
  const aus = []; let zitat = null;
  String(text || '').replace(/\r\n?/g, '\n').slice(0, 40000).split('\n').forEach((z) => {
    const r = z.trim(), e = Math.min(3, Math.floor(/^[\t ]*/.exec(z)[0].replace(/\t/g, '    ').length / 2)); let k;
    if (!/^>/.test(r)) zitat = null; if (!r) return;
    const b = (a, t, mehr) => { const x = Object.assign({ i: neueNr(), a: a, t: inline(t) }, e && ['li', 'ck', 'nr'].includes(a) ? { e: e } : {}, mehr || {}); aus.push(x); return x; };
    if (/^(-{3,}|\*{3,})$/.test(r)) b('tr', '');
    else if ((k = /^(#{1,6})\s+(.*)$/.exec(r))) b('h' + Math.min(3, k[1].length), k[2]);
    else if ((k = /^(?:[-*+•]\s+)?\[( |x|X)\]\s+(.*)$/.exec(r))) b('ck', k[2], /x/i.test(k[1]) ? { ok: 1 } : {});
    else if ((k = /^[-*+•]\s+(.*)$/.exec(r))) b('li', k[1]);
    else if ((k = /^\d{1,3}[.)]\s+(.*)$/.exec(r))) b('nr', k[1]);
    else if ((k = /^>\s?(.*)$/.exec(r))) { if (zitat) zitat.t = klar(zitat.t) + '\n' + k[1]; else zitat = b('zi', k[1]); }
    else b('p', r);
  });
  return aus.slice(0, 400);
};

/* ---------- Seiten, Whiteboards, Artikel ---------- */

export const tagText = (d) => (tagGut(d) ? wochentag(d) + ' ' + d : String(d || ''));
const punkte = (...l) => l.filter(Boolean).join(' · ');
// Nur diese Widgets haben Inhalt für Claude. Ausgaben, Energie, Gewohnheiten und Menschen bleiben auf der Seite.
const LESBAR = { notiz: 'Notiz', links: 'Wichtige Links', schritte: 'Der Weg', checkliste: 'Checkliste', meilen: 'Meilensteine', fristen: 'Fristen', entscheidung: 'Entscheidungen', countdown: 'Countdown', ideen: 'Ideenzettel', tabelle: 'Tabelle', leseliste: 'Leseliste', ablauf: 'Dokumente und Fristen', zeigen: 'Zum Zeigen', kennzahl: 'Kennzahl', zaehler: 'Zähler' };
const eintrag = (w, z) => {
  if (w.typ === 'entscheidung') return (z.a ? '- [x] ' : '- [ ] ') + punkte(z.f, z.a ? 'entschieden: ' + z.a + (z.am ? ' am ' + z.am : '') : 'Möglichkeiten: ' + (z.o || []).join(', '), z.i);
  if (w.typ === 'fristen') return '- ' + punkte(z.t, z.n + ' Tage vorher' + (tagGut(w.o.datum) ? ', also ' + tagText(plus(w.o.datum, -z.n)) : ''), z.ok ? 'erledigt' : '');
  const haken = ['schritte', 'checkliste', 'meilen'].includes(w.typ) ? '[' + (z.ok ? 'x' : ' ') + '] ' : '';
  return '- ' + haken + punkte(z.t || z.n, z.von, z.s, z.d ? (w.typ === 'ablauf' ? 'gültig bis ' : 'bis ') + tagText(z.d) : '', z.i, z.u) + (z.t && typeof z.n === 'string' && z.n ? '\n  ' + z.n.replace(/\n/g, '\n  ') : '');
};
const widgetText = (w) => {
  const o = w.o || {}, d = w.d || {}, W = { typ: w.typ, o: o };
  if (w.typ === 'notiz') return notizText(d.n || d.t);
  if (w.typ === 'countdown') return o.datum ? tagText(o.datum) : '';
  if (w.typ === 'zeigen') return punkte(o.gross, o.klein);
  if (w.typ === 'kennzahl' || w.typ === 'zaehler') return punkte(d.w != null ? String(d.w) : d.v != null ? String(d.v) : '', o.ziel ? 'Ziel ' + o.ziel : '', o.einheit);
  if (w.typ === 'tabelle') { const S = o.spalten || [], Z = d.z || []; return Z.length ? ['| ' + S.map((s) => s.n).join(' | ') + ' |', '|' + ' --- |'.repeat(S.length)].concat(Z.slice(0, 200).map((z) => '| ' + S.map((s, i) => String(z.v[i] === true ? 'ja' : z.v[i] == null || z.v[i] === false ? '' : z.v[i]).replace(/[\n|]/g, ' ')).join(' | ') + ' |')).join('\n') : ''; }
  return (Array.isArray(d.l) ? d.l : []).filter(Boolean).slice(0, 200).map((z) => eintrag(W, z)).join('\n');
};
export const seiteText = (s) => {
  const l = ['# ' + s.name, s.frage || '', s.hier ? 'Hier weitermachen (' + s.hier.am + '): ' + s.hier.t : ''];
  (s.w || []).forEach((w) => { if (!LESBAR[w.typ]) return; const t = widgetText(w); if (t) l.push('', '## ' + ((w.o || {}).titel || LESBAR[w.typ]), t); });
  return l.filter((x, i) => x || i > 2).join('\n');
};
// Von oben nach unten und von links nach rechts, so wie man ein Whiteboard liest
export const tafelText = (b, name) => {
  const l = (b.e || []).filter((e) => e && e.t && e.a !== 'l').sort((x, y) => Math.round((x.y || 0) / 120) - Math.round((y.y || 0) / 120) || (x.x || 0) - (y.x || 0));
  return '# Whiteboard ' + (b.n || '') + '\n\n' + (l.length ? l.map((e) => '- ' + (e.a === 'r' ? 'Rahmen: ' : '') + String(e.t).replace(/\s*\n\s*/g, ' ') + (e.p && name(e.p) ? ' (' + name(e.p) + ')' : '')).join('\n') : 'Leer.');
};
export const artikelText = (a) => ['# ' + a.t, a.kurz || '', a.stand ? 'Stand ' + a.stand : '', '', notizText(a.b), (a.info || []).length ? '\n' + a.info.map((x) => '- ' + x.join(': ')).join('\n') : '', (a.q || []).length ? '\nQuellen:\n' + a.q.map((x) => '- ' + x.join(' ')).join('\n') : ''].join('\n').replace(/\n{3,}/g, '\n\n');
export const meetingText = (m, name) => '# Meeting-Notiz: ' + (m.t || 'Meeting') + '\n' + punkte(tagText(m.d) + (m.z ? ' ' + m.z : ''), name(m.p)) + '\n\n' + notizText(m.b);
// Text zum Durchsuchen, ohne Klammern und Feldnamen
export const suchText = (id, o) => { const v = id.startsWith('x_') ? o.v : o; return id.startsWith('s_') ? seiteText(v) : id.startsWith('x_tafel_') ? tafelText(v, () => '') : id.startsWith('x_wiki_') ? artikelText(v) : id.startsWith('x_meeting_') ? [v.t, notizText(v.b)].join(' · ') : [v.t || v.n, v.ort, v.r, v.wo, v.ns, notizText(v.notiz)].filter(Boolean).join(' · '); };
