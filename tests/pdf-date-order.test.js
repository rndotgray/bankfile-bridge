'use strict';
// PDF dates such as 02/07/2026 with no day above 12: a Spanish/Portuguese/German date heading or a day-first currency
// means day first, with a warning; otherwise month first, as before. All samples are made up.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPdfReader } = require('./load-core');

const it = (str, x, y, w) => ({ str, x, y, w });
const page = heads => [
  it(heads[0], 40, 700, 30), it(heads[1], 110, 700, 60), it(heads[2], 340, 700, 50), it(heads[3], 430, 700, 50), it(heads[4], 520, 700, 40),
  it('02/07/2026', 40, 680, 45), it('NOMINA EJEMPLO', 110, 680, 80), it('2,400.00', 430, 680, 40), it('3,400.00', 520, 680, 40),
  it('05/07/2026', 40, 664, 45), it('TIENDA 118', 110, 664, 60), it('86.40', 360, 664, 30), it('3,313.60', 520, 664, 40),
  it('11/07/2026', 40, 648, 45), it('LUZ', 110, 648, 30), it('112.35', 360, 648, 30), it('3,201.25', 520, 648, 40)];
const ES = ['Fecha', 'Descripción', 'Retiros', 'Depósitos', 'Saldo'];
const EN = ['Date', 'Description', 'Withdrawals', 'Deposits', 'Balance'];
const dates = r => JSON.parse(JSON.stringify(r.rows.map(x => x.date)));
const warned = r => r.warnings.some(w => /Dates are ambiguous/.test(w));

test('PDF: "Fecha" heading reads ambiguous dates day first and warns', () => {
  const r = loadPdfReader().extract([page(ES)], { dateOrder: 'auto' });
  assert.deepEqual(dates(r), ['2026-07-02', '2026-07-05', '2026-07-11']);
  assert.equal(r.dateOrder, 'DMY');
  assert.ok(r.dateOrderHinted);
  assert.ok(warned(r));
});
test('PDF: a day-first currency (MXN) reads ambiguous dates day first under an English heading', () => {
  const r = loadPdfReader().extract([page(EN)], { dateOrder: 'auto', currency: 'MXN' });
  assert.deepEqual(dates(r), ['2026-07-02', '2026-07-05', '2026-07-11']);
  assert.ok(warned(r));
});
test('PDF: English heading and USD stay month first, with no new warning', () => {
  const r = loadPdfReader().extract([page(EN)], { dateOrder: 'auto', currency: 'USD' });
  assert.deepEqual(dates(r), ['2026-02-07', '2026-05-07', '2026-11-07']);
  assert.ok(!r.dateOrderHinted);
});
test('PDF: a date order chosen by the user wins over the heading', () => {
  const r = loadPdfReader().extract([page(ES)], { dateOrder: 'MDY', currency: 'MXN' });
  assert.deepEqual(dates(r), ['2026-02-07', '2026-05-07', '2026-11-07']);
  assert.ok(!warned(r));
});
