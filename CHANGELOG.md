# StockTrek changelog

Release history taken from the app's What's New panel, newest first.
Detailed developer notes for recent versions are in [docs/version-notes](docs/version-notes/).

## v2.21: Portfolio Signal Desk

- **New:** Signal Desk replaces the Quant Entry engine. One page tells you whether the market is supportive, mixed or defensive (DSEX trend, volatility, turnover and breadth), how your portfolio behaves against DSEX (beta, bad-day loss, real number of bets, share of risk), and gives each holding an Add, Hold, Trim or Review / Sell signal with the reasons and a suggested amount.
- **New:** Stocks worth buying. Watchlist and the most traded DSE stocks, rated on trend, strength against DSEX, how differently they move from your holdings, sector gaps and liquidity, with an entry level, a stop and a position size.
- **New:** Daily price history. DSEX and daily closes load from DSE's archive through the StockTrek data service (Apps Script version 5). Every Live Price sync also saves that day's closes in this browser.

## v2.20: One report design

- **Changed:** Print and Download PDF look the same. Download PDF now uses the compact Print layout: one-line header, slim key-figure boxes, smaller tables. A typical one-account report fits on one page.
- **Changed:** Tickers only. Holdings, Dividends, Sell transactions, Top 5 and the Mutual Funds report show the ticker without the company name.
- **Fixed:** Health bar colours in Print. The red / orange / teal / green zones were missing from printed reports. They now print.

## v2.19: Record dates for everyone

- **New:** Automatic record dates with no setup. Upcoming Record Dates now uses StockTrek's shared record date service by default. It reads DSE company news every day, so announced dividends and record dates for the stocks you hold appear on Home by themselves.
- **Changed:** Gear menu. Shows which service is in use. Pasting your own Apps Script link is now optional; clear it to go back to the shared service.
- **Fixed:** False record dates. Notices such as "shareholder list as of 1 April (the record date) by 9 April" no longer create a 9 April record date, in Check DSE and in Paste announcement.

## v2.18: A tighter Home overview

- **New:** One overview card at the top of Home. It replaces the four KPI cards, the intraday banner and the phone snapshot, and takes about a third less space. It has three parts: Portfolio value, Today (or Last session) and At a glance.
- **New:** Portfolio value. Value with the shares / cash split, a 30 day P/L trend line, unrealized P/L, and a new Total return that adds realized profit and dividends.
- **New:** Today. Day P/L against yesterday's close, market open or closed, an up / flat / down bar, and the top mover and biggest drag. Click either to open the stock.
- **New:** At a glance. Invested, realized, dividends, holdings in profit, health score (with your largest holding) and the next record date. Each tile jumps to its section.
- **Changed:** Desktop and phone. Three columns on wide screens, two rows on tablets, one tight column on phones.

## v2.17: Upcoming record dates and a moving ticker

- **New:** Upcoming Record Dates on Home. Announced dividend record dates for stocks you hold, under Realized & Income: dividend (cash %, stock %, or Tk per unit), record date with days left, last day to buy, and expected cash net of tax for each account. Entries disappear once a statement shows the dividend, and they never count as income before that.
- **New:** Paste announcement. Paste DSE or CSE news (Dividend Declaration, Record Date, Spot trade) and the dates, dividend and spot window are read for you. Several companies at once is fine. Add and Edit are there for anything typed by hand.
- **New:** Check DSE. With the StockTrek record dates Apps Script set up (gear icon), the app checks DSE news once a day. Without it, Check DSE tries public relays.
- **New:** Moving ticker. Your holdings now scroll right to left across the top strip like a news ticker. Hover to pause, click a stock to open it.
- **Changed:** Print and PDF Record Date. An announced date still ahead is shown, marked "upcoming".

## v2.16: Health band in print and PDF

- **New:** Portfolio health band. Print and Download PDF now show a slim band under the key figures: the 0 to 100 health score and status (Fragile, Watch, Balanced, Strong), where it sits on the scale, the six factor scores, and what needs attention. It is the same score as the Risk & Dividend Lab. Shown on the Consolidated and single account reports.
- **Changed:** App title is fixed. The Workspace / App Title field is gone from Settings. The app is always StockTrek.

## v2.15: BRAC EPL statements

- **New:** BRAC EPL Stock Brokerage statements. Import PDFs or Paste Statement now reads the BRAC EPL "Portfolio statement" (Marginable and Non marginable tables): shares, average cost, market rate, P/E, cash (ledger balance), realized gain and the dividend receivable list. The account is matched by BO ID or Investor Code, or created for you the first time.
- **New:** Totals check. BRAC holdings are added up and compared with the statement's Total line, so a missed row shows as a warning before you apply.

## v2.14: Risk, Sector & Dividend Intelligence rebuilt

