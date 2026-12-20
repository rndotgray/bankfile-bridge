// PDF reading: text that is not visible on the page must not become transactions. Runs without pdf.js:
// the tests build text items (as getTextContent gives them) and operator lists (as getOperatorList gives them).
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPdfReader } = require('./load-core');

const P = loadPdfReader();
// The same names as pdf.js OPS. The numbers don't matter (the reader looks them up by name)
const NAMES = ['save', 'restore', 'transform', 'setFillRGBColor', 'setFillGray', 'setFillColorN', 'setFillColor', 'setGState',
  'setTextRenderingMode', 'setFont', 'setCharSpacing', 'setWordSpacing', 'setHScale', 'setLeading', 'beginText', 'endText',
  'setTextMatrix', 'moveText', 'setLeadingMoveText', 'nextLine', 'showText', 'showSpacedText', 'nextLineShowText',
  'nextLineSetSpacingShowText', 'constructPath', 'fill', 'eoFill', 'fillStroke', 'eoFillStroke', 'closeFillStroke',
  'closeEOFillStroke', 'endPath', 'paintImageXObject', 'paintInlineImageXObject', 'paintImageXObjectRepeat',
  'paintInlineImageXObjectGroup', 'paintJpegXObject', 'paintFormXObjectBegin', 'paintFormXObjectEnd'];
const OPS = Object.fromEntries(NAMES.map((n, i) => [n, i + 1]));
const VIEW = [0, 0, 612, 792];

// A small builder for operator lists
function ops() {
  const fnArray = [], argsArray = [];
  const o = {
    op(name, args) { fnArray.push(OPS[name]); argsArray.push(args || null); return o; },
    color(r, g, b) { return o.op('setFillRGBColor', new Uint8ClampedArray([r, g, b])); }, // as in pdf.js, the argument itself is the colour
    text(x, y, s) { return o.op('beginText').op('setFont', ['F1', 9]).op('setTextMatrix', [1, 0, 0, 1, x, y]).op('showText', [[...s].map(c => ({ unicode: c, width: 500, isSpace: c === ' ' }))]).op('endText'); },
    box(x, y, w, h) { return o.op('constructPath', [[19], [x, y, w, h], [x, y, x + w, y + h]]).op('eoFill'); },
    picture(x, y, w, h, name) { return o.op('save').op('transform', [w, 0, 0, h, x, y]).op('paintImageXObject', [name || 'img1', 10, 10]).op('restore'); },
    list: { fnArray, argsArray },
  };
  return o;
}
const item = (str, x, y, size = 9) => ({ str, transform: [size, 0, 0, size, x, y], width: str.length * size * 0.5, height: size });
const visible = (items, o) => P.visibleItems(items, o.list, OPS, VIEW);
const strs = v => [...v.items].map(i => i.str).filter(s => s.trim()); // copy: the array comes from another realm

test('black text is read', () => {
  const o = ops().color(0, 0, 0).text(40, 600, '07/02').text(95, 600, 'COFFEE');
  const v = visible([item('07/02', 40, 600), item('COFFEE', 95, 600)], o);
  assert.deepEqual(strs(v), ['07/02', 'COFFEE']);
  assert.deepEqual({ ...v.hidden }, {});
});

test('white text on the white page is left out; white text on a dark band (a table header) is read', () => {
  const o = ops().color(26, 46, 92).box(35, 668, 542, 16).color(255, 255, 255).text(40, 672, 'Date').text(40, 600, 'SECRET');
  const v = visible([item('Date', 40, 672), item('SECRET', 40, 600)], o);
  assert.deepEqual(strs(v), ['Date']);
  assert.equal(v.hidden['the same colour as the background'], 1);
});

test('text the same colour as a light band under it is left out', () => {
  const o = ops().color(235, 240, 247).box(35, 596, 542, 14).color(236, 240, 246).text(40, 600, 'SECRET').color(0, 0, 0).text(95, 600, 'SHOWN');
  const v = visible([item('SECRET', 40, 600), item('SHOWN', 95, 600)], o);
  assert.deepEqual(strs(v), ['SHOWN']);
});

test('text with render mode 3 (invisible) or opacity 0 is left out', () => {
  const o = ops().color(0, 0, 0).op('save').op('setTextRenderingMode', [3]).text(40, 600, 'OCR').op('restore')
    .op('save').op('setGState', [[['ca', 0]]]).text(40, 580, 'CLEAR').op('restore').text(40, 560, 'SHOWN');
  const v = visible([item('OCR', 40, 600), item('CLEAR', 40, 580), item('SHOWN', 40, 560)], o);
  assert.deepEqual(strs(v), ['SHOWN']);
  assert.equal(v.hidden.invisible, 2);
});

test('the render mode is graphics state, so restore puts it back', () => {
  const o = ops().op('save').op('setTextRenderingMode', [3]).op('restore').text(40, 600, 'SHOWN');
  assert.deepEqual(strs(visible([item('SHOWN', 40, 600)], o)), ['SHOWN']);
});

