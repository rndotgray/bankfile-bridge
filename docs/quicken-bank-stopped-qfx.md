# My bank stopped QFX downloads: how to make a Quicken file from a CSV

> **BankFile Bridge can't be downloaded.** In our own tests, it saved wrong amounts or dates from some bank files, often without a warning. The steps on this page that use it don't work. If you already have a copy, please stop using it and [check any file you imported](../README.md#if-you-imported-a-file-it-made).

If your bank no longer offers QFX (Web Connect) downloads but still gives you a CSV, you can turn that CSV into a QFX file for Quicken. We haven't tried the import in Quicken yet, and Quicken may refuse the file.

Several banks now offer only CSV or PDF downloads, and Quicken users report QFX files that no longer import. Recent examples discussed on the Quicken Community include Navy Federal, Capital One (including Discover cards moved to Capital One), U.S. Bank, Target and E*Trade.

A text-based PDF statement can work too, if there's no CSV.

## Steps (these need BankFile Bridge, which isn't available)

1. Download the transactions from your bank's website as CSV. If CSV isn't offered, download the statement PDF (it must contain selectable text, not a scan).
2. Download `bankfile-bridge-free.html` from this repository (open the file on GitHub and use **Download raw file**), open the saved copy in Chrome or Edge, and drop the bank file in. Check the preview: dates, amounts and the number of transactions.
3. Choose **Quicken (.qfx)** and download the file. If your CSV has no balance column, the page first asks for the ending balance and its date from your statement. If you don't know the balance, you can choose to write 0.00.
4. In Quicken for Windows: File > File Import > Web Connect (.QFX) File. In Quicken for Mac: File > Import > Bank or Brokerage File (OFX, QFX).
5. Import into a new test account first, because we haven't tried this import in Quicken. After that, import into a new account, or into an account whose online services are turned off. Quicken won't import a Web Connect file into an account that downloads from the bank directly. If you use a new account, only bring in dates that aren't already in your other Quicken account, or the same transactions will be in Quicken twice.

## If Quicken says it is "unable to verify the financial institution"

Quicken checks the bank ID inside a QFX file (INTU.BID) against its list of banks that support Web Connect. By default, files made here use 3000 for every bank. That ID is widely listed as Wells Fargo's, so Quicken or QuickBooks may show that bank's name or refuse the file. Ask your bank or Quicken whether your bank still supports Web Connect and which ID it uses. If they give you an ID, enter it under **Advanced (bank IDs and balances)** and convert again. Don't try other banks' IDs to get past the message. The default 3000 isn't your bank's ID either, unless you bank with Wells Fargo.

## Notes

- We have not yet confirmed this import in our own copy of Quicken. Quicken's help says it doesn't support QFX files made by third-party conversion software, so its support team won't help if a file made here doesn't open: [Web Connect troubleshooting](https://www.quicken.com/support/web-connect-troubleshooting/).
- The page has no code that uploads your statement, and its Content-Security-Policy blocks background network requests.
- The free version converts the first 10 transactions of each file.
- Scanned and password-protected PDFs can't be read.

_Last checked: December 25, 2026._
