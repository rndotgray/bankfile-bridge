'use strict';
// Measures combining: makes two made-up statements whose periods overlap and rewrites descriptions in the overlap
// the way banks do between downloads. The Memo column holds the true transaction number.
// Counts transactions left twice after combining (duplicates) and separate ones merged into one (wrong merges).
// Usage: node tests/merge-similar-eval.js [number of trials]
const { loadCore } = require('./load-core');

// fixed random numbers, the same on every run
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }

const MERCHANTS = ['COFFEE CART', 'GROCERY MART 0412', 'CITY WATER UTILITY', 'AMAZON MARKETPLACE SEATTLE WA', 'SHELL OIL 57442', 'NETFLIX.COM',
  'PAYROLL EXAMPLE CO', 'CORNER BAKERY', 'PHARMACY PLUS 118', 'PARKING METER DOWNTOWN', 'BOOKSHOP AND CAFE', 'HARDWARE DEPOT 22'];

// ways a description changes. The last two leave nothing to match on, so missing them is expected
const VARIANTS = {
  case: d => d.toLowerCase().replace(/\b\w/g, c => c.toUpperCase()),
  cut: d => d.slice(0, 18),
  pos: d => 'POS PURCHASE ' + d,
  ref: (d, r) => d + ' REF ' + String(100000 + Math.floor(r() * 899999)),
  ach: d => 'ACH DEBIT ' + d + ' PPD',
  punct: d => d.replace(/ /g, '*'),
  hash: d => d.replace(/ (\d+)$/, ' #$1'),
  date: (d, r) => d + ' ' + String(1 + Math.floor(r() * 12)).padStart(2, '0') + '/' + String(1 + Math.floor(r() * 28)).padStart(2, '0'),
  renamed: d => 'SQ *' + d.split(' ')[0].slice(0, 4),
  other: () => 'CARD PURCHASE',
};
const KINDS = Object.keys(VARIANTS);

function makeTrial(seed) {
  const r = rng(seed);
  const truth = [];
  let id = 0;
  for (let day = 1; day <= 60; day++) {
    const n = Math.floor(r() * 2.2);
    for (let k = 0; k < n; k++) {
      const m = MERCHANTS[Math.floor(r() * MERCHANTS.length)];
      const amt = m.startsWith('PAYROLL') ? 2000 : -(1 + Math.floor(r() * 9000) / 100);
      truth.push({ id: 'T' + (++id), day, desc: m, amount: amt });
    }
    // confusing on purpose: same date and amount, different merchant (separate transactions)
    if (day % 9 === 0) {
      truth.push({ id: 'T' + (++id), day, desc: 'COFFEE CART', amount: -4.5 });
      truth.push({ id: 'T' + (++id), day, desc: 'CORNER BAKERY', amount: -4.5 });
    }
    // posted after the first download (only in the second file), next to another with the same date, amount and a similar description
    if (day % 11 === 0 && day >= 25 && day <= 40) {
      truth.push({ id: 'T' + (++id), day, desc: 'NETFLIX.COM', amount: -15.49 });
      truth.push({ id: 'T' + (++id), day, desc: 'NETFLIX.COM ADDON', amount: -15.49, onlyB: true });
      truth.push({ id: 'T' + (++id), day, desc: 'SHELL OIL 57442', amount: -40, onlyB: true });
      truth.push({ id: 'T' + (++id), day, desc: 'SHELL OIL 57442', amount: -40 });
    }
    // two real purchases with the same date, amount and merchant
    if (day % 13 === 0) {
      truth.push({ id: 'T' + (++id), day, desc: 'PARKING METER DOWNTOWN', amount: -2 });
      truth.push({ id: 'T' + (++id), day, desc: 'PARKING METER DOWNTOWN', amount: -2 });
    }
  }
  const date = day => { const d = new Date(Date.UTC(2026, 9, day)); return `${String(d.getUTCMonth() + 1).padStart(2, '0')}/${String(d.getUTCDate()).padStart(2, '0')}/2026`; };
  const line = (t, desc) => `${date(t.day)},"${desc}",${t.amount.toFixed(2)},${t.id}`;
  const A = truth.filter(t => t.day <= 40 && !t.onlyB), Bt = truth.filter(t => t.day >= 25);
  const kinds = {};
  const bLines = Bt.map(t => {
    if (t.day > 40 || t.onlyB || r() < 0.35) return line(t, t.desc);     // keep some unchanged
    const kind = KINDS[Math.floor(r() * KINDS.length)];
    kinds[t.id] = kind;
    return line(t, VARIANTS[kind](t.desc, r));
  });
  const head = 'Date,Description,Amount,Memo';
  return { truth, a: [head, ...A.map(t => line(t, t.desc))].join('\n'), b: [head, ...bLines].join('\n'), kinds };
}

function score(merged, truth) {
  // identical transactions (same date, amount, merchant) can't be told apart, so compare counts per group
  const group = t => `${t.day}|${t.amount}|${t.desc}`;
  const byId = Object.fromEntries(truth.map(t => [t.id, group(t)]));
  const want = {}, got = {};
  for (const t of truth) want[group(t)] = (want[group(t)] || 0) + 1;
  for (const t of merged.transactions) { const g = byId[t.memo]; got[g] = (got[g] || 0) + 1; }
  let dupes = 0, lost = 0; // lost: a separate transaction merged away (wrong merge)
  for (const g of Object.keys(want)) { const d = (got[g] || 0) - want[g]; if (d > 0) dupes += d; else lost -= d; }
  return { dupes, lost };
}

function evaluate(trials) {
  const B = loadCore();
  const sum = { exact: { dupes: 0, lost: 0 }, similar: { dupes: 0, lost: 0 }, overlap: 0, changed: 0, byKind: {} };
  for (let s = 1; s <= trials; s++) {
    const { truth, a, b, kinds } = makeTrial(s);
    const ra = B.convert(a, {}), rb = B.convert(b, {});
    const names = ['a.csv', 'b.csv'];
    const exact = B.mergeResults([ra, rb], names), sim = B.mergeResults([ra, rb], names, { similar: true });
    for (const [k, m] of [['exact', exact], ['similar', sim]]) { const x = score(m, truth); sum[k].dupes += x.dupes; sum[k].lost += x.lost; }
    sum.overlap += truth.filter(t => t.day >= 25 && t.day <= 40).length;
    sum.changed += Object.keys(kinds).length;
    const left = {};
    for (const t of sim.transactions) left[t.memo] = (left[t.memo] || 0) + 1; // rewritten ones are alone in their group, so counting by number is fine
    for (const [tid, kind] of Object.entries(kinds)) {
      const k = sum.byKind[kind] || (sum.byKind[kind] = { n: 0, stillTwice: 0 });
      k.n++; if (left[tid] > 1) k.stillTwice++;
    }
  }
  return sum;
}

module.exports = { evaluate, makeTrial };

if (require.main === module) {
  const n = +process.argv[2] || 200;
  const s = evaluate(n);
  console.log(`${n} trials. ${s.overlap} transactions in the overlap, ${s.changed} of them rewritten`);
  console.log(`exact matching only (same FITID): ${s.exact.dupes} duplicates, ${s.exact.lost} lost`);
  console.log(`with similar descriptions:           ${s.similar.dupes} duplicates, ${s.similar.lost} lost`);
  for (const [k, v] of Object.entries(s.byKind)) console.log(`  ${k.padEnd(8)} ${v.stillTwice} of ${v.n} left twice`);
}
