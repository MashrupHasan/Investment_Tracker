/**
 * StockTrek_RecordDates.gs  (StockTrek v2.21, script version 5: record dates + price history for the Signal Desk)
 * Fetches announced dividend record dates from DSE company news once a day and
 * serves them to StockTrek as JSON.
 *
 * Setup (one time):
 *  1. script.google.com > New project. Paste this whole file into Code.gs. Save.
 *  2. Run setupDailyTrigger once (Run button) and allow the permissions it asks for.
 *     (Sets one check a day at about 6 AM Dhaka. Run it again after pasting a new version.)
 *  3. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone. Deploy.
 *  4. Copy the web app URL (ends in /exec) into StockTrek: Home > Upcoming Record Dates > gear icon.
 *  5. Optional check: open  <URL>?action=test&code=BATBC  in a browser. It shows what DSE returned.
 *     <URL>?action=probe&code=BATBC tries several DSE pages and shows where the news text is.
 *  Updating: paste the new file, save, then Deploy > Manage deployments > pencil > Version: New version > Deploy (URL stays the same).
 *
 * Endpoints
 *  ?action=recorddates&codes=BATBC,GP,...  -> { ok, fetchedAt, items:[{code, recordDate, cashPct, ...}], log }
 *  ?action=test&code=BATBC                 -> raw fetch report for one code
 *  ?action=history&codes=BATBC,GP&days=260&index=1 -> daily closes per code + DSEX (Signal Desk)
 *  ?action=status                          -> tracked codes, stale / pending counts, storage used, last daily run
 */
var RD_KEEP_PAST_DAYS = 45;
var RD_MAX_AGE_HOURS = 20;

var RD_UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36' };

// v2: www.dsebd.org refuses Google's servers (403), so old.dsebd.org is tried first,
// with a date range (the archive lists nothing without one), as GET and as POST.
function rdPages_(code) {
  var c = encodeURIComponent(code);
  var end = new Date(), start = new Date(end.getTime() - 400 * 86400000);
  var f = function (d) { return Utilities.formatDate(d, 'Asia/Dhaka', 'yyyy-MM-dd'); };
  var range = '&startDate=' + f(start) + '&endDate=' + f(end);
  var payload = { inst: code, criteria: '4', archive: 'news', startDate: f(start), endDate: f(end) };
  var o = function (url, method, pl) { var r = { url: url, method: method || 'get', muteHttpExceptions: true, followRedirects: true, headers: RD_UA }; if (pl) r.payload = pl; return r; };
  // Probe of 23 Nov 2026: only GET with a date range lists the news; POST returns an empty page,
  // www.dsebd.org returns 403. The plain GET is kept as a fallback.
  return [
    o('https://old.dsebd.org/old_news.php?inst=' + c + '&criteria=4&archive=news' + range),
    o('https://old.dsebd.org/old_news.php?inst=' + c + '&criteria=4&archive=news')
  ];
}