- **New:** Tabbed, tighter layout. Overview, Stress test, Sectors, Income and Projection each get one focused screen, built for both desktop and phone (holdings become cards on small screens).
- **New:** Health score and findings. A 0 to 100 score across concentration, sectors, losses, volatility, cash and income, plus a plain list of what needs attention.
- **New:** Holdings risk map. Weight, return, measured volatility, max drawdown, 52-week position, P/E, yield and estimated risk share for every holding.
- **New:** Monte Carlo projection. The projection now shows a median and an 80% range instead of one straight line, with chance of beating your money in and inflation, a goal planner and a sensitivity grid.
- **New:** Stress test extras. Value-versus-market-move chart, sector-weighted shocks, biggest impacts and a recovery map of what each losing holding needs to reach cost.
- **New:** Dividend income by holding. Per-stock yield, yield on cost, share of income and where each estimate comes from, plus dividends by record year.
- **Fix:** Sturdier defaults. Dividend run-rate no longer compares against lifetime totals, past realized profit is only half counted, growth blends your history with earnings yield, share changes no longer read as price crashes, and a monthly investing amount is only assumed when your history supports it.

## v2.13: Cleaner holdings, new charts & DSE Index Guide

- **New:** DSE Index Guide. A reference page (sidebar → DSE Index Guide) explaining DSEX, DS30, DSES, CDSET and the key terms (P/E, market cap, turnover, circuit breaker, A/B/Z categories) in plain language.
- **New:** MACD & signal line. Each holding’s page now shows a MACD momentum chart (12,26,9) with signal line and histogram, next to the price and P/L charts.
- **New:** CAGR & XIRR. Each holding now shows its annualised return (CAGR) and money-weighted return (XIRR), estimated from its saved history.
- **New:** Live market movers. The Live Market Pulse page highlights the top gainers and losers at a glance.
- **UI:** Mobile holdings & market. On phones the holdings and market tables stack into cards so you can read every value without scrolling sideways.
- **Change:** Removed the Stock & BO Planner to streamline the app around tracking, live prices, watchlist and analytics.

## v2.12: Fetch P/E from DSE

- **New:** Fetch P/E (DSE). One click in the sidebar (or the command palette) updates the P/E of all your stocks from the DSE P/E page. On a holding's page, ↻ Fetch P/E updates just that stock. The P/E is the latest interim basic P/E, then the audited or trailing P/E when that is missing. Stocks with no P/E on DSE (losses, funds) are left as they are. Undo Last reverses it.
- **New:** Paste fallback. If the browser cannot reach DSE, a window explains how to copy the DSE P/E page and paste it in.

## v2.11: Buy / sell markers and P/E in print

- **New:** Buy and sell markers on charts. Historical Profit / Loss (Home, each account, each holding), Market value vs money invested, and each holding's Historical Price now show a green ▲ where you bought and a red ▼ where you sold. Click a marker to see the stock names, shares, price and account. A white marker means the trade was estimated from a change in share count.
- **New:** Buys are now recorded. Adding shares, adding a new holding and applying a trade confirmation save the buy, so markers are exact from now on. Older buys are estimated.
- **New:** P/E column in Print and PDF. Shown next to Price in Holdings. Uses the saved P/E, or Price divided by EPS when EPS is saved. Funds show a dash. The Record Date column (latest dividend record date) is there as well.

## v2.10: Phone Home snapshot

- **New:** Snapshot card on phones. Portfolio value, unrealized and today's P/L, a 30 day P/L sparkline, cost, realized, dividends and holdings in one card, plus today's movers and your best and worst holding. Tap a holding to open it.
- **UI:** Tighter phone layout. Slimmer header and market strip, less spacing between Home sections. Desktop is unchanged.

## v2.09: Better Home charts

- **UI:** Tighter charts. Largest holdings and Gain / loss by holding now show value labels on each bar and size to the number of rows. Asset allocation is a compact donut with the legend beside it.
- **New:** Holdings: Return vs weight bubble map, and Profit vs loss positions (win rate, value in profit vs loss).
- **New:** Accounts: Account value vs cost with return per account, and Account mix (stocks, funds, cash).
- **New:** Performance: Market value vs money invested over time. Income: Dividend income by month. Composition: Sector allocation.

## v2.08: Tidier Home page

- **UI:** New order with headings. Totals and today's moves first, then Holdings (table, then Top 10 and Gain / Loss charts side by side), Accounts (account cards with the Account Summary right below), Performance (Profit / Loss chart at full width), Realized & Income, and Composition & Allocation. Planner and Watchlist links move to the bottom.
- **UI:** Recent Updates removed from Home. Saved update records are still in Settings under Undo & Records, and past statements are in Statement History.

## v2.06: Clearer Historical Profit / Loss chart

