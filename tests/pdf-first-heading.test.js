'use strict';
// v0.2.39: the heading above the first table decides the sign too, a minus under "Purchases" is money back,
// and a date that arrives one word at a time is read. All data is made up.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPdfReader } = require('./load-core');
const it = (str, x, y, w) => ({ str, x, y, w: w || str.length * 6 });
const head = (title, y) => [it(title, 60, y), it('Date', 60, y - 12), it('Description', 145, y - 12), it('Amount', 505, y - 12, 36)];
const row = (d, n, a, y) => [it(d, 60, y), it(n, 145, y), it(a, 541 - a.length * 6, y)];
const top = it('Statement period June 1, 2026 through June 30, 2026', 60, 760);
const amounts = items => Array.from(loadPdfReader().extract([[top, ...items]]).rows, r => r.amount);

test('the heading of the first table says money out', () => {
  assert.deepEqual(amounts([...head('Withdrawals and Subtractions', 700), ...row('06/06', 'CHECK 1021', '2,911.13', 670), ...row('06/19', 'GROCERY', '32.10', 655)]), ['-2911.13', '-32.10']);
});
test('a table that prints its own signs keeps them', () => {
  assert.deepEqual(amounts([...head('Debit card transactions', 700), ...row('06/06', 'SHOP', '-20.00', 670), ...row('06/07', 'SHOP', '-21.00', 655), ...row('06/19', 'REFUND', '5.00', 640)]), ['-20.00', '-21.00', '5.00']);
});
test('a card with minus payments: payments and refunds in, purchases out', () => {
  assert.deepEqual(amounts([...head('Payments and Other Credits', 700), ...row('06/06', 'PAYMENT THANK YOU', '-500.00', 670),
    it('Purchases', 60, 640), ...row('06/07', 'SHOP', '20.00', 625), ...row('06/08', 'SHOP', '21.00', 610), ...row('06/19', 'SHOP RETURN', '-5.00', 595)]), ['500.00', '-20.00', '-21.00', '5.00']);
});
test('a date in three pieces', () => {
  const line = (d, n, a, y) => [it('Jun', 60, y, 18), it(d + ',', 82.5, y, d.length * 6 + 6), it('2026', 82.5 + d.length * 6 + 10.5, y, 24), it(n, 200, y), it(a, 541 - a.length * 6, y)];
  const r = loadPdfReader().extract([[top, it('Date', 60, 700), it('Description', 200, 700), it('Amount', 505, 700, 36), ...line('3', 'GAS', '-1.00', 680), ...line('15', '2026 DUES', '-2.00', 665)]]);
  assert.deepEqual(Array.from(r.rows, x => [x.date, x.desc].join()), ['2026-06-03,GAS', '2026-06-15,2026 DUES']);
});
