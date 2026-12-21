'use strict';
// A corporate-statement layout with two date columns, "Booking Date" and "Value Date" (the shape of a sample page in a
// bank's public report guide). The posted date is the booking date, whichever side it is on; "Transaction date" in the
// options gives the other column. All amounts and references are made up.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPdfReader } = require('./load-core');

const it = (str, x, y, w) => ({ str, x, y, w: w || str.length * 5 });
const plain = v => JSON.parse(JSON.stringify(v));
const ROWS = [['04/02/2026', '04/03/2026', 'TEST-C01 Receipt', '', '2,350.00', '12,350.00'],
  ['04/10/2026', '04/13/2026', 'TEST-C05 Payroll', '1,200.00', '', '11,150.00'],
  ['04/30/2026', '04/30/2026', 'TEST-C10 Transfer', '800.00', '', '10,350.00']];

function page(valueFirst) {
  const [h1, h2] = valueFirst ? ['Value Date', 'Booking Date'] : ['Booking Date', 'Value Date'];
  const p = [it('Statement Date Range: 01 Apr 2026 to 30 Apr 2026', 40, 740),
    it(h1, 40, 700), it(h2, 105, 700), it('Description', 170, 700), it('Debit', 375, 700), it('Credit', 445, 700), it('Running Balance', 485, 700)];
  ROWS.forEach(([bk, vd, desc, dr, cr, bal], i) => {
    const y = 688 - 12 * i;
    p.push(it(valueFirst ? vd : bk, 40, y), it(valueFirst ? bk : vd, 105, y), it(desc, 170, y));
    if (dr) p.push(it(dr, 400 - dr.length * 5, y));
    if (cr) p.push(it(cr, 470 - cr.length * 5, y));
    p.push(it(bal, 560 - bal.length * 5, y));
  });
  return p;
}

for (const valueFirst of [false, true]) {
  const name = valueFirst ? 'value date first' : 'booking date first';
  test(`PDF: booking date is the posted date (${name})`, () => {
    const r = loadPdfReader().extract([page(valueFirst)], {});
    assert.deepEqual(plain(r.rows.map(x => [x.date, x.desc, x.debit, x.credit])), [
      ['2026-04-02', 'TEST-C01 Receipt', '', '2350.00'],
      ['2026-04-10', 'TEST-C05 Payroll', '1200.00', ''],
      ['2026-04-30', 'TEST-C10 Transfer', '800.00', '']]);
  });
  test(`PDF: "Transaction date" picks the value date (${name})`, () => {
    const r = loadPdfReader().extract([page(valueFirst)], { dateColumn: 'transaction' });
    assert.deepEqual(plain(r.rows.map(x => x.date)), ['2026-04-03', '2026-04-13', '2026-04-30']);
  });
}
