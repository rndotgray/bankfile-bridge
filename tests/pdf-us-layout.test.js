'use strict';
// A US-style statement layout: the amount sits on the second line of a two-line description,
// checks are listed in two tables side by side, and dotted rule lines sit under the tables.
// All names, numbers and amounts are made up.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPdfReader } = require('./load-core');

const it = (str, x, y, w) => ({ str, x, y, w: w || str.length * 6 });
const plain = v => JSON.parse(JSON.stringify(v));

const page1 = [
  it('Statement Date: June 30, 2026', 60, 760),
  it('Deposits and interest', 60, 400),
  it('Date', 60, 390), it('Description', 145, 390), it('Amount', 505, 390),
  it('.'.repeat(80), 60, 381, 480),
  it('06/02', 60, 372), it('Deposit', 145, 372), it('$50.00', 505, 372),
  it('06/09', 60, 363), it('Example Payroll Ltd.', 145, 363),
  it('Monthly Deposit', 145, 354), it('1,200.00', 493, 354),
  it('06/30', 60, 345), it('Interest Payment', 145, 345), it('0.45', 517, 345),
  it('.'.repeat(80), 60, 336, 480),
  it('Total deposits and interest', 60, 327), it('$1,250.45', 487, 327),
];
const page2 = [
  it('Withdrawals', 60, 700),
  it('Checks', 60, 691),
  it('Number', 60, 682), it('Date', 145, 682), it('$', 235, 682), it('Amount', 247, 682),
  it('Number', 319, 682), it('Date', 403, 682), it('$', 493, 682), it('Amount', 505, 682),
  it('.'.repeat(37), 60, 673, 222), it('.'.repeat(37), 319, 673, 222),
  it('1001', 60, 664), it('06/03', 145, 664), it('20.00', 253, 664), it('1004', 319, 664), it('06/12', 403, 664), it('35.10', 511, 664),
  it('1002', 60, 655), it('06/05', 145, 655), it('12.50', 253, 655), it('1006*', 319, 655), it('06/20', 403, 655), it('100.00', 505, 655),
  it('1003', 60, 646), it('06/08', 145, 646), it('100.00', 247, 646),
  it('.'.repeat(80), 60, 637, 480),
  it('Total checks', 60, 628), it('$267.60', 499, 628),
  it('Other withdrawals', 60, 610),
  it('Date', 60, 601), it('Description', 145, 601), it('Amount', 505, 601),
  it('.'.repeat(80), 60, 592, 480),
  it('06/04', 60, 583), it('Example Utility Co.', 145, 583),
  it('Online Payment', 145, 574), it('$42.75', 505, 574),
  it('06/15', 60, 565), it('Card Purchase - 06/14 Example Shop', 145, 565),
  it('Main St., Anytown', 145, 556), it('18.20', 511, 556),
  it('.'.repeat(80), 60, 547, 480),
  it('Total other withdrawals', 60, 538), it('$60.95', 499, 538),
  it('Daily balance summary', 60, 500),
  it('Date', 60, 491), it('$', 229, 491), it('Balance', 241, 491), it('Date', 319, 491), it('$', 487, 491), it('Balance', 499, 491),
  it('06/01', 60, 482), it('1,000.00', 235, 482), it('06/30', 319, 482), it('1,921.90', 493, 482),
];

test('PDF: an amount on the second line of a description, side-by-side check tables and dotted rules', () => {
  const r = loadPdfReader().extract([page1, page2], {});
  const rows = plain(r.rows.map(x => [x.date, x.desc, x.check, x.amount]));
  assert.deepEqual(rows, [
    ['2026-06-02', 'Deposit', '', '50.00'],
    ['2026-06-09', 'Example Payroll Ltd. Monthly Deposit', '', '1200.00'],
    ['2026-06-30', 'Interest Payment', '', '0.45'],
    // left table top to bottom, then the right table
    ['2026-06-03', 'CHECK 1001', '1001', '-20.00'],
    ['2026-06-05', 'CHECK 1002', '1002', '-12.50'],
    ['2026-06-08', 'CHECK 1003', '1003', '-100.00'],
    ['2026-06-12', 'CHECK 1004', '1004', '-35.10'],
    ['2026-06-20', 'CHECK 1006', '1006', '-100.00'],
    ['2026-06-04', 'Example Utility Co. Online Payment', '', '-42.75'],
    ['2026-06-15', 'Card Purchase - 06/14 Example Shop Main St., Anytown', '', '-18.20'],
  ]);
  const net = r.rows.reduce((s, x) => s + Math.round(Number(x.amount) * 100), 0) / 100;
  assert.equal(net, 921.90); // 1,250.45 in, 267.60 checks, 60.95 other
});

test('PDF: a date line without an amount is not joined to a later line that has its own date', () => {
  const p = [
    it('Statement Date: June 30, 2026', 60, 760),
    it('Date', 60, 390), it('Description', 145, 390), it('Amount', 505, 390),
    it('06/02', 60, 372), it('Note without an amount', 145, 372),
    it('06/03', 60, 363), it('Coffee', 145, 363), it('-3.00', 511, 363),
  ];
  const r = loadPdfReader().extract([p], {});
  assert.deepEqual(plain(r.rows.map(x => [x.date, x.desc, x.amount])), [['2026-06-03', 'Coffee', '-3.00']]);
});

test('PDF: a header with two date columns (transaction and posting date) is not read as two tables side by side', () => {
  const p = [
    it('Statement Date: June 30, 2026', 60, 760),
    it('Trans Date', 40, 390), it('Post Date', 100, 390), it('Description', 160, 390), it('Amount', 505, 390),
    it('06/01', 40, 372), it('06/02', 100, 372), it('Example Store', 160, 372), it('25.00', 511, 372),
  ];
  const r = loadPdfReader().extract([p], {});
  assert.deepEqual(plain(r.rows.map(x => [x.date, x.desc, x.amount])), [['2026-06-02', 'Example Store', '25.00']]);
});
