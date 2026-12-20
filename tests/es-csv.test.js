const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { loadCore } = require('./load-core');
const B = loadCore();
test('Spanish column names in a CSV (Fecha operación, Concepto, Cargo, Abono, Saldo; decimal commas)', () => {
  const r = B.convert(fs.readFileSync(path.join(__dirname, 'fixtures', 'es-cargo-abono.csv'), 'utf8'), {});
  assert.deepEqual({ ...r.meta.mapping }, { txdate: 0, desc: 2, debit: 3, credit: 4, balance: 5 });
  assert.equal(r.meta.dateOrder, 'DMY');
  assert.deepEqual([...r.transactions].map(t => t.amount), [240000, -8640, -11235, 1500]);
  assert.equal(r.meta.endingBalance, 321625);
});
