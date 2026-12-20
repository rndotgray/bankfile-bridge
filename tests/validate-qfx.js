// A strict QFX checker, written separately from the converter so the two cannot share a mistake.
// It checks the rules Quicken is known to be picky about. Returns a list of problems (empty = valid).
const TRNTYPES = new Set(['CREDIT', 'DEBIT', 'INT', 'DIV', 'FEE', 'SRVCHG', 'DEP', 'ATM', 'POS', 'XFER', 'CHECK',
  'PAYMENT', 'CASH', 'DIRECTDEP', 'DIRECTDEBIT', 'REPEATPMT', 'HOLD', 'OTHER']);
const ACCTTYPES = new Set(['CHECKING', 'SAVINGS', 'MONEYMRKT', 'CREDITLINE', 'CD']);
const HEADER = ['OFXHEADER:100', 'DATA:OFXSGML', 'VERSION:102', 'SECURITY:NONE', 'ENCODING:USASCII', 'CHARSET:1252',
  'COMPRESSION:NONE', 'OLDFILEUID:NONE', 'NEWFILEUID:NONE', ''];
const DATE_RE = /^(\d{4})(\d{2})(\d{2})(\d{6}(\.\d{3})?)?(\[[+-]?\d{1,2}(\.\d+)?(:[A-Za-z]{1,9})?\])?$/;

function validDate(v) {
  const m = DATE_RE.exec(v || '');
  if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
}

