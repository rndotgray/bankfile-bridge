'use strict';
// More PDF layouts, from made-up statements: signed amounts with "+", a period whose end date has no year,
// side-by-side check tables whose halves have their columns in another order, and a Type column with
// CREDIT / DEBIT. All names, numbers and amounts are made up.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPdfReader } = require('./load-core');

const plain = v => JSON.parse(JSON.stringify(v));
// Turn fixed-width text into text items: each run of words separated by 2+ spaces is one item
function items(text, { cw = 5.4, joinBar = false } = {}) {
  const out = [];
  text.split('\n').forEach((ln, i) => {
    const re = joinBar ? /\S+(?: \S+)*/g : /[^\s|]+(?: [^\s|]+)*|\|/g;
    let m;
    while ((m = re.exec(ln))) out.push({ str: m[0], x: 40 + m.index * cw, y: 740 - i * 12, w: m[0].length * cw });
  });
  return out;
}
const net = r => r.rows.reduce((s, x) => s + Math.round(Number(x.amount || 0) * 100) - Math.abs(Math.round(Number(x.debit || 0) * 100)) + Math.round(Number(x.credit || 0) * 100), 0) / 100;

const A = `ALDER QUAY | DEMO TRANSACTION DETAIL | USD | 2026-06-01 to 06-08
Date   Detail                                   Signed amount
06/01  Market stall settlement
       Batch AQ-01                                   +320.50
06/02  Harbor office supplies
       Receipt AQ-02                                  -14.20
06/03  Parcel service
       Route AQ-03                                    -32.80
06/04  Workshop registration
       Group AQ-04                                   +205.75
06/05  Terminal service fee
       Service AQ-05                                   -9.50
06/06  Studio rental
       Booking AQ-06                                  -61.20
06/07  Materials refund
       Return AQ-07                                   +48.10
06/08  Label printing
       Order AQ-08                                     -4.25`;

const B = `KESTREL WHARF | DEMO CHECK REGISTER | USD | 2026-07-01 to 07-12
Debit      Check  Posted     | Posted  Check      Debit
(17.40)    7101   07/01      | 07/08   7110      (5.25)
(88.00)    7102   07/02      | 07/09   7112     (41.10)
(23.15)    7104   07/04      | 07/11   7115     (62.70)
(120.00)   7106   07/06      | 07/12   7117     (15.65)`;

const C = `MAPLE JETTY | DEMO POSTINGS | USD | 2026-08-01 to 08-09
Posted  Type    Amount   Memo
08/01   CREDIT  500.00   Opening-week sale
08/02   DEBIT    75.00   Cart hire
08/03   CREDIT   22.40   Returned supplies
08/04   DEBIT    16.80   Courier
08/05   DEBIT    55.20   Permit
08/06   CREDIT  115.00   Workshop
08/07   DEBIT     8.50   Parking
08/08   DEBIT    52.15   Materials
08/09   CREDIT   19.77   Refund
......................................................
08/09   MEMO    449.52   Period net (summary, not a posting)`;

test('PDF: "Signed amount" with "+" amounts on the second line; a period "2026-06-01 to 06-08" gives the year', () => {
  const r = loadPdfReader().extract([items(A)], {});
  assert.equal(r.rows.length, 8);
  assert.deepEqual(plain(r.rows.slice(0, 2).map(x => [x.date, x.desc, x.amount])),
    [['2026-06-01', 'Market stall settlement Batch AQ-01', '320.50'], ['2026-06-02', 'Harbor office supplies Receipt AQ-02', '-14.20']]);
  assert.ok(r.rows.every(x => x.date.startsWith('2026-06-')));
  assert.equal(r.rows.filter(x => !x.amount.startsWith('-')).length, 3);
  assert.equal(net(r), 452.40);
});

for (const joinBar of [false, true]) {
  test(`PDF: side-by-side check tables with the columns in another order on the right${joinBar ? ' ("|" drawn with the next word)' : ''}`, () => {
    const r = loadPdfReader().extract([items(B, { joinBar })], {});
    assert.deepEqual(plain(r.rows.map(x => [x.check, x.date, x.debit || x.amount])), [
      ['7101', '2026-07-01', '-17.40'], ['7102', '2026-07-02', '-88.00'], ['7104', '2026-07-04', '-23.15'], ['7106', '2026-07-06', '-120.00'],
      ['7110', '2026-07-08', '-5.25'], ['7112', '2026-07-09', '-41.10'], ['7115', '2026-07-11', '-62.70'], ['7117', '2026-07-12', '-15.65'],
    ]);
    assert.ok(r.rows.every(x => !/\|/.test(x.desc)));
    assert.equal(net(r), -373.25);
  });
}

test('PDF: a Type column with CREDIT / DEBIT gives the sign; a MEMO line after the table is not a transaction', () => {
  const r = loadPdfReader().extract([items(C)], {});
  assert.equal(r.rows.length, 9);
  assert.deepEqual(plain(r.rows.slice(0, 2).map(x => [x.date, x.desc, x.amount])),
    [['2026-08-01', 'Opening-week sale', '500.00'], ['2026-08-02', 'Cart hire', '-75.00']]);
  assert.equal(r.rows.filter(x => x.amount.startsWith('-')).length, 5);
  assert.equal(net(r), 449.52);
});

test('PDF: a Type column with other words (POS, ACH) keeps them in the description and keeps the amount as printed', () => {
  const t = `Statement period 2026-09-01 to 09-30
Date    Type   Description        Amount
09/02   POS    Example Cafe        -4.50
09/03   ACH    Example Payroll    900.00`;
  const r = loadPdfReader().extract([items(t)], {});
  assert.deepEqual(plain(r.rows.map(x => [x.date, x.desc, x.amount])),
    [['2026-09-02', 'POS Example Cafe', '-4.50'], ['2026-09-03', 'ACH Example Payroll', '900.00']]);
});

test('PDF: a period end date without a year that is before the start date is in the next year', () => {
  const t = `Statement period 2026-12-20 to 01-19
Date    Description        Amount
12/28   Example Store      -10.00
01/05   Example Refund      10.00`;
  const r = loadPdfReader().extract([items(t)], {});
  assert.deepEqual(plain(r.rows.map(x => x.date)), ['2026-12-28', '2027-01-05']);
});
