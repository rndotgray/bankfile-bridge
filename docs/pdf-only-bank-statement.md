# Your bank only gives PDF statements: get them into Quicken, QuickBooks or Xero

> **BankFile Bridge can't be downloaded.** In our own tests, it saved wrong amounts or dates from some bank files, often without a warning. The steps on this page that use it don't work. If you already have a copy, please stop using it and [check any file you imported](../README.md#if-you-imported-a-file-it-made).

If the PDF has selectable text (you can highlight a word in it), you may be able to turn it into QFX, QBO, OFX or a QuickBooks Online CSV on your own computer, then check the result against the ending balance printed on the statement. The page reads some text PDF statements, but many layouts don't work yet. If your bank offers a CSV, use that. Scanned PDFs (pictures of paper) can't be read this way.

The free version converts the first 10 transactions of each file. That lets you check the dates, amounts and signs of those lines, not the rest of the statement.

## Check your PDF first

Open the statement and try to select a line of text with the mouse.

- If the text selects, try the steps below. Not every layout can be read, so compare the result with your statement.
- If nothing selects, or it looks like a photo, it's a scan. You'll need OCR first, or ask the bank for a CSV or a downloadable statement.
- If the PDF asks for a password, open it in your browser, print it to a new PDF ("Save as PDF"), and use that copy.

## Steps (these need BankFile Bridge, which isn't available)

1. Open `bankfile-bridge-free.html` in Chrome or Edge and drop the PDF in. If the account isn't in US dollars, pick its currency under **Currency**.
2. Check the **Preview**. Make sure the number of transactions and the dates match the statement. If the statement period is shown, make sure the years are right, since many statements print dates without a year.
3. Check the total. The statement's beginning balance plus the converted transactions should equal the ending balance printed on the statement (see the example below). To have the page do the sum, open **Advanced (bank IDs and balances)** and enter the two balances in **Opening balance (optional)** and **Ending balance**. If they don't add up, the page says by how much. When the free version converts only the first 10 transactions of a file, it skips this check.
4. If the page didn't get an ending balance, it asks for one before you can download a .qfx, .qbo or .ofx file. For a bank account, it may show the balance printed on the statement with a **Use** button: check it, then click the button. Otherwise, enter the balance and its date under **Advanced (bank IDs and balances)**. For a credit card, enter the amount you owe as a negative number. If you don't know the balance, you can choose to write 0.00.
5. Under **Make a file for**, choose your program:
   - **Quicken (.qfx)** for Quicken.
   - **QuickBooks Desktop (.qbo Web Connect)** for QuickBooks Desktop.
   - **QuickBooks Online (3-column .csv)** for QuickBooks Online.
   - **Xero, Wave, GnuCash, others (.ofx)** for most other programs.
6. Click **Download** and import the file the usual way in your program. Import into a new test account first. We haven't tried importing into Quicken or QuickBooks yet.

A quick way to check the result (made-up numbers): if the statement's beginning balance is 1,200.00 and the converted transactions add up to −340.25, the ending balance should be 859.75. If it isn't, a line was missed or read twice.

## If the result looks wrong

- If some transactions are missing: statements sometimes put checks, fees or interest in separate tables. Look at the count in the preview and compare it table by table.
- If signs are reversed (common on credit cards), turn on **Flip signs**.
- If a December–January statement shows the wrong years, check the **Statement period** shown in the preview. If the years are wrong, please open an issue so we can fix the reading.

We have tested the PDF reading on made-up statements and on sample statements that banks publish, not on every bank's layout. If yours doesn't convert correctly in the free version, please open an issue saying which bank and which part went wrong (no account numbers or real amounts, please).

## Notes

- The page has no code that uploads your statement, and its Content-Security-Policy blocks background network requests.
- The free version converts the first 10 transactions of each file.

_Last checked: December 24, 2026._
