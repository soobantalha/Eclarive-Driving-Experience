/**
 * ÉCLARIVE VERSION 1.0 — Google Apps Script Analytics Receiver
 * Developed by Sooban Talha Technologies
 *
 * SETUP:
 * Set Script Properties in Project Settings -> Script Properties:
 *   1) SPREADSHEET_ID         = Your Google Spreadsheet ID
 *   2) ANALYTICS_SHARED_SECRET = Exact same long random secret configured in Vercel
 */

var ALLOWED_EVENTS = {
  visitor_started_game: true,
  gameplay_started: true,
  gameplay_ended: true,
  game_paused: true,
  game_resumed: true,
  vehicle_selected: true,
  vehicle_changed: true,
  game_mode_selected: true,
  mission_started: true,
  mission_completed: true,
  scenic_location_discovered: true,
  achievement_unlocked: true,
  new_record_achieved: true,
  region_entered: true,
  destination_reached: true
};

var VISITORS_HEADERS = [
  'visitor_id',
  'display_name',
  'first_seen_utc',
  'last_seen_utc',
  'total_sessions',
  'total_active_game_seconds',
  'total_active_site_seconds',
  'total_distance_km',
  'total_score',
  'last_game_mode',
  'last_vehicle',
  'last_environment',
  'last_activity',
  'consent_version',
  'favourite_vehicle',
  'cars_vs_motorcycles',
  'levels_completed',
  'last_played_utc'
];

var SESSIONS_HEADERS = [
  'session_id',
  'visitor_id',
  'display_name',
  'session_started_utc',
  'session_ended_utc',
  'active_site_seconds',
  'active_game_seconds',
  'distance_km',
  'score',
  'game_mode',
  'vehicle',
  'environment',
  'missions_completed',
  'achievements_earned',
  'session_status'
];

var EVENTS_HEADERS = [
  'event_id',
  'visitor_id',
  'session_id',
  'event_timestamp_utc',
  'event_name',
  'game_mode',
  'vehicle',
  'environment',
  'distance_km',
  'active_seconds',
  'event_metadata'
];

function jsonResponse(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  var props = PropertiesService.getScriptProperties();
  var hasSecret = Boolean(props.getProperty('ANALYTICS_SHARED_SECRET'));
  var hasSheet = Boolean(props.getProperty('SPREADSHEET_ID'));
  return jsonResponse({
    ok: true,
    service: 'ECLARIVE Analytics Receiver v1.0',
    propertiesConfigured: hasSecret && hasSheet,
    hasSpreadsheetId: hasSheet,
    hasSharedSecret: hasSecret
  });
}

function setupSheetsTest() {
  var props = PropertiesService.getScriptProperties();
  var secret = props.getProperty('ANALYTICS_SHARED_SECRET');
  var sheetId = props.getProperty('SPREADSHEET_ID');
  if (!sheetId) throw new Error('Missing Script Property: SPREADSHEET_ID');
  if (!secret) throw new Error('Missing Script Property: ANALYTICS_SHARED_SECRET');
  var ss = SpreadsheetApp.openById(sheetId);
  ensureSheet(ss, 'VISITORS', VISITORS_HEADERS);
  ensureSheet(ss, 'SESSIONS', SESSIONS_HEADERS);
  ensureSheet(ss, 'EVENTS', EVENTS_HEADERS);
  ensureDashboardSheet(ss);
  Logger.log('SUCCESS: VISITORS, SESSIONS, EVENTS, DASHBOARD ready in ' + ss.getName());
}

function sanitizeText(val, maxLen) {
  if (typeof val !== 'string') return '';
  return val.replace(/[<>"'&`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function num(val) {
  var n = Number(val);
  return isFinite(n) && n >= 0 ? n : 0;
}

function ensureSheet(ss, name, headers) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    var headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange.setBackground('#0b132b');
    headerRange.setFontColor('#f8fafc');
    headerRange.setFontWeight('bold');
    sheet.setFrozenRows(1);
    if (!sheet.getFilter()) {
      headerRange.createFilter();
    }
    for (var c = 1; c <= headers.length; c++) {
      sheet.setColumnWidth(c, 165);
    }
  }
  return sheet;
}

