/* Alex OS: To-dos mitten in einer Notiz. Eine Zeile {a: 'ck', td: Nummer} zeigt ein echtes To-do, mit Haken, Tag und dem Weg zu seiner Seite.
   Titel und Haken gehören dem To-do. Was die Zeile selbst mitführt (t, ok), ist der Stand beim Schreiben, für ältere Fassungen und falls es das To-do nicht mehr gibt.
   Am To-do steht unter „aus“ das Dokument, aus dem es kommt. */
'use strict';
(() => {
  const um = (z) => String(z || '').replace(/^0/, '');
  const todo = A.nTodo = (b) => (b && b.td && A.z.todos[b.td]) || null;
  // Eine Zeile so, wie das To-do gerade ist
  A.nEcht = (b) => { const t = todo(b); if (!t) return b; const x = Object.assign({}, b, { t: t.t }); if (t.ok) x.ok = 1; else delete x.ok; return x; };
  A.nBis = (b) => { const t = todo(b); return t && t.d && !t.ok ? ' (' + A.dat(t.d) + ')' : ''; };

  // Wann ein verlinkter Termin ist, „termin:Nummer“. Leer: Es gibt ihn nicht mehr.
  A.nWann = (u) => { const t = A.z.termine[String(u).slice(7)], o = t && A.oertlich(t); return o ? (A.diff(o.d) > -2 && A.diff(o.d) < 2 ? A.wann(o.d) : A.dat(o.d)) + (o.z ? ', ' + um(o.z) : '') : ''; };

  // Was in einer Notiz offen geblieben ist: Fragen ohne Antwort und leere Checkboxen. Echte To-dos stehen auf der Liste.
  A.nOffen = (x) => {
    const l = A.nb(x), voll = (b) => b.a === 'bi' || b.a === 'ta' || !!A.nKlar(b.t).trim();
    return l.filter((b, i) => { if (b.ok || b.td || !/^(?:fr|ck)$/.test(b.a) || !voll(b)) return false; if (b.a === 'fr') for (let k = i + 1; k < l.length && (l[k].e || 0) > (b.e || 0); k += 1) if (voll(l[k])) return false; return true; });
  };

  // Dieselben Zeilen als einfache Checkboxen, für Kopien und Wiederholungen
  A.nLos = (x) => A.nb(x).map((b) => { if (!b.td && !b.neu) return b; const y = Object.assign({}, b); ['td', 'neu', 'vor'].forEach((k) => delete y[k]); return y; });
  // Verwirfst du eine Seite, bleiben die To-dos daraus stehen, und das steht dann auch da
  A.bleibtDa = (x) => { const l = A.nb(x).map(todo).filter(Boolean), n = A.nb(x).flatMap((b) => A.nStuecke(b.t)).filter((s) => /^termin:/.test(s[2] || '') && A.nWann(s[2])); if (l.length) A.sag(l.length === 1 ? 'Verworfen. „' + l[0].t + '“ bleibt auf deiner Liste.' : 'Verworfen. ' + l.length + ' To-dos daraus bleiben auf deiner Liste.'); else if (n.length) A.sag('Verworfen. „' + n[0][0] + '“ bleibt im Kalender.'); };

  // Legt das To-do zu einer Zeile an, in einem laufenden Schritt. t: Text oder Stücke, o: {aus: Dokument, tag: Tag des Termins, getippt, nr, zeile}
  // Seine Nummer kommt von der Zeile. Machen Laptop und Handy ohne Netz dieselbe Zeile zum To-do, ist es hinterher eins.
  // Wer „/todo“ tippt, meint den Titel so. Aus einer Zeile der Notiz wird dagegen ein Titel: „Ich frage Tom bis Freitag“ heißt dann „Tom fragen“, Freitag.
  const nummer = (l, zeile) => { const id = 'n' + (zeile || A.neu()); return l[id] || (A.z.x.papier || []).some((x) => x.i && x.i.id === id) ? '' : id; };
  // Du wartest auf jemanden: „Tom schickt das Angebot bis Freitag“ meldet sich am Freitag, ohne Tag in fünf Werktagen
  const nachfassen = (t, s, p, tag) => {
    const x = s.replace(/^(?:ich\s+)?warten?\s+(?:noch\s+)?(?:auf\s+)?|^auf\s+/i, ''), M = A.liesMeeting(x, p, { immer: true, d: tag }), l = M ? M.l.filter((y) => y.o) : [], y = l.length === 1 ? l[0] : null, n = Object.assign({}, y ? y.o : A.lies(x, p)), wer = (y && y.wer) || (A.nStuecke(t).find((q) => /^person:/.test(q[2] || '')) || [''])[0];
    n.t = 'Nachfassen' + (wer && !n.t.includes(wer.split(',')[0]) ? ' bei ' + wer : '') + ': ' + n.t; if (wer) n.wer = wer; if (!n.d) n.d = A.werktage(5); return n;
  };
  A.todoAusZeile = (t, p, o) => {
    const s = A.nKlar(t).replace(/\s+/g, ' ').trim(), M = o.getippt || o.warten ? null : A.liesMeeting(s, p, { immer: true, d: o.tag }), l = M ? M.l.filter((x) => x.o) : [], n = o.warten ? nachfassen(t, s, p, o.tag) : Object.assign({}, l.length === 1 ? l[0].o : A.lies(s, p));
    const links = A.nStuecke(t).filter((x) => /^https?:/.test(x[2] || '') && !s.includes(x[2])); if (links.length) n.notiz = A.nb(n.notiz).concat(links.map((x) => ({ i: A.neu(), a: 'p', t: [[x[0], '', x[2]]] }))); // die Adresse steckt nicht im Titel
    if (o.aus) n.aus = o.aus; return A.neuesTodo(Object.assign(n, { nr: Date.now() + (o.nr || 0) }), nummer(A.z.todos, o.zeile));
  };
  // Was in der Zeile über einen Termin steht: Titel, Tag und Uhrzeit. In der Notiz eines alten Meetings zählt „nächsten Montag“ von damals.
  A.terminAusZeile = (t, p, o) => { const s = A.nKlar(t).replace(/\s+/g, ' ').trim(), x = o.getippt || !o.tag || A.diff(o.tag) > 0 ? A.lies(s, p) : A.liesVon(s, p, A.tag(o.tag).getTime()); return Object.assign({ id: nummer(A.z.termine, o.zeile) || A.neu(), t: x.t, p: x.p, d: x.d, z: x.z, min: x.min }, x.zone ? { zone: x.zone } : {}, o.aus ? { aus: o.aus } : {}); };

  // Der Inhalt der Zeile: Der Titel öffnet das To-do, rechts steht der Tag. Das Datumsfeld liegt unsichtbar darüber, wie bei den Eigenschaften.
  A.todoKarte = (id, fest, p) => {
    const t = A.z.todos[id], nah = t.d && A.diff(t.d) > -2 && A.diff(t.d) < 2, tag = t.d ? (nah ? A.wann(t.d) : A.dat(t.d)) + (t.z ? ', ' + um(A.oertlich(t).z || t.z) : '') : '', rot = t.d && !t.ok && A.diff(t.d) < 0;
    return [h('button.ntdt', { type: 'button', tabindex: -1, title: 'To-do öffnen', onclick: () => A.todoFrage(id) }, h('span', t.t || 'Ohne Titel'), t.p === p || t.p === 'home' || !A.seite(t.p) ? '' : h('small.p-' + A.farbe(t.p), h('i.dot'), A.pname(t.p))),
      t.ablage && !t.ok ? h('small.ntdd', 'im Archiv') : fest || t.ok ? (tag ? h('small.ntdd', tag) : '') : h('label.ntdd' + (rot ? '.rot' : t.d ? '' : '.leer'), { title: t.d ? 'Tag ändern' : 'Tag wählen' }, t.d ? h('span', tag) : ic('calendar-days'), h('input', { type: 'date', tabindex: -1, value: t.d || '', 'aria-label': 'Tag von ' + t.t, onchange: (e) => { const d = e.target.value; A.tu('To-do geändert', () => { if (A.z.todos[id]) A.z.todos[id].d = d; }); } }))];
  };
  A.todoKarteStand = (id, p) => { const t = A.z.todos[id]; return JSON.stringify([t.t, t.d, t.z, t.ok, t.ablage, t.p, p, A.heute()]); };

  /* ---------- Der Weg zurück: Woher kommt dieses To-do? ---------- */

  // Name, Tag und Weg zu einem Dokument, bei einem Block der Seite „s_<Seite>/<Block>“. Gibt es ihn nicht mehr, kommt null.
  A.herkunft = (dok) => {
    const a = String(dok || '')[0], n = String(dok || '').slice(2), z = A.z, x = z.x[n]; if (!n) return null;
    if (a === 't') return z.todos[n] ? { t: z.todos[n].t, auf: () => A.todoFrage(n) } : null;
    if (a === 'd') return z.termine[n] ? { t: z.termine[n].t, d: z.termine[n].d, auf: () => A.terminFrage(n) } : null;
    if (a === 'l') return z.leute[n] ? { t: z.leute[n].n, auf: () => A.personAuf(n) } : null;
    if (a === 's') { const f = A.findeW(n.split('/')[1]); return f ? { t: A.wname(f.w) + ', ' + f.s.name, auf: () => A.notizGross(f.w, { s: f.s }) } : null; }
    if (!x) return null; if (n.startsWith('wiki_')) return { t: x.t || 'Artikel', auf: () => { A.schliesse(); A.wikiAuf(x.id); } };
    if (x.art === 'n') return { t: A.notizTitel(x), auf: () => A.notizAuf(x.id) }; return n.startsWith('meeting_') ? { t: x.t || 'Notiz', d: x.d, auf: () => { const e = x.k && A.alleTermine().find((t) => t.nk === x.id); if (e) A.kalTermin(e.id); else A.meetingAuf(x.id); } } : null;
  };
  A.herkunftZeile = (dok) => { const x = A.herkunft(dok); return x ? h('button.lzl.mtv.herk', { type: 'button', onclick: () => { const y = A.herkunft(dok); if (y && !A.schonOffen(dok)) y.auf(); } }, ic('notebook-pen'), h('span', 'Aus ', h('b', x.t), x.d ? ', ' + A.wann(x.d) : '')) : ''; };
  // Liegt die Seite schon offen darunter, gehen nur die Fenster darüber zu. So stapelt sich nichts zwischen Notiz und To-do.
  A.schonOffen = (dok) => { const l = [...document.querySelectorAll('dialog[open]')], i = l.findIndex((d) => d.dataset.dok === dok); if (i < 0) return false; l.slice(i + 1).reverse().forEach((d) => d.close()); return true; };
  // Legst du das Handy weg, ist ein angefangener Titel fertig. Sonst wüsste niemand von dem To-do, wenn Android die App beendet.
  A.entwuerfeFertig = (wo) => (wo || document).querySelectorAll('.nedit').forEach((x) => { if (x.nz && x.nz.fertig) x.nz.fertig(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) A.entwuerfeFertig(); }, true);
})();