function rdHtmlToText_(html) {
  return String(html || '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<marquee[\s\S]*?<\/marquee>/gi, ' ')
    .replace(/<(br|\/tr|\/p|\/div|\/li|\/h\d)[^>]*>/gi, '\n').replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&rsquo;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n');
}

// Fetch one code: first page variant that returns news text with a record date wins.
function rdFetchCode_(code) {
  var reqs = rdPages_(code), res;
  try { res = UrlFetchApp.fetchAll(reqs); } catch (e) { return { code: code, ok: false, note: 'fetch error: ' + e.message, items: [] }; }
  var best = null, fallback = null, notes = [];
  for (var i = 0; i < res.length; i++) {
    var st = res[i].getResponseCode();
    var text = st === 200 ? rdNewsPart_(rdHtmlToText_(res[i].getContentText())) : '';
    var hits = (text.match(/record\s*date/gi) || []).length;
    notes.push((i + 1) + ':' + st + '/' + text.length + (hits ? '/rd' + hits : ''));
    if (hits && !best) best = text;
    if (st === 200 && !fallback && text.length) fallback = text;
  }
  if (best == null) best = fallback;
  if (best == null) return { code: code, ok: false, note: notes.join(' '), items: [] };
  var items = rdParseNews_(best, code);
  return { code: code, ok: true, note: notes.join(' '), items: items, text: best };
}

// The archive lists items as "Trading Code: X  News Title: T  News: ...  Post Date: yyyy-mm-dd".
// Each item is parsed on its own; "(cont.)" parts with the same title and post date are joined first,
// so a dividend % in part 1 still reaches a record date in part 2.
function rdParseNews_(text, code) {
  var chunks = String(text).split(/Trading\s*Code\s*:/i).slice(1);
  if (!chunks.length) return urdParse(text, { ticker: code }).map(function (x) { x.code = code; delete x.ticker; return x; });
  var groups = [], byKey = {};
  chunks.forEach(function (ch) {
    var title = ((ch.match(/News\s*Title\s*:\s*([^\n]+)/i) || [])[1] || '').trim();
    var post = ((ch.match(/Post\s*Date\s*:\s*(\d{4}-\d{2}-\d{2})/i) || [])[1] || '');
    var body = ((ch.match(/News\s*:\s*([\s\S]*?)(?:Post\s*Date\s*:|$)/i) || [])[1] || ch).replace(/\s+/g, ' ').trim();
    var k = title + '|' + post;
    if (!byKey[k]) { byKey[k] = { title: title, post: post, parts: [] }; groups.push(byKey[k]); }
    // The archive is newest first, so a continuation part appears before its first part.
    if (/^\(cont\.?\s*news/i.test(body)) byKey[k].parts.push(body); else byKey[k].parts.unshift(body);
  });
  var out = [];
  groups.forEach(function (g) {
    var joined = g.title + '. ' + g.parts.join(' ');
    urdParse(joined, { ticker: code }).forEach(function (x) {
      x.code = code; delete x.ticker;
      if (g.post) x.postDate = g.post;
      if (g.title) x.newsTitle = g.title;
      out.push(x);
    });
  });
  // Same record date from several items (declaration, spot notice, suspension): merge, keep details.
  var merged = {}, list = [];
  out.forEach(function (x) {
    var m = merged[x.recordDate];
    if (!m) { merged[x.recordDate] = x; list.push(x); return; }
    Object.keys(x).forEach(function (f) {
      if (f === 'kind') { if (x.kind === 'dividend' || (x.kind === 'nodiv' && m.kind === 'record')) m.kind = x.kind; return; }
      if (m[f] == null || m[f] === '') m[f] = x[f];
    });
  });
  return list;
}

// Drop the price scroll that heads every old.dsebd.org page: keep text from the first news marker.
function rdNewsPart_(text) {
  var m = text.search(/News\s*Title|Trading\s*Code\s*:|Post\s*Date|News\s*:/i);
  return m > 0 ? text.slice(Math.max(0, m - 200)) : text;
}

// ?action=probe&code=BATBC : tries several DSE pages and shows where news text is found.
function rdProbe_(code) {
  var c = encodeURIComponent(code);
  var end = new Date(), start = new Date(end.getTime() - 400 * 86400000);
  var f = function (d) { return Utilities.formatDate(d, 'Asia/Dhaka', 'yyyy-MM-dd'); };
  var range = '&startDate=' + f(start) + '&endDate=' + f(end);
  var urls = [
    'https://old.dsebd.org/old_news.php?inst=' + c + '&criteria=4&archive=news' + range,
    'https://old.dsebd.org/old_news.php?inst=' + c + '&criteria=3&archive=news' + range,
    'https://old.dsebd.org/old_news.php?inst=' + c + '&criteria=4&archive=news',
    'https://old.dsebd.org/displayCompany.php?name=' + c,
    'https://old.dsebd.org/news_archive.php',
    'https://old.dsebd.org/old_news.php'
  ];
  var reqs = urls.map(function (u) { return { url: u, muteHttpExceptions: true, followRedirects: true, headers: RD_UA }; });
  reqs.push({ url: 'https://old.dsebd.org/old_news.php', method: 'post', muteHttpExceptions: true, followRedirects: true, headers: RD_UA,
    payload: { inst: code, criteria: '4', archive: 'news', startDate: f(start), endDate: f(end) } });
  urls.push('POST old_news.php inst/criteria=4/archive=news/dates');
  var res = UrlFetchApp.fetchAll(reqs);
  return res.map(function (r, i) {
    var html = r.getContentText(), text = rdHtmlToText_(html);
    var at = text.search(/record\s*date/i), nt = text.search(/News\s*Title|Post\s*Date|Trading\s*Code\s*:/i);
    var forms = (html.match(/<form[\s\S]*?<\/form>/gi) || []).map(function (fm) {
      return (fm.match(/<form[^>]*>/i) || [''])[0] + ' fields: ' + (fm.match(/name=["'][^"']+["']/gi) || []).join(' ');
    }).join(' | ').slice(0, 600);
    return { url: urls[i], status: r.getResponseCode(), length: text.length,
      recordDateHits: (text.match(/record\s*date/gi) || []).length, codeHits: text.split(code).length - 1,
      newsAt: nt, forms: forms,
      around: at >= 0 ? text.slice(Math.max(0, at - 500), at + 200) : (nt >= 0 ? text.slice(nt, nt + 600) : text.slice(-500)) };
  });
}

// ── Shared service (script version 4) ──────────────────────────────────────
// Every StockTrek user calls this one script, so results are kept per ticker:
//   script property "c_CODE" = { t: last fetch time, r: last time a user asked, ok, n: note, i: items }
// User requests only read these (fast). A code nobody has asked for before is fetched live,
// at most RD_LIVE_MAX per request; the rest are marked pending and StockTrek asks again later.
// Once a day (about 6 AM Dhaka, before the market opens) the trigger refreshes every code older than
// RD_MAX_AGE_HOURS, oldest first. One run stops before Google's 6 minute limit; if codes are left,
// it schedules a follow-up run a minute later until the day's round is done. Codes nobody asked
// for in RD_FORGET_DAYS are forgotten.
// So the daily cost depends on how many different tickers users hold, not on how many users there are.
var RD_LIVE_MAX = 10;
var RD_BATCH_MAX = 150;
var RD_RUN_BUDGET_MS = 4.5 * 60 * 1000;
var RD_FORGET_DAYS = 30;
var RD_QUOTA_PAUSE_MS = 3 * 3600 * 1000;

function rdKey_(code) { return 'c_' + code; }
function rdNow_() { return Date.now(); }

function rdMinTs_() {
  var t0 = new Date(); t0.setHours(0, 0, 0, 0);
  return t0.getTime() - RD_KEEP_PAST_DAYS * 86400000;
}

// Keep only record dates still useful (ahead, or passed within RD_KEEP_PAST_DAYS); trim text.
function rdSlim_(items) {
  var minTs = rdMinTs_();
  return (items || []).filter(function (x) { var d = rdStamp_(x.recordDate); return d && d >= minTs; })
    .map(function (x) {
      var o = {};
      Object.keys(x).forEach(function (k) { if (x[k] != null && x[k] !== '') o[k] = x[k]; });
      if (o.snippet) o.snippet = String(o.snippet).slice(-240);
      if (o.newsTitle) o.newsTitle = String(o.newsTitle).slice(0, 80);
      return o;
    });
}

function rdQuotaPaused_(props) {
  var q = +(props.q_pause || 0);
  return q && rdNow_() < q;
}
function rdIsQuotaError_(e) {
  return /too many times|quota|limit exceeded|Bandwidth/i.test(String(e && e.message || e));
}

// Fetch one code and store it. Returns the stored entry; throws on quota errors.
function rdRefreshCode_(store, code, prev) {
  var r = rdFetchCode_(code);
  if (!r.ok && /fetch error/.test(r.note) && rdIsQuotaError_(r.note)) throw new Error(r.note);
  var entry = { t: rdNow_(), r: (prev && prev.r) || rdNow_(), ok: r.ok, n: String(r.note || '').slice(0, 80), i: r.ok ? rdSlim_(r.items) : ((prev && prev.i) || []) };
  store.setProperty(rdKey_(code), JSON.stringify(entry));
  return entry;
}

function rdServe_(codes) {
  var store = PropertiesService.getScriptProperties();
  var props = store.getProperties();
  var now = rdNow_(), items = [], pending = [], log = [], live = 0, newest = 0, oldest = 0;
  var paused = rdQuotaPaused_(props);
  codes.forEach(function (code) {
    var e = null;
    try { e = props[rdKey_(code)] ? JSON.parse(props[rdKey_(code)]) : null; } catch (x) { e = null; }
    if ((!e || !e.t) && !paused && live < RD_LIVE_MAX) {
      try { e = rdRefreshCode_(store, code, e); live++; }
      catch (err) {
        if (rdIsQuotaError_(err)) { paused = true; store.setProperty('q_pause', String(now + RD_QUOTA_PAUSE_MS)); }
        log.push(code + ': ' + String(err && err.message || err).slice(0, 80));
      }
    }
    if (!e || !e.t) {
      // Never fetched yet: register it; StockTrek asks again in 2 hours (up to 10 more live), and the daily run covers the rest.
      if (!e) store.setProperty(rdKey_(code), JSON.stringify({ t: 0, r: now, ok: false, n: 'pending', i: [] }));
      pending.push(code);
      return;
    }
    // Remember that someone still holds this code (written at most once a day per code).
    if (now - (e.r || 0) > 20 * 3600000) { e.r = now; store.setProperty(rdKey_(code), JSON.stringify(e)); }
    (rdSlim_(e.i)).forEach(function (x) { x.code = code; items.push(x); });
    newest = Math.max(newest, e.t); oldest = oldest ? Math.min(oldest, e.t) : e.t;
    if (!e.ok) log.push(code + ': not reached [' + e.n + ']');
  });
  var f = function (t) { return t ? Utilities.formatDate(new Date(t), 'Asia/Dhaka', 'dd MMM yyyy HH:mm') : ''; };
  return { ok: true, version: 4, fetchedAt: f(oldest), newestAt: f(newest), items: items, pending: pending,
    paused: paused || undefined, live: live, log: log };
}

// Daily: refresh stale codes, oldest first, within the time budget. Forget unrequested codes.
function refreshRecordDates() {
  var started = rdNow_();
  var store = PropertiesService.getScriptProperties();
  var props = store.getProperties();
  if (rdQuotaPaused_(props)) return;
  var now = rdNow_(), due = [];
  Object.keys(props).forEach(function (k) {
    if (k.indexOf('c_') !== 0) return;
    var e; try { e = JSON.parse(props[k]); } catch (x) { store.deleteProperty(k); return; }
    if (now - (e.r || 0) > RD_FORGET_DAYS * 86400000) { store.deleteProperty(k); return; }
    if (now - (e.t || 0) > RD_MAX_AGE_HOURS * 3600000) due.push({ code: k.slice(2), e: e });
  });
  due.sort(function (a, b) { return (a.e.t || 0) - (b.e.t || 0); });
  var done = 0;
  for (var i = 0; i < due.length && done < RD_BATCH_MAX; i++) {
    if (rdNow_() - started > RD_RUN_BUDGET_MS) break;
    try { rdRefreshCode_(store, due[i].code, due[i].e); done++; }
    catch (err) {
      if (rdIsQuotaError_(err)) { store.setProperty('q_pause', String(rdNow_() + RD_QUOTA_PAUSE_MS)); break; }
    }
    Utilities.sleep(300);   // gentle on DSE
  }
  store.setProperty('last_run', JSON.stringify({ at: rdNow_(), due: due.length, done: done, ms: rdNow_() - started }));
  // Codes left over (long list or time budget): continue in a follow-up run, same morning.
  rdClearFollowUps_();
  if (done < due.length && !rdQuotaPaused_(store.getProperties())) {
    ScriptApp.newTrigger('refreshRecordDatesMore').timeBased().after(60 * 1000).create();
  }
}

// Follow-up run for the same day's round; removes its own one-time trigger first.
function refreshRecordDatesMore() {
  refreshRecordDates();
}
function rdClearFollowUps_() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'refreshRecordDatesMore') ScriptApp.deleteTrigger(t); });
}

