// v0.2.31: a credit card file whose name says nothing about a card was treated as a checking account without a word, and
// with purchases listed as positive amounts the converted file had the wrong signs. All data here is made up.
const test = require('node:test');
const assert = require('node:assert/strict');
const { HTML } = require('./load-core');
let chromium = null;
try { ({ chromium } = require('playwright')); } catch { /* skip */ }

test('a credit card file is recognised by its content, and its signs are checked against the payment', { skip: !chromium && 'playwright is not installed' }, async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage(); await page.goto('file://' + HTML);
    const open = async (name, csv) => { await page.setInputFiles('#file', { name, mimeType: 'text/csv', buffer: Buffer.from(csv) }); await page.waitForFunction(n => document.querySelector('#fileInfo').textContent.startsWith(n) && !document.querySelector('#result').classList.contains('hidden'), name); return page.innerText('#msgs'); };
    const looks = /looks like a credit card file/, flip = /turn on "Flip signs"/;

    // purchases positive: both settings are named, and following them clears the notes
    let m = await open('activity.csv', 'Date,Description,Amount\n12/14/2026,MADE UP CAFE,12.50\n12/16/2026,ONLINE PAYMENT - THANK YOU,-200.00\n');
    assert.match(m, looks); assert.doesNotMatch(m, flip); // since v0.2.45 the signs are a question that holds the download, not a note
    assert.ok(await page.isDisabled('#download')); assert.match(await page.innerText('#need'), /purchases are positive and payments negative, for example "ONLINE PAYMENT - THANK YOU", -200\.00/);
    await page.selectOption('#acctType', 'CREDITCARD'); m = await page.innerText('#msgs');
    assert.doesNotMatch(m, looks); assert.match(await page.innerText('#need'), /ONLINE PAYMENT/);
    await page.click('.answer:has-text("Flip the signs")'); assert.ok(await page.isChecked('#invert')); assert.match(await page.innerText('#stats'), /./);
    assert.match(await page.innerText('#need'), /amount you owe as a negative number/); assert.doesNotMatch(await page.innerText('#msgs'), /Flip signs|credit card file/);

    // purchases negative: only the account type
    m = await open('Bank1234_Activity.csv', 'Transaction Date,Post Date,Description,Amount\n12/14/2026,12/15/2026,MADE UP CAFE,-12.50\n12/16/2026,12/17/2026,Payment Thank You,200.00\n');
    assert.match(m, looks); assert.doesNotMatch(m, flip);
    m = await open('download.csv', 'Transaction Date,Posted Date,Card No.,Description,Debit,Credit\n2026-12-14,2026-12-15,1234,MADE UP CAFE,12.50,\n');
    assert.match(m, /column "Card No\."/);

    // a checking account that pays a card, or a shop called Thank You, is left alone
    m = await open('account.csv', 'Date,Description,Amount\n12/14/2026,MADE UP CARD AUTOPAY PAYMENT,-200.00\n12/15/2026,THANK YOU FLOWERS,-20.00\n12/16/2026,PAYROLL,900.00\n');
    assert.doesNotMatch(m, looks);

    // an error is shown as an error, not as plain text
    await page.setInputFiles('#file', { name: 'empty.csv', mimeType: 'text/csv', buffer: Buffer.from('') });
    await page.waitForFunction(() => document.querySelector('#error').textContent);
    assert.equal(await page.$eval('#error', e => getComputedStyle(e).backgroundColor), 'rgb(253, 232, 232)');
  } finally { await browser.close(); }
});
