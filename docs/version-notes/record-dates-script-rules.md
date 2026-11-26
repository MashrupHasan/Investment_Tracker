# StockTrek data service (Apps Script): rules to remember

The script in [`apps-script/StockTrek_RecordDates.gs`](../../apps-script/StockTrek_RecordDates.gs) serves record dates (since v2.17) and daily price history for the Signal Desk (since v2.21, script version 5).

## The one link StockTrek uses
The web app link is built into `index.html` as the constant `SHARED_RD_API` (since v2.19). Apps Script project: "StockTrek Record Dates" in the owner's Google account. Web app settings: Execute as: Me, Who has access: Anyone.

## Rule 1: update only as a new version of this deployment
When the script changes:
1. Paste the new `StockTrek_RecordDates.gs` over everything in Code.gs and save (Ctrl+S).
2. If the change touches the schedule, run `setupDailyTrigger` once.
3. Deploy > Manage deployments > select THIS web app deployment > pencil (edit) > Version: New version > Deploy.

Never use Deploy > New deployment for updates. A new deployment gets a different link, and StockTrek would keep calling the old one.

## Rule 2: older links are dead ends
Earlier test deployments (before 23 Nov 2026 22:40) still exist and still run old script versions (1 to 3). Do not use their links anywhere: not in StockTrek's code, and not in anyone's gear menu.

## Checking the service
- Status: `<link>?action=status` should show the current script version, tracked ticker count, storage used, and `lastRun` from the daily 6 AM Dhaka check.
- One ticker: `<link>?action=test&code=BATBC`
- DSE page diagnosis: `<link>?action=probe&code=BATBC`
- Price history (v5): `<link>?action=history&codes=A,B&days=260&index=1`

## Script versions
| Script | StockTrek | Change |
|---|---|---|
| 1 | v2.17 | First record date fetcher |
| 3 | v2.17 | old.dsebd.org news archive, news item merging |
| 4 | v2.19 | Shared service: per-ticker cache, one daily round, quota guard |
| 5 | v2.21 | Daily price history and DSEX for the Signal Desk |
