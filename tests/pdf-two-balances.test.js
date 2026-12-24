'use strict';
// v0.2.40: the summary of a PDF and its last line can name different ending balances; a description can start above its row;
// "Statement Date" can be the day after the period. The layout follows a bank's sample; all data is made up.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const { loadPdfReader, HTML } = require('./load-core');
let chromium = null;
try { ({ chromium } = require('playwright')); } catch { /* skip */ }
const skip = !chromium && 'playwright is not installed';
const it = (str, x, y, w) => ({ str, x, y, w: w || str.length * 5 });
const cols = [it('Date', 40, 640), it('Description', 100, 640), it('Withdrawals', 330, 640), it('Deposits', 420, 640), it('Balance', 520, 640)];
const row = (y, d, n, out, inn, bal) => [it(d, 40, y), it(n, 100, y), ...(out ? [it(out, 385 - out.length * 5, y)] : []), ...(inn ? [it(inn, 460 - inn.length * 5, y)] : []), it(bal, 555 - bal.length * 5, y)];
const items = [it('Statement Date 03/13/2026', 40, 740), it('Beginning Balance 02/12/2026 1,000.00', 40, 720), it('Ending Balance 03/12/2026 887.29', 40, 706), ...cols,
  it('DBT CRD 02/14/26 SHOP ONE', 100, 625), ...row(615, '02/15', 'C#0000', '10.00', '', '990.00'),
  ...row(598, '02/16', 'CHECK 1231', '20.00', '', '970.00'),
  it('DBT CRD 02/16/26 SHOP TWO', 100, 581), ...row(571, '02/17', 'C#0000', '30.00', '', '940.00'),
  ...row(554, '02/24', 'DEPOSIT', '', '5.00', '945.00')];

test('a description line above its row goes to that row, and the period ends on the day of the balance', () => {
  const r = loadPdfReader().extract([items]);
  assert.deepEqual(Array.from(r.rows, x => x.desc), ['DBT CRD 02/14/26 SHOP ONE C#0000', 'CHECK 1231', 'DBT CRD 02/16/26 SHOP TWO C#0000', 'DEPOSIT']);
  assert.equal(r.periodEndISO, '2026-03-12');
});
test('a wrapped description below its row stays with it', () => {
  const r = loadPdfReader().extract([[it('Statement period 02/01/2026 - 02/28/2026', 40, 740), ...cols, ...row(620, '02/15', 'SHOP ONE', '10.00', '', '990.00'), it('SPRINGFIELD', 100, 610),
    ...row(593, '02/16', 'SHOP NUMBER TWO', '20.00', '', '970.00'), it('SHELBYVILLE', 100, 583), ...row(573, '02/17', 'SHOP THREE', '1.00', '', '969.00')]]);
  assert.deepEqual(Array.from(r.rows, x => x.desc), ['SHOP ONE SPRINGFIELD', 'SHOP NUMBER TWO SHELBYVILLE', 'SHOP THREE']);
  assert.equal(r.periodEndISO, '2026-02-28');
});
test('a word such as "refund" alone in the Description column does not change the signs below it', () => {
  const r = loadPdfReader().extract([[it('Statement period 02/01/2026 - 02/28/2026', 40, 740), it('Date', 40, 640), it('Description', 100, 640), it('Amount', 520, 640),
    ...row(620, '02/15', 'SHOP ONE', '', '', '-10.00'), it('CARD PURCHASE', 100, 610), ...row(593, '02/16', 'PAYROLL', '', '', '20.00'), ...row(573, '02/17', 'INTEREST', '', '', '1.00')]]);
  assert.deepEqual(Array.from(r.rows, x => [x.desc, x.amount].join()), ['SHOP ONE CARD PURCHASE,-10.00', 'PAYROLL,20.00', 'INTEREST,1.00']);
});
test('page: two different ending balances are asked about before anything is saved', { skip }, async () => {
  const browser = await chromium.launch();
  try {
    const maker = await browser.newPage(), page = await browser.newPage({ acceptDownloads: true });
    await maker.setContent(`<body style="font:11px Arial;position:relative">${items.map(i => `<span style="position:absolute;white-space:nowrap;left:${i.x}pt;top:${760 - i.y}pt">${i.str}</span>`).join('')}</body>`);
    const buffer = await maker.pdf({ format: 'Letter' });
    const open = async () => { await page.goto('file://' + HTML); await page.setInputFiles('#file', { name: 's.pdf', mimeType: 'application/pdf', buffer }); await page.waitForSelector('#result:not(.hidden)'); };
    const save = async () => { const [d] = await Promise.all([page.waitForEvent('download'), page.click('#download')]); return fs.readFileSync(await d.path(), 'utf8'); };
    for (const [button, bal] of [['(statement)', '887.29'], ['(last line)', '945.00']]) {
      await open(); await page.selectOption('#format', 'qfx');
      assert.match(await page.innerText('#need'), /says "Ending balance 887\.29", but the balance on the last transaction line is 945\.00/); assert.ok(await page.isDisabled('#download'));
      await page.selectOption('#format', 'qbocsv'); assert.ok(!(await page.isDisabled('#download')));
      await page.selectOption('#format', 'qfx'); await page.click(`.answer:has-text("${button}")`); assert.match(await page.innerText('#stats'), new RegExp(`Ending balance\\s*${bal}`));
      const q = await save(); assert.match(q, new RegExp(`<LEDGERBAL>\\s*<BALAMT>${bal}`)); assert.match(q, /<LEDGERBAL>\s*<BALAMT>[^<]*<DTASOF>20260312/); assert.match(q, /<DTEND>20260312/);
    }
  } finally { await browser.close(); }
});
