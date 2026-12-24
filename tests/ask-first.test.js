// v0.2.34: a file with transactions in USD and EUR was added up as USD without a word, and a file without headings or a
// balance had its money-out column guessed. Now nothing is saved until the person has answered. All data here is made up.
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
// the first ten columns in the order PayPal documents for its activity download
const PAYPAL = '"Date","Time","TimeZone","Name","Type","Status","Currency","Gross","Fee","Net"\n"12/14/2026","10:00:00","PST","Client A","Payment","Completed","USD","100.00","-3.20","96.80"\n' +
  '"12/15/2026","10:00:00","PST","Client B","Payment","Completed","EUR","40.00","-1.50","38.50"\n"12/16/2026","10:00:00","PST","Shop","Payment","Completed","USD","-20.00","0.00","-20.00"\n"12/17/2026","10:00:00","PST","Later","Payment","Pending","GBP","5.00","0.00","5.00"\n';
const amounts = r => Array.from(r.transactions, t => t.amount);

test('core: one currency at a time', () => {
  const all = BFB.convert(PAYPAL, { currency: 'USD' });
  assert.equal(JSON.stringify(all.meta.currencies), '{"USD":2,"EUR":1}'); assert.ok(all.warnings.some(w => /more than one currency \(USD: 2, EUR: 1\)/.test(w)));
  const usd = BFB.convert(PAYPAL, { currency: 'USD', onlyCurrency: 'USD' });
  assert.deepEqual(amounts(usd), [9680, -2000]); assert.ok(usd.warnings.some(w => /^1 transaction\(s\) in another currency were left out/.test(w)));
  assert.deepEqual(amounts(BFB.convert(PAYPAL, { currency: 'EUR', onlyCurrency: 'EUR' })), [3850]);
  assert.ok(BFB.convert(PAYPAL, { currency: 'GBP', onlyCurrency: 'EUR' }).warnings.some(w => /are in EUR, but Currency is set to GBP/.test(w)));
  // the free limit counts only the chosen currency
  assert.ok(!BFB.convert(PAYPAL, { currency: 'USD', onlyCurrency: 'USD', maxRows: 2 }).meta.truncated);
  // "Amount (EUR)" beside the currency of the shop is in euros throughout
  assert.equal(BFB.convert('Date,Description,Amount (EUR),Currency\n14/12/2026,A,-1.00,USD\n15/12/2026,B,-2.00,EUR\n', { currency: 'EUR' }).meta.currencies, null);
});

async function withPage(fn) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ acceptDownloads: true }); await page.goto('file://' + HTML);
    await fn(page, async (name, csv) => { await page.setInputFiles('#file', { name, mimeType: 'text/csv', buffer: Buffer.from(csv) }); await page.waitForFunction(n => document.querySelector('#fileInfo').textContent.startsWith(n), name); await page.waitForSelector('#result:not(.hidden)'); });
  } finally { await browser.close(); }
}
test('page: a file with two currencies is not saved until one is chosen, in any format', { skip }, () => withPage(async (page, open) => {
  await open('paypal.csv', PAYPAL);
  for (const f of ['qbocsv', 'qbo', 'qfx', 'ofx']) { await page.selectOption('#format', f); assert.ok(await page.isDisabled('#download'), f); assert.match(await page.innerText('#need'), /more than one currency/); }
  assert.doesNotMatch(await page.innerText('#stats'), /115\.30|USD/);
  await page.selectOption('#format', 'qbocsv');
  await page.click('.answer:has-text("Only EUR (1)")');
  assert.equal(await page.inputValue('#currency'), 'EUR'); assert.match(await page.innerText('#stats'), /38\.50 EUR/);
  const [d] = await Promise.all([page.waitForEvent('download'), page.click('#download')]);
  const out = fs.readFileSync(await d.path(), 'utf8'); assert.match(out, /38\.50/); assert.doesNotMatch(out, /96\.80|-20/);
  // the answer belongs to that file
  await open('paypal2.csv', PAYPAL); assert.ok(await page.isDisabled('#download'));
  await page.click('.answer:has-text("All: every amount is already in USD")'); assert.ok(!(await page.isDisabled('#download')));
}));
test('page: without headings and a balance, the person says which amounts are money out', { skip }, () => withPage(async (page, open) => {
  const csv = '2026-12-14,CAFE,12.50,\n2026-12-15,PAY,,500.00\n';
  await open('a.csv', csv); await page.selectOption('#format', 'qbocsv');
  assert.match(await page.innerText('#need'), /2026-12-14, "CAFE", 12\.50\. Did this money leave/); assert.ok(await page.isDisabled('#download'));
  await page.click('.answer:has-text("Yes")'); assert.ok(!(await page.isDisabled('#download')));
  assert.deepEqual(await page.$$eval('#preview td.num', t => t.map(x => x.textContent)), ['-12.50', '500.00']);
  await open('b.csv', csv); assert.ok(await page.isDisabled('#download'));
  await page.click('.answer:has-text("No")'); assert.deepEqual(await page.$$eval('#preview td.num', t => t.map(x => x.textContent)), ['12.50', '-500.00']);
  assert.ok(!(await page.isDisabled('#download')));
  // a balance column proves the order: nothing to ask
  await open('c.csv', '12/14/2026,CAFE,12.50,,987.50\n12/15/2026,PAY,,500.00,1487.50\n'); assert.equal(await page.locator('.answer').count(), 0); assert.ok(!(await page.isDisabled('#download')));
}));

