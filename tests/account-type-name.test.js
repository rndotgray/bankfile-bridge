// Up to v0.2.27 any "credit" or "card" in the file name made the account a credit card, also for debit-credit.csv
// and credit-union-checking.csv, so a checking account got a credit card file. All data here is made up.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { HTML } = require('./load-core');
let chromium = null;
try { ({ chromium } = require('playwright')); } catch { /* skip */ }
const skip = !chromium && 'playwright is not installed';
const DATA = Buffer.from('Date,Description,Amount\n12/01/2026,SALARY,1000.00\n12/13/2026,GROCERIES,-50.00\n');
const SAMPLES = path.join(__dirname, '..', 'samples');

async function withPage(fn) {
  const browser = await chromium.launch();
  try { const page = await browser.newPage({ acceptDownloads: true }); await page.goto('file://' + HTML); await fn(page); } finally { await browser.close(); }
}
const open = async (page, f) => { await page.setInputFiles('#file', f); await page.waitForSelector('#result:not(.hidden)'); };

test('the file name sets the account type only when it names a credit card', { skip }, () => withPage(async page => {
  for (const [name, want] of Object.entries({
    'debit-credit-columns.csv': 'CHECKING', 'credit-union-checking.csv': 'CHECKING', 'Credit Union 2026-12.csv': 'CHECKING', 'debitcard_december.csv': 'CHECKING', 'visa-debit.csv': 'CHECKING', 'discarded.csv': 'CHECKING', 'cardiff-branch.csv': 'CHECKING', 'Discover_Savings.csv': 'CHECKING', 'discovery-bank.csv': 'CHECKING', 'statement.csv': 'CHECKING',
    'my-card.csv': 'CREDITCARD', 'creditcard_2026.csv': 'CREDITCARD', 'CreditCard3.csv': 'CREDITCARD', 'credit card dec.csv': 'CREDITCARD', 'CARD1234.csv': 'CREDITCARD', 'amex-december.csv': 'CREDITCARD', 'Discover-Statement.csv': 'CREDITCARD', 'visa.csv': 'CREDITCARD', 'MasterCard.csv': 'CREDITCARD', 'cards_2026.csv': 'CREDITCARD',
  })) { await open(page, { name, mimeType: 'text/csv', buffer: DATA }); assert.equal(await page.inputValue('#acctType'), want, name); }
}));
test('the samples convert to the QFX files next to them', { skip }, () => withPage(async page => {
  const clean = s => s.replace(/<DTSERVER>\d+/, '').replace(/\r/g, '');
  for (const f of ['checking-us', 'card-positive-purchases', 'debit-credit-columns']) {
    await open(page, path.join(SAMPLES, `${f}.csv`)); await page.selectOption('#format', 'qfx');
    if (f.startsWith('card')) await page.check('#invert');
    if (await page.isDisabled('#download')) await page.check('#noBal', { force: true });
    const [d] = await Promise.all([page.waitForEvent('download'), page.click('#download')]);
    assert.equal(clean(fs.readFileSync(await d.path(), 'utf8')), clean(fs.readFileSync(path.join(SAMPLES, `${f}.qfx`), 'utf8')), f);
  }
}));
