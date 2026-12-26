# U.S. Bank QFX won't import into Quicken ("unable to verify financial institution")

> **BankFile Bridge can't be downloaded.** In our own tests, it saved wrong amounts, dates, ending balances or account types from some bank files, often without a warning. If you already have a copy, please stop using it and [check any file you imported](../README.md#if-you-imported-a-file-it-made).

Download a new QFX file from U.S. Bank and try that first. Some users say that new files import again, but Quicken's own notice still lists the problem as ongoing.

## What is known

Checked on December 26, 2026.

**Quicken's notice.** [Quicken's alert](https://community.quicken.com/discussion/7978135/updated-12-01-26-us-bank-qfx-file-web-connect-failure) says that customers can't import QFX (Web Connect) files from U.S. Bank into Quicken Classic for Windows. The error is:

> Quicken is currently unable to verify financial institution information for download.

The alert is marked ONGOING. Its last update, for December 8, 2026, gives no date for a fix. We haven't found a notice from Quicken that says the problem is solved.

**Users' reports.** In [a separate discussion](https://community.quicken.com/discussion/7978066/u-s-bank-qfx-error-quicken-is-currently-unable-to-verify-financial-institution-for-this-download), users found that the sign-on block (SIGNONMSGSRSV1) was at the end of the U.S. Bank files. Around December 9, 2026, two users wrote there that a newly downloaded file imported normally. One of them saw the sign-on block at the top again. We haven't tested a U.S. Bank file ourselves, so we can't say whether this is true for everyone.

## What to try

1. On the U.S. Bank website, download the QFX file again. Don't use one you saved earlier.
2. Back up your Quicken file.
3. In Quicken for Windows, choose File > File Import > Web Connect (.QFX) File, and pick the new file.
4. Compare the number of transactions, the dates, the amounts and the ending balance with your statement.

## If it still doesn't import

- Check Quicken's alert for news, and ask Quicken support or U.S. Bank which way of downloading they support for your account.
- Don't replace the bank ID (INTU.BID) in the file with another bank's ID.
- If Quicken doesn't let you choose your existing account, ask Quicken support before you turn off online services for that account.
- A QFX file made by a converter may not help. Quicken says it doesn't support QFX files made by third-party conversion software: [Web Connect troubleshooting](https://www.quicken.com/support/web-connect-troubleshooting/).

_Last checked: December 26, 2026._
