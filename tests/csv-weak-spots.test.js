// v0.2.45: CSV files that came out wrong without a word. All data here is made up.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { loadCore, HTML } = require('./load-core');
const BFB = loadCore();
let chromium = null;
try { ({ chromium } = require('playwright')); } catch { /* skip */ }
const skip = !chromium && 'playwright is not installed';
const plain = x => JSON.parse(JSON.stringify(x));
const conv = (csv, o) => BFB.convert(csv, Object.assign({ currency: 'USD' }, o));
const list = r => plain(r.transactions.map(t => `${t.date.m}/${t.date.d} ${t.amount}`));
const says = (r, re) => assert.ok(r.warnings.some(w => re.test(w)), String(re) + '\n' + r.warnings.join('\n'));

test('dates: asked when both ways fit, settled when only one puts the lines in order, two orders are named', () => {
  assert.deepEqual(plain(conv('Date,Description,Amount\n08/07/2026,A,-1.00\n08/05/2026,B,2.00\n').meta.twoWays), ['08', '07', '2026']);
  assert.equal(conv('Date,Description,Amount\n08/08/2026,A,-1.00\n05/05/2026,B,2.00\n').meta.twoWays, null); // the same day either way
  const r = conv('Date,Description,Amount\n09-04-2026,A,-1.00\n02-04-2026,B,2.00\n11-03-2026,C,-3.00\n');
  assert.deepEqual(list(r), ['4/9 -100', '4/2 200', '3/11 -300']); says(r, /read as day\/month\/year, because only then are the lines in order/);
  const mix = conv('Date,Description,Amount\n28/08/2026,A,-1.00\n08/27/2026,B,2.00\n'); assert.ok(mix.meta.clash); says(mix, /written in two orders: 28\/08\/2026 and 08\/27\/2026/);
  says(conv('Date,Description,Amount\n08/28/2026,A,-1.00\n08/2X/2026,B,2.00\n'), /^1 line\(s\) with an amount were left out because the date/);
});
test('signs: the kinds of question, and what needs none', () => {
  const kind = (rows, h = 'Date,Description,Amount') => { const s = conv(h + '\n' + rows).meta.signs; return s && s.kind; };
  assert.equal(kind('08/28/2026,SHOP,5.00\n08/27/2026,PAYMENT THANK YOU,-9.00\n'), 'flip');
  assert.equal(kind('08/28/2026,SHOP,5.00,Food\n08/27/2026,DIRECTPAY,-9.00,Payments and Credits\n', 'Date,Description,Amount,Category'), 'flip');
  assert.equal(kind('08/28/2026,SHOP,5.00\n08/27/2026,FUEL,9.00\n'), 'unsigned');
  assert.equal(kind('08/28/2026,SHOP,5.00\n08/27/2026,FUEL,9.00\n08/26/2026,REFUND,-1.00\n'), 'one');
  assert.equal(kind('08/28/2026,SHOP,-5.00\n08/27/2026,PAYROLL,9.00\n'), null);
  assert.equal(kind('08/28/2026,SHOP,+5.00\n08/27/2026,PAYROLL,9.00\n'), 'one');
  assert.equal(kind('08/28/2026,DIVIDEND,+5.00\n08/27/2026,PAYROLL,9.00\n'), null);
  assert.equal(kind('08/29/2026,SHOP,+5.00\n08/28/2026,SHOP,+5.50\n08/27/2026,PAYROLL,9.00\n'), 'one'); // most of it money in without a reason: one description is not enough
  // the balances rise: money in, or what is owed on a card. One line tells, then they prove all but the first line
  const rise = 'Date,Description,Amount,Balance\n08/28/2026,IN,5.00,105.00\n08/27/2026,IN,9.00,100.00\n', up = conv(rise).meta.signs; assert.equal(up.kind, 'up');
  assert.equal(conv(rise, { oldestOut: { [up.key]: false } }).meta.signs.kind, 'oldest');
  assert.deepEqual(list(conv(rise, { oldestOut: { [up.key]: true } })).slice(0, 1), ['8/28 -500']); // a card
  assert.equal(kind('08/28/2026,PAYROLL,5.00,105.00\n08/27/2026,IN,9.00,100.00\n', 'Date,Description,Amount,Balance'), 'oldest'); // the words say it
  // balances that move by the amounts fit an account and a card on which purchases have no minus: the page asks, unless the words tell
  assert.equal(kind('08/28/2026,IN,5.00,95.00\n08/27/2026,OUT,-9.00,90.00\n08/26/2026,IN,1.00,99.00\n', 'Date,Description,Amount,Balance'), 'one');
  assert.equal(kind('08/28/2026,IN,5.00,95.00\n08/27/2026,ATM,-9.00,90.00\n08/26/2026,OUT,-1.00,99.00\n', 'Date,Description,Amount,Balance'), null);
  const words = conv('Date,Description,Amount\n08/28/2026,SHOP,5.00\n08/27/2026,PAYMENT RECEIVED,9.00\n', { signWords: true });
  assert.deepEqual(list(words), ['8/28 -500', '8/27 900']); assert.equal(words.meta.signs.moneyIn.length, 1);
});
test('signs: from a type column, a D/C column, "CR", or the balances', () => {
  const t = conv('Date,Transaction Type,Description,Amount\n08/28/2026,Withdrawal,A,5.00\n08/27/2026,Deposit,B,9.00\n'); assert.deepEqual(list(t), ['8/28 -500', '8/27 900']); says(t, /Money out: Withdrawal\. Money in: Deposit/);
  assert.deepEqual(list(conv('Date,Description,Amount,Kind\n08/28/2026,A,5.00,D\n08/27/2026,B,9.00,C\n')), ['8/28 -500', '8/27 900']);
  assert.deepEqual(list(conv('Date,Description,Amount,Credit or Debit\n08/28/2026,A,5.00,Debit\n08/27/2026,B,9.00,Credit\n')), ['8/28 -500', '8/27 900']);
  const c = conv('Date,Description,Amount\n08/28/2026,A,5.00\n08/27/2026,B,9.00 CR\n'); assert.deepEqual(list(c), ['8/28 -500', '8/27 900']); says(c, /Only money in is marked/);
  const b = 'Date,Description,Amount,Balance\n08/28/2026,A,5.00,104.00\n08/27/2026,B,9.00,109.00\n08/26/2026,C,1.00,100.00\n', u = conv(b).meta.signs; assert.equal(u.kind, 'up'); const bank = { [u.key]: false }, q = conv(b, { oldestOut: bank }); assert.equal(q.meta.signs.kind, 'oldest');
  assert.deepEqual(list(conv(b, { oldestOut: { ...bank, [q.meta.signs.key]: true } })), ['8/28 -500', '8/27 900', '8/26 -100']);
  assert.deepEqual(list(conv(b, { oldestOut: { [u.key]: true, [conv(b, { oldestOut: { [u.key]: true } }).meta.signs.key]: true } })), ['8/28 500', '8/27 -900', '8/26 -100']); // a card, its balance is what is owed
  assert.deepEqual(list(conv('Date,Description,Debit,Credit\n08/28/2026,A,5.00,\n08/27/2026,RETURN,-9.00,\n')), ['8/28 -500', '8/27 900']);
});
test('lines that are not transactions of the account', () => {
  const pp = conv('Date,Name,Status,Net,Balance Impact\n08/28/2026,A,Completed,-5.00,Debit\n08/27/2026,HOLD,Completed,-5.00,Memo\n'); assert.deepEqual(list(pp), ['8/28 -500']); says(pp, /pending/);
  const two = 'Account Number,Date,Description,Amount\n111,08/28/2026,A,-5.00\n222,08/27/2026,B,9.00\n'; assert.deepEqual(plain(conv(two).meta.accounts), { 111: 1, 222: 1 }); assert.deepEqual(list(conv(two, { onlyAccount: '222' })), ['8/27 900']);
  const sum = conv('Date,Description,Amount\n08/28/2026,A,-5.00\n08/27/2026,B,9.00\n08/31/2026,Total,4.00\n'); assert.deepEqual(list(sum), ['8/28 -500', '8/27 900']); says(sum, /a total or a balance.*Total/);
  const shop = conv('Date,Description,Amount\n08/28/2026,Total,-5.00\n08/27/2026,B,9.00\n'); assert.equal(shop.meta.count, 2); says(shop, /One line is called "Total"/); // a petrol station
  assert.deepEqual(list(conv('Date,Description,Amount,Info\n08/28/2026,A,-5.00,Umsatz gebucht\n08/27/2026,B,9.00,Umsatz vorgemerkt\n')), ['8/28 -500']);
});
test('dates and amounts in other shapes', () => {
  assert.deepEqual(list(conv('Type,Started Date,Completed Date,Description,Amount\nCARD,2026-08-26 23:00:00,2026-08-28 01:00:00,A,-5.00\n')), ['8/28 -500']);
  const x = conv('Date,Description,Amount\n46262,A,-5.00\n46261,B,9.00\n'); assert.deepEqual(list(x), ['8/28 -500', '8/27 900']); says(x, /day numbers\. 46262 was read as 2026-08-28/);
  const g = conv('Buchungstag;Verwendungszweck;Betrag\n28.08.2026;A;-1.450\n27.08.2026;B;12.000\n'); assert.deepEqual(list(g), ['8/28 -145000', '8/27 1200000']); says(g, /thousands separator/);
  assert.deepEqual(list(conv('Datum;Text;Debit;Credit\n28.08.2026;A;56,38;0.00\n27.08.2026;B;0.00;1.079,00\n')), ['8/28 -5638', '8/27 107900']);
  assert.deepEqual(list(conv('Date,Description,Foreign Spend Amount,Billing Amount\n08/28/2026,A,-39.00,-45.10\n')), ['8/28 -4510']);
  const o = conv('Date,Description,Amount\n08/28/2026,A,-45.1O\n08/27/2026,B,9.00\n'); assert.equal(o.meta.count, 1); says(o, /amount can't be read/);
  const j = conv('Date,Description,Amount\n08/28/2026,BRIGHT, YOUNG & CO,-5.00\n08/27/2026,B,9.00\n'); assert.deepEqual(list(j), ['8/28 -500', '8/27 900']); assert.equal(j.transactions[0].desc, 'BRIGHT, YOUNG & CO'); says(j, /put back together/);
});
test('payments under Credit and deposits under Debit, as in the 4-column example of QuickBooks, are asked about', () => {
  const kind = rows => { const g = conv('Date,Description,Credit,Debit' + (rows[0].split(',').length > 4 ? ',Balance' : '') + '\n' + rows.join('\n') + '\n').meta.signs; return g && g.kind; };
  assert.equal(kind(['09/14/2026,PAYROLL DIRECT DEPOSIT,,1353.84', '09/16/2026,RENT PAYMENT,225.19,', '09/25/2026,INTEREST CREDIT,,20.98']), 'sides');
  assert.equal(kind(['09/14/2026,PAYROLL DIRECT DEPOSIT,1353.84,', '09/16/2026,RENT PAYMENT,,225.19']), null); // the usual way
  assert.equal(kind(['09/14/2026,PAYMENT THANK YOU,50.00,', '09/16/2026,SHOP PURCHASE,,225.19', '09/17/2026,REFUND FEE,,5.00']), null); // a card
  assert.equal(kind(['09/14/2026,REFUND OF DEPOSIT,,10.00,90.00', '09/16/2026,CAFE,,20.00,70.00']), null); // the balances prove the usual way
});
test('page: each question holds the download, and the answer is used, also for several files', { skip }, async () => {
  const full = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'bfb-')), 'full.html');
  fs.writeFileSync(full, fs.readFileSync(HTML, 'utf8').replace('const FREE_LIMIT = 10;', 'const FREE_LIMIT = null;'));
  const browser = await chromium.launch();
  try {
    const run = async (files, answers) => {
      const page = await browser.newPage({ acceptDownloads: true }); await page.goto('file://' + full);
      await page.setInputFiles('#file', files.map((c, i) => ({ name: `f${i}.csv`, mimeType: 'text/csv', buffer: Buffer.from(c) })));
      await page.waitForSelector('#result:not(.hidden)'); await page.selectOption('#format', 'qbocsv');
      for (const a of answers) { assert.ok(await page.isDisabled('#download'), a); await page.click(`.answer:has-text("${a}")`, { timeout: 5000 }); }
      const [d] = await Promise.all([page.waitForEvent('download'), page.click('#download', { timeout: 5000 })]), out = fs.readFileSync(await d.path(), 'utf8').trim().split(/\r?\n/).slice(1);
      await page.close(); return out;
    };
    const H = 'Date,Description,Amount\n';
    assert.deepEqual(await run([H + '08/07/2026,ATM A,-5.00\n08/05/2026,B,9.00\n'], ['August 7']), ['08/07/2026,ATM A,-5.00', '08/05/2026,B,9.00']);
    assert.deepEqual(await run([H + '08/07/2026,ATM A,-5.00\n08/05/2026,B,9.00\n'], ['July 8']), /* 8 July: the file keeps its day/month order, and the page says so */ ['08/07/2026,ATM A,-5.00', '08/05/2026,B,9.00']);
    assert.deepEqual(await run([H + '08/28/2026,A,5.00\n08/27/2026,REFUND B,9.00\n'], ['mixed', 'is right']), ['08/28/2026,A,-5.00', '08/27/2026,REFUND B,9.00']);
    assert.deepEqual(await run([H + '08/28/2026,A,5.00\n08/27/2026,B,9.00\n'], ['All money out']), ['08/28/2026,A,-5.00', '08/27/2026,B,-9.00']);
    const swapped = 'Date,Description,Credit,Debit\n09/14/2026,PAYROLL DIRECT DEPOSIT,,1353.84\n09/16/2026,RENT PAYMENT,225.19,\n';
    assert.deepEqual(await run([swapped], ['No, money in']), ['09/14/2026,PAYROLL DIRECT DEPOSIT,1353.84', '09/16/2026,RENT PAYMENT,-225.19']);
    assert.deepEqual(await run([swapped], ['Yes, money out']), ['09/14/2026,PAYROLL DIRECT DEPOSIT,-1353.84', '09/16/2026,RENT PAYMENT,225.19']);
    // a month without money out beside one with both: nothing to ask, nothing turned round
    assert.deepEqual((await run([H + '08/28/2026,ATM A,-5.00\n08/27/2026,B,9.00\n', H + '09/28/2026,C,7.00\n'], [])).sort(), ['08/27/2026,B,9.00', '08/28/2026,ATM A,-5.00', '09/28/2026,C,7.00']);
    // files of two accounts
    const A = 'Account Number,' + H;
    assert.deepEqual(await run([A + '111,08/28/2026,A,-5.00\n', A + '222,08/27/2026,ATM B,-9.00\n222,08/26/2026,C,1.00\n'], ['222 (2)']), ['08/26/2026,C,1.00', '08/27/2026,ATM B,-9.00']);
  } finally { await browser.close(); }
});
test('page: an answer stays on the page and can be changed', { skip }, async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage(), errors = []; page.on('pageerror', e => errors.push(String(e))); await page.goto('file://' + HTML);
    const open = async (name, body) => { await page.setInputFiles('#file', { name, mimeType: 'text/csv', buffer: Buffer.from(body) }); await page.waitForFunction(n => document.querySelector('#fileInfo').textContent.startsWith(n) && !document.querySelector('#result').classList.contains('hidden'), name); await page.selectOption('#format', 'qbocsv'); };
    await open('a.csv', 'Date,Description,Amount\n03/08/2026,SHOP,5.00\n03/05/2026,PAYMENT THANK YOU,-9.00\n');
    assert.match(await page.innerText('#need'), /Month first, the dates run from 2026-03-05 to 2026-03-08\. Day first, from 2026-05-03 to 2026-08-03/);
    await page.click('.answer:has-text("August 3")'); await page.click('.answer:has-text("Leave them")');
    assert.ok(!await page.isDisabled('#download')); assert.match(await page.innerText('#answered'), /What is 03\/08\/2026\? August 3\. The dates now run from 2026-05-03 to 2026-08-03[\s\S]*Purchases are positive and payments negative\. Leave them as they are/);
    await page.click('#answered .undo >> nth=0'); assert.ok(await page.isDisabled('#download')); assert.ok(await page.isHidden('#answered')); // both answers are open again
    await page.click('.answer:has-text("March 8")'); await page.click('.answer:has-text("Flip the signs")'); assert.match(await page.innerText('#preview'), /2026-03-08\s+SHOP\s+-5\.00/);
    await page.click('#answered .undo >> nth=1'); assert.ok(!await page.isChecked('#invert')); await page.click('.answer:has-text("Flip the signs")');
    await page.uncheck('#invert'); assert.doesNotMatch(await page.innerText('#answered'), /Flip the signs/); // changed by hand
    await open('b.csv', 'Date,Description,Amount\n03/28/2026,SHOP,-5.00\n03/25/2026,B,9.00\n'); assert.ok(await page.isHidden('#answered'));
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
