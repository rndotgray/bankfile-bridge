# U.S. Bank QFX won't import into Quicken ("unable to verify financial institution")

Download your U.S. Bank transactions as CSV instead of QFX, turn the CSV into a new QFX file, and import that. Users report that recent U.S. Bank QFX files put the sign-on block (SIGNONMSGSRSV1) after the transactions, and Quicken rejects that. The file made here always puts the sign-on block first.

We have not yet confirmed this import in our own copy of Quicken. If it fails for you, please open an issue with the exact Quicken message (no account numbers, please). Quicken's help says it doesn't support QFX files made by third-party conversion software, so its support team won't help if a file made here doesn't open: [Web Connect troubleshooting](https://www.quicken.com/support/web-connect-troubleshooting/).

## What is happening

Since late November 2026, Quicken users report that Web Connect (QFX) files downloaded from U.S. Bank fail with:

> Quicken is currently unable to verify financial institution information for download.

On the Quicken Community, Quicken staff marked the issue "ONGOING" on December 8, 2026, with no date for a fix (thread checked on December 20, 2026). Some users edit the QFX file by hand in a text editor. The steps below avoid that.

## Steps

1. On the U.S. Bank website, download the same date range as **CSV** (spreadsheet) instead of Quicken/QFX.
2. Download `bankfile-bridge-free.html` from this repository (open the file on GitHub and use **Download raw file**). Open the saved copy in Chrome or Edge and drop the CSV in.
3. Check the **Preview**: the dates, the amounts and the number of transactions should match what U.S. Bank shows. Money out should be negative. In the free version, the number matches only if the file has 10 transactions or fewer.
4. Under **Make a file for**, choose **Quicken (.qfx)**. If your CSV has no balance column, the page asks for the ending balance and its date from your statement. If you don't know the balance, you can choose to write 0.00. Then click **Download**. Leave the bank IDs under **Advanced** as they are. The default ID, 3000, is widely listed as Wells Fargo's, so Quicken may show that name or refuse the file.
5. In Quicken for Windows: File > File Import > Web Connect (.QFX) File. Import into a new test account first, because we haven't tried this import in Quicken. When the dates, amounts and signs are right, import into the account you use for U.S. Bank.

A short example of what goes in and what comes out (made-up data):

```
Date,Description,Amount
12/01/2026,PAYROLL ACME CO,2150.00
12/03/2026,CITY WATER UTILITY,-48.17
12/04/2026,GROCERY MART 0412,-63.90
```

## If it still doesn't import

- Some posts suggest changing the bank ID (INTU.BID) to 10898. That doesn't change where the sign-on block sits, and one user reported a wrong balance after doing it, so we don't recommend it.
- If Quicken says "This account is already set up for online services", it won't take a Web Connect file into that account, because the account downloads directly from the bank. Import into a new account, or turn off online services for that account first.
- If transactions appear twice: each transaction gets the same ID every time you convert the same CSV, and Quicken uses that ID to recognize transactions it already has. We haven't tested this in Quicken yet. If you still see duplicates, or you edited the CSV between conversions, delete the duplicates in Quicken.
- If amounts have the wrong sign, turn on **Flip signs** and download again.

## Notes

- The page has no code that uploads your statement, and its Content-Security-Policy blocks background network requests.
- The free version converts the first 10 transactions of each file, enough to check that Quicken accepts it. The full version ($39, one-time) has no limit: https://payhip.com/b/xcP1b
- If you already have a U.S. Bank QFX file, QFX Repair ($15, https://payhip.com/b/vDV7F) can fix it offline instead. Quicken users report that U.S. Bank files downloaded since November 24, 2026 put the sign-on block (SIGNONMSGSRSV1) at the end of the file. QFX Repair moves it to the top and tells you it did. We've tested this on a made-up file with the same layout, not on a real U.S. Bank download, so import into a test account first.

_Last checked: December 25, 2026._
