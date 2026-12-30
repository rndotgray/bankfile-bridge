# BankFile Bridge: known problems and historical records

> **Please stop using BankFile Bridge, every version, free or paid, and [check any file it made](../README.md#if-you-imported-a-file-it-made).** This includes files you haven't imported yet and months you've already reconciled. Do not import unchecked files. Check the account, currency, transaction count, date, amount, money in or out, and ending balance against your original statement, not just the totals.
>
> A correct total or balance does not prove that individual dates, amounts, directions, currencies or account details are correct. These are examples of issues found in testing or recorded in earlier release notes, not a complete list. We have not established the full range of affected files or actual customer impacts.

## Not fixed yet: v0.2.49 and earlier

Known examples include amounts in cents (they can come out 100 times too large), dates that start with a two-digit year such as 26-03-02, more than one account in one file, and a currency other than US dollars.

These versions can save a wrong file without a warning. Please don't use them for any file. These are examples, not a complete list:

- Amounts expressed in cents, for example a column named "Amount (cents)", could come out 100 times too large.
- Dates starting with a two-digit year could be misread: 26-03-02 could become March 26, 2002.
- A file containing more than one account could put all of their transactions together.
- In some non-US-dollar files, the saved currency could incorrectly remain USD without a warning.
- In PDFs with a transaction date and a posting date on each line, selecting Transaction date after opening the file could leave the posting dates in the preview and saved file without a warning. A transaction at month end could land in the wrong month even if totals, balances, and the first and last dates matched. One test PDF saved as OFX reproduced the issue in 46 restored builds of each edition through v0.2.49. Of the 92 restored files, 50 had matching distribution hash records, including both v0.2.49 editions; the other 42 were not matched. We have not tested every distributed copy, other PDF layouts, or other output formats for this issue.
- Some CSV files list payments under Credit and deposits under Debit. When the descriptions were only shop names and there was no balance column, the page might not notice, and money in and money out could be the wrong way round.
- If a statement printed no year, the page asked for it, and it couldn't tell if the year you gave was wrong. When a PDF stored its dates in pieces, transactions could also be dated one year too early.
- Some credit card files could be marked as checking accounts, with the amount owed as a positive balance. If balance values in the input referred to the time before each transaction or the opening balance was repeated, the ending balance could be wrong.

### Change could reset a different setting in the last distributed version

In v0.2.49, the last distributed version, free and paid, clicking **Change** to answer a question again could reset a setting you had changed later: the currency, **Flip signs** or the date order. There was no warning identifying the reset setting. After answering again, we could save OFX files with the wrong currency, signs or dates. We confirmed this in Chromium 156 on Linux. We haven't checked earlier versions or other browsers for this issue. All three cases were reproduced in each edition (six tests) using fictional CSV inputs and hash-verified copies of the last distributed files. Saving was blocked while a question was open, but after answering, there was no Compare step and saving with the reverted settings was possible.

The OFX outputs are direct evidence of currency, sign and date changes. In CSV outputs we confirmed sign and amount-format differences; the CSV had no currency column and identical date strings in the date-order test. We cannot use that CSV evidence to confirm a currency or date-order difference. We have not checked earlier versions, other browsers or accounting software imports for this issue.

These findings do not establish the actual impact on a customer's records. Other issues identified during testing of unreleased candidates are not evidence that the same issues were distributed.

## Historical issue records

The following are historical findings documented before the decision to end distribution. They are retained to help people identify possible discrepancies in files they already made. The version number is at the bottom of the converter page. If you open your copy to read it, don't convert anything. The conditions and versions are those reported at the time, not a guarantee of the absence of other defects or a recommendation to use a later version. We have not independently re-tested every historical claim for this notice.

| Reported version or range | Examples of the recorded issue |
|---|---|
| v0.2.25 and earlier | Settings such as Flip signs, account number and ending balance could carry over from one file to the next. |
| Through v0.2.27 | Filenames containing "credit" or "card", including checking or savings files, could cause a credit-card account type to be selected. |
| Through v0.2.30 | Card files without "card" in their name could be treated as checking accounts; purchases printed as positive amounts could lead to reversed directions. |
| Through v0.2.33; paid combination through v0.2.35 | Amounts in multiple currencies could be treated as one currency; combining files from different currencies could also do this. |
| Paid through v0.2.36 | Date order could differ by combined file: 02/04 could mean April 2 in one file and February 4 in another. |
| v0.2.36 only | With no-decimal currency selected, followed by "Only USD" in a mixed-currency file, amounts could round to whole dollars. |
| Through v0.2.41 | In PDFs, wrapped descriptions could attach to the preceding transaction; dates inside descriptions could be lost, or text below the table could be added to the final transaction. |
| Through v0.2.41 | In QBO/QFX/OFX, non-ASCII text could be altered or lost, including ŁÓDŹ and MÜNCHEN. Later transliterations were recorded, but some characters without a plain-English equivalent were still written as question marks. |
| Through v0.2.41 | QBO/QFX/OFX imported into GnuCash in certain time zones (including New Zealand during daylight saving, Samoa, the Chatham Islands and the Line Islands) could show dates one day late. |
| Through v0.2.41 | Currency codes not offered by the menu (e.g. SEK or KWD) could cause an incorrect currency and rounding from three decimals to two. |
| Through v0.2.40 | When a balance-column CSV listed transactions/days in certain descending orders, the ending balance could come from the first transaction of the last day rather than the last one. |
| Through v0.2.39 | In PDFs the last-line balance could replace a different summary balance without a warning; wrapped descriptions containing CARD PURCHASE or REFUND could affect subsequent signs; description text above the date could attach to the prior transaction. |
| Through v0.2.38 | An unsigned Amount column under Withdrawals could be interpreted as money in; in payment/purchase sections, payments and refunds could instead be money out. |
| v0.2.34–v0.2.37 | Turning on Flip signs for a headerless CSV and then answering "Yes, money out" could reverse all directions. |
| Through v0.2.37 | Headerless separate debit/credit columns with notes, missing amounts or check numbers could have wrong signs or missing rows. HUF/TWD decimals could be lost; three-decimal currencies including KWD could be rounded to two. |
| Through v0.2.34 | A balance_transaction_id-like column could be read as the balance; failed payouts were converted. |
| Through v0.2.32 | Headerless separate debit/credit columns or unsigned amount/type columns could reverse signs or omit deposits; fee columns could be ignored, pending/reverted entries included, and local-currency columns could cause debit signs to reverse. |
| Through v0.2.43 (credit card PDFs) | Fee signs could be reversed; interest could be omitted; due date could be treated as statement end; positive purchases might receive only a note. |
| Through v0.2.42 (PDFs) | Multi-account statements could have wrong second-account signs or extra check-summary transactions. Descriptions containing Total, Balance or Continued could be omitted. Amounts with long trailing dashes, large ungrouped amounts or amounts near another column could be lost. Vertically offset amounts could attach to the wrong date; shaded headings could be hidden. Date-once-per-day layouts could omit rows; unsigned withdrawals could be read as deposits; rows with both directions could be reduced to the difference. |
| Through v0.2.42 (CSVs) | Card Type columns could make every line money in and reverse payments with Flip signs; German not-booked transactions could be included; Square fees could be used as the transaction amount. |
| Through v0.2.44 | Multiple accounts could be combined; unsigned direction markers could be ignored. Positive card purchases might lack a warning. Charges/payment columns could lose one side. PayPal Memo and other held, authorized or pending items could be included; total/opening/closing lines could be treated as transactions. Revolut initiation dates could replace completion dates. German 1.450 could become 1.45, or decimal-comma amounts 100 times too large. Unreadable rows could be omitted; a QuickBooks example with payment under Credit and deposits under Debit could have reversed signs. |
| Through v0.2.45 (PDFs) | Statements with no year, whole amounts, full month names or shapes over tables could be refused. Placeholder years such as 4-1-20XX could become 2020; a day-first date near the top could cause an earlier year. The first row could be omitted if its date could not be read. |
| Through v0.2.46 (non-US CSVs) | Value/Valuta dates could be treated as amounts (20260827 as 20,260,827.00). Unknown headings, reference/balance/count/local-currency columns or summary rows could supply incorrect amounts or omit a side. One unsigned direction column or Cargo/Abono markers could reverse withdrawals. Three decimal places such as 45.100 could become 45,100.00. Card payment signs and owed balances could be misread; refused, deleted and opening/closing lines could be included. |
| Through v0.2.47 | A card CSV with one amount column, positive purchases, negative payments and unfamiliar descriptions could have every direction reversed without a message, even with a balance column. |
| Through v0.2.48 | Two balance columns before/after a transaction could cause wrong direction, and ending balance could be the one before the final transaction. |
| v0.2.47 and v0.2.48 | A DATEV bookkeeping export could be read as a single 1.00 transaction although it was not a bank statement. |

None of the historical corrections or earlier test passes guarantees a safe version. Do not use the software to correct these problems. Preserve original statements, outputs and accounting records, and follow the [checking and correction guidance](../README.md#if-you-imported-a-file-it-made).

QFX Repair and the import checker are separate products; see their [stop-use notices](../README.md#qfx-repair). The above BankFile Bridge findings are not proof that the same defects occurred in those products.
