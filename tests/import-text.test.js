// v0.2.42: found by importing the files into GnuCash 5.5. All data is made up.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadCore, HTML } = require('./load-core');
const B = loadCore();
let chromium = null;
try { ({ chromium } = require('playwright')); } catch { /* skip */ }
const skip = !chromium && 'playwright is not installed';
const file = desc => B.toOFX(B.convert(`Date,Description,Amount\n12/14/2026,"${desc.replace(/"/g, '""')}",-1.00\n`, { currency: 'USD' }), 'ofx', { id: '1111' });
const field = (t, f) => (t.match(new RegExp(`<${f}>(.*)`)) || [])[1];

test('the date stays the same day from UTC-10 to UTC+13', () => {
  const t = file('CAFE');
  for (const f of ['DTPOSTED', 'DTSTART', 'DTEND', 'DTASOF']) {
    const v = field(t, f); assert.match(v, /^\d{14}$/);
    const utc = new Date(v.replace(/(....)(..)(..)(..)(..)(..)/, '$1-$2-$3T$4:$5:$6Z'));
    for (const z of ['Pacific/Honolulu', 'America/Los_Angeles', 'UTC', 'Asia/Tokyo', 'Pacific/Auckland']) assert.equal(utc.toLocaleDateString('en-CA', { timeZone: z }), '2026-12-14', `${f} ${z}`);
  }
});
test('page: places further from UTC get a time that is the same day there', { skip }, async () => {
  const browser = await chromium.launch();
  try {
    for (const [z, time] of [['America/New_York', '105900'], ['Asia/Tokyo', '105900'], ['Pacific/Honolulu', '105900'], ['Pacific/Auckland', '090000'], ['Pacific/Apia', '090000'], ['Pacific/Chatham', '090000'], ['Pacific/Kiritimati', '090000'], ['Pacific/Pago_Pago', '120000']]) {
      const page = await browser.newPage({ timezoneId: z }); await page.goto('file://' + HTML);
      await page.setInputFiles('#file', { name: 'a.csv', mimeType: 'text/csv', buffer: Buffer.from('Date,Description,Amount,Balance\n01/14/2026,CARD PURCHASE,-1.00,9.00\n07/15/2026,CARD PURCHASE,-2.00,7.00\n') });
      await page.waitForSelector('#result:not(.hidden)'); await page.selectOption('#format', 'ofx');
      const [d] = await Promise.all([page.waitForEvent('download'), page.click('#download')]), t = require('fs').readFileSync(await d.path(), 'utf8');
      const posted = [...t.matchAll(/<DTPOSTED>(.*)/g)].map(m => m[1].trim()); assert.deepEqual(posted.sort(), ['20260114' + time, '20260715' + time], z);
      for (const v of posted) assert.equal(new Date(v.replace(/(....)(..)(..)(..)(..)(..)/, '$1-$2-$3T$4:$5:$6Z')).toLocaleDateString('en-CA', { timeZone: z }).replace(/-/g, ''), v.slice(0, 8), z);
      await page.close();
    }
  } finally { await browser.close(); }
});
test('letters outside ASCII become the closest plain letters', () => {
  for (const [from, to] of [['ŁÓDŹ SKLEP ØRSTED', 'LODZ SKLEP ORSTED'], ['Tytuł: płatność', 'Tytul: platnosc'], ['MÜNCHEN GRÜßE', 'MUENCHEN GRUESSE'], ['Grüße aus Österreich', 'Gruesse aus Oesterreich'],
    ['ÜBER', 'UEBER'], ['Ü', 'Ue'], ['TIENDA NIÑO', 'TIENDA NINO'], ['ŒUVRE Æble', 'OEUVRE Aeble'], ['DASH… – “Q” 1º', 'DASH... - "Q" 1o'], ['PIZZA 🍕 PLACE', 'PIZZA ? PLACE'], ['Mu\u0308ller', 'Mueller']])
    assert.equal(field(file(from), 'NAME').replace(/&amp;/g, '&'), to, from);
});
test('a long memo is never cut inside "&amp;"', () => {
  for (let n = 0; n < 12; n++) {
    const m = field(file('X'.repeat(n) + ' A&B'.repeat(90)), 'MEMO');
    assert.ok(m.length <= 255 && m.length > 240, m.length); assert.doesNotMatch(m.replace(/&amp;/g, ''), /&/);
  }
});
test('page: says which descriptions lose letters, and asks for the account number for .ofx too', { skip }, async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage(); await page.goto('file://' + HTML);
    const open = async csv => { await page.setInputFiles('#file', { name: 'a.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) }); await page.waitForSelector('#result:not(.hidden)'); };
    await open('Date,Description,Amount\n12/14/2026,東京カフェ,-1.00\n12/15/2026,WHAT?,-2.00\n12/16/2026,Płatność,-3.00\n');
    await page.selectOption('#format', 'ofx');
    assert.match(await page.innerText('#msgs'), /1 description\(s\) have characters this file format can't hold.*東京カフェ/); assert.match(await page.innerText('#msgs'), /placeholder 0000/);
    await page.fill('#acctId', '1234'); await page.waitForTimeout(100); assert.doesNotMatch(await page.innerText('#msgs'), /placeholder/);
    await page.selectOption('#format', 'qbocsv'); assert.doesNotMatch(await page.innerText('#msgs'), /can't hold/);
  } finally { await browser.close(); }
});
