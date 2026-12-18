# BankFile Bridge (free version)

Convert bank and credit card statements (text PDF or CSV) into QBO, QFX, OFX and QuickBooks Online CSV files, in your browser, offline.

- One HTML file. Download it, open it in Chrome or Edge, drop in a statement.
- Nothing is uploaded. The page is blocked from making network connections (Content-Security-Policy `default-src 'none'`).
- No account, no install.

## Free version and paid version

| | Free (this repository) | Paid ($39 once) |
|---|---|---|
| Transactions per file | 10 | Unlimited |
| PDF and CSV input | Yes | Yes |
| QBO, QFX, OFX, QuickBooks Online CSV | Yes | Yes |
| Updates | This repository | 1 year of free updates |

The free version lets you check that your own statement converts correctly before you buy.
Paid version: https://payhip.com/b/xcP1b (14-day refund).

## Download

Download `bankfile-bridge-free.html` from this repository. `SHA256SUMS.txt` lists its SHA-256 checksum.

## Limits

- Scanned (image) PDFs and password-protected PDFs can't be read.
- Tested in current Chrome and Edge on Windows. On a Mac, try the free version first.
- Statement layouts vary. If yours doesn't convert correctly, please open an issue describing the layout (don't attach a real statement).

## License

BankFile Bridge free version: free to use; redistribution of modified copies is not permitted.
Includes pdf.js (https://github.com/mozilla/pdf.js), Copyright Mozilla Foundation and contributors, under the Apache License 2.0. The full license text is at the end of the HTML file.
