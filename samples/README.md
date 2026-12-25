# Sample statements (fictional)

BankFile Bridge can't be downloaded. The notes below about converting a file need it.

All names, amounts and accounts are made up. Use them to check that a converted file imports into your software before trying a real statement.

| File | Layout | Expected result |
|---|---|---|
| checking-us.csv | Date, Description, Amount, Balance (US checking) | 5 transactions, ending balance 3853.43 |
| card-positive-purchases.csv | Card export where purchases are positive (the page asks; choose "Flip the signs") | 4 transactions, purchases negative, payment +150.00 |
| debit-credit-columns.csv | Separate Debit and Credit columns, ISO dates | 4 transactions, net -726.49 |
| qbo-messy.csv | A messy CSV: an account line on top, weekday after the date, $ and parentheses, a total line, a zero amount (used in [docs/quickbooks-online-csv-rejected-rows.md](../docs/quickbooks-online-csv-rejected-rows.md)) | 4 transactions, 2 lines skipped, net +3037.93 |
| xero-uk-dates.csv | UK statement, day-first dates (used in [docs/xero-csv-dates-swapped.md](../docs/xero-csv-dates-swapped.md)) | 6 transactions in November 2026, net +915.55 |
| xero-uk-dates-ambiguous.csv | The first four rows of xero-uk-dates.csv: every day is 12 or less | 4 transactions; the page can't tell the date order, asks which date is meant, and holds the download until you answer |

Each `.qfx` next to a CSV (the first three) is the output of BankFile Bridge (INTU.BID 3000), parsed with ofxtools. The card and debit-credit samples have no balance, so choose "I don't know the ending balance" under **Advanced (bank IDs and balances)** to get the same file.
