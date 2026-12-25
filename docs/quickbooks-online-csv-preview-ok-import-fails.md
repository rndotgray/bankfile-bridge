# QuickBooks Online shows the CSV preview but the import fails

> **BankFile Bridge can't be downloaded right now.** In our own tests, it saved wrong amounts or dates from some bank files, often without a warning. The steps on this page that use it don't work for now. If you already have a copy, please stop using it and [check any file you imported](../README.md#if-you-imported-a-file-it-made).

You uploaded a bank CSV, QuickBooks Online showed the preview, and then the import failed or added fewer transactions than the preview listed. The message may say "We can't upload everything from your file" and count the transactions with "missing or invalid info". Before you change the file and try again, check what actually landed in the account. Then work out whether the problem is in the file or in the account.

We have not reproduced this exact error in our own QuickBooks Online company. The checks below come from what QuickBooks asks of a bank CSV and from test files we made, so treat them as a way to narrow the problem down, not as a list of confirmed causes.

## 1. Before you retry, check the destination account

Open the bank or credit card account you picked during the upload and confirm it is the one you meant. Then look in its Banking feed for rows from this file. A failed import can still have added some of them, and uploading the whole file again could create duplicates: the QuickBooks Online CSV has no transaction IDs, so QuickBooks can't skip rows it has already seen.

Write down three things before you change anything: how many rows the preview showed, the exact error message, and how many rows were added.

If the account is a subaccount or has subaccounts, check whether its parent or one of the subaccounts is connected to online banking. Intuit's help page says that connection can cause an upload error, and explains how to disconnect it, upload the file and connect it again: [Fix bank upload errors](https://quickbooks.intuit.com/learn-support/en-us/help-article/bank-transactions/fix-bank-upload-errors-quickbooks-online/L6FBh3zDC_US_en_US). Read the page before you disconnect anything. Intuit describes this for messages that name a parent or sub-account error, so it may not apply if yours only says "missing or invalid info". The same page says not to import into a subaccount, which it calls a current limitation. We have not tested any of this ourselves.

## 2. Make sure the amount column is mapped and filled in

Check that Date, Description and Amount are mapped to the right columns. If your file has separate money-in and money-out columns, map those instead of Amount.

Look for rows with an empty amount. Find the real amount on your bank statement. Don't type 0 into the cell, because that records a transaction that never happened, and QuickBooks' help asks for zero amounts to be left blank.

## 3. Check the dates against the statement

Make sure the date format you picked while mapping matches the file (for example MM/DD/YYYY for US dates). Then compare any date that looks odd, such as one after the statement's end date, with the statement itself. An odd date is a reason to check that row. We don't know that QuickBooks rejects it.

If every transaction shows up dated January 1, 1970, see [QuickBooks Online shows 01/01/1970 dates](quickbooks-online-csv-1970-dates.md).

## 4. Test a very long description on its own

Some bank descriptions run to hundreds of characters. Make a copy of the file, shorten only the suspect description in the copy, and upload the copy to a test account. If the copy imports and the original doesn't, the length was the problem. We have not confirmed a length limit in QuickBooks.

## 5. Compare overlapping dates with the account history

If the file covers dates that are already in the account, compare the date, the description and the amount of each overlapping row before you exclude anything. Two rows on the same day are not necessarily the same transaction. A row that differs by one cent is a different transaction.

## 6. Use a clean file to tell a file problem from an account problem

Make a small file with three ordinary transactions in the 3-column layout (Date, Description, Amount) and upload it to a test account. If that file also fails, the problem is probably the account or the upload settings, not a row in your bank's file. If it imports, go back to your bank's file and change one thing at a time.

To make a clean 3-column file from your bank's CSV or a text PDF, see [make a clean 3-column file](quickbooks-online-csv-columns.md). The free version of BankFile Bridge converts the first 10 transactions of each file, and it leaves out rows with no amount or a 0.00 amount and lists them under the preview, so you can see which rows they were.

## Notes

- The page has no code that uploads your statement, and its Content-Security-Policy blocks background network requests.

_Last checked: December 23, 2026._
