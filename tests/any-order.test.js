// v0.2.38: found by a review of v0.2.34 to v0.2.37. The answer to a question is about the real money, whatever was set before
// it, and the file that comes out depends on the settings, not on the order they were made in. All data is made up.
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
const amounts = r => Array.from(r.transactions, t => t.amount);
const days = r => Array.from(r.transactions, t => `${t.date.m}/${t.date.d}`);

test('core: decimals of the currency (ISO 4217)', () => {
  const run = (cur, a) => amounts(BFB.convert(`Date,Description,Amount\n2026-04-16,B,${a}\n`, { currency: cur }))[0];
  assert.equal(run('HUF', '-1999.45'), -199945); assert.equal(run('TWD', '-1.50'), -150); assert.equal(run('KWD', '-19.455'), -19455); assert.equal(run('JPY', '-500'), -500);
  const kwd = BFB.convert('Date,Description,Amount\n2026-04-16,B,-19.455\n', { currency: 'KWD' });
  assert.match(BFB.toOFX(kwd, 'ofx', { type: 'CHECKING', id: '1', bankId: '1', currency: 'KWD', endingBalance: 0, balanceDate: '20260416' }), /<TRNAMT>-19\.455/);
});
test('core: a real date column comes before created_at', () => {
  assert.deepEqual(days(BFB.convert('created_at,settled_date,description,amount\n2026-04-30,2026-05-02,A,-5.00\n', {})), ['5/2']);
  assert.deepEqual(days(BFB.convert('available_on,created,description,amount\n2026-05-02,2026-04-30,A,-5.00\n', {})), ['4/30']);
});
test('core: currency signs in a currency column', () => {
  const csv = 'Date,Description,Amount,Currency\n2026-04-15,A,-1.00,$\n2026-04-16,B,-2.00,€\n';
  assert.equal(JSON.stringify(BFB.convert(csv, { currency: 'USD' }).meta.currencies), '{"USD":1,"EUR":1}');
  assert.equal(JSON.stringify(BFB.convert(csv, { currency: 'CAD' }).meta.currencies), '{"CAD":1,"EUR":1}');
});
test('core: only a day above 12 proves the date order; a line without amounts does not hide two amount columns', () => {
  const proven = d => BFB.convert(`Date,Description,Amount\n${d.map(x => x + ',A,-1.00\n').join('')}`, {}).meta.dateProven;
  assert.equal(proven(['20 Jan 2026']), false); assert.equal(proven(['20260120']), false); assert.equal(proven(['01/20/2026', '21/01/2026']), false); assert.equal(proven(['01/20/2026']), true);
  const r = BFB.convert('04/15/2026,CAFE,12.50,\n04/16/2026,PAY,,900.00\n04/17/2026,SHOP,20.00,\n04/18/2026,BAR,3.00,\n04/22/2026,NOTE,,\n', {});
  assert.ok(r.meta.orderGuessed); assert.deepEqual(amounts(r), [-1250, 90000, -2000, -300]);
});

