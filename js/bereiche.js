/* Alex OS: eigene Bereiche. Neben der Übersicht mit Widgets kann eine Seite Orte haben, die nur für ihr Thema gebaut sind. */
'use strict';

// Ein Bereich: {name, icon, info, zeichne(s, c) → Element, bleibt, frisch(s, wo), hin(s, teil), teil(s)}
// bleibt: Das Element übersteht das Neuzeichnen, frisch() bringt es auf Stand. hin und teil: der Ort darin, für Adresse und Zurück-Knopf.
A.bereiche = {};
A.bereich = (id, b) => { A.bereiche[id] = Object.assign({ id: id }, b); };
// Die Bibliothek hat jede Projektseite von selbst (js/bibliothek.js). Wo du sie abwählst, steht sie unter „ohne“.
A.bereicheVon = (s) => { const l = ((s && s.id !== 'home' && s.bereiche) || []).filter((b) => A.bereiche[b] && b !== 'bibliothek'); return s && A.bibDa(s) ? l.concat(['bibliothek']) : l; };

// Was auf diesem Gerät zuletzt offen war, je Seite. Leer heißt Übersicht.
const zuletztOffen = A.hier.lies('bereich', {});
A.u.bereich = '';
A.letzterBereich = (id) => (A.bereicheVon(A.seite(id)).includes(zuletztOffen[id]) ? zuletztOffen[id] : '');
A.imBereich = (id) => (id === A.u.seite ? (A.bereicheVon(A.seite(id)).includes(A.u.bereich) ? A.u.bereich : '') : A.letzterBereich(id));
A.setzeBereich = (id, b) => {
  b = A.bereicheVon(A.seite(id)).includes(b) ? b : '';
  if (id === A.u.seite) A.u.bereich = b;
  if ((zuletztOffen[id] || '') !== b) { if (b) zuletztOffen[id] = b; else delete zuletztOffen[id]; A.hier.merk('bereich', zuletztOffen); }
};

// Die Adresse: #seite, #seite/bereich oder #seite/bereich/stelle
// Eine Seite hört auch auf ihren Namen und ihre anderen Namen, damit alte Links nicht ins Leere führen.
A.ortLesen = (n) => { const [s, b, ...t] = String(n || '').split('/'), k = A.name2(s), S = A.seite(s) || (k.length > 1 && !['archiv', 'notizen', 'projekte', 'whiteboard'].includes(k) ? Object.values(A.z.seiten).find((x) => [x.name].concat(x.auch || []).some((y) => A.name2(y) === k)) : null); return S ? { seite: S.id, bereich: A.bereicheVon(S).includes(b) ? b : '', teil: t.join('/') } : null; };
A.ortSchreiben = () => { const s = A.seite(A.u.seite), b = s ? A.imBereich(s.id) : '', B = A.bereiche[b], t = B && B.teil ? B.teil(s) : ''; return A.u.seite + (b ? '/' + b + (t ? '/' + t : '') : ''); };
A.ortMerken = () => { const n = A.ortSchreiben(); try { if (decodeURIComponent(location.hash.slice(1)) !== n) location.hash = n; } catch (e) { /* ohne Adresse geht es auch */ } };

A.bereichWahl = (s, nr) => {
  const l = A.bereicheVon(s), an = A.imBereich(s.id); if (!l.length) return '';
  const geh = (b) => { if (nr) { A.setzeBereich(s.id, b); A.male(); } else A.geh(s.id, b, b && b === an ? '' : null); }; // noch einmal gedrückt führt an den Anfang des Bereichs
  const el = h('div.seg.sicht.teile', { role: 'group', 'aria-label': 'Bereich' }, [['', 'Übersicht']].concat(l.map((b) => [b, A.bereiche[b].name])).map((x) => h('button', { type: 'button', 'aria-pressed': String(an === x[0]), 'data-fk': 'be-' + (x[0] || 'alle'), onclick: () => geh(x[0]) }, x[1])));
  // Bei vielen Bereichen bleibt der offene im Bild. Wo noch welche liegen, läuft der Rand weich aus.
  const rand = () => { const r = el.scrollWidth - el.clientWidth; el.classList.toggle('randl', el.scrollLeft > 3); el.classList.toggle('randr', el.scrollLeft < r - 3); };
  requestAnimationFrame(() => { const a = el.querySelector('[aria-pressed=true]'); if (!a || el.scrollWidth <= el.clientWidth) return; el.scrollLeft = a.offsetLeft - (el.clientWidth - a.offsetWidth) / 2; rand(); el.addEventListener('scroll', rand, { passive: true }); });
  return el;
};

// Baut die Seite mit offenem Bereich, oder nimmt die, die schon da ist
A.baueBereich = (s, nr, b, klasse, kopf) => {
  const B = A.bereiche[b], key = s.id + '/' + b + '/' + nr, da = B.bleibt && document.querySelector('#flaeche > main[data-bereich="' + key + '"]');
  if (da) { da.className = klasse; da.querySelector(':scope > header').replaceWith(kopf); B.frisch(s, da.querySelector(':scope > .wo')); return da; }
  let innen;
  try { innen = B.zeichne(s, { nr: nr, fest: s.status === 'archiv' }); } catch (e) { console.error(b, e); innen = A.leer('Hier ist etwas schiefgegangen.'); }
  return h('main.' + klasse.split(' ').join('.'), { 'data-nr': nr, 'data-bereich': key }, klasse.includes('glas') ? h('i.rand') : '', kopf, h('div.wo.b-' + b, innen));
};

// In den Einstellungen der Seite: welche Bereiche sie hat
A.bereichFeld = (s) => h('div.feld.breit', h('label', 'Eigene Bereiche'), h('div.chips', Object.values(A.bereiche).filter((b) => b.id !== 'bibliothek' || !(s.bereiche || []).includes('kontakte')).map((b) => { const bib = b.id === 'bibliothek', da = bib ? !(s.ohne || []).includes(b.id) : (s.bereiche || []).includes(b.id), f = bib ? 'ohne' : 'bereiche', dazu = bib ? da : !da; return h('button.chip', { type: 'button', 'aria-pressed': String(da), title: b.info, 'data-fk': 'bf' + b.id, onclick: () => A.tu(da ? 'Bereich entfernt' : 'Bereich hinzugefügt', () => { const l = (s[f] || []).filter((x) => x !== b.id); if (dazu) l.push(b.id); if (l.length) s[f] = l; else delete s[f]; }) }, ic(b.icon), b.name); })), h('p.x', 'Orte neben der Übersicht, die nur für dieses Projekt gebaut sind.'));