test('text covered by a box or picture painted after it is left out; bands and background pictures painted before it do not matter', () => {
  const o = ops().color(240, 240, 240).box(35, 596, 542, 14).picture(0, 0, 612, 792, 'bg')
    .color(0, 0, 0).text(40, 600, 'UNDERBOX').color(255, 255, 255).box(35, 596, 200, 14)
    .color(0, 0, 0).text(40, 580, 'UNDERPIC').picture(35, 576, 200, 14, 'cover')
    .text(300, 600, 'SHOWN');
  const v = visible([item('UNDERBOX', 40, 600), item('UNDERPIC', 40, 580), item('SHOWN', 300, 600)], o);
  assert.deepEqual(strs(v), ['SHOWN']);
  assert.equal(v.hidden['covered by a box or picture'], 2);
});

test('text under a see-through highlight painted after it is read', () => {
  const o = ops().color(0, 0, 0).text(40, 600, 'MARKED').op('save').op('setGState', [[['ca', 0.35]]]).color(255, 240, 50).box(35, 596, 542, 14).op('restore');
  assert.deepEqual(strs(visible([item('MARKED', 40, 600)], o)), ['MARKED']);
});

test('text outside the page and tiny text are left out', () => {
  const o = ops().color(0, 0, 0).text(-300, 600, 'LEFT').text(40, 900, 'ABOVE').op('setFont', ['F1', 0.2]).text(40, 500, 'TINY');
  const v = visible([item('LEFT', -300, 600), item('ABOVE', 40, 900), item('TINY', 40, 500, 0.2)], o);
  assert.deepEqual(strs(v), []);
  assert.equal(v.hidden['outside the page'], 2);
  assert.equal(v.hidden['too small to read'], 1);
});

test('the same text drawn twice in the same place (to look bold) is read once', () => {
  const o = ops().color(0, 0, 0).text(40, 600, 'RENT').text(40.2, 600, 'RENT').text(40, 584, 'RENT');
  const v = visible([item('RENT', 40, 600), item('RENT', 40.2, 600), item('RENT', 40, 584)], o);
  assert.deepEqual(strs(v), ['RENT', 'RENT']);
  assert.equal(v.hidden['drawn twice in the same place'], 1);
});

test('colours given as "#rrggbb" or as numbers from 0 to 1 are read', () => {
  const hex = { fnArray: [OPS.setFillRGBColor, ...ops().text(40, 600, 'A').list.fnArray], argsArray: [['#ffffff'], ...ops().text(40, 600, 'A').list.argsArray] };
  assert.deepEqual(P.visibleItems([item('A', 40, 600)], hex, OPS, VIEW).items.filter(i => i.str.trim()).length, 0);
  const unit = { fnArray: [OPS.setFillRGBColor, ...ops().text(40, 600, 'A').list.fnArray], argsArray: [[1, 1, 1], ...ops().text(40, 600, 'A').list.argsArray] };
  assert.equal(P.visibleItems([item('A', 40, 600)], unit, OPS, VIEW).items.filter(i => i.str.trim()).length, 0);
});

test('text drawn by one operator keeps its drawing state when pdf.js splits it into several items', () => {
  // "07/06 SECRET" drawn white by one operator, split by pdf.js into "07/06" and "SECRET"
  const o = ops().color(255, 255, 255).text(40, 600, '07/06      SECRET').color(0, 0, 0).text(40, 580, 'SHOWN');
  const v = visible([item('07/06', 40, 600), item('SECRET', 95, 600), item('SHOWN', 40, 580)], o);
  assert.deepEqual(strs(v), ['SHOWN']);
});

test('only pictures with no text on them are returned as unreadable pictures', () => {
  const o = ops().picture(35, 600, 542, 14, 'row').picture(35, 500, 542, 14, 'withtext').color(0, 0, 0).text(40, 503, 'ON TOP').picture(500, 700, 20, 20, 'icon');
  const v = visible([item('ON TOP', 40, 503)], o);
  assert.deepEqual([...v.pictures].map(p => p.name), ['row']);
});

test('pictures in the transaction table are reported; pictures above the header (logos) are not', () => {
  const page = [{ str: 'Date', x: 40, y: 672, w: 20 }, { str: 'Description', x: 95, y: 672, w: 50 }, { str: 'Amount', x: 380, y: 672, w: 30 }];
  page.hidden = { invisible: 3 };
  page.pictures = [{ x0: 35, y0: 600, x1: 577, y1: 614 }, { x0: 450, y0: 700, x1: 600, y1: 740 }];
  const notes = P.pdfNotes([page]);
  assert.equal(notes.length, 2);
  assert.match(notes[0], /Left out 3 piece\(s\) of text .*3 invisible/);
  assert.match(notes[1], /picture\(s\) \(page 1: 1\)/);
});

test('without an operator list (the old call), all text is read', () => {
  const v = P.visibleItems([item('A', 40, 600), item('B', 40, 580)], null, null, VIEW);
  assert.deepEqual(strs(v), ['A', 'B']);
});
