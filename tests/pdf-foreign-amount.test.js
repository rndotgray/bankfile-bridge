'use strict';
// A statement in USD whose table also shows each amount in the original currency ("Original amount")
// next to the amount posted to the account ("Posted USD"). Only the posted amount is used.
// All names, numbers and amounts are made up.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPdfReader } = require('./load-core');

const plain = v => JSON.parse(JSON.stringify(v));
// fixed-width text to text items: runs of words separated by 2+ spaces, or (words) every word on its own
function items(text, { words = false, cw = 5.4 } = {}) {
  const out = [];
  text.split('\n').forEach((ln, i) => {
    const re = words ? /\S+/g : /\S+(?: \S+)*/g;
    let m;
    while ((m = re.exec(ln))) out.push({ str: m[0], x: 40 + m.index * cw, y: 740 - i * 12, w: m[0].length * cw });
  });
  return out;
}
const cents = r => r.rows.reduce((s, x) => s + Math.round(Number(x.amount) * 100), 0);

const F = `CEDAR KEY / DEMO / ACCOUNT CURRENCY: USD
Statement: 2026-04-01 through 2026-04-08
Date    Type  Merchant       CCY   Original amount   Posted USD
04/01   DR    Rail           EUR             31.00        34.38
04/02   CR    Rebate         GBP              8.00        10.12
04/03   DR    Ferry          CAD             42.00        30.30
04/04   DR    Supplies       JPY               680         4.51
04/05   CR    Service        EUR             50.00        55.60
04/06   DR    Hosting        GBP             14.00        17.74
04/07   CR    Refund         CAD              3.25         2.37
04/08   DR    Postage        EUR              5.80         6.45`;

for (const words of [false, true]) {
  test(`PDF: "Posted USD" is the amount, "Original amount" and the currency code are left out${words ? ' (every word a separate piece of text)' : ''}`, () => {
    const r = loadPdfReader().extract([items(F, { words })], {});
    assert.deepEqual(plain(r.rows.map(x => [x.date, x.desc, x.amount])), [
      ['2026-04-01', 'Rail', '-34.38'], ['2026-04-02', 'Rebate', '10.12'], ['2026-04-03', 'Ferry', '-30.30'], ['2026-04-04', 'Supplies', '-4.51'],
      ['2026-04-05', 'Service', '55.60'], ['2026-04-06', 'Hosting', '-17.74'], ['2026-04-07', 'Refund', '2.37'], ['2026-04-08', 'Postage', '-6.45'],
    ]);
    assert.equal(cents(r), -2529);
    assert.ok(r.warnings.some(w => /amounts in another currency/.test(w)));
  });
}

test('PDF: a table with only an "Original amount" column is refused, not read in the wrong currency', () => {
  const t = F.split('\n').map(l => l.replace(/\s+(Posted USD|\d+\.\d\d)$/, '')).join('\n');
  assert.throws(() => loadPdfReader().extract([items(t)], {}), /Could not find a transaction table/);
});

test('PDF: a "Currency" column with an ordinary Amount column: the code stays out of the description', () => {
  const t = `Statement period 2026-05-01 to 2026-05-31
Date    Description        Currency    Amount
05/02   Example Cafe       USD          -4.50
05/03   Example Payroll    USD         900.00`;
  const r = loadPdfReader().extract([items(t)], {});
  assert.deepEqual(plain(r.rows.map(x => [x.desc, x.amount])), [['Example Cafe', '-4.50'], ['Example Payroll', '900.00']]);
  assert.ok(!r.warnings.some(w => /another currency/.test(w)));
});