// v0.2.35: columns of a payout report as its documentation lists them
test('an ID column is not the balance, a failed payout is not a transaction, the expected date is only a fallback', () => {
  const H = 'payout_id,effective_at,currency,gross,fee,net,reporting_category,balance_transaction_id,description,payout_expected_arrival_date,payout_status\n';
  const r = BFB.convert(H + 'po_1a,2026-12-14 08:00:00,usd,-100.00,0.00,-100.00,payout,txn_1a4,PAYOUT A,2026-12-16 00:00:00,paid\npo_2b,2026-12-15 08:00:00,usd,-50.00,0.00,-50.00,payout,txn_2b7,PAYOUT B,2026-12-17 00:00:00,failed\n', { currency: 'USD' });
  assert.deepEqual(amounts(r), [-10000]); assert.equal(r.meta.endingBalance, null); assert.equal(r.meta.start, '20261214');
  assert.ok(r.warnings.some(w => /^1 line\(s\) marked as pending, failed/.test(w)));
  const a = BFB.convert('balance_transaction_id,created,available_on,currency,gross,fee,net,reporting_category,description\ntxn_1,2026-12-14 08:00:00,2026-12-18 00:00:00,usd,100.00,3.20,96.80,charge,CLIENT\n', { currency: 'USD' });
  assert.deepEqual(amounts(a), [9680]); assert.equal(a.meta.start, '20261214'); assert.equal(a.meta.endingBalance, null);
});
test('a balance column is used only when it holds amounts', () => {
  const run = b => BFB.convert(`Date,Description,Amount,Balance note\n12/14/2026,A,-5.00,${b[0]}\n12/15/2026,B,-5.00,${b[1]}\n`, { currency: 'USD' }).meta.endingBalance;
  assert.equal(run(['ref AB12', 'ref CD34 checked']), null); assert.equal(run(['$995.00', '$990.00']), 99000); assert.equal(run(['995.00 CR', '990.00 CR']), 99000);
});

