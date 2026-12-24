'use strict';
// Statements whose dates have no year, amounts without cents, the date column after the amounts, and notes and shapes on the page.
// All names, numbers and amounts are made up.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPdfReader } = require('./load-core');
const R = loadPdfReader(), plain = v => JSON.parse(JSON.stringify(v));
const items = text => text.split('\n').flatMap((ln, i) => [...ln.matchAll(/\S+(?: \S+)*/g)].map(m => ({ str: m[0], x: 40 + m.index * 5.4, y: 740 - i * 14, w: m[0].length * 5.4 })));
const read = (text, opts) => R.extract([items(text)], opts || {});
const short = r => plain(r.rows).map(x => `${x.date} ${x.desc} ${x.debit ? '-' + x.debit : x.credit}`);

const YEARLESS = `Example Bank
Date      Description              Debit     Credit    Balance
05/02/    CHEQUE 516               25.00               375.00
12/02/    DEPOSIT                            150.00    525.00
19/02/    CHEQUE 518              210.00               315.00`;
test('no year in the statement: the year of the last transaction is asked, and used once given', () => {
  assert.deepEqual(plain(read(YEARLESS).askYear), { m: 2, d: 19, unfit: false });
  assert.deepEqual(short(read(YEARLESS, { year: 2024 })), ['2024-02-05 CHEQUE 516 -25.00', '2024-02-12 DEPOSIT 150.00', '2024-02-19 CHEQUE 518 -210.00']);
});
test('no year: December before January is the year before', () => {
  const t = YEARLESS.replace('05/02/', '28/12/').replace('12/02/', '30/12/').replace('19/02/', '03/01/');
  assert.deepEqual(plain(read(t).askYear), { m: 1, d: 3, unfit: false });
  assert.deepEqual(short(read(t, { year: 2025 })).map(x => x.slice(0, 10)), ['2024-12-28', '2024-12-30', '2025-01-03']);
});
test('no year and days that read two ways: the order is asked too', () => {
  const t = YEARLESS.replace('19/02/', '11/02/');
  assert.deepEqual(plain(read(t).askOrder), [5, 2, '']);
  assert.equal(read(t, { dateOrder: 'DMY', year: 2024 }).rows[0].date, '2024-02-05');
  assert.equal(read(t, { dateOrder: 'DMY' }).askOrder, null);
});
test('a statement with a period is not asked for a year', () => {
  assert.equal(read(YEARLESS.replace('Example Bank', 'Statement period 1 February 2023 to 28 February 2023')).askYear, null);
});
test('amounts without cents, with the date after them', () => {
  const r = read(`Statement 20XX
DESCRIPTION            WITHDRAWALS     DEPOSITS     DATE       BALANCE
Balance Forward                                     Apr. 28    $5,000
ATM W/D                       $103                  May 01     $4,897
Employer Pay                             $1,500     May 15     $6,397
Phone Bill                     $45                  May 30     $6,352`, { year: 2025 });
  assert.deepEqual(short(r), ['2025-05-01 ATM W/D -103.00', '2025-05-15 Employer Pay 1500.00', '2025-05-30 Phone Bill -45.00']);
  assert.equal(r.verified, true);
});
test('a note right of the table is not part of the descriptions', () => {
  const r = read(`Statement period 03/01/2026 to 03/31/2026
Date      Description              Amount     Balance
03/02     SHOP ONE                 -10.00      90.00     In this example the
03/05     WAGES                     50.00     140.00     balance stays above zero`);
  assert.deepEqual(plain(r.rows).map(x => x.desc), ['SHOP ONE', 'WAGES']);
});

