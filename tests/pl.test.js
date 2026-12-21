'use strict';
// Polish statements: column names (Data operacji, Data księgowania, Opis operacji, Tytuł, Kwota, Obciążenia, Uznania, Saldo),
// dd.mm.yyyy dates, "2 400,00" amounts and PLN. The PDF sample is tested in pdf-languages.test.js. All samples are made up.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { loadCore, HTML } = require('./load-core');
const B = loadCore();
const read = f => fs.readFileSync(path.join(__dirname, 'fixtures', f), 'utf8');

test('Polish CSV with one signed Kwota column, Tytuł as the memo and a Waluta column', () => {
  const r = B.convert(read('pl-kwota.csv'), { currency: 'PLN' });
  assert.deepEqual({ ...r.meta.mapping }, { txdate: 0, postdate: 1, desc: 2, memo: 3, amount: 4, currency: 5, balance: 6 });
  assert.equal(r.meta.dateOrder, 'DMY');
  assert.deepEqual([...r.transactions].map(t => t.amount), [240000, -8640, -11235, 1500]);
  assert.equal(r.meta.endingBalance, 321625);
});
test('Polish CSV with Obciążenia and Uznania columns', () => {
  const r = B.convert(read('pl-obciazenia-uznania.csv'), { currency: 'PLN' });
  assert.deepEqual({ ...r.meta.mapping }, { txdate: 0, desc: 1, debit: 2, credit: 3, balance: 4 });
  assert.deepEqual([...r.transactions].map(t => t.amount), [240000, -8640, -11235, 1500]);
});
test('headings that start with # ("#Data operacji") are read like the plain names', () => {
  const r = B.convert(read('pl-hash-headings.csv'), { currency: 'PLN' });
  assert.deepEqual({ ...r.meta.mapping }, { txdate: 0, postdate: 1, desc: 2, memo: 3, amount: 4, currency: 5, balance: 6 });
  assert.deepEqual([...r.transactions].map(t => t.amount), [240000, -8640, -11235, 1500]);
});
test('PLN is in the currency list and the OFX says PLN', () => {
  assert.match(fs.readFileSync(HTML, 'utf8'), /<option>PLN<\/option>/);
  const r = B.convert(read('pl-kwota.csv'), { currency: 'PLN' });
  const ofx = B.toOFX(r, 'ofx', { currency: 'PLN' });
  assert.match(ofx, /<CURDEF>PLN/);
  assert.match(ofx, /<TRNAMT>-86.40/);
});