async function session(fn) {
  const full = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'bfb-')), 'full.html');
  fs.writeFileSync(full, fs.readFileSync(HTML, 'utf8').replace('const FREE_LIMIT = 10;', 'const FREE_LIMIT = null;'));
  const browser = await chromium.launch();
  try {
    await fn(async (...files) => {
      const page = await browser.newPage({ acceptDownloads: true }); await page.goto('file://' + full);
      await page.setInputFiles('#file', files.map((c, i) => ({ name: `f${i}.csv`, mimeType: 'text/csv', buffer: Buffer.from(c) })));
      await page.waitForSelector('#result:not(.hidden)'); await page.selectOption('#format', 'qbocsv');
      await page.evaluate(() => { document.querySelectorAll('details').forEach(d => { d.open = true; }); });
      page.col = (k, v) => page.selectOption(`#mapping select[data-k="${k}"]`, String(v));
      page.say = t => page.click(`.answer:has-text("${t}")`);
      page.out = async () => { assert.ok(!(await page.isDisabled('#download'))); const [d] = await Promise.all([page.waitForEvent('download'), page.click('#download')]); return fs.readFileSync(await d.path(), 'utf8').trim().split(/\r?\n/).slice(1).map(l => l.replace(/"/g, '')); };
      return page;
    });
  } finally { await browser.close(); }
}
const IN_FIRST = '04/15/2026,COFFEE,,12.50\n04/16/2026,SALARY,900.00,\n04/17/2026,SHOP,,20.00\n';
const RIGHT = ['04/15/2026,COFFEE,-12.50', '04/16/2026,SALARY,900.00', '04/17/2026,SHOP,-20.00'];

test('page: "Yes, money out" is about the money, with Flip signs on or off', { skip }, () => session(async open => {
  let p = await open(IN_FIRST); await p.say('Yes'); assert.deepEqual(await p.out(), RIGHT);
  p = await open(IN_FIRST); await p.check('#invert'); await p.say('Yes'); assert.deepEqual(await p.out(), RIGHT);
}));
test('page: one amount column or two, never a mix', { skip }, () => session(async open => {
  const csv = '04/15/2026,COFFEE,12.50,\n04/16/2026,SALARY,,900.00\n04/17/2026,SHOP,20.00,\n', seen = [];
  let p = await open(csv); await p.col('amount', 2); await p.say('All money in'); seen.push(await p.out());
  p = await open(csv); await p.say('Yes'); await p.col('amount', 2); await p.say('All money in'); seen.push(await p.out());
  assert.deepEqual(seen[0], seen[1]); assert.equal(seen[0].length, 2); // the line without that amount is listed as skipped
  await p.col('debit', 2); await p.col('credit', 3); assert.equal(await p.inputValue('#mapping select[data-k="amount"]'), '-1'); assert.deepEqual(await p.out(), RIGHT);
}));
test('page: a balance column picked by hand does not answer the question', { skip }, () => session(async open => {
  const p = await open('04/15/2026,SALARY,900.00,,\n04/15/2026,COFFEE,,12.50,987.50\n04/16/2026,SHOP,,20.00,\n04/16/2026,GAS,,30.00,937.50\n');
  await p.col('balance', 4); assert.ok(await p.isDisabled('#download')); await p.say('No');
  assert.deepEqual((await p.out()).map(l => l.split(',')[2]), ['900.00', '-12.50', '-20.00', '-30.00']);
}));
test('page: the date order and the currency answer survive a detour', { skip }, () => session(async open => {
  const csv = 'Date,Description,Amount,Currency\n04/05/2026,ATM A,-10.00,USD\n04/06/2026,ATM B,-20.00,EUR\n04/07/2026,PAYROLL C,30.00,EUR\n';
  let p = await open(csv); await p.say('Only EUR'); await p.say('April 5'); const straight = await p.out(); assert.match(await p.innerText('#preview'), /2026-04-06/);
  p = await open(csv); await p.say('Only EUR'); await p.say('April 5'); await p.col('amount', -1); assert.notEqual(await p.innerText('#error'), ''); await p.col('amount', 2); assert.deepEqual(await p.out(), straight);
  // another currency set by hand: the question comes back instead of a new label on the same amounts
  for (const a of ['Only USD', 'All: every']) { p = await open(csv); await p.say(a); await p.say('April'); await p.selectOption('#currency', 'EUR'); assert.ok(await p.isDisabled('#download'), a); await p.say('Only EUR'); assert.equal((await p.out()).length, 2); }
}));
test('page: combined files: month names prove nothing, and a line without amounts is no reason to misread a file', { skip }, () => session(async open => {
  const H = 'Date,Description,Amount\n';
  let p = await open(H + '05 Jan 2026,A,-1.00\n20 Jan 2026,B,-1.00\n', H + '04/02/2026,C,-1.00\n'); assert.match(await p.innerText('#msgs'), /f1\.csv: Dates are ambiguous/);
  p = await open(H + '20 Jan 2026,B,-1.00\n', H + '14/02/2026,C,-1.00\n'); assert.doesNotMatch(await p.innerText('#msgs'), /different orders/);
  const a = '04/15/2026,CAFE,12.50,\n04/16/2026,PAY,,900.00\n', b = '04/20/2026,BOOKS,15.00,\n04/21/2026,GIFT,,5.00\n04/21/2026,TEA,2.00,\n04/21/2026,BUS,1.00,\n04/22/2026,NOTE,,\n';
  for (const files of [[a, b], [b, a]]) { p = await open(...files); await p.say('Yes'); assert.deepEqual((await p.out()).map(l => l.split(',')[2]), ['-12.50', '900.00', '-15.00', '5.00', '-2.00', '-1.00']); }
}));

test('core: an empty or a check number column does not hide money in', () => {
  const r = BFB.convert('04/11/2026,BUY1,,10.00,\n04/12/2026,BUY2,,20.00,\n04/13/2026,BUY3,,30.00,\n04/14/2026,BUY4,,40.00,\n04/20/2026,PAYMENT,,,500.00\n', {});
  assert.deepEqual(amounts(r), [-1000, -2000, -3000, -4000, 50000]);
  const b = BFB.convert('04/11/2026,BUY1,,10.00,,90.00\n04/12/2026,NOTE,,,,\n04/20/2026,PAY,,,500.00,590.00\n', {});
  assert.deepEqual(amounts(b), [-1000, 50000]); assert.equal(b.meta.endingBalance, 59000); assert.ok(!b.meta.orderGuessed);
});
test('core: check numbers in some lines are not the money-out column', () => {
  assert.deepEqual(amounts(BFB.convert('04/13/2026,A,1000,,674.77,1674.77\n04/14/2026,B,,252.38,,1422.39\n', {})), [67477, -25238]);
  assert.deepEqual(amounts(BFB.convert('04/13/2026,A,500,,1500\n04/14/2026,B,,200,1300\n', {})), [50000, -20000]); // whole amounts still work
});
test('core: a date column with few dates is not the date; an amount left out because of the column is reported', () => {
  assert.deepEqual(days(BFB.convert('created,refunded_date,description,amount\n2026-04-01,,A,-1.00\n2026-04-02,2026-04-09,B,-2.00\n2026-04-03,,C,-3.00\n', {})), ['4/1', '4/2', '4/3']);
  const two = BFB.convert('Date,Description,Paid out,Incoming\n04/15/2026,A,5.00,\n04/16/2026,B,,7.00\n', {}); // v0.2.45 finds the other side and says so
  assert.deepEqual(amounts(two), [-500, 700]); assert.ok(two.warnings.some(x => /"Incoming" as money in/.test(x)));
  const w = BFB.convert('Date,Description,Amount,Incoming\n04/15/2026,A,-5.00,\n04/16/2026,B,,7.00\n', {});
  assert.ok(w.warnings.some(x => /^1 line\(s\) were left out because the amount column is empty/.test(x)));
});
test('page: a column set back to (none) brings the question back; a proven order reaches every combined file', { skip }, () => session(async open => {
  let p = await open('04/15/2026,COFFEE,12.50,\n04/16/2026,SALARY,,900.00\n04/17/2026,SHOP,20.00,\n');
  await p.col('amount', 2); await p.col('amount', -1); assert.ok(await p.isDisabled('#download')); await p.say('Yes'); assert.deepEqual(await p.out(), RIGHT);
  p = await open('04/15/2026,SAL,,100.00,1100.00\n04/16/2026,X,5.00,,1095.00\n', '05/20/2026,BOOKS,15.00,,\n05/21/2026,REFUND,,8.00,\n05/22/2026,NOTE,,,\n');
  assert.equal(await p.locator('.answer').count(), 0); assert.deepEqual((await p.out()).map(l => l.split(',')[2]), ['100.00', '-5.00', '-15.00', '8.00']);
}));