// ?action=status : how many codes are tracked, how many are stale, last daily run.
function rdStatus_() {
  var props = PropertiesService.getScriptProperties().getProperties(), now = rdNow_();
  var codes = 0, stale = 0, pending = 0, withDates = 0, bytes = 0;
  Object.keys(props).forEach(function (k) {
    bytes += k.length + String(props[k]).length;
    if (k.indexOf('c_') !== 0) return;
    codes++;
    var e; try { e = JSON.parse(props[k]); } catch (x) { return; }
    if (!e.t) pending++; else if (now - e.t > RD_MAX_AGE_HOURS * 3600000) stale++;
    if (e.i && e.i.length) withDates++;
  });
  var last = null; try { last = JSON.parse(props.last_run || 'null'); } catch (x) {}
  return { ok: true, version: 4, codes: codes, pending: pending, stale: stale, withRecordDates: withDates,
    storageKB: Math.round(bytes / 1024), storageLimitKB: 500, quotaPausedUntil: props.q_pause && +props.q_pause > now ? new Date(+props.q_pause).toISOString() : null,
    lastRun: last ? { at: new Date(last.at).toISOString(), due: last.due, done: last.done, seconds: Math.round(last.ms / 1000) } : null };
}

function rdStamp_(s) {
  var m = String(s || '').match(/^(\d{2}) (\w{3}) (\d{4})$/);
  if (!m) return 0;
  var mo = urdMonIdx(m[2]);
  return mo < 0 ? 0 : new Date(+m[3], mo, +m[1]).getTime();
}

