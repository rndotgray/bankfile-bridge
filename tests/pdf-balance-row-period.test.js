'use strict';
// A savings statement whose period is only in the table: "Opening Balance 01/01/2013" and "Closing Balance 03/31/2013".
// Above the table there is an "as of" date and an older "Since you became a Saver on ..." date (the layout of a bank's
// public sample statement). The QFX period should run from the opening balance date, not from the first transaction.
// All amounts are made up.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadCore, loadPdfReader } = require('./load-core');

const it = (str, x, y, w) => ({ str, x, y, w: w || str.length * 6 });
const plain = v => JSON.parse(JSON.stringify(v));

const page = [
  it('Your Savings Summary as of 03/31/2013', 60, 760),
  it('Since you became a Saver on 12/18/2006', 60, 740),
  it('Date', 60, 400), it('Description', 145, 400), it('Amount', 400, 400), it('Balance', 500, 400),
  it('Opening Balance', 145, 390), it('01/01/2013', 60, 390), it('$1,186.93', 494, 390),
  it('01/31/2013', 60, 380), it('Monthly Interest Paid', 145, 380), it('$2.49', 418, 380), it('$1,189.42', 494, 380),
  it('02/28/2013', 60, 370), it('Monthly Interest Paid', 145, 370), it('$2.25', 418, 370), it('$1,191.67', 494, 370),
  it('03/31/2013', 60, 360), it('Monthly Interest Paid', 145, 360), it('$2.50', 418, 360), it('$1,194.17', 494, 360),
  it('Closing Balance', 145, 350), it('03/31/2013', 60, 350), it('$1,194.17', 494, 350),
];
// the same, with the balance-row date written after the words instead of in the date column
const page2 = page.map(x => x.str === '01/01/2013' ? it('01/01/2013', 250, 390) : x);

for (const [name, p] of [['date in the date column', page], ['date after the words', page2]]) {
  test(`PDF: opening and closing balance rows give the statement period (${name})`, () => {
    const r = loadPdfReader().extract([p], {});
    assert.deepEqual(plain(r.rows.map(x => [x.date, x.desc, x.amount])), [
      ['2013-01-31', 'Monthly Interest Paid', '2.49'],
      ['2013-02-28', 'Monthly Interest Paid', '2.25'],
      ['2013-03-31', 'Monthly Interest Paid', '2.50']]);
    assert.equal(r.periodStartISO, '2013-01-01');
    assert.equal(r.periodEndISO, '2013-03-31');
    const B = loadCore();
    const res = B.convert(r.csv, { periodStart: r.periodStartISO, periodEnd: r.periodEndISO, currency: 'USD' });
    const qfx = B.toOFX(res, 'qfx', { id: '1234', bankId: '000000000', type: 'SAVINGS', currency: 'USD', org: 'X', fid: '1', intuBid: '1' });
    assert.match(qfx, /<DTSTART>20130101/);
    assert.match(qfx, /<DTEND>20130331/);
  });
}

test('PDF: without balance rows the period still comes from the text above the table', () => {
  const p = [it('Statement period: June 1, 2026 through June 30, 2026', 60, 760),
    it('Date', 60, 400), it('Description', 145, 400), it('Amount', 400, 400),
    it('06/10', 60, 390), it('Coffee', 145, 390), it('-3.00', 412, 390)];
  const r = loadPdfReader().extract([p], {});
  assert.equal(r.periodStartISO, '2026-06-01');
  assert.equal(r.periodEndISO, '2026-06-30');
});
