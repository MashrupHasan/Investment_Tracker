# StockTrek version notes

Developer notes for each release: what changed, how it works, what was tested and how to deploy. The short user-facing history for every version is in [CHANGELOG.md](../../CHANGELOG.md).

| Version | Date | Notes |
|---|---|---|
| v2.21 | 26 Nov 2026 | [Portfolio Signal Desk](v2.21-signal-desk.md) |
| v2.20 | 23 Nov 2026 | [One report design for Print and Download PDF](v2.20-one-report-design.md) |
| v2.19 | 23 Nov 2026 | [Shared record date service](v2.19-shared-record-dates.md) |
| v2.18 | 23 Nov 2026 | [Tighter Home overview](v2.18-home-overview.md) |
| v2.17 | 23 Nov 2026 | [Upcoming record dates and moving ticker](v2.17-upcoming-record-dates.md) |
| v2.16 | 20 Nov 2026 | [Health band in print and PDF, new sidebar](v2.16-health-band-sidebar.md) |
| v2.15 | 20 Nov 2026 | [BRAC EPL statements](v2.15-brac-epl-statements.md) |
| v2.14 | 19 Nov 2026 | [Risk, Sector & Dividend Intelligence rebuilt](v2.14-risk-dividend-lab.md) |

Apps Script data service: [rules and script versions](record-dates-script-rules.md).

## Deploying a release
```
cd C:\firebase-app
firebase deploy --only hosting
```
If the Apps Script changed, update it as a new version of the existing deployment (see the rules file) so the built-in link keeps working.