function validateQfx(input) {
  const problems = [];
  const text = typeof input === 'string' ? input : Buffer.from(input).toString('latin1');
  if (/[^\x20-\x7e\r\n]/.test(text)) problems.push('non-ASCII or control characters');
  if (/\r(?!\n)|(?<!\r)\n/.test(text)) problems.push('line endings are not all CRLF');
  const lines = text.split('\r\n');
  HEADER.forEach((h, i) => { if (lines[i] !== h) problems.push(`header line ${i + 1} is "${lines[i]}", expected "${h}"`); });

  // build a tree: aggregates have no value, leaves always have one
  const root = { name: '#', kids: [] };
  const stack = [root];
  for (const line of lines.slice(HEADER.length)) {
    if (line === '') continue;
    const m = /^<(\/?)([A-Z0-9.]+)>(.*)$/.exec(line);
    if (!m) { problems.push(`bad line: ${line}`); continue; }
    const [, close, name, value] = m;
    if (close) {
      if (stack.length === 1) { problems.push(`stray </${name}>`); continue; }
      const top = stack.pop();
      if (top.name !== name) problems.push(`</${name}> does not close <${top && top.name}>`);
      continue;
    }
    if (value === '') { const n = { name, kids: [] }; stack[stack.length - 1].kids.push(n); stack.push(n); }
    else {
      if (/^(null|nil|undefined|nan)$/i.test(value.trim())) problems.push(`<${name}> is ${value}`);
      if (/&(?!(amp|lt|gt);)/.test(value) || /[<>]/.test(value)) problems.push(`<${name}> has unescaped characters`);
      stack[stack.length - 1].kids.push({ name, value });
    }
  }
  if (stack.length !== 1) problems.push(`unclosed: ${stack.slice(1).map(n => n.name).join(', ')}`);

  const kid = (n, name) => n && n.kids && n.kids.find(k => k.name === name);
  const val = (n, name) => { const k = kid(n, name); return k ? k.value : undefined; };
  const all = (n, name, out = []) => { for (const k of (n && n.kids) || []) { if (k.name === name) out.push(k); all(k, name, out); } return out; };
  const need = (cond, msg) => { if (!cond) problems.push(msg); };

  const ofx = kid(root, 'OFX');
  need(ofx && root.kids.length === 1, 'the file must have exactly one <OFX> element');
  need(ofx && ofx.kids && ofx.kids[0] && ofx.kids[0].name === 'SIGNONMSGSRSV1', 'SIGNONMSGSRSV1 must be the first block inside <OFX> (Quicken rejects files where it comes later)');
  const sonrs = kid(kid(ofx, 'SIGNONMSGSRSV1'), 'SONRS');
  need(sonrs, 'SONRS missing');
  need(val(kid(sonrs, 'STATUS'), 'CODE') === '0', 'sign-on STATUS CODE is not 0');
  need(validDate(val(sonrs, 'DTSERVER')), 'DTSERVER invalid');
  need(val(sonrs, 'LANGUAGE') === 'ENG', 'LANGUAGE is not ENG');
  need(val(kid(sonrs, 'FI'), 'ORG') && val(kid(sonrs, 'FI'), 'FID'), 'FI ORG/FID missing');
  need(/^\d{1,10}$/.test(val(sonrs, 'INTU.BID') || ''), 'INTU.BID missing or not numeric');

  const stmts = [...all(ofx, 'STMTRS'), ...all(ofx, 'CCSTMTRS')];
  need(stmts.length > 0, 'no statement');
  for (const st of stmts) {
    const cc = st.name === 'CCSTMTRS';
    need(/^[A-Z]{3}$/.test(val(st, 'CURDEF') || ''), 'CURDEF invalid');
    if (cc) {
      const a = kid(st, 'CCACCTFROM');
      need(a && /^.{1,22}$/.test(val(a, 'ACCTID') || ''), 'CCACCTFROM/ACCTID invalid');
      need(!kid(st, 'BANKACCTFROM'), 'credit card statement with BANKACCTFROM');
    } else {
      const a = kid(st, 'BANKACCTFROM');
      need(a, 'BANKACCTFROM missing');
      need(/^\d{9}$/.test(val(a, 'BANKID') || ''), `BANKID "${val(a, 'BANKID')}" is not 9 digits`);
      need(/^.{1,22}$/.test(val(a, 'ACCTID') || ''), 'ACCTID invalid');
      need(ACCTTYPES.has(val(a, 'ACCTTYPE')), `ACCTTYPE "${val(a, 'ACCTTYPE')}" invalid`);
    }
    const tl = kid(st, 'BANKTRANLIST');
    need(tl, 'BANKTRANLIST missing');
    need(validDate(val(tl, 'DTSTART')) && validDate(val(tl, 'DTEND')), 'DTSTART/DTEND invalid');
    const fitids = new Set();
    for (const t of all(tl || {}, 'STMTTRN')) {
      need(TRNTYPES.has(val(t, 'TRNTYPE')), `TRNTYPE "${val(t, 'TRNTYPE')}" invalid`);
      need(validDate(val(t, 'DTPOSTED')), `DTPOSTED "${val(t, 'DTPOSTED')}" invalid`);
      need(/^-?\d+\.\d{2,4}$/.test(val(t, 'TRNAMT') || ''), `TRNAMT "${val(t, 'TRNAMT')}" invalid`);
      const f = val(t, 'FITID');
      need(f && !fitids.has(f), `FITID "${f}" missing or repeated`);
      fitids.add(f);
      const name = val(t, 'NAME');
      need(name && name.length <= 32, `NAME "${name}" missing or longer than 32`);
      const memo = val(t, 'MEMO');
      need(memo === undefined || memo.length <= 255, 'MEMO longer than 255');
      need(val(t, 'TRNTYPE') !== 'DEBIT' || +val(t, 'TRNAMT') <= 0, 'DEBIT with a positive amount');
      if (val(t, 'DTPOSTED') && val(tl, 'DTSTART')) {
        need(val(t, 'DTPOSTED').slice(0, 8) >= val(tl, 'DTSTART').slice(0, 8) && val(t, 'DTPOSTED').slice(0, 8) <= val(tl, 'DTEND').slice(0, 8), 'transaction outside DTSTART..DTEND');
      }
    }
    const lb = kid(st, 'LEDGERBAL');
    need(lb && /^-?\d+\.\d{2,4}$/.test(val(lb, 'BALAMT') || '') && validDate(val(lb, 'DTASOF')), 'LEDGERBAL missing or invalid');
  }
  return problems;
}

module.exports = { validateQfx };
