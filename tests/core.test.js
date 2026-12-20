// Run the converter on 5 unusual bank CSVs and on the 3 files in samples/.
//   node --test tests/
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { loadCore } = require('./load-core');
const { validateQfx } = require('./validate-qfx');
const CASES = require('./cases');

const B = loadCore();
const FIX = path.join(__dirname, 'fixtures');
const SAMPLES = path.join(__dirname, '..', 'samples');
const NOW = new Date(Date.UTC(2026, 11, 20, 0, 0, 0));
const iso = d => `${d.y}-${String(d.m).padStart(2, '0')}-${String(d.d).padStart(2, '0')}`;
const read = f => fs.readFileSync(path.join(FIX, f), 'utf8');

for (const c of CASES) {
  test(`${c.file}: ${c.note}`, () => {
    const r = B.convert(read(c.file), { currency: c.currency });
    assert.equal(r.meta.delimiter, c.delimiter);
    assert.equal(r.meta.count, c.count);
    assert.equal(r.meta.total, c.total);
    assert.equal(r.meta.endingBalance, c.ending);
    assert.equal(r.skipped.length, 0);
    assert.deepEqual([...r.warnings], [], 'no warnings');
    const t0 = r.transactions[0], tn = r.transactions[r.transactions.length - 1];
    assert.deepEqual([iso(t0.date), t0.amount, t0.desc], c.first);
    assert.deepEqual([iso(tn.date), tn.amount, tn.desc], c.last);
  });

  test(`${c.file}: the QFX passes the checker and matches the expected file`, () => {
    const r = B.convert(read(c.file), { currency: c.currency });
    const qfx = B.toOFX(r, 'qfx', { currency: c.currency, id: '1234' }, NOW);
    const problems = validateQfx(qfx);
    assert.deepEqual(problems, [], problems.join('; '));
    assert.equal(qfx, fs.readFileSync(path.join(FIX, 'expected', c.file.replace(/\.csv$/, '.qfx')), 'utf8'));
  });

  test(`${c.file}: QuickBooks Online 3-column CSV`, () => {
    const r = B.convert(read(c.file), { currency: c.currency });
    const out = B.toQBOnlineCSV(r, 'DMY', c.currency).split('\r\n');
    assert.equal(out[0], 'Date,Description,Amount');
    assert.equal(out.length, c.count + 2); // header + rows + final empty line
    const sum = out.slice(1, -1).reduce((s, l) => s + Math.round(Number(l.split(',').pop()) * 100), 0);
    assert.equal(sum, c.total);
  });
}

test('the same file with commas instead of the original separator gives the same result', () => {
  for (const c of CASES.filter(x => x.delimiter !== ',')) {
    const text = read(c.file);
    const asComma = B.parseCSV(text, c.delimiter).map(r => r.map(f => /[",]/.test(f) ? '"' + f.replace(/"/g, '""') + '"' : f).join(',')).join('\n');
    const a = B.convert(text, { currency: c.currency }), b = B.convert(asComma, { currency: c.currency });
    assert.equal(b.meta.total, a.meta.total, c.file);
    assert.equal(b.meta.count, a.meta.count, c.file);
  }
});

test('the 3 files in samples/ still convert as before', () => {
  const s = f => fs.readFileSync(path.join(SAMPLES, f), 'utf8');
  const us = B.convert(s('checking-us.csv'));
  assert.equal(us.meta.count, 5); assert.equal(us.meta.endingBalance, 385343);
  const card = B.convert(s('card-positive-purchases.csv'), { invertSign: true });
  assert.equal(card.meta.count, 4);
  assert.ok(card.transactions.some(t => t.amount === 15000), 'payment +150.00');
  assert.equal(card.transactions.filter(t => t.amount < 0).length, 3);
  const dc = B.convert(s('debit-credit-columns.csv'));
  assert.equal(dc.meta.count, 4); assert.equal(dc.meta.total, -72649);
});

test('a "Dr / Cr" header with spaces around the slash is read as the DR/CR column', () => {
  assert.equal(B.analyze('Date,Description,Amount,Dr / Cr\n05/01/2026,x,10.00,DR\n').map.indicator, 3);
  const r = B.convert('Date,Description,Amount,Dr / Cr\n05/01/2026,x,10.00,DR\n06/01/2026,y,5.00,CR\n');
  assert.deepEqual([...r.transactions.map(t => t.amount)], [-1000, 500]);
});

test('French and Swiss German column names', () => {
  assert.deepEqual({ ...B.analyze('Date;Libellé;Débit;Crédit;Solde\n01/02/2026;a;1,00;;5,00\n').map },
    { txdate: 0, desc: 1, debit: 2, credit: 3, balance: 4 });
  assert.deepEqual({ ...B.analyze('Datum|Buchungstext|Belastung|Gutschrift|Saldo\n01.02.26|a|1.00||5.00\n').map },
    { txdate: 0, desc: 1, debit: 2, credit: 3, balance: 4 });
});

test('dates with month names (05-Jan-2026) are not reported as ambiguous', () => {
  assert.deepEqual({ ...B.detectDateOrder(['05-Jan-2026', '07-Feb-2026'], 'MDY') }, { order: 'MDY', ambiguous: false });
  assert.equal(B.detectDateOrder(['05/01/2026', '07/02/2026'], 'MDY').ambiguous, true); // numeric dates still are
});

test('amount formats', () => {
  const cases = [
    ['1,25,000.00', false, 12500000], ['1.150,00-', true, -115000], ['−1\u202f020,00', true, -102000],
    ['2\u00a0480,00', true, 248000], ["2'150.00", false, 215000], ['£1,234.56', false, 123456], ['(12.50)', false, -1250],
  ];
  for (const [s, comma, want] of cases) assert.equal(B.parseAmount(s, comma, 2), want, s);
});

test('date formats', () => {
  const cases = [['05-01-2026', 'DMY', '2026-01-05'], ['05-Jan-2026', 'MDY', '2026-01-05'], ['01.05.26', 'DMY', '2026-05-01'],
    ['31.03.2026', 'DMY', '2026-03-31'], ['31/02/2026', 'DMY', null]];
  for (const [s, o, want] of cases) { const d = B.parseDate(s, o); assert.equal(d ? iso(d) : null, want, s); }
});
