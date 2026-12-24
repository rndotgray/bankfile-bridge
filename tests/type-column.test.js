// v0.2.43: CSV files that came out wrong. All lines are made up.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadCore } = require('./load-core');
const BFB = loadCore();
const amounts = (csv, o) => Array.from(BFB.convert(csv, Object.assign({ currency: 'USD' }, o)).transactions, t => t.amount);
const warn = csv => BFB.convert(csv, { currency: 'USD' }).warnings.join(' ');

test('card file without signs: the Type column says what is a purchase and what is a payment', () => {
  const csv = 'Date,Description,Amount,Type\n2026-08-03,GROCER A,52.10,Purchase\n2026-08-13,PAYMENT THANK YOU,300.00,Payment\n2026-08-20,STORE C REFUND,80.00,Refund\n2026-08-28,LATE FEE,35.00,Fee\n';
  assert.deepEqual(amounts(csv), [-5210, 30000, 8000, -3500]);
  assert.match(warn(csv), /column "Type" was used/); assert.doesNotMatch(warn(csv), /Flip signs/);
});
test('amounts with signs keep them, whatever the Type column says (Chase)', () => {
  assert.deepEqual(amounts('Transaction Date,Description,Type,Amount\n08/03/2026,GROCER,Sale,-52.10\n08/13/2026,PAYMENT,Payment,300.00\n08/14/2026,RETURN,Return,12.00\n'), [-5210, 30000, 1200]);
});
test("a shop's own sales and refunds are not turned round", () => {
  const csv = 'Date,Description,Amount,Type\n2026-08-03,ORDER 1,52.10,Sale\n2026-08-13,ORDER 2,30.00,Refund\n';
  assert.deepEqual(amounts(csv), [5210, 3000]);
  assert.deepEqual(amounts('Date,Description,Amount,Type\n2026-08-03,A,52.10,Purchase\n2026-08-13,B,30.00,Something else\n'), [5210, 3000]);
});
test('German lines marked "Vorgemerkt" are left out until they are booked', () => {
  const csv = '"Buchungsdatum";"Wertstellung";"Status";"Verwendungszweck";"Betrag (€)"\n"30.08.26";"";"Vorgemerkt";"KAUF A";"-12,30"\n"28.08.26";"28.08.26";"Gebucht";"KAUF B";"-45,00"\n';
  assert.deepEqual(amounts(csv), [-4500]); assert.match(warn(csv), /1 line\(s\) marked as pending/);
});
test('Square: the heading is found and the amount is the net total, not the fees', () => {
  const csv = 'Date,Time,Gross Sales,Net Sales,Tax,Total Collected,Card,Cash,Fees,Net Total,Transaction ID,Description\n2026-08-03,10:11:12,$20.00,$20.00,$1.60,$23.60,$23.60,$0.00,-$0.71,$22.89,T1,Coffee\n2026-08-04,11:11:12,$10.00,$10.00,$0.80,$10.80,$10.80,$0.00,-$0.38,$10.42,T2,Tea\n';
  assert.deepEqual(amounts(csv), [2289, 1042]); assert.match(warn(csv), /sales export/); assert.doesNotMatch(warn(csv), /No header row/);
});