test('20XX is not the year 2020', () => {
  const t = d => `Card statement
Date          Description             Amount
${d[0]}XX PAYROLL                -180.00
${d[1]}XX CAFE                    -20.00`;
  for (const d of [['4-1-20XX      ', '4-3-20XX      '], ['4/1/XX        ', '4/3/XX        '], ['April 1, 20XX ', 'April 3, 20XX ']]) {
    const r = read(t(d.map(x => x + '  ')).replace(/XX (?=PAY|CAFE)/g, '   '), { year: 2023, dateOrder: 'MDY' });
    assert.deepEqual(plain(r.askYear), { m: 4, d: 3, unfit: false });
    assert.deepEqual(plain(r.rows).map(x => x.date), ['2023-04-01', '2023-04-03']);
  }
  assert.ok(read(t(['4-1-20XX      ', '4-3-20XX      ']), {}).askYear); // "XX" before the description
});
test('a line whose date cannot be read is named, also when it is the first one', () => {
  const r = read(`Statement period 03/01/2026 to 03/31/2026
Date      Description              Amount
0?/02     SHOP ONE                 -10.00
03/05     WAGES                     50.00`);
  assert.match(r.doubts.join(), /1 line\(s\) with an amount were not converted: "0\?\/02 SHOP ONE -10.00"/);
});
test('the year comes from the dates at the top only when they fit the transactions', () => {
  const t = top => `${top}
Date          Description             Amount
5 September   CAFE                    -20.00
28 September  PAYROLL                 180.00`;
  assert.equal(read(t('STATEMENT FROM: 01/09/25   DATE OF ISSUE: 15/10/25')).rows[0].date, '2025-09-05');
  assert.equal(read(t('DATE OF ISSUE: 01/10/25')).rows[0].date, '2025-09-05'); // 1 October, not January 10
  const r = read(t('Terms of January 10, 2025'));
  assert.deepEqual(plain(r.askYear), { m: 9, d: 28, unfit: true });
  assert.equal(read(t('Statement period 1 September 2025 to 30 September 2025')).askYear, null);
});

// Operator lists as pdf.js 4 gives them
const OPS = { save: 10, restore: 11, setGState: 9, beginText: 31, setTextMatrix: 42, showText: 44, constructPath: 91, fill: 22, eoFill: 23, setFillRGBColor: 59, setFont: 37, rectangle: 19, moveTo: 13, lineTo: 14, closePath: 18 };
const list = ops => ({ fnArray: ops.map(o => OPS[o[0]]), argsArray: ops.map(o => o[1] || []) });
const text = (str, x, y) => [['setFillRGBColor', [0, 0, 0]], ['beginText'], ['setTextMatrix', [1, 0, 0, 1, x, y]], ['showText', [[]]]];
const item = (str, x, y) => ({ str, transform: [9, 0, 0, 9, x, y], width: str.length * 5, height: 9 });
const see = (its, ops) => { const v = R.visibleItems(its, list(ops), OPS, [0, 0, 600, 800]); return { seen: plain(v.items.map(i => i.str)), hidden: plain(v.hidden) }; };
test('a frame of thin bars or an L-shaped arrow does not cover what is inside its outline', () => {
  const its = [item('07/04 SHOP', 100, 400)], paint = path => text('', 100, 400).concat([['setFillRGBColor', [90, 150, 210]], ['constructPath', path], ['fill']]);
  assert.deepEqual(see(its, paint([[19, 19], [50, 350, 300, 1, 50, 450, 300, 1], [50, 350, 350, 451]])).seen, ['07/04 SHOP']);
  assert.deepEqual(see(its, paint([[13, 14, 14, 14, 14, 14, 18], [50, 350, 52, 350, 52, 448, 350, 448, 350, 450, 50, 450], [50, 350, 350, 450]])).seen, ['07/04 SHOP']);
  assert.deepEqual(see(its, paint([[19], [50, 350, 300, 100], [50, 350, 350, 450]])).seen, []);
});
test('text on a see-through box over other text is a note', () => {
  const its = [item('SHOP', 100, 400), item('CAFE', 100, 415), item('You may be asked', 105, 408)];
  const v = see(its, [...text('', 100, 400), ...text('', 100, 415), ['setGState', [[['ca', 0.89]]]], ['setFillRGBColor', [220, 235, 247]], ['constructPath', [[19], [90, 390, 150, 40], [90, 390, 240, 430]]], ['fill'], ['setGState', [[['ca', 1]]]], ...text('', 105, 408)]);
  assert.deepEqual(v, { seen: ['SHOP', 'CAFE'], hidden: { 'in a note on top of other text': 1 } });
});
test('a statement that is a picture is named as one', () => {
  const page = items('Example Bank Statement\n1. Name of the bank'); page.bigPicture = true;
  assert.throws(() => R.extract([page], {}), /large part of page 1 is a picture/);
});
