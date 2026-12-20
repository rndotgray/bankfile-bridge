# Your bank only gives PDF statements: get them into Quicken, QuickBooks or Xero

**Short answer:** if the PDF has selectable text (you can highlight a word in it), you can turn it into QFX, QBO, OFX or a QuickBooks Online CSV on your own computer, then check the result against the ending balance printed on the statement. Scanned PDFs (pictures of paper) can't be read this way.

## Check your PDF first

Open the statement and try to select a line of text with the mouse.

- **Text selects:** the steps below will work.
- **Nothing selects, or it looks like a photo:** it's a scan. You'll need OCR first, or ask the bank for a CSV or a downloadable statement.
- **The PDF asks for a password:** open it in your browser, print it to a new PDF ("Save as PDF"), and use that copy.

## Steps

1. Open `bankfile-bridge-free.html` in Chrome or Edge and drop the PDF in.
2. Check the **Preview**. Make sure the number of transactions and the dates match the statement. If the statement period is shown, make sure the years are right, since many statements print dates without a year.
3. Compare the balance. If the statement prints an ending balance (for example "New balance" or "Ending balance"), the page shows it as a hint. Enter it under **Ending balance (optional)** so your accounting program shows the same balance as the statement.
4. Under **Make a file for**, choose your program:
   - **Quicken (.qfx)** for Quicken.
   - **QuickBooks Desktop (.qbo Web Connect)** for QuickBooks Desktop.
   - **QuickBooks Online (3-column .csv)** for QuickBooks Online.
   - **Xero, Wave, GnuCash, others (.ofx)** for most other programs.
5. Click **Download** and import the file the usual way in your program.

A quick way to check the result (made-up numbers): if the statement's beginning balance is 1,200.00 and the converted transactions add up to −340.25, the ending balance should be 859.75. If it isn't, a line was missed or read twice.

## If the result looks wrong

- **Some transactions are missing:** statements sometimes put checks, fees or interest in separate tables. Look at the count in the preview and compare it table by table.
- **Signs are reversed (credit cards):** turn on **Flip signs**.
- **Wrong years on a December–January statement:** check the **Statement period** shown in the preview. If the years are wrong, please open an issue so we can fix the reading.

We have tested the PDF reading on made-up statements, not on every bank's layout. If yours doesn't convert correctly in the free version, please open an issue saying which bank and which part went wrong (no account numbers or real amounts, please).

## Notes

- Nothing is uploaded. The page blocks all network connections, so the statement stays on your computer.
- The free version converts the first 10 transactions of each file. The full version ($39, one-time) has no limit: https://payhip.com/b/xcP1b

_Last checked: December 20, 2026._
