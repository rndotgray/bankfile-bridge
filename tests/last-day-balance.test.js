'use strict';
// v0.2.41: which row of the last day holds the ending balance. All data is made up.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadCore } = require('./load-core');
const end = (...rows) => loadCore().convert(['Date,Description,Amount,Balance', ...rows].join('\n') + '\n', { currency: 'USD' }).meta.endingBalance;
test('one day only, newest first and oldest first', () => {
  assert.equal(end('11/18/2026,SHOP,-1.89,929.42', '11/18/2026,PAY,-23.44,931.31'), 92942);
  assert.equal(end('11/18/2026,PAY,-23.44,931.31', '11/18/2026,SHOP,-1.89,929.42'), 92942);
});
test('days newest first, rows of a day oldest first', () => {
  assert.equal(end('11/18/2026,PAY,-23.44,931.31', '11/18/2026,SHOP,-1.89,929.42', '11/17/2026,A,1.00,954.75'), 92942);
  assert.equal(end('11/17/2026,A,1.00,954.75', '11/18/2026,SHOP,-1.89,929.42', '11/18/2026,PAY,-23.44,931.31'), 92942);
});
test('balances that do not add up: the order of the dates decides', () => {
  assert.equal(end('11/18/2026,PAY,-23.44,500.00', '11/18/2026,SHOP,-1.89,929.42', '11/17/2026,A,1.00,954.75'), 50000);
});
