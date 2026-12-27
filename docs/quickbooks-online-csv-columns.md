# QuickBooks Online won't accept your bank CSV: make a clean 3-column file

> **BankFile Bridge can't be downloaded.** In our own tests, it saved wrong amounts or dates from some bank files, often without a warning. The steps on this page that use it don't work. If you already have a copy, please stop using it and [check any file you imported](../README.md#if-you-imported-a-file-it-made).

QuickBooks Online accepts a bank CSV with three columns (Date, Description, Amount) or four columns (Date, Description, Credit, Debit). This guide makes the 3-column file: one date format for every row, and money out as negative numbers. Most bank CSVs have extra columns, summary rows at the top, or separate debit and credit columns, and that is where uploads fail.

## Why your file is rejected

QuickBooks' own help page on formatting bank CSV files (checked December 20, 2026) asks for:

- A 3-column layout (Date, Description, Amount) or a 4-column layout (Date, Description, Credit, Debit).
- Dates in one single format, with no weekday text such as "TUE" in the date cells.
- No zero amounts: those cells should be blank.
- Mac users should save the file as a Windows CSV.

People on the QuickBooks Community describe hours of trying, and a "doesn't recognize the columns" or "date or amount format" error even after cutting the file down to three columns. The usual cause is something you can't see in a spreadsheet: a balance row, a second date column, a summary line above the header, or a thousands separator.

## Steps (these need BankFile Bridge, which isn't available)

1. Download the transactions from your bank as CSV. A text PDF statement also works (not a scan).
2. Open `bankfile-bridge-free.html` in Chrome or Edge and drop the file in.
3. Check the **Preview**. If a column was read wrong, fix it under **Columns (change if something was read wrong)**. If your bank gives both a transaction date and a posted date, pick one under **If there are two dates, use**.
4. Under **Make a file for**, choose **QuickBooks Online (3-column .csv)** and click **Download**.
5. In QuickBooks Online, go to Banking and choose **Upload from file** (it may be under the arrow next to **Link account**). Pick the file, map Date, Description and Amount, and choose the date format that matches the file (MM/DD/YYYY for US dates).

What the downloaded file looks like (made-up data):

```
Date,Description,Amount
12/01/2026,PAYROLL ACME CO,2150.00
12/03/2026,"CITY WATER UTILITY, ACCT 77",-48.17
12/04/2026,GROCERY MART 0412,-63.90
```

There is one header row, no balance column, no thousands separators and no 0.00 rows, and descriptions with commas are quoted.

## If it still fails

- For a credit card, choose the credit card account in QuickBooks, not a bank account. Card CSVs often list purchases as positive numbers. If the preview shows purchases as positive and the page hasn't asked about it, turn on **Flip signs** before downloading.
- If you get a date error, make sure the date format you choose in QuickBooks matches the file. Files from a non-US bank (day first) are written day first.
- Zero amounts aren't a problem: the converter already leaves out 0.00 transactions and lists them under the preview, because QuickBooks rejects them.

We have not yet confirmed this upload in our own QuickBooks Online company. If it fails, please open an issue with the exact message.

## Notes

- The page has no code that uploads your statement, and its Content-Security-Policy blocks background network requests.
- The free version converts the first 10 transactions of each file.

_Last checked: December 20, 2026._