function rdCleanCodes_(raw) {
  var seen = {}, out = [];
  String(raw || '').split(',').forEach(function (c) {
    c = c.trim().toUpperCase();
    if (/^[A-Z0-9&]{2,20}$/.test(c) && !seen[c]) { seen[c] = 1; out.push(c); }
  });
  return out.slice(0, 80);
}

// ── Price history for the Signal Desk (script version 5) ──────────────────────
// ?action=history&codes=BATBC,GP&days=260&index=1
//   -> { ok, version:5, from, to, series:{ CODE:{src, d:[dates], c:[closes], v:[turnover Tk mn]} },
//        index:{src, d:[], dsex:[], ds30:[], val:[]}, missing:[], log:[] }
// Tries DSE's JSON archive (dse.com.bd) first, then the old.dsebd.org archive page.
var HS_CACHE_SEC = 6 * 3600;

function hsPad_(n) { return (n < 10 ? '0' : '') + n; }
function hsIso_(s) {
  s = String(s == null ? '' : s).replace(/<[^>]+>/g, '').trim();
  var m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return m[1] + '-' + m[2] + '-' + m[3];
  m = s.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})/);
  if (m) return m[3] + '-' + hsPad_(+m[2]) + '-' + hsPad_(+m[1]);
  m = s.match(/^(\d{1,2})[\s-]+([A-Za-z]{3})[a-z]*[\s,-]+(\d{4})/);
  if (m) { var mi = URD_MON.indexOf(m[2].charAt(0).toUpperCase() + m[2].slice(1, 3).toLowerCase()); if (mi >= 0) return m[3] + '-' + hsPad_(mi + 1) + '-' + hsPad_(+m[1]); }
  return '';
}
function hsNum_(s) { var n = parseFloat(String(s == null ? '' : s).replace(/<[^>]+>/g, '').replace(/,/g, '')); return isFinite(n) ? n : null; }
function hsDay_(d) { return Utilities.formatDate(d, 'Asia/Dhaka', 'yyyy-MM-dd'); }
function hsRows_(html) {
  var out = [], clean = String(html || '').replace(/[\r\n\t]+/g, ' ');
  var rowRe = /<tr[^>]*>((?:(?!<tr\b)[\s\S])*?)<\/tr>/gi, cellRe = /<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi, rm, cm;
  while ((rm = rowRe.exec(clean))) {
    var cells = [];
    cellRe.lastIndex = 0;
    while ((cm = cellRe.exec(rm[1]))) cells.push(cm[1].replace(/<[^>]+>/g, '').replace(/&nbsp;/gi, ' ').trim());
    if (cells.length) out.push(cells);
  }
  return out;
}
function hsFinish_(rows) {
  var seen = {}, list = [];
  rows.forEach(function (r) { if (r.d && r.c > 0 && !seen[r.d]) { seen[r.d] = 1; list.push(r); } });
  list.sort(function (a, b) { return a.d < b.d ? -1 : 1; });
  return list;
}
function hsFromJson_(text) {
  var j = JSON.parse(text);
  return (j.rows || []).map(function (r) {
    var c = hsNum_(r.closep); if (!(c > 0)) c = hsNum_(r.ltp);
    return { d: hsIso_(r.date), c: c, v: hsNum_(r.value) || 0 };
  });
}
function hsFromLegacy_(html, code) {
  // DSE day-end archive: # | DATE | TRADING CODE | LTP | HIGH | LOW | OPENP | CLOSEP | YCP | TRADE | VALUE (mn) | VOLUME
  return hsRows_(html).filter(function (c) { return c.length >= 12 && hsIso_(c[1]) && String(c[2]).toUpperCase() === code; })
    .map(function (c) { var close = hsNum_(c[7]); if (!(close > 0)) close = hsNum_(c[3]); return { d: hsIso_(c[1]), c: close, v: hsNum_(c[10]) || 0 }; });
}
function hsPack_(list, src) {
  return { src: src, d: list.map(function (r) { return r.d; }), c: list.map(function (r) { return r.c; }), v: list.map(function (r) { return r.v; }) };
}

