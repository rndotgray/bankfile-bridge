// v0.2.32: CSV layouts used by banks in Canada, the UK, Australia and New Zealand. Files without a header that have
// separate money-out and money-in columns lost the deposits and got positive purchases; "CAD$" columns were not read.
// The layouts follow the banks' downloads as we know them; all names, numbers and amounts are made up.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadCore } = require('./load-core');
const BFB = loadCore();
const run = (csv, opts) => BFB.convert(csv, Object.assign({ currency: 'CAD' }, opts));
const amounts = r => Array.from(r.transactions, t => t.amount), descs = r => Array.from(r.transactions, t => t.desc);

test('no header, money out and money in: signs, no line lost, balance proven by the sums', () => {
  const r = run('12/14/2026,CAFE,12.50,,987.50\n12/15/2026,PAY,,500.00,1487.50\n');
  assert.deepEqual(amounts(r), [-1250, 50000]); assert.equal(r.meta.endingBalance, 148750); assert.equal(r.skipped.length, 0);
  // newest first, and money in before money out: the balance decides
  assert.deepEqual(amounts(run('12/15/2026,PAY,,500.00,1487.50\n12/14/2026,CAFE,12.50,,987.50\n')), [50000, -1250]);
  assert.deepEqual(amounts(run('12/14/2026,CAFE,,12.50,987.50\n12/15/2026,PAY,500.00,,1487.50\n')), [-1250, 50000]);
});
test('no header and no balance: the order is stated; a card number is not the description', () => {
  const r = run('2026-12-14,CAFE,12.50,,1234********5678\n2026-12-15,PAYMENT THANK YOU,,200.00,1234********5678\n');
  assert.deepEqual(amounts(r), [-1250, 20000]); assert.deepEqual(descs(r), ['CAFE', 'PAYMENT THANK YOU']);
  assert.ok(r.warnings.some(w => /first of the two amount columns was read as money out/.test(w)));
  // only purchases in the whole file: the empty money-in column still tells the sign
  assert.deepEqual(amounts(run('2026-12-14,CAFE,12.50,\n2026-12-15,SHOP,20.00,\n')), [-1250, -2000]);
});
test('no header, one amount column: read as before', () => {
  assert.deepEqual(amounts(run('14/12/2026,-12.50,CAFE\n15/12/2026,500.00,PAY\n')), [-1250, 50000]);
  assert.deepEqual(amounts(run('"12/15/2026","80.00","*","","PAY"\n"12/14/2026","500.00","*","","PAY 2"\n')), [8000, 50000]);
  assert.equal(run('14/12/2026,"-12.50","CAFE","+987.50"\n15/12/2026,"+500.00","PAY","+1487.50"\n').meta.endingBalance, 148750);
  // a third column of numbers that is not a balance is not called one
  assert.equal(run('14/12/2026,-12.50,CAFE,77.00\n15/12/2026,500.00,PAY,78.00\n').meta.endingBalance, null);
});
test('amount columns named by currency (CAD$, USD$)', () => {
  const H = '"Account Type","Account Number","Transaction Date","Cheque Number","Description 1","Description 2","CAD$","USD$"\n';
  const r = run(H + 'Chequing,1,12/14/2026,,"PURCHASE","CAFE",-12.50,\nChequing,1,12/15/2026,,"PAYROLL",,500.00,\n');
  assert.deepEqual(amounts(r), [-1250, 50000]); assert.equal(r.transactions[0].memo, 'CAFE'); assert.ok(!r.warnings.some(w => /Currency is set/.test(w)));
  const u = run(H + 'Savings,2,12/14/2026,,"PURCHASE","CAFE",,-12.50\n');
  assert.deepEqual(amounts(u), [-1250]); assert.ok(u.warnings.some(w => /are in USD, but Currency is set to CAD/.test(w)));
});
test('unsigned amounts with Debit or Credit in another column', () => {
  const H = 'Date,Description,Type of Transaction,Amount\n';
  assert.deepEqual(amounts(run(H + '2026-12-14,CAFE,Debit,12.50\n2026-12-15,PAYMENT,Credit,200.00\n')), [-1250, 20000]);
  assert.deepEqual(amounts(run(H + '2026-12-14,CAFE,Debit,-12.50\n2026-12-15,PAYMENT,Credit,200.00\n')), [-1250, 20000]);
  assert.deepEqual(amounts(run(H + '2026-12-14,CAFE,Sale,12.50\n2026-12-15,PAYMENT,Credit,200.00\n')), [1250, 20000]); // not in every row: no guess
});
test('fees beside the amount follow the balance column; pending and reverted lines are left out and counted', () => {
  const H = 'Type,Completed Date,Description,Amount,Fee,Currency,State,Balance\n';
  const r = run(H + 'CARD,2026-12-15,CAFE,-12.50,0.00,GBP,COMPLETED,987.50\nX,2026-12-16,EXCHANGE,-100.00,1.00,GBP,COMPLETED,886.50\nCARD,2026-12-17,SHOP,-20.00,0.00,GBP,PENDING,\nCARD,2026-12-17,OLD,-5.00,0.00,GBP,REVERTED,\n', { currency: 'GBP' });
  assert.deepEqual(amounts(r), [-1250, -10100]); assert.equal(r.skipped.length, 2); assert.ok(r.warnings.some(w => /^2 line\(s\) marked/.test(w)));
  const no = run(H + 'CARD,2026-12-15,CAFE,-12.50,0.00,GBP,COMPLETED,987.50\nX,2026-12-16,EXCHANGE,-101.00,1.00,GBP,COMPLETED,886.50\n', { currency: 'GBP' });
  assert.deepEqual(amounts(no), [-1250, -10100]); assert.ok(no.warnings.some(w => /fees are not in the converted amounts/.test(w)));
});
test('the bank\'s own description wins over a merchant name column', () => {
  assert.deepEqual(descs(run('Date,Amount,Account Number,,Transaction Type,Transaction Details,Balance,Category,Merchant Name\n14 Dec 26,-12.50,1,,EFTPOS,MADE UP CAFE,987.50,Food,Cafe\n15 Dec 26,500.00,1,,CREDIT,MADE UP PAY,1487.50,Income,\n')), ['MADE UP CAFE', 'MADE UP PAY']);
});
test('v0.2.33: a "Credit Debit Indicator" column gives the sign', () => {
  const r = run('Posting Date,Transaction Date,Amount,Credit Debit Indicator,type,Description\n12/14/2026,12/13/2026,12.50,Debit,POS,CAFE\n12/15/2026,12/15/2026,500.00,Credit,ACH,PAY\n');
  assert.deepEqual(amounts(r), [-1250, 50000]);
});
test('v0.2.33: a loose amount heading does not win over debit and credit columns', () => {
  const r = run('Date, Description1, Debit Amount, Credit Amount,Balance,Transaction Type,Local Currency Amount\n14/12/2026,CAFE,12.50,,987.50,Debit,12.50\n15/12/2026,PAY,,500.00,1487.50,Credit,500.00\n', { currency: 'EUR' });
  assert.deepEqual(amounts(r), [-1250, 50000]);
});
test('v0.2.33: PayPal uses the net amount, Venmo dates and signed amounts are read', () => {
  const p = run('"Date","Time","Name","Type","Status","Currency","Gross","Fee","Net","Balance"\n"12/14/2026","10:00:00","Cafe","Payment","Completed","USD","-12.50","0.00","-12.50","987.50"\n"12/15/2026","10:00:00","Client","Payment","Completed","USD","500.00","-15.00","485.00","1,472.50"\n', { currency: 'USD' });
  assert.deepEqual(amounts(p), [-1250, 48500]); assert.ok(!p.warnings.some(w => /Fee/.test(w)));
  const v = run('Account Statement - (@madeup),,,,\n,ID,Datetime,Type,Status,Note,Amount (total)\n,1,2026-12-14T10:00:00,Payment,Complete,Coffee,- $12.50\n,2,2026-12-15T10:00:00,Payment,Complete,Rent,+ $500.00\n', { currency: 'USD' });
  assert.deepEqual(amounts(v), [-1250, 50000]);
});
