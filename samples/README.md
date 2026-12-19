# Sample statements (fictional)

All names, amounts and accounts are made up. Use them to check that a converted file imports into your software before trying a real statement.

| File | Layout | Expected result |
|---|---|---|
| checking-us.csv | Date, Description, Amount, Balance (US checking) | 5 transactions, ending balance 3853.43 |
| card-positive-purchases.csv | Card export where purchases are positive (turn on "Flip signs") | 4 transactions, purchases negative, payment +150.00 |
| debit-credit-columns.csv | Separate Debit and Credit columns, ISO dates | 4 transactions, net -726.49 |

Each `.qfx` next to a CSV is the output of BankFile Bridge (INTU.BID 3000), parsed with ofxtools.
