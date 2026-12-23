'use strict';
// The free version says where the full version is: in the note at the top, and next to "only the first 10 transactions".
// The full version shows no link. Opening the page sends nothing. All samples are made up.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { HTML } = require('./load-core');
let chromium = null;
try { ({ chromium } = require('playwright')); } catch { /* skip if missing */ }
const twelve = 'Date,Description,Amount\n' + Array.from({ length: 12 }, (_, i) => `07/${String(i + 1).padStart(2, '0')}/2026,SHOP ${i + 1},-${i + 1}.00`).join('\n') + '\n';

test('browser: the free version links to the full version; the full version does not', { skip: !chromium && 'playwright is not installed' }, async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bfb-link-'));
  fs.writeFileSync(path.join(dir, 'twelve.csv'), twelve);
  fs.writeFileSync(path.join(dir, 'paid.html'), fs.readFileSync(HTML, 'utf8').replace(/^  const FREE_LIMIT = 10;$/m, '  const FREE_LIMIT = null;'));
  const b = await chromium.launch();
  try {
    for (const [html, links] of [[HTML, 2], [path.join(dir, 'paid.html'), 0]]) {
      const p = await b.newPage();
      const requests = [], errors = [];
      p.on('request', r => { if (!/^(file|data|blob):/.test(r.url())) requests.push(r.url()); });
      p.on('pageerror', e => errors.push(String(e)));
      await p.goto('file://' + html);
      await p.setInputFiles('#file', path.join(dir, 'twelve.csv'));
      await p.waitForFunction(() => document.querySelectorAll('#preview tr').length > 1);
      const a = p.locator('a[href="https://payhip.com/b/xcP1b"]');
      assert.equal(await a.count(), links, html);
      if (links) {
        assert.equal(await a.first().getAttribute('target'), '_blank');
        assert.match(await p.innerText('#msgs'), /only the first 10 of \d+ transactions were converted\. The full version \(\$39, one-time\) converts the whole file\./);
      }
      assert.deepEqual(requests, []);
      assert.deepEqual(errors, []);
      await p.close();
    }
  } finally { await b.close(); }
});