function hsHistory_(codes, days, wantIndex, fresh) {
  days = Math.max(30, Math.min(400, Number(days) || 260));
  var end = new Date(), start = new Date(end.getTime() - Math.ceil(days * 1.5 + 12) * 86400000);
  var from = hsDay_(start), to = hsDay_(end);
  var cache = CacheService.getScriptCache(), log = [], series = {}, missing = [];
  var todo = [];
  codes.forEach(function (code) {
    var hit = fresh ? null : cache.get('hs_' + code + '_' + days + '_' + to);
    if (hit) { try { series[code] = JSON.parse(hit); return; } catch (e) {} }
    todo.push(code);
  });
  // 1) dse.com.bd JSON archive
  if (todo.length) {
    var reqs = todo.map(function (code) {
      return { url: 'https://dse.com.bd/api/live/data-archive/day-end?from=' + from + '&to=' + to + '&inst=' + encodeURIComponent(code), muteHttpExceptions: true, headers: RD_UA };
    });
    var res = [];
    try { res = UrlFetchApp.fetchAll(reqs); } catch (e) { log.push('json fetch: ' + e.message); }
    var left = [];
    todo.forEach(function (code, i) {
      var r = res[i], list = [];
      try { if (r && r.getResponseCode() === 200) list = hsFinish_(hsFromJson_(r.getContentText())); } catch (e) {}
      if (list.length >= 5) { series[code] = hsPack_(list.slice(-days), 'dse.com.bd'); }
      else { left.push(code); if (r) log.push(code + ' json ' + r.getResponseCode()); }
    });
    todo = left;
  }
  // 2) old.dsebd.org archive page
  if (todo.length) {
    var reqs2 = todo.map(function (code) {
      return { url: 'https://old.dsebd.org/day_end_archive.php?startDate=' + from + '&endDate=' + to + '&inst=' + encodeURIComponent(code) + '&archive=data', muteHttpExceptions: true, headers: RD_UA };
    });
    var res2 = [];
    try { res2 = UrlFetchApp.fetchAll(reqs2); } catch (e) { log.push('legacy fetch: ' + e.message); }
    todo.forEach(function (code, i) {
      var r = res2[i], list = [];
      try { if (r && r.getResponseCode() === 200) list = hsFinish_(hsFromLegacy_(r.getContentText(), code)); } catch (e) {}
      if (list.length >= 5) series[code] = hsPack_(list.slice(-days), 'old.dsebd.org');
      else { missing.push(code); if (r) log.push(code + ' legacy ' + r.getResponseCode()); }
    });
  }
  Object.keys(series).forEach(function (code) {
    try { var s = JSON.stringify(series[code]); if (s.length < 95000) cache.put('hs_' + code + '_' + days + '_' + to, s, HS_CACHE_SEC); } catch (e) {}
  });
  var out = { ok: true, version: 5, from: from, to: to, fetchedAt: new Date().toISOString(), series: series, missing: missing, log: log.slice(0, 40) };
  if (wantIndex) out.index = hsIndex_(from, to, fresh, log);
  return out;
}