- **New:** Profit / Loss chart. The line is green above zero and red below, with a dashed zero line, and points are spaced by real dates.
- **New:** Range and units. Pick 1M, 3M, 6M, 1Y or All, and switch between ৳ and % return. A summary shows the current P/L, change over the range, and the high and low.
- **New:** Richer tooltip with market value, cost and change since the previous update. Statement imports show as dots on the line.

## v2.05: Download PDF

- **New:** Download PDF. A new PDF button next to Print saves the report for the page you are on (Consolidated, an account or Mutual Funds) straight to a PDF file, with no print dialog. Also in the sidebar and the command palette.
- **New:** Statement History has its own Print, Export PDF and Export Excel buttons for the list or an open statement.

## v2.04: Trade confirmation import

- **New:** Trade confirmation notes. Upload the broker's Trade Confirmation PDF, or paste its text, and StockTrek reads the BUY and SELL lines. You review them first, then they are added to the right BO account: buys raise your shares and average cost, sells reduce them and go into the realized profit log.
- **New:** Safe by default. The account is matched by BO ID or client code, repeat imports of the same note are flagged, and the totals on the note are checked against the rows. Cash can be set to the closing balance.

## v2.03: Statement History for every BO account

- **New:** Statement History. Every statement you import (PDF, Paste Statement or Excel) is now kept as a dated copy for its BO account, with holdings, cash and realized G/L. Open it from Statement History in the sidebar.
- **New:** Search past statements. Filter by account and date range, open any statement to see its holdings on that day, compare it with an earlier one, or search a ticker to follow its qty and value across statements.
- **New:** Older statements. Importing a statement older than the newest one on file asks whether to save it to history only, so your current holdings stay as they are.
- **New:** Your history so far. Statement imports found in your saved update records and your current holdings are added as the first entries. Print and Excel export work from the same page.

## v2.02: Statement import fixes, floating sync and print

- **Fix:** Statement import. VIPB Growth Fund and IDLCGFUND are no longer merged into similar funds. LankaBangla cash, Royal cash and Royal realized gain are read correctly, and cost basis now matches the statement total cost.
- **Fix:** Shanta unit funds take the statement NAV as their price.
- **New:** Compact floating sync button. It expands on hover. The Live Prices button left the top bar, and Print now shows on phones.
- **Fix:** Loading screen no longer flashes the home screen first, and printing no longer switches the app to light mode.

## v2.01: Cleaner top bar and shorter dashboard

- **New:** Import menu under Add Trade. The arrow next to Add Trade opens Import PDFs, Import Excel and Paste Statement. The Add Trade button itself works as before.
- **New:** Undo and Records moved to Settings. A new Undo & Records card sits above Data & Reset. Reset / Restore is in the Data & Reset card.
- **UI:** Slimmer top bar. The duplicate gear button is gone (use Settings in the sidebar) and the theme button is now just a sun or moon icon.
- **UI:** Shorter cards and new order. Summary, realized profit, broker and composition cards are more compact, and All Holdings now sits right after Realized Profit.
- **UI:** New favicon. The browser tab now shows the StockTrek logo mark.

## v2.00: Major release. Live Market Pulse, Price Sync & Intelligence Suite

- **Live:** 1-Click Live DSE/CSE Price Sync & Auto-Refresh Timer. Pre-connected to your Google Apps Script Web App endpoint and live DSE feed (`old.dsebd.org`) with verified DSE trading-code mapping. Click the floating Sync Live Prices dock or top-bar pill (or enable Auto 1m / 3m / 5m background sync) to update every holding across all BO accounts, refresh Watchlist alerts, and enrich 52-week High/Low/YCP/Volume data.
- **Live:** Live Market Pulse & Full DSE Screener. A dedicated live market terminal showing Dhaka Stock Exchange market hours & countdown, Advance/Decline/Unchanged market breadth, Top Gainers, Top Losers, Volume Leaders, an interactive Portfolio Intraday Heatmap, and a searchable ~400-scrip DSE/CSE Screener & Circuit Breaker Radar with 1-click Watch, Plan, and Buy actions.
- **Live:** Intraday Ticker Tape & Today's P/L Banner. The Consolidated dashboard now features a live scrolling Ticker Tape and an Intraday Performance Banner tracking Today's Intraday P/L (৳ and % vs. YCP), Today's Advancing vs. Declining holdings, Top Portfolio Mover, and Biggest Drag.
- **New:** Interactive Average-Down, Target Cost & Exit Price Calculators. Simulate buying additional shares at any price to see how much your average cost drops, solve for the exact number of shares needed to reach a target average cost, or calculate the exact sell price required for a target net profit % after brokerage fees.
- **New:** Watchlist, Price Alerts Radar & Trade Thesis Journal. Track prospective DSE/CSE stocks alongside your current holdings with Buy Zone, Target Fair Value, and Stop-Loss alerts. Automatically highlights triggered opportunities and lets you log dated investment theses, exit rules, and AGM/earnings notes.
- **New:** Risk, Sector & Dividend Intelligence Lab. Automatic DSE sector classification with customizable sector cap guardrails, a 6-metric Portfolio Risk Scorecard, an interactive Market Crash / Bull Rally Stress-Test Simulator (including exact break-even rally needed), Bangladesh Dividend AIT tax estimator (10%/15%), and a multi-year DRIP Wealth Compounding Projector.
- **Print:** Tighter Print Layout & Reordered Sections. Narrowed page margins, slimmed the report header and footer, tightened table row and section spacing so more fits per page, and moved the Allocation section to the end of the consolidated report so daily holdings appear right after Account Summary.

