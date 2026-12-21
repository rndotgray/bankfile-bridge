'use strict';
// "Try a made-up sample": the page converts a built-in made-up statement without any file, and sends nothing.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const { HTML } = require('./load-core');
let chromium = null;
try { ({ chromium } = require('playwright')); } catch { /* skip if missing */ }

test('browser: the sample button shows 5 made-up transactions and downloads them, with no network requests', { skip: !chromium && 'playwright is not installed' }, async () => {
  const b = await chromium.launch();
  try {
    const p = await b.newPage({ acceptDownloads: true });
    const requests = [], errors = [];
    p.on('request', r => { if (!/^(file|data|blob):/.test(r.url())) requests.push(r.url()); });
    p.on('pageerror', e => errors.push(String(e)));
    await p.goto('file://' + HTML);
    await p.click('#trySample');
    await p.waitForFunction(() => document.querySelectorAll('#preview tr').length > 1);
    assert.match(await p.textContent('#fileInfo'), /^sample-checking\.csv \(made up\)/);
    assert.equal(await p.locator('#preview tr').count(), 6);
    await p.selectOption('#format', 'qfx');
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#download')]);
    assert.equal(dl.suggestedFilename(), 'sample-checking.qfx');
    const t = fs.readFileSync(await dl.path(), 'utf8');
    assert.deepEqual(t.match(/<TRNAMT>[^\r\n<]*/g).map(s => s.slice(8)), ['2500.00', '-84.17', '-112.40', '1850.00', '-300.00']);
    assert.match(t, /<BALAMT>3853.43/);
    assert.deepEqual(requests, []);
    assert.deepEqual(errors, []);
  } finally { await b.close(); }
});
