// Load the converter (BFB) from bankfile-bridge-free.html and run it in Node, without a browser.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const HTML = path.join(__dirname, '..', 'bankfile-bridge-free.html');

function loadCore() {
  const html = fs.readFileSync(HTML, 'utf8');
  const block = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).find(s => s.includes('BankFile Bridge core'));
  if (!block) throw new Error('core script not found');
  const sandbox = { TextEncoder, TextDecoder, BigInt, Date, Math };
  sandbox.self = sandbox;
  vm.runInNewContext(block, sandbox, { filename: 'bankfile-bridge-core.js' });
  return sandbox.BFB;
}
module.exports = { loadCore, HTML };
