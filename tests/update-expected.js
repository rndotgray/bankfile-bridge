// Rebuild tests/fixtures/expected/*.qfx. Use only after an intended output change, and review the diff.
const fs = require('fs');
const path = require('path');
const { loadCore } = require('./load-core');
const CASES = require('./cases');
const B = loadCore();
const FIX = path.join(__dirname, 'fixtures');
const NOW = new Date(Date.UTC(2026, 11, 20, 0, 0, 0));
for (const c of CASES) {
  const r = B.convert(fs.readFileSync(path.join(FIX, c.file), 'utf8'), { currency: c.currency });
  const out = path.join(FIX, 'expected', c.file.replace(/\.csv$/, '.qfx'));
  fs.writeFileSync(out, B.toOFX(r, 'qfx', { currency: c.currency, id: '1234' }, NOW));
  console.log('wrote', path.relative(process.cwd(), out));
}