function hsIndex_(from, to, fresh, log) {
  var cache = CacheService.getScriptCache(), key = 'hsidx_' + from + '_' + to;
  var hit = fresh ? null : cache.get(key);
  if (hit) { try { return JSON.parse(hit); } catch (e) {} }
  var rows = [], src = '';
  try {
    var r = UrlFetchApp.fetch('https://dse.com.bd/api/live/recent-market-info?from=' + from + '&to=' + to, { muteHttpExceptions: true, headers: RD_UA });
    if (r.getResponseCode() === 200) {
      rows = (JSON.parse(r.getContentText()).rows || []).map(function (x) {
        return { d: hsIso_(x.date), c: hsNum_(x.dsex), x30: hsNum_(x.ds30), v: hsNum_(x.value) || 0 };
      });
      src = 'dse.com.bd';
    } else log.push('index json ' + r.getResponseCode());
  } catch (e) { log.push('index json: ' + e.message); }
  if (hsFinish_(rows).length < 20) {
    try {
      var r2 = UrlFetchApp.fetch('https://old.dsebd.org/recent_market_information_more.php', {
        method: 'post', muteHttpExceptions: true, headers: RD_UA,
        payload: { startDate: from, endDate: to, searchRecentMarket: 'Search Recent Market' }
      });
      // Date | Total Trade | Total Volume | Total Value (mn) | Market Cap (mn) | DSEX | DSES | DS30 | DGEN
      rows = hsRows_(r2.getContentText()).filter(function (c) { return c.length >= 9 && hsIso_(c[0]); })
        .map(function (c) { return { d: hsIso_(c[0]), c: hsNum_(c[5]), x30: hsNum_(c[7]), v: hsNum_(c[3]) || 0 }; });
      src = 'old.dsebd.org';
    } catch (e) { log.push('index legacy: ' + e.message); }
  }
  var list = hsFinish_(rows);
  var out = { src: src, d: list.map(function (r) { return r.d; }), dsex: list.map(function (r) { return r.c; }),
    ds30: list.map(function (r) { return r.x30; }), val: list.map(function (r) { return r.v; }) };
  if (list.length >= 20) { try { cache.put(key, JSON.stringify(out), HS_CACHE_SEC); } catch (e) {} }
  return out;
}