function ensureDashboardSheet(ss) {
  var dash = ss.getSheetByName('DASHBOARD');
  if (dash) return dash;

  dash = ss.insertSheet('DASHBOARD');
  dash.getRange('A1:D1').merge();
  dash.getRange('A1').setValue('ÉCLARIVE VERSION 1.0 — LIVE ANALYTICS DASHBOARD');
  dash.getRange('A1').setBackground('#070b18').setFontColor('#22d3ee').setFontWeight('bold').setFontSize(14);
  dash.getRange('A2:D2').merge();
  dash.getRange('A2').setValue('SOOBAN TALHA TECHNOLOGIES • OPTED-IN ANONYMOUS TELEMETRY');
  dash.getRange('A2').setBackground('#0e172e').setFontColor('#e8d5b7').setFontSize(10);

  var kpis = [
    ['KPI Metric', 'Value', 'Notes'],
    ['Total Opted-In Unique Visitors', '=MAX(0, COUNTA(VISITORS!A2:A))', 'Unique pseudonymous browser installations'],
    ['Returning Visitors (2+ Sessions)', '=COUNTIF(VISITORS!E2:E, ">=2")', 'Visitors with multiple recorded sessions'],
    ['Total Sessions', '=MAX(0, COUNTA(SESSIONS!A2:A))', 'Recorded browser & driving sessions'],
    ['Total Active Driving Hours', '=ROUND(SUM(SESSIONS!G2:G)/3600, 2)', 'Excludes hidden tabs and paused states'],
    ['Total Website Active Hours', '=ROUND(SUM(SESSIONS!F2:F)/3600, 2)', 'Active foreground browsing time'],
    ['Average Driving Session (Minutes)', '=IF(COUNTA(SESSIONS!A2:A)=0, 0, ROUND(AVERAGE(SESSIONS!G2:G)/60, 2))', 'Mean active gameplay duration per session'],
    ['Total Driving Distance (KM)', '=ROUND(SUM(SESSIONS!H2:H), 2)', 'Cumulative opted-in distance driven'],
    ['Total Completed Missions', '=COUNTIF(EVENTS!E2:E, "mission_completed")', 'Missions completed across sessions']
  ];

  dash.getRange(4, 1, kpis.length, 3).setValues(kpis);
  dash.getRange('A4:C4').setBackground('#132042').setFontColor('#f8fafc').setFontWeight('bold');

  // Popular Vehicles & Environments summary formulas
  dash.getRange('A15:B15').setValues([['Popular Vehicles (Sessions)', 'Count']]);
  dash.getRange('A15:B15').setBackground('#132042').setFontColor('#22d3ee').setFontWeight('bold');
  dash.getRange('A16').setFormula('=IFERROR(QUERY(SESSIONS!K2:K, "select K, count(K) where K is not null group by K order by count(K) desc label count(K) \'\'", 0), "No data yet")');

  dash.getRange('D15:E15').setValues([['Popular Environments / Regions', 'Count']]);
  dash.getRange('D15:E15').setBackground('#132042').setFontColor('#22d3ee').setFontWeight('bold');
  dash.getRange('D16').setFormula('=IFERROR(QUERY(SESSIONS!L2:L, "select L, count(L) where L is not null group by L order by count(L) desc label count(L) \'\'", 0), "No data yet")');

  dash.getRange('G15:H15').setValues([['Popular Driving Modes', 'Count']]);
  dash.getRange('G15:H15').setBackground('#132042').setFontColor('#e8d5b7').setFontWeight('bold');
  dash.getRange('G16').setFormula('=IFERROR(QUERY(SESSIONS!J2:J, "select J, count(J) where J is not null group by J order by count(J) desc label count(J) \'\'", 0), "No data yet")');

  dash.setFrozenRows(4);
  dash.setColumnWidth(1, 270);
  dash.setColumnWidth(2, 140);
  dash.setColumnWidth(3, 300);
  dash.setColumnWidth(4, 240);
  dash.setColumnWidth(5, 110);
  dash.setColumnWidth(7, 220);
  dash.setColumnWidth(8, 110);

  return dash;
}

