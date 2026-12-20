'use strict';
// Combining files: the same transaction written differently in two downloads should come in once. All samples are made up.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { loadCore } = require('./load-core');
const { evaluate } = require('./merge-similar-eval');

const B = loadCore();
const DIR = path.join(__dirname, 'fixtures', 'batch-similar');
const read = f => fs.readFileSync(path.join(DIR, f), 'utf8');

test('comparing descriptions: same words 2, cut off or nearly the same 1, a different merchant 0', () => {
  for (const [a, b, want] of [
    ['COFFEE CART', 'Coffee Cart', 2], ['POWER UTILITY', 'ACH DEBIT POWER UTILITY PPD 0098812', 2], ['GROCERY MART 0412', 'GROCERY MART #0412', 2],
    ['SHELL OIL 57442', 'POS PURCHASE SHELL*OIL*57442', 2], ['AMAZON MARKETPLACE SEATTLE WA', 'AMAZON MARKETPLACE SEA', 1],
    ['NETFLIX.COM', 'NETFLIX.COM ADDON', 1], ['COFFEE CART', 'CORNER BAKERY', 0], ['NETFLIX.COM', 'SQ *NETF', 0], ['PAYROLL EXAMPLE CO', 'CARD PURCHASE', 0]])
    assert.equal(B.descMatch(a, b), want, `${a} / ${b}`);
});

test('two sample statements: a differently written transaction comes in once; a different one with the same date and amount stays', () => {
  const r = [B.convert(read('statement-1.csv'), {}), B.convert(read('statement-2.csv'), {})];
  const names = ['statement-1.csv', 'statement-2.csv'];
  const exact = B.mergeResults(r, names), sim = B.mergeResults(r, names, { similar: true });
  assert.equal(exact.transactions.length, 13, 'exact matching only: 6 + 7, no overlap found');
  const descs = [...sim.transactions].map(t => t.desc);
  // the 4 recognizable ones (power, Amazon, Coffee, Bakery) come in once
  assert.equal(sim.transactions.length, 9, descs.join(' / '));
  assert.equal(sim.meta.similar.length, 4);
  // NETFLIX.COM in the first file, NETFLIX.COM ADDON and SQ *NETF in the second: no single match, so none is merged
  assert.deepEqual(descs.filter(d => /NETF/.test(d)).sort(), ['NETFLIX.COM', 'NETFLIX.COM ADDON', 'SQ *NETF']);
  assert.match([...sim.warnings].join(' '), /4 transaction\(s\) with the same date and amount but a differently written description were treated as the same/);
  assert.match([...sim.warnings].join(' '), /"Coffee Cart" \(statement-2\.csv\) = "COFFEE CART" \(statement-1\.csv\)/);
  assert.equal(sim.meta.total, exact.meta.total - (-8000 - 2399 - 450 - 450));
});

test('two identical transactions inside one file are not merged into one', () => {
  const a = B.convert('Date,Description,Amount\n10/13/2026,PARKING METER,-2.00\n10/14/2026,X,-1.00\n', {});
  const b = B.convert('Date,Description,Amount\n10/13/2026,Parking Meter,-2.00\n10/13/2026,PARKING METER,-2.00\n10/15/2026,Y,-1.00\n', {});
  const m = B.mergeResults([a, b], ['a', 'b'], { similar: true });
  assert.equal([...m.transactions].filter(t => /parking/i.test(t.desc)).length, 2, 'twice in the second file: one matches the first file, the other is a separate transaction');
});

test('50 made-up statement pairs: recognizable variants mostly come in once, and no separate transactions are merged', () => {
  const s = evaluate(50);
  assert.ok(s.exact.dupes > 400, `duplicates with exact matching: ${s.exact.dupes}`);
  // "renamed" and "other" leave nothing in the description to match on, so they may stay
  const hopeless = s.byKind.other.stillTwice + s.byKind.renamed.stillTwice;
  assert.ok(s.similar.dupes - hopeless < s.exact.dupes / 10, `${s.similar.dupes} − ${hopeless} / ${s.exact.dupes}`);
  assert.equal(s.similar.lost, 0);
  assert.equal(s.exact.lost, 0);
  for (const k of ['case', 'pos', 'ref', 'ach', 'punct', 'hash', 'date', 'cut']) assert.ok(s.byKind[k].stillTwice / s.byKind[k].n < 0.15, `${k}: ${JSON.stringify(s.byKind[k])}`);
});