function doGet(e) {
  var q = (e && e.parameter) || {};
  var out;
  try {
    if (q.action === 'probe') {
      out = { ok: true, code: rdCleanCodes_(q.code)[0] || 'BATBC', results: rdProbe_(rdCleanCodes_(q.code)[0] || 'BATBC') };
    } else if (q.action === 'test') {
      var code = rdCleanCodes_(q.code)[0] || 'BATBC';
      var r = rdFetchCode_(code);
      out = { ok: r.ok, code: code, note: r.note, items: r.items, sample: r.text ? r.text.slice(0, 3000) : '' };
    } else if (q.action === 'status') {
      out = rdStatus_();
    } else if (q.action === 'recorddates') {
      out = rdServe_(rdCleanCodes_(q.codes));
    } else if (q.action === 'history') {
      out = hsHistory_(rdCleanCodes_(q.codes), q.days, q.index === '1', q.fresh === '1');
    } else {
      out = { ok: true, version: 5, service: 'StockTrek record dates and price history', use: '?action=recorddates&codes=BATBC,GP  ?action=history&codes=BATBC,GP&index=1  ?action=status  ?action=test&code=BATBC' };
    }
  } catch (err) {
    out = { ok: false, error: String(err && err.message || err) };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

// Run once after pasting a new version: daily refresh at about 6 AM Dhaka, and removes the
// old version 1 to 3 storage.
function setupDailyTrigger() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'refreshRecordDates' || t.getHandlerFunction() === 'refreshRecordDatesMore') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('refreshRecordDates').timeBased().everyDays(1).atHour(6).inTimezone('Asia/Dhaka').create();
  var store = PropertiesService.getScriptProperties(), props = store.getProperties();
  Object.keys(props).forEach(function (k) { if (/^rd_|^rd_codes$/.test(k)) store.deleteProperty(k); });
  UrlFetchApp.fetch('https://old.dsebd.org/', { muteHttpExceptions: true });  // keeps the fetch permission
  Logger.log('Daily refresh set for about 6 AM Dhaka time. Old storage cleared.');
}

// ── Record date announcement parser (shared by StockTrek and StockTrek_RecordDates.gs) ──
// Reads DSE / CSE news text such as
//   "The Board of Directors has recommended 30% Final Cash Dividend for the year ended
//    December 31, 2025. Date of AGM: 30.04.2026 ... Record Date: 01.04.2026."
//   "Trading ... will be allowed only in the Spot Market from 03.12.2025 to 04.12.2025
//    as the record date of the Company is on 07.12.2025."
// and returns one item per (ticker, record date).
var URD_MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
var URD_DATE_SRC = '(\\d{1,2}[.\\/-]\\d{1,2}[.\\/-]\\d{2,4}|\\d{1,2}(?:st|nd|rd|th)?[\\s-]+[A-Za-z]{3,9}\\.?[\\s,-]+\\d{4}|[A-Za-z]{3,9}\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?,?\\s+\\d{4})';

function urdMonIdx(s) {
  var k = String(s || '').slice(0, 3).toLowerCase();
  for (var i = 0; i < 12; i++) if (URD_MON[i].toLowerCase() === k) return i;
  return -1;
}

// Any supported date text -> "dd Mon yyyy" (the app's date format), '' when not a date.
function urdDate(s) {
  s = String(s || '').trim().replace(/(\d)(st|nd|rd|th)\b/gi, '$1').replace(/\.(?=\s)/g, '');
  var m, d, mo, y;
  if ((m = s.match(/^(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{2,4})$/))) { d = +m[1]; mo = +m[2] - 1; y = +m[3]; }
  else if ((m = s.match(/^(\d{1,2})[\s-]+([A-Za-z]{3,9})[\s,-]+(\d{4})$/))) { d = +m[1]; mo = urdMonIdx(m[2]); y = +m[3]; }
  else if ((m = s.match(/^([A-Za-z]{3,9})\s+(\d{1,2}),?\s+(\d{4})$/))) { mo = urdMonIdx(m[1]); d = +m[2]; y = +m[3]; }
  else return '';
  if (y < 100) y += 2000;
  if (mo < 0 || mo > 11 || d < 1 || d > 31 || y < 2000 || y > 2100) return '';
  var dt = new Date(y, mo, d);
  if (dt.getMonth() !== mo) return '';
  return (d < 10 ? '0' : '') + d + ' ' + URD_MON[mo] + ' ' + y;
}

function urdNum(s) { var n = parseFloat(String(s == null ? '' : s).replace(/,/g, '')); return isFinite(n) ? n : null; }

