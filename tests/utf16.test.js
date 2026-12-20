'use strict';
// UTF-16 CSV files (such as Excel's "Unicode Text"), with and without a byte-order mark, little- and big-endian. All samples are made up.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { HTML } = require('./load-core');

const DIR = path.join(__dirname, 'fixtures', 'utf16');
let chromium = null;
try { ({ chromium } = require('playwright')); } catch { /* skip if missing */ }

const CASES = [['bom-le.csv', 3], ['bom-be.csv', 3], ['nobom-le.csv', 3], ['tab-bom-le.csv', 3], ['nobom-be.csv', 2]];

test('browser: UTF-16 CSV files are read and accented letters come through (also when combining in the full version)', { skip: !chromium && 'playwright is not installed' }, async () => {
  const b = await chromium.launch();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bfb-u16-'));
  try {
    const p = await b.newPage();
    const errors = [];
    p.on('pageerror', e => errors.push(String(e)));
    await p.goto('file://' + HTML);
    for (const [f, n] of CASES) {
      await p.evaluate(() => { document.querySelector('#result').classList.add('hidden'); document.querySelector('#error').textContent = ''; });
      await p.setInputFiles('#file', path.join(DIR, f));
      await p.waitForFunction(() => !document.querySelector('#result').classList.contains('hidden') || document.querySelector('#error').textContent);
      assert.equal(await p.textContent('#error'), '', f);
      assert.match(await p.innerText('#stats'), new RegExp(`Transactions\\s+${n}\\b`), f);
      if (n === 3) assert.match(await p.innerText('#preview'), /CAFÉ MÜLLER/, f);
    }
    // Full version: combine two UTF-16 files
    const paid = fs.readFileSync(HTML, 'utf8').replace(/^  const FREE_LIMIT = 10;$/m, '  const FREE_LIMIT = null;');
    fs.writeFileSync(path.join(dir, 'paid.html'), paid);
    const q = await b.newPage();
    q.on('pageerror', e => errors.push(String(e)));
    await q.goto('file://' + path.join(dir, 'paid.html'));
    await q.setInputFiles('#file', [path.join(DIR, 'bom-le.csv'), path.join(DIR, 'nobom-le.csv')]);
    await q.waitForSelector('#result:not(.hidden)');
    assert.match(await q.innerText('#stats'), /Transactions\s+3\b/, 'the same 3 transactions, each once');
    assert.deepEqual(errors, []);
  } finally { await b.close(); fs.rmSync(dir, { recursive: true, force: true }); }
});