// v0.2.36: several files at once (full version) and dates that can be read both ways
const row = (d, n, c, a) => `${d},${n},Completed,${c},${a},0.00,${a}\n`;
const HEAD = 'Date,Name,Status,Currency,Gross,Fee,Net\n';
test('core: files in one currency each are still in different currencies together', () => {
  const r = [HEAD + row('12/14/2026', 'A', 'USD', '10.00'), HEAD + row('12/16/2026', 'B', 'EUR', '20.00')].map(c => BFB.convert(c, { currency: 'USD' }));
  assert.equal(r[0].meta.currencies, null);
  assert.equal(JSON.stringify(BFB.mergeResults(r, ['a.csv', 'b.csv'], {}).meta.currencies), '{"USD":1,"EUR":1}');
  assert.equal(BFB.mergeResults([r[0], r[0]], ['a.csv', 'b.csv'], {}).meta.currencies, null);
});
test('page: combined files ask with the counts of all files, and a file without the chosen currency is left out by name', { skip }, async () => {
  const full = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'bfb-')), 'full.html');
  fs.writeFileSync(full, fs.readFileSync(HTML, 'utf8').replace('const FREE_LIMIT = 10;', 'const FREE_LIMIT = null;'));
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage(); await page.goto('file://' + full);
    const files = [HEAD + row('12/14/2026', 'A', 'USD', '10.00') + row('12/15/2026', 'B', 'EUR', '5.00'), HEAD + row('12/16/2026', 'C', 'USD', '20.00')];
    await page.setInputFiles('#file', files.map((c, i) => ({ name: `f${i}.csv`, mimeType: 'text/csv', buffer: Buffer.from(c) })));
    await page.selectOption('#format', 'qbocsv'); await page.waitForSelector('.answer');
    assert.match(await page.innerText('#need'), /^These files have.*Only USD \(2\)\s*Only EUR \(1\)/s); assert.ok(await page.isDisabled('#download'));
    await page.click('.answer:has-text("Only EUR")');
    assert.ok(!(await page.isDisabled('#download'))); assert.equal(await page.innerText('#error'), '');
    assert.match(await page.innerText('#msgs'), /Left out because nothing in it is in EUR: f1\.csv/); assert.match(await page.innerText('#stats'), /5\.00 EUR/);
  } finally { await browser.close(); }
});
test('page: choosing a currency does not change how the dates are read', { skip }, () => withPage(async (page, open) => {
  await open('d.csv', HEAD + row('02/03/2026', 'A', 'USD', '10.00') + row('04/05/2026', 'B', 'EUR', '5.00')); await page.selectOption('#format', 'qbocsv');
  await page.click('.answer:has-text("Only EUR")');
  assert.match(await page.innerText('#preview'), /2026-04-05/); assert.match(await page.innerText('#msgs'), /Read as month\/day\/year/);
  await page.selectOption('#currency', 'GBP'); assert.match(await page.innerText('#preview'), /2026-05-04/);
}));

// v0.2.37: combined files come from the same bank, so what one of them proves holds for the others
test('page: combined files share the date order and the money-out column that one of them proves', { skip }, async () => {
  const full = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'bfb-')), 'full.html');
  fs.writeFileSync(full, fs.readFileSync(HTML, 'utf8').replace('const FREE_LIMIT = 10;', 'const FREE_LIMIT = null;'));
  const browser = await chromium.launch();
  const open = async files => {
    const page = await browser.newPage(); await page.goto('file://' + full);
    await page.setInputFiles('#file', files.map((c, i) => ({ name: `f${i}.csv`, mimeType: 'text/csv', buffer: Buffer.from(c) })));
    await page.waitForFunction(() => !document.querySelector('#result').classList.contains('hidden') || document.querySelector('#error').textContent);
    await page.selectOption('#format', 'qbocsv'); return page;
  };
  const H = 'Date,Description,Amount\n';
  try {
    let page = await open([H + '13/02/2026,A,-1.00\n', H + '02/04/2026,C,-3.00\n']);
    assert.match(await page.innerText('#preview'), /2026-04-02/); assert.doesNotMatch(await page.innerText('#msgs'), /ambiguous/);
    page = await open([H + '13/02/2026,A,-1.00\n', H + '02/14/2026,C,-3.00\n']);
    assert.match(await page.innerText('#msgs'), /different orders: month first in f1\.csv, day first in f0\.csv/);
    // money in comes first, which only the first file's balance shows
    page = await open(['12/14/2026,PAY,50.00,,1050.00\n12/15/2026,CAFE,,10.00,1040.00\n', '12/16/2026,SHOP,,7.00,\n12/17/2026,PAY,9.00,,\n']);
    assert.equal(await page.locator('.answer').count(), 0);
    assert.deepEqual(await page.$$eval('#preview td.num', x => x.map(e => e.textContent)), ['50.00', '-10.00', '-7.00', '9.00']);
    // without headings, a different number of columns is a different layout
    page = await open(['12/14/2026,CAFE,-12.50\n12/15/2026,PAY,500.00\n', '12/17/2026,X,5.00,\n12/18/2026,Y,,6.00\n']);
    assert.match(await page.innerText('#error'), /f1\.csv has different columns from f0\.csv/);
    // the currency note does not contradict the question or its answer
    const C = 'Date,Description,Amount,Currency\n';
    for (const b of ['Only EUR', 'All: every']) {
      page = await open([C + '12/14/2026,A,6.00,USD\n', C + '12/15/2026,B,5.00,EUR\n']);
      assert.doesNotMatch(await page.innerText('#msgs'), /but Currency is set to/);
      await page.click(`.answer:has-text("${b}")`); assert.doesNotMatch(await page.innerText('#msgs'), /but Currency is set to/, b);
    }
  } finally { await browser.close(); }
});

