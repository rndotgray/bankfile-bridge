'use strict';
// A row whose date and amount stand level with the middle of a two-line description, as in a bank's published sample
// (the positions are the bank's, the text is made up).
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPdfReader } = require('./load-core');
const it = (str, x, y, w) => ({ str, x, y, w: w || str.length * 4.5 });
const money = (v, right, y) => it(v, right - v.length * 4.5, y);
const page = heading => [it('Statement period 02/13/2026 - 03/12/2026', 43.2, 900), it('Date', 43.2, 300), ...(heading ? [it(heading, 68.4, 300)] : []), it('Withdrawals', 430, 300), it('Balance', 530, 300),
  it('2/15', 43.2, 258), it('CHECK 1230', 68.4, 258), money('67.23', 479, 258), money('900.00', 561, 258),
  it('DBT CRD 02/15/26 SHOP ONE ANYTOWN FL', 68.4, 247.8), it('2/16', 43.2, 242.3), money('50.43', 479, 242.3), money('849.57', 561, 242.3), it('C#0000', 68.4, 236.8),
  it('2/16', 43.2, 226.5), it('INSURANCE', 68.4, 226.5), money('10.00', 479, 226.5), money('839.57', 561, 226.5),
  it('DBT CRD 02/23/26 SHOP TWO', 68.4, 35), it('2/24', 43.2, 29.5), money('32.35', 479, 29.5), money('807.22', 561, 29.5), it('C#0000', 68.4, 24),
  it('CARD PURCHASE', 68.4, 15), it('2/24', 43.2, 9.5), money('100.28', 479, 9.5), money('706.94', 561, 9.5), it('C#0000', 68.4, 4)];
for (const heading of ['Description', 'Activity', '']) test(`both lines go to their own row (heading: "${heading}")`, () => {
  const r = loadPdfReader().extract([page(heading)]);
  assert.deepEqual(Array.from(r.rows, x => `${x.date} ${x.debit} ${x.desc}`), ['2026-02-15 67.23 CHECK 1230', '2026-02-16 50.43 DBT CRD 02/15/26 SHOP ONE ANYTOWN FL C#0000',
    '2026-02-16 10.00 INSURANCE', '2026-02-24 32.35 DBT CRD 02/23/26 SHOP TWO C#0000', '2026-02-24 100.28 CARD PURCHASE C#0000']);
});
test('lines the same distance apart: a row without a description of its own takes the line above it', () => {
  const r = loadPdfReader().extract([[it('Statement period 02/13/2026 - 03/12/2026', 43.2, 900), it('Date', 43.2, 300), it('Description', 68.4, 300), it('Withdrawals', 430, 300),
    it('2/15', 43.2, 280), it('CHECK 1230', 68.4, 280), money('67.23', 479, 280), it('SHOP ONE', 68.4, 270), it('2/16', 43.2, 260), money('50.43', 479, 260), it('C#0000', 68.4, 250),
    it('SHOP TWO', 68.4, 240), it('2/17', 43.2, 230), money('1.00', 479, 230), it('C#0001', 68.4, 220)]]);
  assert.deepEqual(Array.from(r.rows, x => x.desc), ['CHECK 1230', 'SHOP ONE C#0000', 'SHOP TWO C#0001']);
});
test('without a Description heading: a date inside the text stays, a footer below the table is not part of it', () => {
  const r = loadPdfReader().extract([[it('Statement period 02/13/2026 - 03/12/2026', 43.2, 900), it('Date', 43.2, 300), it('Activity', 100, 300), it('Amount', 430, 300),
    it('02/15', 43.2, 280), it('CARD PURCHASE', 100, 280), it('02/14', 163, 280), it('SHOP', 190, 280), money('-67.23', 457, 280), it('Questions? Call us.', 43.2, 266)]]);
  assert.deepEqual(Array.from(r.rows, x => x.desc), ['CARD PURCHASE 02/14 SHOP']);
});
