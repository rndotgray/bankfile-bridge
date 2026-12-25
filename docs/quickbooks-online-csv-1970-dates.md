# QuickBooks Online shows 01/01/1970 dates or "Error Importing" after a CSV upload

> **BankFile Bridge can't be downloaded.** In our own tests, it saved wrong amounts or dates from some bank files, often without a warning. The steps on this page that use it don't work. If you already have a copy, please stop using it and [check any file you imported](../README.md#if-you-imported-a-file-it-made).

If every transaction from your bank CSV lands on January 1, 1970, QuickBooks Online couldn't read the dates in the file. People on the QuickBooks Community, Intuit staff among them, describe 01/01/1970 as the date QuickBooks fills in when it can't read the one in the file. The usual cause is a mismatch between the dates in the file and the date format you picked while mapping the columns.

This guide makes a new file with one date format on every row, so the format you pick in QuickBooks matches all of it.

## Why the dates come out wrong

Bank CSVs often do one of these:

- Mix formats in one column, for example `12/03/2026` on most rows and `2026-12-03` or `Dec 3, 2026` on a few.
- Write the day first (`03/12/2026` for December 3). That is normal for banks outside the US, but QuickBooks reads it month first if you pick MM/DD/YYYY.
- Add a weekday to the date (`Thu 03/12/2026`) or a time (`12/03/2026 14:05`).
- Put a summary line or a second header above the real header, so the first "dates" QuickBooks sees aren't dates at all.

On a Mac, a CSV saved from Numbers or Excel in the Mac format can also fail. QuickBooks' help asks Mac users to save as a Windows CSV.

## Steps (these need BankFile Bridge, which isn't available)

1. Download the transactions from your bank again as CSV. A text PDF statement also works (not a scan).
2. Open `bankfile-bridge-free.html` in Chrome or Edge and drop the file in.
3. Check the dates in the **Preview**. If they are wrong, set **Dates in the file are** to the order your bank uses (month/day/year or day/month/year). If the page asks what a date such as 03/04/2026 means, pick the answer that matches your statement. The download stays off until you do.
4. Under **Make a file for**, choose **QuickBooks Online (3-column .csv)** and click **Download**.
5. In QuickBooks Online, upload the new file. When you map the columns, pick the date format the new file uses. It is written day first (DD/MM/YYYY) when your bank writes the day first, and month first (MM/DD/YYYY) otherwise, including for year-first dates like 2026-12-03. If you aren't sure, open the file in a text editor and look at a date where the day is above 12.

The downloaded file has one header row, dates written the same way on every row with no weekday or time, and amounts with money out as negative.

## Transactions already imported with 1970 dates

We found no way to change the dates of many imported bank transactions at once. Exclude the 1970 transactions in the Banking feed, then upload the corrected file. If you've already added some of them to your books, undo those first so they go back to the review list, then exclude them. Check that you aren't left with the same transactions twice: the QuickBooks Online CSV has no transaction IDs, so QuickBooks can't skip ones you already imported.

## "Error Importing" or rows that don't come in

A date problem can also show up as a general import error instead of 1970 dates. Other causes that QuickBooks Community posts mention:

- A file from a bank with separate debit and credit columns where only one of them was mapped. The 3-column file from this page avoids that.
- Zero amounts. The page leaves out 0.00 rows and lists them under the preview.
- Special characters in descriptions. We have not confirmed which characters QuickBooks rejects.
- Uploading to a subaccount. [Intuit's help page](https://quickbooks.intuit.com/learn-support/en-us/help-article/bank-transactions/fix-bank-upload-errors-quickbooks-online/L6FBh3zDC_US_en_US) says not to, and calls it a current limitation. We have not tried it ourselves.

We have not yet tried a 1970 case in our own QuickBooks Online company. If a file from this page still gives 1970 dates or an error, please open an issue with the exact message and the date format you picked (no account numbers or real amounts, please).

For the columns QuickBooks Online accepts, see [QuickBooks Online won't accept your bank CSV](quickbooks-online-csv-columns.md).

## Notes

- The page has no code that uploads your statement, and its Content-Security-Policy blocks background network requests.
- The free version converts the first 10 transactions of each file.

_Last checked: December 23, 2026._