// text: news text (one or many items). opts.ticker: force this ticker for every item.
// opts.aliases: { 'DSE CODE': 'APP TICKER' } used to find which company an item is about.
function urdParse(text, opts) {
  opts = opts || {};
  var aliases = opts.aliases || {};
  var src = String(text || '').replace(/\u00a0/g, ' ').replace(/[ \t]+/g, ' ').replace(/\r/g, '');
  var D = URD_DATE_SRC;
  var anchorRe = new RegExp('record\\s*date\\b([\\s\\S]{0,45}?)' + D, 'gi');
  var anchors = [], m;
  // "(the record date for Cash Dividend) by 9th April": a ')' or 'by' between the words and the date
  // means the date belongs to something else, so that mention is skipped.
  while ((m = anchorRe.exec(src))) {
    if (/\)|\bby\b|\bwithin\b|\bbefore\b/i.test(m[1])) continue;
    anchors.push({ start: m.index, end: anchorRe.lastIndex, date: urdDate(m[2]) });
  }
  var out = [];
  // Each anchor's text runs to the end of its line (at most 160 characters, never into the next anchor).
  anchors.forEach(function (a, i) {
    var nextStart = i < anchors.length - 1 ? anchors[i + 1].start : src.length;
    var nl = src.indexOf('\n', a.end);
    a.tail = Math.min(nextStart, a.end + 160, nl < 0 ? src.length : nl);
  });
  anchors.forEach(function (a, i) {
    if (!a.date) return;
    var prevEnd = i > 0 ? anchors[i - 1].tail : 0;
    var nextStart = a.tail;
    var from = Math.max(prevEnd, a.start - 900);
    var before = src.slice(from, a.start);
    var ctx = src.slice(from, a.tail);

    // Which company: forced ticker, else the last known code before the anchor, else any known code nearby.
    var ticker = opts.ticker || '';
    if (!ticker) {
      var tokRe = /\b[A-Z][A-Z0-9&]{1,14}\b/g, t, last = '', first = '';
      while ((t = tokRe.exec(before))) if (aliases[t[0]]) last = aliases[t[0]];
      while ((t = tokRe.exec(ctx))) if (aliases[t[0]] && !first) first = aliases[t[0]];
      ticker = last || first || '';
      if (!ticker) { var u = before.match(/\b([A-Z][A-Z0-9&]{2,14})\s*[:\-]/g); if (u) ticker = u[u.length - 1].replace(/[\s:\-]/g, ''); ticker = ticker ? '?' + ticker : ''; }
    }

    var item = { ticker: ticker, recordDate: a.date, kind: 'record' };
    var cash = ctx.match(/(\d+(?:\.\d+)?)\s*%\s*(?:\([^)]{0,30}\)\s*)?(?:final\s+|interim\s+|special\s+)?cash/i);
    var stock = ctx.match(/(\d+(?:\.\d+)?)\s*%\s*(?:\([^)]{0,30}\)\s*)?(?:final\s+|interim\s+|special\s+)?(?:stock|bonus)/i);
    var unit = ctx.match(/Tk\.?\s*(\d+(?:\.\d+)?)\s*(?:\/-\s*)?per\s+(?:unit|share)/i);
    if (cash) item.cashPct = urdNum(cash[1]);
    if (stock) item.stockPct = urdNum(stock[1]);
    if (unit) item.cashPerUnit = urdNum(unit[1]);
    if (item.cashPct != null || item.stockPct != null || item.cashPerUnit != null) item.kind = 'dividend';
    else if (/no\s+dividend/i.test(ctx)) item.kind = 'nodiv';
    if (/interim/i.test(ctx)) item.period = 'Interim'; else if (/final/i.test(ctx)) item.period = 'Final';
    var ye = ctx.match(new RegExp('(?:year|period)\\s+ended\\s+(?:on\\s+)?' + D, 'i'));
    if (ye) item.yearEnd = urdDate(ye[1]);
    var agm = ctx.match(new RegExp('(?:date\\s+of\\s+)?(?:AGM|EGM)\\s*:?\\s*(?:will\\s+be\\s+held\\s+)?(?:on\\s+)?' + D, 'i'));
    if (agm) item.agmDate = urdDate(agm[1]);
    var spot = ctx.match(new RegExp('spot\\s+market\\s+from\\s+' + D + '\\s+to\\s+' + D, 'i'));
    if (spot) { item.spotFrom = urdDate(spot[1]); item.spotTo = urdDate(spot[2]); }
    var snip = src.slice(Math.max(from, a.start - 260), Math.min(nextStart, a.end + 40)).replace(/\s+/g, ' ').trim();
    item.snippet = snip.slice(-320);
    out.push(item);
  });

  // One item per ticker + record date; later mentions fill gaps.
  var byKey = {}, list = [];
  out.forEach(function (it) {
    var k = it.ticker + '|' + it.recordDate;
    var cur = byKey[k];
    if (!cur) { byKey[k] = it; list.push(it); return; }
    Object.keys(it).forEach(function (f) {
      if (f === 'snippet') return;
      if (f === 'kind') { if (it.kind === 'dividend' || (it.kind === 'nodiv' && cur.kind === 'record')) cur.kind = it.kind; return; }
      if (cur[f] == null || cur[f] === '') cur[f] = it[f];
    });
    if (it.kind === 'dividend' && cur.snippet.indexOf('%') < 0) cur.snippet = it.snippet;
  });
  return list;
}
// ── end shared parser ──
