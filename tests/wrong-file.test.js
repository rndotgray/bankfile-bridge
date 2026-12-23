// v0.2.30: a file that is not a CSV (an Excel workbook, a QFX, a picture) used to ask for the date column. Now the page says what to do.
const test = require('node:test');
const assert = require('node:assert/strict');
const { HTML } = require('./load-core');
let chromium = null;
try { ({ chromium } = require('playwright')); } catch { /* skip */ }

test('files that are not a CSV get an answer the person can act on', { skip: !chromium && 'playwright is not installed' }, async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage(); await page.goto('file://' + HTML);
    const open = async (name, content) => { await page.setInputFiles('#file', { name, mimeType: 'application/octet-stream', buffer: Buffer.from(content, 'latin1') }); };
    for (const [name, content, says] of [
      ['Statement.xlsx', 'PK\x03\x04xxxx', /Excel workbook.*Save As.*CSV/],
      ['renamed.csv', 'PK\x03\x04xxxx', /Excel workbook.*Save As.*CSV/],
      ['old.xls', '\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1xx', /older Excel workbook.*Save As/],
      ['web.xls', '<html><table><tr><td>Date</td></tr></table>', /web page.*Save As/],
      ['files.zip', 'PK\x03\x04xxxx', /ZIP file\. Unpack it/],
      ['scan.png', '\x89PNG\r\n\x1a\nxx', /picture/],
      ['bank.qfx', 'OFXHEADER:100\nDATA:OFXSGML\n\n<OFX><SIGNONMSGSRSV1>', /already a \.qfx/],
      ['bank.ofx', '<?xml version="1.0"?>\n<?OFX OFXHEADER="200"?>\n<OFX>', /already a \.qfx/],
      ['bank.qif', '!Type:Bank\nD12/01/2026\nT-5.00\n^\n', /QIF file/],
      ['statement.txt', '%PDF-1.7\n', /Rename it so that it ends in \.pdf/],
      ['broken.pdf', 'not a pdf', /damaged or not really a PDF.*again/],
    ]) {
      await open(name, content);
      await page.waitForFunction(() => document.querySelector('#error').textContent);
      assert.match(await page.innerText('#error'), says, name);
      assert.doesNotMatch(await page.innerText('#error'), /date column/, name);
      assert.equal(await page.isVisible('#settings'), false, name);
    }
    // an ordinary CSV still opens afterwards, and one that mentions these words is not refused
    await open('ok.csv', 'Date,Description,Amount\n12/01/2026,PK ZIP <html> !Type:Bank,-5.00\n');
    await page.waitForSelector('#result:not(.hidden)'); assert.equal(await page.innerText('#error'), '');
  } finally { await browser.close(); }
});