## v1.20: New features

- **New:** Paste Statement reads all three formats. Copy a LankaBangla, Shanta or Royal Capital statement straight from the PDF and paste it. StockTrek now finds every holding even when the copy comes out in a scrambled order (LankaBangla and Royal Capital do this), by checking that quantity x average cost matches total cost and quantity x market rate matches market value. The status line confirms when the rows add up to the statement totals.
- **New:** Export Excel next to Import Excel. The top bar, the sidebar and the command palette now have Export Excel in place of Export CSV.
- **New:** Two ways to reset. Reset / Restore now offers Restore last saved version (your data as it was the last time you used StockTrek before today) and Full reset to 00. StockTrek saves a copy each day in this browser and keeps 10 days, plus a safety copy before every reset or restore.
- **Fix:** The What's New window now opens as a proper popup in the middle of the screen, and its list items no longer split into columns.
- **New:** Home button. The floating button now takes you back to the Consolidated Portfolio from any page. It hides itself when you are already there. Add Trade is still in the top bar and the sidebar.
- **Fix:** Bank Asia was skipped on Shanta statements because its code starts with "Bank". It is read now.
- **Fix:** Royal Capital rows with a locked or pledged quantity (for example IDLC) are read now.
- **Fix:** Dividend rows on Shanta statements are no longer mistaken for a holding.
- **Fix:** Cash balance is recovered on a scrambled LankaBangla paste, where the label and the number end up on different lines.

## v1.19: New features

- **New:** Import from Excel. Use Import Excel in the sidebar, the top bar or the import window to load an .xlsx or .csv file. StockTrek reads stock and mutual fund holdings by their column names (Account, Instrument or Fund Code, Quantity or Units, Avg Cost, Market Rate or NAV), plus statement dates, cash and realized G/L from an Account Summary sheet. Fund type, fund family, valuation basis, locked quantity and notes come across too. You get the usual preview before anything changes, and Undo works afterwards.

## v1.18: New features

- **New:** Report-style printing. Print View now produces a clean A4 report instead of a copy of the dashboard: a header with the data date, a key figures panel, then numbered sections for account summary, allocation, holdings (grouped into stocks and mutual funds with subtotals), fund breakdown, dividends and realized gains. No charts, no wasted space, page numbers in the footer. Printing from an account or the Mutual Funds view gives a report for just that view.

## v1.17: New features

- **New:** Mutual Funds dashboard. A new view in the sidebar keeps your funds in their own chunk: fund value, share of portfolio, unrealized G/L, a ranked holdings table, and breakdowns by fund type, fund family and account. Fund type, family and valuation basis can be edited right in the table.
- **New:** Concentration check. Largest fund share, top 3 share, Herfindahl index and effective number of funds, with a simple Diversified / Moderate / Concentrated label.
- **New:** Portfolio Composition on Consolidated. Stock value, mutual fund value and fund share at a glance, an Account Summary table (statement date, cost, market value, G/L, cash, account value and realized G/L per account) and allocation tables by asset type and fund type.
- **New:** All / Stocks / Mutual Funds filter on every holdings table, with a matching subtotal row.
- **New:** Locked quantity and notes. Edit a holding to record locked shares and a short note. The account table shows locked and saleable counts.
- **New:** Export Excel Report. A multi-sheet workbook (Dashboard, Stock Holdings, Mutual Fund Holdings, Account Summary, Asset Allocation, Mutual Fund Summary, Top Holdings) with live formulas.

## v1.17: Fixes

- **Fix:** CSV export columns line up again. The P/E Ratio column had a header but no values, so every column after it was shifted by one.

## Earlier bug fixes

- **Fix:** Chart axes no longer collapse to "-0k" for small values. Gain/Loss by Holding, Broker Allocation, and Top Holdings by Value all divided every axis label by 1000 no matter how small the number was, so a loss like -19.38 showed as "-0k" on every gridline. Axis labels now scale to the value's own size: plain taka for small amounts, "k" for thousands, "L" and "Cr" for larger ones: and hovering a bar always shows the exact figure.
