'use strict';
// The free version stops after 10 transactions. With exactly 10 the whole file was converted, so it must not say
// "only the first 10 transactions were converted"; with 11 it must.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadCore } = require('./load-core');

const csv = n => 'Date,Description,Amount\n' + Array.from({ length: n }, (_, i) => `2026-04-${String(i + 1).padStart(2, '0')},Item ${i + 1},-1.00`).join('\n') + '\n';

test('free limit: exactly 10 transactions are converted without the "only the first" note', () => {
  const r = loadCore().convert(csv(10), { maxRows: 10 });
  assert.equal(r.transactions.length, 10);
  assert.ok(!r.warnings.some(w => /only the first/.test(w)), r.warnings.join(' | '));
  assert.equal(r.meta.truncated, false);
});

test('free limit: 11 transactions give 10 and the note', () => {
  const r = loadCore().convert(csv(11), { maxRows: 10 });
  assert.equal(r.transactions.length, 10);
  assert.ok(r.warnings.some(w => /only the first 10 of \d+ transactions were converted/.test(w)));
  assert.equal(r.meta.truncated, true);
});

test('free limit: rows after the 10th without a date (a totals line) do not count as more transactions', () => {
  const r = loadCore().convert(csv(10) + 'Total,,-10.00\n', { maxRows: 10 });
  assert.ok(!r.warnings.some(w => /only the first/.test(w)), r.warnings.join(' | '));
});