test('page: the currency chosen in the file sets the decimals, also after a currency without cents', { skip }, () => withPage(async (page, open) => {
  await open('j.csv', HEAD + row('12/14/2026', 'A', 'USD', '10.55') + row('12/15/2026', 'B', 'JPY', '500')); await page.selectOption('#format', 'qbocsv');
  await page.selectOption('#currency', 'JPY'); await page.click('.answer:has-text("Only USD")');
  assert.match(await page.innerText('#stats'), /10\.55 USD/); assert.doesNotMatch(await page.innerText('#msgs'), /but Currency is set to/);
  await open('k.csv', HEAD + row('12/14/2026', 'A', 'USD', '10.55') + row('12/15/2026', 'B', 'JPY', '500'));
  await page.click('.answer:has-text("Only JPY")'); assert.match(await page.innerText('#stats'), /\b500 JPY/);
}));
test('page: picking the same currency again reads the dates the same way', { skip }, () => withPage(async (page, open) => {
  const day = () => page.innerText('#preview tr:nth-child(2) td');
  const csv = PAYPAL.replace(/12\/1(\d)\/2026/g, '02/0$1/2026');
  const setBy = async c => { await page.$eval('#currency', (e, v) => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }, c); };
  await open('a.csv', csv); await page.click('.answer:has-text("Only USD")'); const first = await day(); assert.match(first, /2026-02-04/);
  await setBy('EUR'); await page.click('.answer:has-text("Only USD")'); assert.equal(await day(), first);
  // a currency set by hand before the first pick still decides the order
  await open('b.csv', csv); await setBy('GBP'); await page.click('.answer:has-text("Only USD")'); assert.match(await day(), /2026-04-02/);
  await setBy('EUR'); await page.click('.answer:has-text("Only USD")'); assert.match(await day(), /2026-04-02/);
}));
test('page: the QuickBooks Online CSV says how its dates are written', { skip }, () => withPage(async (page, open) => {
  await open('a.csv', 'Date,Description,Amount\n14/12/2026,A,-1.00\n03/12/2026,B,2.00\n'); await page.selectOption('#format', 'qbocsv'); assert.match(await page.innerText('#dlName'), /day\/month\/year/);
  await open('b.csv', 'Date,Description,Amount\n12/14/2026,A,-1.00\n12/03/2026,B,2.00\n'); assert.match(await page.innerText('#dlName'), /month\/day\/year/);
  await page.selectOption('#format', 'qfx'); assert.match(await page.innerText('#dlName'), /\.qfx$/);
}));
// v0.2.42: found while importing into GnuCash. The page said "Change it if the account is in KWD", but KWD wasn't in the menu
test('page: the one currency of a file can be chosen even if it is not in the menu', { skip }, () => withPage(async (page, open) => {
  for (const [name, csv, cur, net] of [['kwd.csv', 'Date,Description,Amount,Currency\n2026-11-03,CAFE,-1.255,KWD\n2026-11-14,SALARY,900.500,KWD\n', 'KWD', '899.245'],
    ['sek.csv', 'Date,Description,Amount (SEK)\n2026-11-03,CAFE,-45.50\n2026-11-14,SALARY,900.00\n', 'SEK', '854.50']]) {
    await open(name, csv); assert.equal(await page.inputValue('#currency'), 'USD'); assert.match(await page.innerText('#msgs'), new RegExp('are in ' + cur));
    await page.selectOption('#currency', cur, { timeout: 2000 }); assert.match(await page.innerText('#stats'), new RegExp(net.replace('.', '\\.') + ' ' + cur));
    await page.selectOption('#format', 'ofx'); await page.evaluate(() => { document.querySelector('#advanced').open = true; }); await page.fill('#endBal', net); await page.fill('#endDate', '2026-11-14');
    const [d] = await Promise.all([page.waitForEvent('download'), page.click('#download')]);
    const t = fs.readFileSync(await d.path(), 'utf8'); assert.match(t, new RegExp('<CURDEF>' + cur)); assert.match(t, cur === 'KWD' ? /<TRNAMT>-1\.255/ : /<TRNAMT>-45\.50/);
    assert.equal((await page.$$eval('#currency option', o => o.map(x => x.value))).filter(v => v === cur).length, 1);
  }
}));
