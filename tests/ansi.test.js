'use strict';
// CSV files that are not UTF-8: Windows-1252 (Western Europe) and Windows-1250 (Polish). All samples are made up.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { HTML } = require('./load-core');

const DIR = path.join(__dirname, 'fixtures', 'ansi');
let chromium = null;
try { ({ chromium } = require('playwright')); } catch { /* skip if missing */ }

test('browser: a Polish Windows-1250 CSV keeps ą ł ż, and a French Windows-1252 CSV keeps é è Œ', { skip: !chromium && 'playwright is not installed' }, async () => {
  const b = await chromium.launch();
  try {
    const p = await b.newPage();
    const errors = [];
    p.on('pageerror', e => errors.push(String(e)));
    await p.goto('file://' + HTML);
    for (const [f, want, notWant] of [['pl-windows-1250.csv', /ZAKUP KARTĄ/, /¥|³/], ['fr-windows-1252.csv', /CAFÉ CRÈME ÉTÉ.*\n?.*ŒUVRE/s, /Ă|Ĺ/]]) {
      await p.evaluate(() => { document.querySelector('#result').classList.add('hidden'); document.querySelector('#error').textContent = ''; });
      await p.setInputFiles('#file', path.join(DIR, f));
      await p.waitForFunction(() => !document.querySelector('#result').classList.contains('hidden') || document.querySelector('#error').textContent);
      assert.equal(await p.textContent('#error'), '', f);
      const prev = await p.innerText('#preview');
      assert.match(prev, want, f);
      assert.doesNotMatch(prev, notWant, f);
    }
    assert.deepEqual(errors, []);
  } finally { await b.close(); }
});
