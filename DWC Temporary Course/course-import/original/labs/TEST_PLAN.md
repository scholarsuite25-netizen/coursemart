# Evidence checklist
| ID | Test | Expected |
|---|---|---|
| C01 | Empty | Checkout blocked |
| C02 | Digital | NGN 2,000, no address or shipping |
| C03 | Physical | NGN 6,000, address required |
| C04 | Mixed | NGN 8,000, two fulfilments |
| C05 | Negative quantity / spoofed price | Reject / recompute |
| S01 | User A accesses user B order | Denied |
| S02 | Unauthenticated or normal user admin write | Denied |
| S03 | Unpaid / wrong owner file request | Denied |
| P01 | Wrong amount / currency / reference | No fulfilment |
| P02 | Duplicate verified payment | One entitlement |
| E01 | Repeated receipt event | No duplicate send |
| A01 | Rate limit / timeout | Bounded retry and fallback |
| D01 | Preview route refresh/mobile | Works |
| Q01 | Keyboard, labels, contrast | Review and correct |
| R01 | Restore / rollback | Rehearse and record |
For each test add date, environment, fixture/live distinction, actual result, evidence and pass/fail/not tested. Never mark unrun cases passed.
