/* Alex OS, Schreibteil: der Editor (Tiptap/ProseMirror). Aus Alex' Thesis-App übernommen, dazu Bilder im Text. */
(function (TC) {
  'use strict';
  const E = {};

  E.available = function () { return !!(globalThis.TCV && globalThis.TCV.Editor); };

  /** Fußnote: kleines Element im Text, Nummer zählt die Seite automatisch (CSS-Zähler) */
  function footnoteNode(V, opts) {
    return V.Node.create({
      name: 'footnote',
      group: 'inline',
      inline: true,
      atom: true,
      selectable: true,
      addAttributes: function () {
        return {
          text: {
            default: '',
            parseHTML: function (el) { return el.getAttribute('data-text') || ''; },
            renderHTML: function (a) { return { 'data-text': a.text || '' }; }
          }
        };
      },
      parseHTML: function () { return [{ tag: 'sup[data-footnote]' }]; },
      renderHTML: function (p) { return ['sup', V.mergeAttributes(p.HTMLAttributes, { 'data-footnote': '', class: 'fn' })]; },
      renderText: function () { return ''; },
      addNodeView: function () {
        return function (props) {
          let node = props.node;
          const dom = document.createElement('sup');
          dom.className = 'fn';
          dom.setAttribute('data-footnote', '');
          dom.setAttribute('contenteditable', 'false');
          dom.setAttribute('role', 'button');
          dom.title = node.attrs.text ? 'Fußnote: ' + node.attrs.text : 'Leere Fußnote, zum Bearbeiten klicken';
          dom.addEventListener('mousedown', function (e) { e.preventDefault(); });
          dom.addEventListener('click', function (e) {
            e.preventDefault();
            if (opts.onFootnoteClick && props.editor.isEditable) opts.onFootnoteClick(props.getPos(), node.attrs.text || '');
          });
          return {
            dom: dom,
            update: function (n) {
              if (n.type.name !== 'footnote') return false;
              node = n;
              dom.title = n.attrs.text ? 'Fußnote: ' + n.attrs.text : 'Leere Fußnote, zum Bearbeiten klicken';
              return true;
            },
            ignoreMutation: function () { return true; }
          };
        };
      },
      addKeyboardShortcuts: function () {
        return {
          'Mod-Alt-f': function () { if (opts.onInsertFootnote) opts.onInsertFootnote(); return true; }
        };
      }
    });
  }

  // ---------- Zitate ----------
  const liveCites = new Set();

  function citeTitle(attrs, res) {
    const items = (attrs && attrs.items) || [];
    const lines = items.map(function (it) {
      const card = TC.store ? TC.store.get(it.id) : null;
      if (!card) return 'Quelle fehlt';
      const label = TC.cite ? TC.cite.shortLabel(card) : card.title;
      return label + (TC.cite && TC.cite.isSource(card) ? ' · ' + card.title : '') + (card.deletedAt ? ' (im Papierkorb)' : '');
    });
    if (res && res.warn) lines.unshift(res.warn);
    return lines.join('\n');
  }

  function safeItems(raw) {
    try { return TC.cite ? TC.cite.cleanItems(JSON.parse(raw || '[]')) : []; } catch (e) { return []; }
  }

  /** Zitat: verweist auf Quellenkarten; der sichtbare Text kommt immer frisch aus dem gewählten Zitierstil */
  /** Titel über Tabellen und Abbildungen („Table 3: …“, Nummer zählt die App) und Quellenangabe darunter */
  E.CAPTION_KINDS = ['table', 'figure', 'note'];
  function captionNode(V) {
    return V.Node.create({
      name: 'caption',
      group: 'block',
      content: 'inline*',
      defining: true,
      addAttributes: function () {
        return {
          kind: {
            default: 'table',
            parseHTML: function (el) { const k = el.getAttribute('data-kind'); return E.CAPTION_KINDS.indexOf(k) >= 0 ? k : 'table'; },
            renderHTML: function (a) { return { 'data-kind': a.kind }; }
          }
        };
      },
      parseHTML: function () { return [{ tag: 'p[data-caption]' }]; },
      renderHTML: function (p) { return ['p', V.mergeAttributes(p.HTMLAttributes, { 'data-caption': '', class: 'ms-cap' }), 0]; }
    });
  }

  /** Abbildung: das Bild liegt in einem eigenen Dokument, im Text steht nur seine Nummer. Klick wechselt die Breite. */
  E.BREITEN = [100, 75, 50];
  function bildNode(V) {
    return V.Node.create({
      name: 'bild',
      group: 'block',
      atom: true,
      draggable: true,
      selectable: true,
      addAttributes: function () {
        return {
          u: { default: '', parseHTML: function (el) { return el.getAttribute('data-bild') || ''; }, renderHTML: function (a) { return { 'data-bild': a.u }; } },
          v: { default: 0.6, parseHTML: function (el) { return Number(el.getAttribute('data-v')) || 0.6; }, renderHTML: function (a) { return { 'data-v': a.v }; } },
          b: { default: 100, parseHTML: function (el) { return Number(el.getAttribute('data-b')) || 100; }, renderHTML: function (a) { return { 'data-b': a.b }; } }
        };
      },
      parseHTML: function () { return [{ tag: 'div[data-bild]' }]; },
      renderHTML: function (p) { return ['div', V.mergeAttributes(p.HTMLAttributes, { class: 'ms-bild' })]; },
      addNodeView: function () {
        return function (props) {
          let node = props.node;
          const dom = document.createElement('div');
          dom.className = 'ms-bild';
          dom.setAttribute('contenteditable', 'false');
          const male = function () {
            const src = TC.bild ? TC.bild(node.attrs.u) : '';
            while (dom.firstChild) dom.removeChild(dom.firstChild);
            if (src) {
              const img = document.createElement('img');
              img.src = src; img.alt = ''; img.style.width = node.attrs.b + '%'; img.draggable = false;
              dom.appendChild(img);
            } else { const p = document.createElement('p'); p.className = 'ms-bild-weg'; p.textContent = 'Dieses Bild liegt noch nicht auf diesem Gerät.'; dom.appendChild(p); }
            if (!props.editor.isEditable) return;
            const k = document.createElement('div');
            k.className = 'ms-bild-k';
            E.BREITEN.forEach(function (b) {
              const x = document.createElement('button');
              x.type = 'button'; x.textContent = b + ' %'; x.setAttribute('aria-pressed', String(node.attrs.b === b));
              x.addEventListener('mousedown', function (e) { e.preventDefault(); });
              x.addEventListener('click', function (e) { e.preventDefault(); const pos = props.getPos(); props.editor.view.dispatch(props.editor.state.tr.setNodeMarkup(pos, undefined, Object.assign({}, node.attrs, { b: b }))); });
              k.appendChild(x);
            });
            const w = document.createElement('button');
            w.type = 'button'; w.textContent = 'Entfernen';
            w.addEventListener('mousedown', function (e) { e.preventDefault(); });
            w.addEventListener('click', function (e) { e.preventDefault(); const pos = props.getPos(); props.editor.view.dispatch(props.editor.state.tr.delete(pos, pos + node.nodeSize)); });
            k.appendChild(w);
            dom.appendChild(k);
          };
          male();
          return {
            dom: dom,
            update: function (n) { if (n.type.name !== 'bild') return false; node = n; male(); return true; },
            stopEvent: function (e) { return !!(e.target && e.target.closest && e.target.closest('.ms-bild-k')); },
            ignoreMutation: function () { return true; }
          };
        };
      }
    });
  }

  function citationNode(V, opts) {
    return V.Node.create({
      name: 'citation',
      group: 'inline',
      inline: true,
      atom: true,
      selectable: true,
      addAttributes: function () {
        return {
          items: {
            default: [],
            parseHTML: function (el) { return safeItems(el.getAttribute('data-items')); },
            renderHTML: function (a) { return { 'data-items': JSON.stringify(a.items || []) }; }
          },
          mode: {
            default: '',
            parseHTML: function (el) { return el.getAttribute('data-mode') === 'narrative' ? 'narrative' : ''; },
            renderHTML: function (a) { return a.mode ? { 'data-mode': a.mode } : {}; }
          }
        };
      },
      parseHTML: function () { return [{ tag: 'span[data-citation]' }]; },
      renderHTML: function (p) {
        const text = TC.cite ? TC.cite.formatCluster(p.node.attrs.items, p.node.attrs.mode).text : '';
        return ['span', V.mergeAttributes(p.HTMLAttributes, { 'data-citation': '', class: 'cite' }), text];
      },
      renderText: function (p) { return TC.cite ? TC.cite.formatCluster(p.node.attrs.items, p.node.attrs.mode).text : ''; },
      addNodeView: function () {
        return function (props) {
          let node = props.node;
          const dom = document.createElement('span');
          dom.className = 'cite';
          dom.setAttribute('data-citation', '');
          dom.setAttribute('contenteditable', 'false');
          const render = function () {
            const res = TC.cite.formatCluster(node.attrs.items, node.attrs.mode);
            while (dom.firstChild) dom.removeChild(dom.firstChild);
            dom.appendChild(TC.cite.runsToDom(res.runs));
            dom.classList.toggle('cite-missing', !!res.missing);
            dom.title = citeTitle(node.attrs, res);
          };
          render();
          const view = { refresh: render };
          liveCites.add(view);
          dom.addEventListener('mousedown', function (e) { if (props.editor.isEditable) e.preventDefault(); });
          dom.addEventListener('click', function (e) {
            if (!props.editor.isEditable || !opts.onCitationClick) return;
            e.preventDefault();
            opts.onCitationClick(props.getPos(), node.attrs);
          });
          return {
            dom: dom,
            update: function (n) {
              if (n.type.name !== 'citation') return false;
              node = n;
              render();
              return true;
            },
            ignoreMutation: function () { return true; },
            destroy: function () { liveCites.delete(view); }
          };
        };
      },
      addKeyboardShortcuts: function () {
        return {
          'Mod-Alt-c': function () { if (opts.onInsertCitation) opts.onInsertCitation(); return true; }
        };
      },
      addProseMirrorPlugins: function () {
        const plugins = [];
        // „@“ am Wortanfang öffnet die Quellenauswahl
        if (opts.onCiteTrigger) {
          plugins.push(new V.Plugin({
            key: new V.PluginKey('tcCiteTrigger'),
            props: {
              handleTextInput: function (view, from, to, text) {
                if (text !== '@' || !view.editable) return false;
                const $from = view.state.doc.resolve(from);
                if ($from.parent.type.spec.code) return false;
                const before = $from.parent.textBetween(Math.max(0, $from.parentOffset - 1), $from.parentOffset, null, '\ufffc');
                if (before && !/[\s(\[\u00a0\ufffc]/.test(before)) return false; // z. B. E-Mail-Adresse. Direkt hinter einem Zitat geht es
                view.dispatch(view.state.tr.insertText('@', from, to));
                opts.onCiteTrigger(from);
                return true;
              }
            }
          }));
        }
        // Wörtliches Zitat ohne Seitenzahl dezent markieren
        const build = function (doc) {
          const decos = [];
          doc.descendants(function (node, pos, parent, index) {
            if (node.type.name !== 'citation') return;
            if (!TC.cite || !TC.cite.needsPage(node.attrs.items)) return false;
            let text = '';
            for (let i = index - 1; i >= 0 && text.length < 6; i--) {
              const sib = parent.child(i);
              if (!sib.isText) break;
              text = sib.text + text;
            }
            if (TC.cite.QUOTE_BEFORE.test(text)) {
              decos.push(V.Decoration.node(pos, pos + node.nodeSize, { class: 'cite-warn', 'data-warn': 'Wörtliches Zitat: Seitenzahl ergänzen' }));
            }
            return false;
          });
          return V.DecorationSet.create(doc, decos);
        };
        const key = new V.PluginKey('tcCiteWarn');
        plugins.push(new V.Plugin({
          key: key,
          state: {
            init: function (config, state) { return build(state.doc); },
            apply: function (tr, old) { return tr.docChanged || tr.getMeta(key) ? build(tr.doc) : old; }
          },
          props: { decorations: function (state) { return key.getState(state); } }
        }));
        return plugins;
      }
    });
  }

  /** Nach Änderungen an Quellen oder dem Zitierstil: alle sichtbaren Zitate neu setzen */
  E.refreshCitations = function (editor) {
    liveCites.forEach(function (v) { try { v.refresh(); } catch (e) { console.error(e); } });
    if (editor && editor.view && !editor.isDestroyed) {
      const key = editor.view.state.plugins.map(function (p) { return p.spec.key; }).find(function (k) { return k && k.key && k.key.indexOf('tcCiteWarn') === 0; });
      if (key) editor.view.dispatch(editor.view.state.tr.setMeta(key, true));
    }
  };

  /** Zitat einfügen. replaceAt: Position eines getippten „@“, das ersetzt wird */
  E.insertCitation = function (editor, attrs, replaceAt) {
    const state = editor.state;
    let from = state.selection.from;
    let to = state.selection.to;
    if (typeof replaceAt === 'number' && replaceAt >= 0 && replaceAt < state.doc.content.size && state.doc.textBetween(replaceAt, replaceAt + 1, '', '') === '@') {
      from = replaceAt;
      to = replaceAt + 1;
    }
    const node = state.schema.nodes.citation.create({ items: attrs.items, mode: attrs.mode || '' });
    const tr = state.tr;
    // Zitat steht nach einem Leerzeichen: „… ecosystem” (Draghi 2024).“
    const prev = from > 0 ? state.doc.textBetween(from - 1, from, '', '') : '';
    let at = from;
    if (prev && !/[\s(\[\u00a0]/.test(prev)) {
      tr.insertText(' ', from, to);
      at = from + 1;
      tr.replaceWith(at, at, node);
    } else {
      tr.replaceWith(from, to, node);
    }
    const after = at + node.nodeSize;
    tr.setSelection(globalThis.TCV.TextSelection.create(tr.doc, after));
    editor.view.dispatch(tr.scrollIntoView());
    editor.view.focus();
    return at;
  };

  /** Zitat an der Position ändern oder entfernen (attrs === null) */
  E.setCitation = function (editor, pos, attrs) {
    const node = editor.state.doc.nodeAt(pos);
    if (!node || node.type.name !== 'citation') return false;
    const tr = editor.state.tr;
    if (attrs === null) tr.delete(pos, pos + node.nodeSize);
    else tr.setNodeMarkup(pos, undefined, { items: attrs.items, mode: attrs.mode || '' });
    editor.view.dispatch(tr);
    return true;
  };

  /** Zeichen an einer Position (z. B. um ein getipptes „@“ wiederzufinden) */
  E.charAt = function (editor, pos) {
    if (pos < 0 || pos >= editor.state.doc.content.size) return '';
    return editor.state.doc.textBetween(pos, pos + 1, '', '');
  };

  /** Alle Zitate mit Position */
  E.citations = function (editor) {
    const list = [];
    editor.state.doc.descendants(function (node, pos) {
      if (node.type.name === 'citation') list.push({ pos: pos, attrs: node.attrs });
    });
    return list;
  };

  /** Tastenkürzel, die die App selbst behandelt */
  function shortcuts(V, opts) {
    return V.Extension.create({
      name: 'tcShortcuts',
      addKeyboardShortcuts: function () {
        const ed = this.editor;
        return {
          'Mod-Alt-0': function () { return ed.commands.setParagraph(); },
          'Mod-Alt-2': function () { return ed.commands.toggleHeading({ level: 2 }); },
          'Mod-Alt-3': function () { return ed.commands.toggleHeading({ level: 3 }); }
        };
      }
    });
  }

  /**
   * Editor anlegen. opts: {element, doc, editable, placeholder, label, onUpdate, onSelection,
   * onFootnoteClick(pos, text), onInsertFootnote, onCitationClick(pos, attrs), onInsertCitation, onCiteTrigger(pos), onFocus, onBlur}
   */
  E.create = function (opts) {
    const V = globalThis.TCV;
    const editable = opts.editable !== false;
    const extensions = [
      V.StarterKit.configure({
        heading: { levels: [2, 3] },
        horizontalRule: false,
        strike: false,
        link: { openOnClick: false, autolink: true, linkOnPaste: true, protocols: ['http', 'https', 'mailto'], HTMLAttributes: { rel: 'noopener noreferrer nofollow', target: null } },
        dropcursor: { color: 'currentColor', width: 2 }
      }),
      V.Typography.configure({
        // nur Anführungszeichen (US-Englisch), Gedankenstrich und Auslassungspunkte
        leftArrow: false, rightArrow: false, copyright: false, trademark: false, servicemark: false, registeredTrademark: false,
        oneHalf: false, oneQuarter: false, threeQuarters: false, plusMinus: false, notEqual: false, laquo: false, raquo: false,
        multiplication: false, superscriptTwo: false, superscriptThree: false
      }),
      footnoteNode(V, opts),
      citationNode(V, opts),
      captionNode(V),
      bildNode(V),
      V.Table.configure({ resizable: editable, cellMinWidth: 48, lastColumnResizable: false, allowTableNodeSelection: false, HTMLAttributes: { class: 'ms-table' } }),
      V.TableRow, V.TableHeader, V.TableCell,
      shortcuts(V, opts)
    ];
    if (editable && opts.placeholder) extensions.push(V.Placeholder.configure({ placeholder: opts.placeholder }));
    return new V.Editor({
      element: opts.element,
      extensions: extensions,
      content: opts.doc || { type: 'doc', content: [{ type: 'paragraph' }] },
      editable: editable,
      autofocus: false,
      enableContentCheck: true,
      onContentError: function (p) {
        p.editor.setEditable(false, false);
        if (opts.onContentError) opts.onContentError(p.error);
      },
      editorProps: {
        attributes: {
          class: 'ms-prose',
          spellcheck: editable ? 'true' : 'false',
          lang: 'en-US',
          'aria-label': opts.label || 'Text',
          'aria-multiline': 'true'
        },
        handlePaste: opts.onPaste ? function (view, ev) { return !!opts.onPaste(ev); } : undefined,
        handleDrop: opts.onDrop ? function (view, ev) { return !!opts.onDrop(ev); } : undefined,
        handleKeyDown: opts.onKey ? function (view, ev) { return !!opts.onKey(ev); } : undefined
      },
      onUpdate: function (p) { if (opts.onUpdate) opts.onUpdate(p.editor); },
      onSelectionUpdate: function (p) { if (opts.onSelection) opts.onSelection(p.editor); },
      onFocus: function (p) { if (opts.onFocus) opts.onFocus(p.editor); },
      onBlur: function (p) { if (opts.onBlur) opts.onBlur(p.editor); }
    });
  };

  /** Tabelle mit Titel darüber und Quellenangabe darunter einfügen (Thesis Guide: Titel über der Tabelle) */
  E.insertTable = function (editor, rows, cols) {
    rows = Math.max(2, Math.min(40, rows || 3));
    cols = Math.max(1, Math.min(12, cols || 3));
    const P = function (t) { return { type: 'paragraph', content: t ? [{ type: 'text', text: t }] : [] }; };
    const row = function (cell) {
      const cells = [];
      for (let c = 0; c < cols; c++) cells.push({ type: cell, content: [P('')] });
      return { type: 'tableRow', content: cells };
    };
    const body = [row('tableHeader')];
    for (let r = 1; r < rows; r++) body.push(row('tableCell'));
    const content = [
      { type: 'caption', attrs: { kind: 'table' }, content: [] },
      { type: 'table', content: body },
      { type: 'caption', attrs: { kind: 'note' }, content: [{ type: 'text', text: 'Source: ' }] }
    ];
    const sel = editor.state.selection;
    const $from = sel.$from;
    // Leerer Absatz: ersetzen, sonst nach dem aktuellen Block einfügen
    let at;
    if ($from.depth >= 1 && $from.parent.type.name === 'paragraph' && !$from.parent.content.size && $from.depth === 1) {
      at = { from: $from.before(1), to: $from.after(1) };
    } else {
      at = $from.depth >= 1 ? $from.after(1) : sel.to;
    }
    const start = typeof at === 'number' ? at : at.from;
    editor.chain().insertContentAt(at, content, { updateSelection: false }).setTextSelection(start + 1).focus().run();
    return start;
  };

  /** Bild mit Titel darüber und Quellenangabe darunter einfügen (Guide: Titel über der Abbildung) */
  E.insertBild = function (editor, u, v) {
    const content = [
      { type: 'caption', attrs: { kind: 'figure' }, content: [] },
      { type: 'bild', attrs: { u: u, v: v, b: 100 } },
      { type: 'caption', attrs: { kind: 'note' }, content: [{ type: 'text', text: 'Source: ' }] }
    ];
    const $from = editor.state.selection.$from;
    const leer = $from.depth === 1 && $from.parent.type.name === 'paragraph' && !$from.parent.content.size;
    const at = leer ? { from: $from.before(1), to: $from.after(1) } : $from.depth >= 1 ? $from.after(1) : editor.state.selection.to;
    const start = typeof at === 'number' ? at : at.from;
    editor.chain().insertContentAt(at, content, { updateSelection: false }).setTextSelection(start + 1).focus().run();
    return start;
  };

  /** Liegt die Auswahl in einer Tabelle? */
  E.inTable = function (editor) { return !!editor && editor.isActive('table'); };

  /** Fußnote an der Position ändern (Text) oder entfernen (text === null) */
  E.setFootnote = function (editor, pos, text) {
    const node = editor.state.doc.nodeAt(pos);
    if (!node || node.type.name !== 'footnote') return false;
    const tr = editor.state.tr;
    if (text === null) tr.delete(pos, pos + node.nodeSize);
    else tr.setNodeMarkup(pos, undefined, Object.assign({}, node.attrs, { text: text }));
    editor.view.dispatch(tr);
    return true;
  };

  /** Fußnote an der Cursorposition einfügen, gibt ihre Position zurück */
  E.insertFootnote = function (editor, text) {
    const sel = editor.state.selection;
    const pos = sel.to;
    editor.chain().focus().insertContentAt(pos, { type: 'footnote', attrs: { text: text || '' } }).run();
    return pos;
  };

  /** Alle Überschriften mit DOM-Knoten (für Gliederung und Springen) */
  E.headingElements = function (editor) {
    if (!editor || !editor.view) return [];
    return Array.from(editor.view.dom.querySelectorAll(':scope > h2, :scope > h3'));
  };

  /** Fußnoten in Reihenfolge mit Position */
  E.footnotes = function (editor) {
    const list = [];
    editor.state.doc.descendants(function (node, pos) {
      if (node.type.name === 'footnote') list.push({ pos: pos, text: node.attrs.text || '' });
    });
    return list;
  };

  TC.msEditor = E;
})(globalThis.TC = globalThis.TC || {});
