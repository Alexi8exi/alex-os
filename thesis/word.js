/* Alex OS, Schreibteil: Word-Datei (.docx) schreiben, mit Formatvorlagen nach dem Thesis Guide, Inhaltsverzeichnis, Fußnoten und Seitenzahlen. Aus Alex' Thesis-App übernommen, dazu Bilder. */
(function (TC) {
  'use strict';

  const docx = {};

  // Maße in Twips (1/20 pt) und EMU (Bilder)
  const CM = 566.93;
  const PAGE_W = 11906, PAGE_H = 16838; // A4
  const MARGIN = Math.round(2.5 * CM); // 2,5 cm laut Guide
  const TEXT_W = PAGE_W - 2 * MARGIN;
  const EMU_CM = 360000;

  const NS_W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  const NS_R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const NS_PKG = 'http://schemas.openxmlformats.org/package/2006/relationships';
  const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/';
  const XML_HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';

  // ---------- XML-Bausteine ----------
  function esc(s) {
    return String(s === undefined || s === null ? '' : s)
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  docx.esc = esc;

  /** Text in <w:t>, Tabulatoren und Zeilenumbrüche als eigene Elemente */
  function textXml(text) {
    const parts = String(text).split(/(\t|\n)/);
    let out = '';
    for (const p of parts) {
      if (p === '\t') out += '<w:tab/>';
      else if (p === '\n') out += '<w:br/>';
      else if (p) out += '<w:t xml:space="preserve">' + esc(p) + '</w:t>';
    }
    return out;
  }

  /** Zeichenformat in der Reihenfolge, die Word verlangt */
  function rPr(r, extra) {
    let x = '';
    if (extra && extra.style) x += '<w:rStyle w:val="' + extra.style + '"/>';
    if (r.code) x += '<w:rFonts w:ascii="Consolas" w:hAnsi="Consolas" w:cs="Consolas"/>';
    if (r.b) x += '<w:b/><w:bCs/>';
    if (r.i) x += '<w:i/><w:iCs/>';
    if (r.sc) x += '<w:smallCaps/>';
    if (extra && extra.sz) x += '<w:sz w:val="' + extra.sz + '"/><w:szCs w:val="' + extra.sz + '"/>';
    if (r.u) x += '<w:u w:val="single"/>';
    if (r.sup) x += '<w:vertAlign w:val="superscript"/>';
    else if (r.sub) x += '<w:vertAlign w:val="subscript"/>';
    return x ? '<w:rPr>' + x + '</w:rPr>' : '';
  }

  function run(r, extra) {
    if (r.br) return '<w:r><w:br/></w:r>';
    return '<w:r>' + rPr(r, extra) + textXml(r.text || '') + '</w:r>';
  }

  /** Absatzformat in der Reihenfolge, die Word verlangt */
  function pPr(o) {
    let x = '';
    if (o.style) x += '<w:pStyle w:val="' + o.style + '"/>';
    if (o.keepNext) x += '<w:keepNext/>';
    if (o.pageBreakBefore) x += '<w:pageBreakBefore/>';
    if (o.num) x += '<w:numPr><w:ilvl w:val="' + o.num.ilvl + '"/><w:numId w:val="' + o.num.id + '"/></w:numPr>';
    if (o.tabs) x += '<w:tabs>' + o.tabs + '</w:tabs>';
    if (o.spacing) x += '<w:spacing ' + o.spacing + '/>';
    if (o.ind) x += '<w:ind ' + o.ind + '/>';
    if (o.jc) x += '<w:jc w:val="' + o.jc + '"/>';
    return x ? '<w:pPr>' + x + '</w:pPr>' : '';
  }

  function para(o, inner) { return '<w:p>' + pPr(o || {}) + (inner || '') + '</w:p>'; }

  function field(instr, cached, rprXml) {
    const rp = rprXml || '';
    return '<w:r>' + rp + '<w:fldChar w:fldCharType="begin"/></w:r>' +
      '<w:r>' + rp + '<w:instrText xml:space="preserve"> ' + esc(instr) + ' </w:instrText></w:r>' +
      '<w:r>' + rp + '<w:fldChar w:fldCharType="separate"/></w:r>' +
      '<w:r>' + rp + textXml(cached) + '</w:r>' +
      '<w:r>' + rp + '<w:fldChar w:fldCharType="end"/></w:r>';
  }

  // ---------- Schreiben ----------
  function Writer(model) {
    this.model = model;
    this.rels = []; // {id, type, target, external}
    this.media = []; // {name, bytes}
    this.footnotes = [];
    this.nums = []; // {abstractId, start}
    this.bookmarks = 0;
    this.docPr = 0;
    this.footnoteNo = 0;
  }

  Writer.prototype.rel = function (type, target, external) {
    const id = 'rId' + (this.rels.length + 1);
    this.rels.push({ id: id, type: type, target: target, external: !!external });
    return id;
  };

  Writer.prototype.listNum = function (ordered, start) {
    this.nums.push({ abstractId: ordered ? 1 : 0, start: ordered ? start || 1 : null });
    return this.nums.length;
  };

  Writer.prototype.bookmark = function (name, inner) {
    const id = ++this.bookmarks;
    return '<w:bookmarkStart w:id="' + id + '" w:name="' + esc(name) + '"/>' + inner + '<w:bookmarkEnd w:id="' + id + '"/>';
  };

  /** Textstücke eines Absatzes; Links, Fußnoten und Zeilenumbrüche */
  Writer.prototype.runs = function (runs, extra) {
    let out = '';
    for (const r of runs || []) {
      if (r.citeStart) {
        out += '<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> ADDIN TC_CITE ' + esc(JSON.stringify(r.citeStart)) + ' </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r>';
      } else if (r.citeEnd) out += '<w:r><w:fldChar w:fldCharType="end"/></w:r>';
      else if (r.fn) out += this.footnoteRef(r.fn);
      else if (r.link) {
        const id = this.rel(REL + 'hyperlink', r.link, true);
        out += '<w:hyperlink r:id="' + id + '" w:history="1">' + run(r, Object.assign({}, extra, { style: 'Hyperlink' })) + '</w:hyperlink>';
      } else out += run(r, extra);
    }
    return out;
  };

  Writer.prototype.footnoteRef = function (n) {
    const text = this.model.footnotes[n - 1] || '';
    const id = ++this.footnoteNo;
    this.footnotes.push({ id: id, text: text });
    return '<w:r><w:rPr><w:rStyle w:val="FootnoteReference"/></w:rPr><w:footnoteReference w:id="' + id + '"/></w:r>';
  };

  /** Blöcke eines Abschnitts. o: {single: einzeilig (Anhang, Tabellen), cell: in einer Tabellenzelle} */
  Writer.prototype.blocks = function (list, o, depth) {
    o = o || {};
    let out = '';
    const textStyle = o.cell ? 'TableText' : o.single ? 'SingleText' : null;
    for (const b of list || []) {
      switch (b.t) {
        case 'p':
          out += para({ style: textStyle }, this.runs(b.runs));
          break;
        case 'h': {
          const label = (b.number ? b.number + ' ' : '');
          const inner = this.runs([{ text: label }].concat(b.runs));
          out += para({ style: b.level === 3 ? 'Heading3' : 'Heading2' }, b.anchor ? this.bookmark(b.anchor, inner) : inner);
          break;
        }
        case 'list':
          out += this.list(b, o, depth || 0);
          break;
        case 'quote':
          for (const q of b.blocks) {
            if (q.t === 'p') out += para({ style: 'Quote' }, this.runs(q.runs));
            else out += this.blocks([q], o, depth);
          }
          break;
        case 'code':
          out += para({ style: 'Code' }, run({ text: b.text, code: true }));
          break;
        case 'caption':
          out += this.caption(b);
          break;
        case 'table':
          out += this.table(b);
          break;
        case 'bild':
          out += this.bild(b);
          break;
      }
    }
    return out;
  };

  Writer.prototype.list = function (b, o, depth) {
    const numId = this.listNum(b.ordered, b.start);
    let out = '';
    const ilvl = Math.min(depth, 2);
    for (const item of b.items) {
      let first = true;
      for (const c of item) {
        if (c.t === 'p' && first) {
          out += para({ style: o.cell ? 'TableText' : 'ListParagraph', num: { id: numId, ilvl: ilvl }, spacing: o.single || o.cell ? 'w:line="240" w:lineRule="auto"' : null }, this.runs(c.runs));
          first = false;
        } else if (c.t === 'list') {
          out += this.list(c, o, depth + 1);
        } else if (c.t === 'p') {
          out += para({ style: o.cell ? 'TableText' : 'ListParagraph', ind: 'w:left="' + (720 * (ilvl + 1)) + '"' }, this.runs(c.runs));
        } else {
          out += this.blocks([c], o, depth + 1);
          first = false;
        }
      }
      if (first) out += para({ style: 'ListParagraph', num: { id: numId, ilvl: ilvl } }, '');
    }
    return out;
  };

  Writer.prototype.caption = function (b) {
    if (b.kind === 'note') return para({ style: 'SourceNote' }, this.runs(b.runs));
    const label = b.kind === 'figure' ? 'Figure' : 'Table';
    const inner = run({ text: label + ' ' }) + field('SEQ ' + label + ' \\* ARABIC', String(b.number)) + run({ text: b.runs.length ? ': ' : '' }) + this.runs(b.runs);
    return para({ style: 'Caption' }, b.anchor ? this.bookmark(b.anchor, inner) : inner);
  };

  Writer.prototype.table = function (b) {
    const cols = b.cols;
    // Spaltenbreiten: aus dem Editor (Pixel) anteilig, sonst gleich breit
    const px = new Array(cols).fill(0);
    for (const r of b.rows) {
      let c = 0;
      for (const cell of r.cells) { if (cell.width && cell.colspan === 1 && c < cols) px[c] = Math.max(px[c], cell.width); c += cell.colspan; }
    }
    const known = px.filter(Boolean);
    const avg = known.length ? known.reduce(function (s, v) { return s + v; }, 0) / known.length : 1;
    const raw = px.map(function (v) { return v || avg; });
    const sum = raw.reduce(function (s, v) { return s + v; }, 0);
    const widths = raw.map(function (v) { return Math.max(400, Math.round(TEXT_W * v / sum)); });
    const border = '<w:top w:val="single" w:sz="8" w:space="0" w:color="000000"/><w:bottom w:val="single" w:sz="8" w:space="0" w:color="000000"/>';
    let out = '<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/><w:tblBorders>' + border + '</w:tblBorders><w:tblLayout w:type="fixed"/>' +
      '<w:tblCellMar><w:top w:w="40" w:type="dxa"/><w:left w:w="85" w:type="dxa"/><w:bottom w:w="40" w:type="dxa"/><w:right w:w="85" w:type="dxa"/></w:tblCellMar>' +
      '<w:tblLook w:val="0420" w:firstRow="1" w:lastRow="0" w:firstColumn="0" w:lastColumn="0" w:noHBand="1" w:noVBand="1"/></w:tblPr>';
    out += '<w:tblGrid>' + widths.map(function (w) { return '<w:gridCol w:w="' + w + '"/>'; }).join('') + '</w:tblGrid>';
    // Zellen mit rowspan: in den Folgezeilen als „vMerge continue“ einsetzen
    const pending = []; // je Spalte: {left, colspan}
    const headerRows = [];
    b.rows.forEach(function (r, ri) { headerRows[ri] = r.cells.length > 0 && r.cells.every(function (c) { return c.header; }); });
    for (let ri = 0; ri < b.rows.length; ri++) {
      const r = b.rows[ri];
      const isHeader = headerRows[ri] && headerRows.slice(0, ri).every(Boolean);
      const lastHeader = isHeader && !headerRows[ri + 1];
      let row = '<w:tr>' + (isHeader ? '<w:trPr><w:tblHeader/></w:trPr>' : '');
      let col = 0;
      let ci = 0;
      const cellXml = (cellWidth, span, merge, contentXml, header) => {
        let tc = '<w:tc><w:tcPr><w:tcW w:w="' + cellWidth + '" w:type="dxa"/>';
        if (span > 1) tc += '<w:gridSpan w:val="' + span + '"/>';
        if (merge) tc += merge === 'restart' ? '<w:vMerge w:val="restart"/>' : '<w:vMerge/>';
        if (header && lastHeader) tc += '<w:tcBorders><w:bottom w:val="single" w:sz="4" w:space="0" w:color="000000"/></w:tcBorders>';
        tc += '</w:tcPr>' + (contentXml || para({ style: 'TableText' }, '')) + '</w:tc>';
        return tc;
      };
      while (col < cols) {
        const p = pending[col];
        if (p && p.left > 0) {
          const w = widths.slice(col, col + p.colspan).reduce(function (s, v) { return s + v; }, 0);
          row += cellXml(w, p.colspan, 'continue', null, false);
          p.left--;
          col += p.colspan;
          continue;
        }
        const cell = r.cells[ci++];
        if (!cell) {
          row += cellXml(widths[col], 1, null, null, false);
          col++;
          continue;
        }
        const span = Math.min(cell.colspan, cols - col);
        const w = widths.slice(col, col + span).reduce(function (s, v) { return s + v; }, 0);
        let content = this.blocks(cell.blocks, { cell: true });
        if (cell.header) content = content.replace(/<w:pStyle w:val="TableText"\/>/g, '<w:pStyle w:val="TableHeading"/>');
        row += cellXml(w, span, cell.rowspan > 1 ? 'restart' : null, content, cell.header);
        if (cell.rowspan > 1) pending[col] = { left: cell.rowspan - 1, colspan: span };
        col += span;
      }
      out += row + '</w:tr>';
    }
    return out + '</w:tbl>' + para({ style: 'AfterTable' }, '');
  };

  /** Logo oben rechts: 4 cm breit, 1 cm vom oberen und rechten Rand (Thesis Guide) */
  Writer.prototype.logo = function (logo) {
    const m = /^data:image\/(png|jpeg);base64,(.+)$/.exec(logo.data);
    if (!m) return '';
    const ext = m[1] === 'png' ? 'png' : 'jpeg';
    const name = 'logo.' + ext;
    this.media.push({ name: name, bytes: base64ToBytes(m[2]) });
    const rid = this.rel(REL + 'image', 'media/' + name);
    const cx = 4 * EMU_CM;
    const cy = Math.round(cx * logo.h / logo.w);
    const x = Math.round(21 * EMU_CM) - EMU_CM - cx;
    const id = ++this.docPr;
    return '<w:r><w:drawing><wp:anchor distT="0" distB="0" distL="0" distR="0" simplePos="0" relativeHeight="251659264" behindDoc="0" locked="1" layoutInCell="1" allowOverlap="1">' +
      '<wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="page"><wp:posOffset>' + x + '</wp:posOffset></wp:positionH>' +
      '<wp:positionV relativeFrom="page"><wp:posOffset>' + EMU_CM + '</wp:posOffset></wp:positionV>' +
      '<wp:extent cx="' + cx + '" cy="' + cy + '"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:wrapNone/>' +
      '<wp:docPr id="' + id + '" name="Logo"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr>' +
      '<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic>' +
      '<pic:nvPicPr><pic:cNvPr id="' + id + '" name="' + name + '"/><pic:cNvPicPr/></pic:nvPicPr>' +
      '<pic:blipFill><a:blip r:embed="' + rid + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>' +
      '<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>' +
      '</pic:pic></a:graphicData></a:graphic></wp:anchor></w:drawing></w:r>';
  };

  /** Abbildung im Text. Word kennt kein WebP, deshalb liegen die Bilder vorher als PNG oder JPEG in model.bilder */
  Writer.prototype.bild = function (b) {
    const src = (this.model.bilder || {})[b.u];
    const m = /^data:image\/(png|jpeg);base64,(.+)$/.exec(src || '');
    if (!m) return '';
    const name = 'bild' + (this.media.length + 1) + '.' + m[1];
    this.media.push({ name: name, bytes: base64ToBytes(m[2]) });
    const rid = this.rel(REL + 'image', 'media/' + name);
    const cx = Math.round(16 * EMU_CM * b.b / 100);
    const cy = Math.round(cx * b.v);
    const f = Math.min(1, 21 * EMU_CM / cy); // höchstens so hoch, dass Titel und Quelle noch auf die Seite passen
    const w = Math.round(cx * f), h = Math.round(cy * f);
    const id = ++this.docPr;
    return para({ style: 'Figure' }, '<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="' + w + '" cy="' + h + '"/><wp:effectExtent l="0" t="0" r="0" b="0"/>' +
      '<wp:docPr id="' + id + '" name="Figure ' + id + '"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr>' +
      '<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic>' +
      '<pic:nvPicPr><pic:cNvPr id="' + id + '" name="' + name + '"/><pic:cNvPicPr/></pic:nvPicPr>' +
      '<pic:blipFill><a:blip r:embed="' + rid + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>' +
      '<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + w + '" cy="' + h + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>' +
      '</pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>');
  };

  Writer.prototype.titlePage = function () {
    const m = this.model.meta;
    let out = para({ style: 'TitleSpacer' }, m.logo ? this.logo(m.logo) : '');
    out += para({ style: 'ThesisTitle' }, run({ text: m.title || 'Title of the Thesis' }));
    out += para({ style: 'ThesisAuthor' }, run({ text: m.author || 'Full Legal Name' }));
    out += para({ style: 'ThesisDegree' }, run({ text: m.degree }));
    return out;
  };

  Writer.prototype.tocField = function (entries, instr, emptyText) {
    const tab = '<w:tab w:val="right" w:leader="dot" w:pos="' + TEXT_W + '"/>';
    let out = '';
    const begin = '<w:r><w:fldChar w:fldCharType="begin" w:dirty="true"/></w:r><w:r><w:instrText xml:space="preserve"> ' + esc(instr) + ' </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r>';
    const end = '<w:r><w:fldChar w:fldCharType="end"/></w:r>';
    if (!entries.length) return para({ style: 'TOC1' }, begin + run({ text: emptyText }) + end);
    entries.forEach(function (e, i) {
      const style = e.style || 'TOC' + Math.min(3, e.level || 1);
      const label = (e.number ? e.number + ' ' : '') + e.text;
      const link = '<w:hyperlink w:anchor="' + esc(e.anchor) + '" w:history="1">' + run({ text: label }) + '<w:r><w:tab/></w:r></w:hyperlink>';
      out += para({ style: style, tabs: tab }, (i === 0 ? begin : '') + link + (i === entries.length - 1 ? end : ''));
    });
    return out;
  };

  Writer.prototype.part = function (p) {
    switch (p.kind) {
      case 'title':
        return this.titlePage();
      case 'front':
        return para({ style: 'FrontHeading' }, run({ text: p.title })) + this.blocks(p.blocks, { single: !!p.eng });
      case 'toc':
        return para({ style: 'TOCHeading' }, run({ text: 'Table of Contents' })) +
          this.tocField(this.model.toc, 'TOC \\o "1-3" \\h \\z \\u', 'Right-click and choose “Update Field” to build the table of contents.');
      case 'list': {
        const items = (p.of === 'figure' ? this.model.figures : this.model.tables).map(function (e) {
          return { style: 'TableofFigures', number: '', text: (p.of === 'figure' ? 'Figure ' : 'Table ') + e.number + (e.text ? ': ' + e.text : ''), anchor: e.anchor };
        });
        return para({ style: 'TOCHeading' }, run({ text: p.title })) +
          this.tocField(items, 'TOC \\h \\z \\c "' + (p.of === 'figure' ? 'Figure' : 'Table') + '"', 'Update this field to build the list.');
      }
      case 'chapter': {
        const head = this.runs([{ text: p.number + ' ' + p.title }]);
        return para({ style: 'Heading1' }, this.bookmark(p.anchor, head)) + this.blocks(p.blocks, {});
      }
      case 'refs': {
        let out = para({ style: 'Heading1' }, this.bookmark(p.anchor, run({ text: p.title })));
        for (const e of p.entries) out += para({ style: p.hanging ? 'Bibliography' : 'BibliographyFlat' }, this.runs(e));
        return out;
      }
      case 'appendix': {
        const head = run({ text: 'Appendix ' + p.letter + ': ' + p.title });
        return para({ style: 'Heading1' }, this.bookmark(p.anchor, head)) + this.blocks(p.blocks, { single: true });
      }
    }
    return '';
  };

  // ---------- Dateien des Pakets ----------
  function stylesXml() {
    const font = '<w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:eastAsia="Calibri" w:cs="Calibri"/>';
    const style = function (type, id, name, opts) {
      opts = opts || {};
      return '<w:style w:type="' + type + '" w:styleId="' + id + '"' + (opts.def ? ' w:default="1"' : '') + (opts.custom ? ' w:customStyle="1"' : '') + '>' +
        '<w:name w:val="' + name + '"/>' + (opts.basedOn ? '<w:basedOn w:val="' + opts.basedOn + '"/>' : '') + (opts.next ? '<w:next w:val="' + opts.next + '"/>' : '') +
        (opts.uiPriority !== undefined ? '<w:uiPriority w:val="' + opts.uiPriority + '"/>' : '') + (opts.qFormat ? '<w:qFormat/>' : '') +
        (opts.pPr ? '<w:pPr>' + opts.pPr + '</w:pPr>' : '') + (opts.rPr ? '<w:rPr>' + opts.rPr + '</w:rPr>' : '') + '</w:style>';
    };
    const sz = function (half) { return '<w:sz w:val="' + half + '"/><w:szCs w:val="' + half + '"/>'; };
    const single = 'w:line="240" w:lineRule="auto"';
    const tocTab = '<w:tabs><w:tab w:val="right" w:leader="dot" w:pos="' + TEXT_W + '"/></w:tabs>';
    const s = [
      // Fließtext: Calibri 11, 1,5 Zeilen, eine Leerzeile Abstand
      style('paragraph', 'Normal', 'Normal', { def: true, qFormat: true, pPr: '<w:widowControl/><w:spacing w:after="400" w:line="360" w:lineRule="auto"/>' }),
      style('character', 'DefaultParagraphFont', 'Default Paragraph Font', { def: true, uiPriority: 1 }),
      style('table', 'TableNormal', 'Normal Table', { def: true, uiPriority: 99, pPr: '' }).replace('</w:style>', '<w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style>'),
      style('numbering', 'NoList', 'No List', { def: true, uiPriority: 99 }),
      // Überschriften: Calibri fett 16/14/12; Kapitel beginnen auf einer neuen Seite
      style('paragraph', 'Heading1', 'heading 1', { basedOn: 'Normal', next: 'Normal', uiPriority: 9, qFormat: true,
        pPr: '<w:keepNext/><w:keepLines/><w:pageBreakBefore/><w:spacing w:before="0" w:after="240" ' + single + '/><w:outlineLvl w:val="0"/>', rPr: '<w:b/><w:bCs/>' + sz(32) }),
      style('paragraph', 'Heading2', 'heading 2', { basedOn: 'Normal', next: 'Normal', uiPriority: 9, qFormat: true,
        pPr: '<w:keepNext/><w:keepLines/><w:spacing w:before="240" w:after="160" ' + single + '/><w:outlineLvl w:val="1"/>', rPr: '<w:b/><w:bCs/>' + sz(28) }),
      style('paragraph', 'Heading3', 'heading 3', { basedOn: 'Normal', next: 'Normal', uiPriority: 9, qFormat: true,
        pPr: '<w:keepNext/><w:keepLines/><w:spacing w:before="200" w:after="120" ' + single + '/><w:outlineLvl w:val="2"/>', rPr: '<w:b/><w:bCs/>' + sz(24) }),
      // Vorspann (Acknowledgements, KI-Erklärung, Abstract): wie Überschrift 1, aber nicht im Inhaltsverzeichnis
      style('paragraph', 'FrontHeading', 'Front Matter Heading', { basedOn: 'Normal', next: 'Normal', custom: true, qFormat: true,
        pPr: '<w:keepNext/><w:keepLines/><w:pageBreakBefore/><w:spacing w:before="0" w:after="240" ' + single + '/>', rPr: '<w:b/><w:bCs/>' + sz(32) }),
      style('paragraph', 'TOCHeading', 'TOC Heading', { basedOn: 'Normal', next: 'Normal', uiPriority: 39, qFormat: true,
        pPr: '<w:keepNext/><w:pageBreakBefore/><w:spacing w:before="0" w:after="240" ' + single + '/>', rPr: '<w:b/><w:bCs/>' + sz(32) }),
      style('paragraph', 'TOC1', 'toc 1', { basedOn: 'Normal', next: 'Normal', uiPriority: 39, pPr: tocTab + '<w:spacing w:before="120" w:after="60" ' + single + '/>', rPr: '<w:b/><w:bCs/>' }),
      style('paragraph', 'TOC2', 'toc 2', { basedOn: 'Normal', next: 'Normal', uiPriority: 39, pPr: tocTab + '<w:spacing w:after="60" ' + single + '/><w:ind w:left="284"/>' }),
      style('paragraph', 'TOC3', 'toc 3', { basedOn: 'Normal', next: 'Normal', uiPriority: 39, pPr: tocTab + '<w:spacing w:after="60" ' + single + '/><w:ind w:left="567"/>' }),
      style('paragraph', 'TableofFigures', 'table of figures', { basedOn: 'Normal', next: 'Normal', uiPriority: 99, pPr: tocTab + '<w:spacing w:after="60" ' + single + '/>' }),
      // Titelblatt
      style('paragraph', 'TitleSpacer', 'Title Page Spacer', { basedOn: 'Normal', custom: true, pPr: '<w:spacing w:before="0" w:after="3200" ' + single + '/>' }),
      style('paragraph', 'ThesisTitle', 'Thesis Title', { basedOn: 'Normal', next: 'ThesisAuthor', custom: true, qFormat: true, pPr: '<w:spacing w:before="0" w:after="720" w:line="240" w:lineRule="auto"/>', rPr: '<w:b/><w:bCs/>' + sz(64) }),
      style('paragraph', 'ThesisAuthor', 'Thesis Author', { basedOn: 'Normal', next: 'ThesisDegree', custom: true, pPr: '<w:spacing w:before="0" w:after="480" ' + single + '/>', rPr: sz(28) }),
      style('paragraph', 'ThesisDegree', 'Thesis Degree Statement', { basedOn: 'Normal', custom: true, pPr: '<w:spacing w:before="0" w:after="0" ' + single + '/><w:ind w:right="1700"/>', rPr: sz(20) }),
      // Fußnoten: Calibri 10, einzeilig
      style('paragraph', 'FootnoteText', 'footnote text', { basedOn: 'Normal', uiPriority: 99, pPr: '<w:spacing w:after="0" ' + single + '/>', rPr: sz(20) }),
      style('character', 'FootnoteReference', 'footnote reference', { basedOn: 'DefaultParagraphFont', uiPriority: 99, rPr: '<w:vertAlign w:val="superscript"/>' }),
      // Tabellen und Abbildungen: Titel 10 pt, 12 pt davor, 3 pt danach; Inhalt einzeilig
      style('paragraph', 'Caption', 'caption', { basedOn: 'Normal', next: 'Normal', uiPriority: 35, qFormat: true, pPr: '<w:keepNext/><w:spacing w:before="240" w:after="60" ' + single + '/>', rPr: '<w:b/><w:bCs/>' + sz(20) }),
      style('paragraph', 'Figure', 'Figure', { basedOn: 'Normal', next: 'SourceNote', custom: true, pPr: '<w:keepNext/><w:spacing w:before="0" w:after="60" ' + single + '/>' }),
      style('paragraph', 'SourceNote', 'Source Note', { basedOn: 'Normal', next: 'Normal', custom: true, pPr: '<w:spacing w:before="60" w:after="400" ' + single + '/>', rPr: sz(20) }),
      style('paragraph', 'TableText', 'Table Text', { basedOn: 'Normal', custom: true, pPr: '<w:spacing w:before="0" w:after="0" ' + single + '/>', rPr: sz(20) }),
      style('paragraph', 'TableHeading', 'Table Heading', { basedOn: 'TableText', custom: true, rPr: '<w:b/><w:bCs/>' }),
      style('paragraph', 'AfterTable', 'After Table', { basedOn: 'Normal', next: 'Normal', custom: true, pPr: '<w:spacing w:after="0" ' + single + '/>', rPr: sz(12) }),
      // Literaturverzeichnis: einzeilig, alphabetisch, hängender Einzug
      style('paragraph', 'Bibliography', 'Bibliography', { basedOn: 'Normal', next: 'Bibliography', uiPriority: 37, pPr: '<w:spacing w:after="240" ' + single + '/><w:ind w:left="720" w:hanging="720"/>' }),
      style('paragraph', 'BibliographyFlat', 'Bibliography (no indent)', { basedOn: 'Normal', custom: true, pPr: '<w:spacing w:after="240" ' + single + '/>' }),
      // Anhang: einzeilig
      style('paragraph', 'SingleText', 'Appendix Text', { basedOn: 'Normal', custom: true, pPr: '<w:spacing w:after="240" ' + single + '/>' }),
      style('paragraph', 'ListParagraph', 'List Paragraph', { basedOn: 'Normal', uiPriority: 34, qFormat: true, pPr: '<w:spacing w:after="400"/><w:ind w:left="720"/><w:contextualSpacing/>' }),
      style('paragraph', 'Quote', 'Quote', { basedOn: 'Normal', next: 'Normal', uiPriority: 29, qFormat: true, pPr: '<w:spacing w:after="400" ' + single + '/><w:ind w:left="720" w:right="720"/>' }),
      style('paragraph', 'Code', 'Code', { basedOn: 'Normal', custom: true, pPr: '<w:spacing w:after="240" ' + single + '/>', rPr: '<w:rFonts w:ascii="Consolas" w:hAnsi="Consolas" w:cs="Consolas"/>' + sz(19) }),
      style('paragraph', 'Footer', 'footer', { basedOn: 'Normal', uiPriority: 99, pPr: '<w:tabs><w:tab w:val="center" w:pos="4536"/><w:tab w:val="right" w:pos="9072"/></w:tabs><w:spacing w:after="0" ' + single + '/>' }),
      style('character', 'Hyperlink', 'Hyperlink', { basedOn: 'DefaultParagraphFont', uiPriority: 99, rPr: '<w:color w:val="0563C1"/><w:u w:val="single"/>' })
    ];
    return XML_HEAD + '<w:styles xmlns:w="' + NS_W + '">' +
      '<w:docDefaults><w:rPrDefault><w:rPr>' + font + sz(22) + '<w:lang w:val="en-US" w:eastAsia="en-US" w:bidi="ar-SA"/></w:rPr></w:rPrDefault>' +
      '<w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>' +
      s.join('') + '</w:styles>';
  }

  function numberingXml(nums) {
    const bullets = ['•', '–', '▪'];
    let abs = '<w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/>';
    for (let i = 0; i < 3; i++) {
      abs += '<w:lvl w:ilvl="' + i + '"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="' + bullets[i] + '"/><w:lvlJc w:val="left"/>' +
        '<w:pPr><w:ind w:left="' + (720 * (i + 1)) + '" w:hanging="360"/></w:pPr><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:hint="default"/></w:rPr></w:lvl>';
    }
    abs += '</w:abstractNum><w:abstractNum w:abstractNumId="1"><w:multiLevelType w:val="hybridMultilevel"/>';
    const fmts = [['decimal', '%1.'], ['lowerLetter', '%2)'], ['lowerRoman', '%3.']];
    for (let i = 0; i < 3; i++) {
      abs += '<w:lvl w:ilvl="' + i + '"><w:start w:val="1"/><w:numFmt w:val="' + fmts[i][0] + '"/><w:lvlText w:val="' + fmts[i][1] + '"/><w:lvlJc w:val="left"/>' +
        '<w:pPr><w:ind w:left="' + (720 * (i + 1)) + '" w:hanging="360"/></w:pPr></w:lvl>';
    }
    abs += '</w:abstractNum>';
    const inst = nums.map(function (n, i) {
      return '<w:num w:numId="' + (i + 1) + '"><w:abstractNumId w:val="' + n.abstractId + '"/>' +
        (n.start ? '<w:lvlOverride w:ilvl="0"><w:startOverride w:val="' + n.start + '"/></w:lvlOverride>' : '') + '</w:num>';
    }).join('');
    return XML_HEAD + '<w:numbering xmlns:w="' + NS_W + '">' + abs + inst + '</w:numbering>';
  }

  function footnotesXml(list) {
    const sep = '<w:footnote w:type="separator" w:id="-1"><w:p><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr><w:r><w:separator/></w:r></w:p></w:footnote>' +
      '<w:footnote w:type="continuationSeparator" w:id="0"><w:p><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr><w:r><w:continuationSeparator/></w:r></w:p></w:footnote>';
    const notes = list.map(function (f) {
      return '<w:footnote w:id="' + f.id + '"><w:p><w:pPr><w:pStyle w:val="FootnoteText"/></w:pPr>' +
        '<w:r><w:rPr><w:rStyle w:val="FootnoteReference"/></w:rPr><w:footnoteRef/></w:r>' + run({ text: ' ' + f.text }) + '</w:p></w:footnote>';
    }).join('');
    return XML_HEAD + '<w:footnotes xmlns:w="' + NS_W + '" xmlns:r="' + NS_R + '">' + sep + notes + '</w:footnotes>';
  }

  function settingsXml() {
    return XML_HEAD + '<w:settings xmlns:w="' + NS_W + '"><w:zoom w:percent="100"/><w:defaultTabStop w:val="720"/>' +
      '<w:characterSpacingControl w:val="doNotCompress"/><w:updateFields w:val="true"/>' +
      '<w:footnotePr><w:footnote w:id="-1"/><w:footnote w:id="0"/></w:footnotePr>' +
      '<w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat>' +
      '<w:themeFontLang w:val="en-US"/></w:settings>';
  }

  function footerXml(withNumber) {
    const inner = withNumber ? field('PAGE', '1') : '';
    return XML_HEAD + '<w:ftr xmlns:w="' + NS_W + '" xmlns:r="' + NS_R + '">' + para({ style: 'Footer', jc: 'center' }, inner) + '</w:ftr>';
  }

  function coreXml(meta, created) {
    return XML_HEAD + '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" ' +
      'xmlns:dcterms="http://purl.org/dc/terms/" xmlns:dcmitype="http://purl.org/dc/dcmitype/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">' +
      '<dc:title>' + esc(meta.title) + '</dc:title><dc:creator>' + esc(meta.author) + '</dc:creator><cp:lastModifiedBy>' + esc(meta.author) + '</cp:lastModifiedBy>' +
      '<dc:language>en-US</dc:language>' +
      '<dcterms:created xsi:type="dcterms:W3CDTF">' + created + '</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">' + created + '</dcterms:modified></cp:coreProperties>';
  }

  function appXml() {
    return XML_HEAD + '<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes">' +
      '<Application>Alex OS</Application><DocSecurity>0</DocSecurity></Properties>';
  }

  function relsXml(list) {
    return XML_HEAD + '<Relationships xmlns="' + NS_PKG + '">' + list.map(function (r) {
      return '<Relationship Id="' + r.id + '" Type="' + r.type + '" Target="' + esc(r.target) + '"' + (r.external ? ' TargetMode="External"' : '') + '/>';
    }).join('') + '</Relationships>';
  }

  function base64ToBytes(b64) {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  /** Modell aus TC.thesis.build → Dateien {pfad: Uint8Array|String} (zum Testen) */
  docx.files = function (model) {
    const w = new Writer(model);
    const relStyles = w.rel(REL + 'styles', 'styles.xml');
    const relSettings = w.rel(REL + 'settings', 'settings.xml');
    const relNumbering = w.rel(REL + 'numbering', 'numbering.xml');
    const relFootnotes = w.rel(REL + 'footnotes', 'footnotes.xml');
    const relFooter = w.rel(REL + 'footer', 'footer1.xml');
    const relFooterFirst = model.parts.length && model.parts[0].kind === 'title' ? w.rel(REL + 'footer', 'footer2.xml') : null;
    void relStyles; void relSettings; void relNumbering; void relFootnotes;

    let body = '';
    model.parts.forEach(function (p, i) {
      let xml = w.part(p);
      // Ohne Titelblatt beginnt der erste Teil oben auf Seite 1 (kein Seitenumbruch davor)
      if (i === 0 && p.kind !== 'title') xml = xml.replace(/(<w:pStyle w:val="[^"]+"\/>)/, '$1<w:pageBreakBefore w:val="0"/>');
      body += xml;
    });
    if (!body) body = para({}, '');
    // Seite: A4, 2,5 cm Rand, Seitenzahlen ab dem Titelblatt (dort ausgeblendet)
    const sect = '<w:sectPr>' +
      '<w:footerReference w:type="default" r:id="' + relFooter + '"/>' +
      (relFooterFirst ? '<w:footerReference w:type="first" r:id="' + relFooterFirst + '"/>' : '') +
      '<w:pgSz w:w="' + PAGE_W + '" w:h="' + PAGE_H + '"/>' +
      '<w:pgMar w:top="' + MARGIN + '" w:right="' + MARGIN + '" w:bottom="' + MARGIN + '" w:left="' + MARGIN + '" w:header="708" w:footer="567" w:gutter="0"/>' +
      '<w:pgNumType w:start="1"/>' + (relFooterFirst ? '<w:titlePg/>' : '') + '</w:sectPr>';
    const document = XML_HEAD + '<w:document xmlns:w="' + NS_W + '" xmlns:r="' + NS_R + '" ' +
      'xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" ' +
      'xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body>' + body + sect + '</w:body></w:document>';

    const types = XML_HEAD + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/>' +
      '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
      '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>' +
      '<Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/>' +
      '<Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/>' +
      '<Override PartName="/word/footnotes.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footnotes+xml"/>' +
      '<Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>' +
      (relFooterFirst ? '<Override PartName="/word/footer2.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>' : '') +
      '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>' +
      '<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>';

    const files = {
      '[Content_Types].xml': types,
      '_rels/.rels': relsXml([
        { id: 'rId1', type: REL + 'officeDocument', target: 'word/document.xml' },
        { id: 'rId2', type: 'http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties', target: 'docProps/core.xml' },
        { id: 'rId3', type: REL + 'extended-properties', target: 'docProps/app.xml' }
      ]),
      'docProps/core.xml': coreXml(model.meta, String(model.createdAt || new Date().toISOString()).replace(/\.\d+Z$/, 'Z')),
      'docProps/app.xml': appXml(),
      'word/document.xml': document,
      'word/_rels/document.xml.rels': relsXml(w.rels),
      'word/styles.xml': stylesXml(),
      'word/settings.xml': settingsXml(),
      'word/numbering.xml': numberingXml(w.nums),
      'word/footnotes.xml': footnotesXml(w.footnotes),
      'word/footer1.xml': footerXml(true)
    };
    if (relFooterFirst) files['word/footer2.xml'] = footerXml(false);
    for (const m of w.media) files['word/media/' + m.name] = m.bytes;
    return files;
  };

  /** Fertige .docx als Uint8Array */
  docx.build = function (model) {
    const Z = globalThis.TCV.zip;
    const files = docx.files(model);
    const entries = {};
    // [Content_Types].xml zuerst, so erwarten es manche Programme
    for (const name of Object.keys(files)) {
      const v = files[name];
      entries[name] = [typeof v === 'string' ? Z.strToU8(v) : v, { level: /\.(png|jpe?g)$/.test(name) ? 0 : 6 }];
    }
    return Z.zipSync(entries, { mtime: new Date() });
  };

  TC.docx = docx;
})(globalThis.TC = globalThis.TC || {});