function findRowByColumnValue(sheet, colIndex, targetVal) {
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return -1;
  var vals = sheet.getRange(2, colIndex, lastRow - 1, 1).getValues();
  for (var i = 0; i < vals.length; i++) {
    if (String(vals[i][0]) === targetVal) {
      return i + 2;
    }
  }
  return -1;
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
  } catch (err) {
    return jsonResponse({ ok: false, error: 'Busy' });
  }

  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse({ ok: false, error: 'Empty body' });
    }

    var body = JSON.parse(e.postData.contents);
    var props = PropertiesService.getScriptProperties();
    var expectedSecret = props.getProperty('ANALYTICS_SHARED_SECRET');
    var spreadsheetId = props.getProperty('SPREADSHEET_ID');

    if (!expectedSecret || !spreadsheetId) {
      return jsonResponse({ ok: false, error: 'Server properties not configured' });
    }

    if (!body || body.secret !== expectedSecret) {
      return jsonResponse({ ok: false, error: 'Unauthorized' });
    }

    var op = sanitizeText(body.operation, 32);
    var visitorId = sanitizeText(body.visitor_id, 48);
    if (!op || !visitorId) {
      return jsonResponse({ ok: false, error: 'Missing required identifiers' });
    }

    var ss = SpreadsheetApp.openById(spreadsheetId);
    var visitorsSheet = ensureSheet(ss, 'VISITORS', VISITORS_HEADERS);
    var sessionsSheet = ensureSheet(ss, 'SESSIONS', SESSIONS_HEADERS);
    var eventsSheet = ensureSheet(ss, 'EVENTS', EVENTS_HEADERS);
    ensureDashboardSheet(ss);

    var nowUtc = sanitizeText(body.timestamp_utc, 40) || new Date().toISOString();
    var displayName = sanitizeText(body.display_name, 24) || 'Driver';
    var mode = sanitizeText(body.game_mode, 32);
    var vehicle = sanitizeText(body.vehicle, 32);
    var favVehicle = sanitizeText(body.favourite_vehicle, 32) || vehicle;
    var carsVsMoto = sanitizeText(body.cars_vs_motorcycles, 48);
    var levelsCompleted = num(body.levels_completed);
    var lastPlayedUtc = sanitizeText(body.last_played_utc, 40) || nowUtc;
    var env = sanitizeText(body.environment, 40);
    var lastActivity = sanitizeText(body.last_activity, 48);
    var consentVersion = sanitizeText(body.consent_version, 16) || '1.0';

    if (op === 'delete_visitor') {
      deleteRowsMatching(eventsSheet, 2, visitorId);
      deleteRowsMatching(sessionsSheet, 2, visitorId);
      deleteRowsMatching(visitorsSheet, 1, visitorId);
      return jsonResponse({ ok: true, deleted: true });
    }

    if (op === 'visitor_upsert') {
      var vRow = findRowByColumnValue(visitorsSheet, 1, visitorId);
      if (vRow === -1) {
        visitorsSheet.appendRow([
          visitorId,
          displayName,
          nowUtc,
          nowUtc,
          1,
          num(body.active_game_seconds),
          num(body.active_site_seconds),
          num(body.distance_km),
          num(body.score),
          mode,
          vehicle,
          env,
          lastActivity || 'consent_granted',
          consentVersion,
          favVehicle,
          carsVsMoto,
          levelsCompleted,
          lastPlayedUtc
        ]);
      } else {
        visitorsSheet.getRange(vRow, 2).setValue(displayName);
        visitorsSheet.getRange(vRow, 4).setValue(nowUtc);
        if (mode) visitorsSheet.getRange(vRow, 10).setValue(mode);
        if (vehicle) visitorsSheet.getRange(vRow, 11).setValue(vehicle);
        if (env) visitorsSheet.getRange(vRow, 12).setValue(env);
        if (lastActivity) visitorsSheet.getRange(vRow, 13).setValue(lastActivity);
        visitorsSheet.getRange(vRow, 14).setValue(consentVersion);
        if (favVehicle) visitorsSheet.getRange(vRow, 15).setValue(favVehicle);
        if (carsVsMoto) visitorsSheet.getRange(vRow, 16).setValue(carsVsMoto);
        if (levelsCompleted > 0) visitorsSheet.getRange(vRow, 17).setValue(levelsCompleted);
        visitorsSheet.getRange(vRow, 18).setValue(lastPlayedUtc);
      }
      return jsonResponse({ ok: true });
    }

    if (op === 'session_start' || op === 'session_update' || op === 'session_end') {
      var sessionId = sanitizeText(body.session_id, 48);
      if (!sessionId) return jsonResponse({ ok: false, error: 'Missing session_id' });

      var sRow = findRowByColumnValue(sessionsSheet, 1, sessionId);
      var isNewSession = sRow === -1;
      var activeSite = num(body.active_site_seconds);
      var activeGame = num(body.active_game_seconds);
      var distKm = num(body.distance_km);
      var score = num(body.score);
      var prevGame = 0;
      var prevSite = 0;
      var prevDist = 0;
      var prevScore = 0;

      if (isNewSession) {
        sessionsSheet.appendRow([
          sessionId,
          visitorId,
          displayName,
          sanitizeText(body.session_started_utc, 40) || nowUtc,
          op === 'session_end' ? (sanitizeText(body.session_ended_utc, 40) || nowUtc) : '',
          activeSite,
          activeGame,
          distKm,
          score,
          mode,
          vehicle,
          env,
          num(body.missions_completed),
          num(body.achievements_earned),
          sanitizeText(body.session_status, 20) || (op === 'session_end' ? 'ended' : 'active')
        ]);
      } else {
        prevSite = num(sessionsSheet.getRange(sRow, 6).getValue());
        prevGame = num(sessionsSheet.getRange(sRow, 7).getValue());
        prevDist = num(sessionsSheet.getRange(sRow, 8).getValue());
        prevScore = num(sessionsSheet.getRange(sRow, 9).getValue());

        sessionsSheet.getRange(sRow, 3).setValue(displayName);
        if (op === 'session_end') {
          sessionsSheet.getRange(sRow, 5).setValue(sanitizeText(body.session_ended_utc, 40) || nowUtc);
        }
        sessionsSheet.getRange(sRow, 6).setValue(Math.max(prevSite, activeSite));
        sessionsSheet.getRange(sRow, 7).setValue(Math.max(prevGame, activeGame));
        sessionsSheet.getRange(sRow, 8).setValue(Math.max(prevDist, distKm));
        sessionsSheet.getRange(sRow, 9).setValue(Math.max(prevScore, score));
        if (mode) sessionsSheet.getRange(sRow, 10).setValue(mode);
        if (vehicle) sessionsSheet.getRange(sRow, 11).setValue(vehicle);
        if (env) sessionsSheet.getRange(sRow, 12).setValue(env);
        sessionsSheet.getRange(sRow, 13).setValue(num(body.missions_completed));
        sessionsSheet.getRange(sRow, 14).setValue(num(body.achievements_earned));
        sessionsSheet.getRange(sRow, 15).setValue(
          sanitizeText(body.session_status, 20) || (op === 'session_end' ? 'ended' : 'active')
        );
      }

      // Sync visitor summary row deltas accurately
      var vRowS = findRowByColumnValue(visitorsSheet, 1, visitorId);
      var deltaGame = Math.max(0, activeGame - prevGame);
      var deltaSite = Math.max(0, activeSite - prevSite);
      var deltaDist = Math.max(0, distKm - prevDist);
      var deltaScore = Math.max(0, score - prevScore);

      if (vRowS === -1) {
        visitorsSheet.appendRow([
          visitorId,
          displayName,
          nowUtc,
          nowUtc,
          1,
          activeGame,
          activeSite,
          distKm,
          score,
          mode,
          vehicle,
          env,
          lastActivity || op,
          consentVersion,
          favVehicle,
          carsVsMoto,
          levelsCompleted,
          lastPlayedUtc
        ]);
      } else {
        visitorsSheet.getRange(vRowS, 2).setValue(displayName);
        visitorsSheet.getRange(vRowS, 4).setValue(nowUtc);
        if (isNewSession) {
          var prevSessions = num(visitorsSheet.getRange(vRowS, 5).getValue());
          visitorsSheet.getRange(vRowS, 5).setValue(prevSessions + 1);
        }
        visitorsSheet.getRange(vRowS, 6).setValue(num(visitorsSheet.getRange(vRowS, 6).getValue()) + deltaGame);
        visitorsSheet.getRange(vRowS, 7).setValue(num(visitorsSheet.getRange(vRowS, 7).getValue()) + deltaSite);
        visitorsSheet.getRange(vRowS, 8).setValue(num(visitorsSheet.getRange(vRowS, 8).getValue()) + deltaDist);
        visitorsSheet.getRange(vRowS, 9).setValue(num(visitorsSheet.getRange(vRowS, 9).getValue()) + deltaScore);
        if (mode) visitorsSheet.getRange(vRowS, 10).setValue(mode);
        if (vehicle) visitorsSheet.getRange(vRowS, 11).setValue(vehicle);
        if (env) visitorsSheet.getRange(vRowS, 12).setValue(env);
        if (lastActivity) visitorsSheet.getRange(vRowS, 13).setValue(lastActivity);
        if (favVehicle) visitorsSheet.getRange(vRowS, 15).setValue(favVehicle);
        if (carsVsMoto) visitorsSheet.getRange(vRowS, 16).setValue(carsVsMoto);
        if (levelsCompleted > 0) visitorsSheet.getRange(vRowS, 17).setValue(levelsCompleted);
        visitorsSheet.getRange(vRowS, 18).setValue(lastPlayedUtc);
      }

      return jsonResponse({ ok: true });
    }

    if (op === 'event_batch') {
      var events = body.events;
      if (!events || !events.length) {
        return jsonResponse({ ok: false, error: 'Empty events' });
      }

      // Build existing event_id set (check recent 500 rows for fast idempotency)
      var existingIds = {};
      var evLast = eventsSheet.getLastRow();
      if (evLast >= 2) {
        var startRow = Math.max(2, evLast - 499);
        var idVals = eventsSheet.getRange(startRow, 1, evLast - startRow + 1, 1).getValues();
        for (var i = 0; i < idVals.length; i++) {
          existingIds[String(idVals[i][0])] = true;
        }
      }

      var rowsToAdd = [];
      for (var j = 0; j < events.length; j++) {
        var ev = events[j];
        var evId = sanitizeText(ev.event_id, 48);
        var evName = sanitizeText(ev.event_name, 48);
        if (!evId || !ALLOWED_EVENTS[evName] || existingIds[evId]) continue;
        existingIds[evId] = true;
        rowsToAdd.push([
          evId,
          visitorId,
          sanitizeText(ev.session_id, 48),
          sanitizeText(ev.event_timestamp_utc, 40) || nowUtc,
          evName,
          sanitizeText(ev.game_mode, 32),
          sanitizeText(ev.vehicle, 32),
          sanitizeText(ev.environment, 40),
          num(ev.distance_km),
          num(ev.active_seconds),
          sanitizeText(ev.event_metadata, 240)
        ]);
      }

      if (rowsToAdd.length > 0) {
        eventsSheet.getRange(eventsSheet.getLastRow() + 1, 1, rowsToAdd.length, EVENTS_HEADERS.length).setValues(rowsToAdd);
      }

      return jsonResponse({ ok: true, inserted: rowsToAdd.length });
    }

    return jsonResponse({ ok: false, error: 'Unsupported operation' });
  } catch (err) {
    return jsonResponse({ ok: false, error: 'Internal processing error' });
  } finally {
    lock.releaseLock();
  }
}

function deleteRowsMatching(sheet, colIndex, matchVal) {
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return;
  var vals = sheet.getRange(2, colIndex, lastRow - 1, 1).getValues();
  for (var r = vals.length - 1; r >= 0; r--) {
    if (String(vals[r][0]) === matchVal) {
      sheet.deleteRow(r + 2);
    }
  }
}
