# Sample statements (fictional historical records)

> **BankFile Bridge sales and distribution have ended. Sales and distribution of QFX Repair and the bank CSV import checker have ended. Stop using all versions.** [Check files that these tools previously made or changed](../README.md#if-you-imported-a-file-it-made).

These six fictional source CSV files document examples of different date, number and column formats. All names, amounts and accounts are made up. They are not instructions to use any discontinued software or to import files into accounting records. They do not establish that a conversion or import is correct.

| Historical source file | Format / arithmetic observation from the source, not an import result |
|---|---|
| checking-us.csv | Date, Description, Amount, Balance; five rows, final balance 3853.43 |
| card-positive-purchases.csv | Four card entries with separate transaction and posting dates; purchases printed positive, payment printed negative; direction needs verification |
| debit-credit-columns.csv | Four entries, separate Debit and Credit, ISO dates; credit less debit = -726.49 |
| qbo-messy.csv | Account heading, weekday text, currency symbol, brackets, total and zero row; four nonzero transaction amounts sum to 3037.93 |
| xero-uk-dates.csv | Six day-first entries in November 2026, signed net +915.55 when interpreted as shown in the source |
| xero-uk-dates-ambiguous.csv | First four rows of the preceding file; date components both at or below 12, so the intended order cannot be determined from those strings alone |

These are arithmetic and format examples only. The former three QFX output examples have been removed from the current sample list. They were historical converter output, not bank-issued QFX. A parser reading them did not confirm correctness or live import compatibility. Two of those example outputs contained zero ending balances although the original source had no balance, and all three had the converter's default financial institution identifier. Do not use previously obtained copies.
