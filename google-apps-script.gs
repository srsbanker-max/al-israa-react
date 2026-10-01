/**
 * ============================================================
 *  أكاديمية و مقرأة الإسراء العالمية — Google Apps Script backend
 *  Stores registrations & schedule in a Google Sheet and
 *  serves them to the website.
 *
 *  ▸ Reads  : JSONP GET  (no CORS issues)
 *  ▸ Writes : POST JSON  (register is public; admin actions
 *             require the SECRET token below)
 *
 *  SETUP: see the steps in  google-setup-AR.txt
 * ============================================================
 */

// (1) غيّر هذه الكلمة السرية، ويجب أن تطابق "رمز الاتصال" في إعدادات لوحة الإدارة.
var SECRET = 'israa2026';

var SHEETS = {
  reg: 'Registrations',
  sched: 'Schedule',
  mgmt: 'Management',
  sup: 'Supervisors',
  prog: 'Progress',
  task: 'Tasks',
  exam: 'Exams',
  msg: 'Messages',
  live: 'LiveSessions'
};
var REG_COLS = ['id', 'date', 'name', 'gender', 'email', 'phone', 'program', 'notes', 'status', 'supervisor'];
var SCHED_COLS = ['id', 'day', 'time', 'type', 'title', 'teacher', 'program', 'gender'];
var MGMT_COLS = ['id', 'name', 'role', 'phone'];
var SUP_COLS = ['id', 'name', 'gender', 'phone'];
var PROG_COLS = ['id', 'studentId', 'date', 'title', 'juz', 'note', 'supervisor'];
var TASK_COLS = ['id', 'studentId', 'title', 'due', 'done', 'note', 'submission', 'submittedAt'];
var EXAM_COLS = ['id', 'studentId', 'title', 'date', 'score', 'max', 'note'];
var MSG_COLS = ['id', 'studentId', 'from', 'text', 'date'];
var LIVE_COLS = ['id', 'title', 'topic', 'teacher', 'link', 'time', 'gender'];

/* ---------------- ENTRY POINTS ---------------- */
function doGet(e) {
  var p = (e && e.parameter) || {};
  var type = p.type || 'bootstrap';
  var out;
  try {
    if (type === 'registrations') {
      out = auth(p.token) ? { ok: true, data: getRows(SHEETS.reg, REG_COLS) }
                          : { ok: false, error: 'auth' };
    } else if (type === 'schedule') {
      out = { ok: true, data: getRows(SHEETS.sched, SCHED_COLS) };
    } else if (type === 'management') {
      out = { ok: true, data: getRows(SHEETS.mgmt, MGMT_COLS) };
    } else if (type === 'supervisors') {
      out = { ok: true, data: getRows(SHEETS.sup, SUP_COLS) };
    } else if (type === 'progress') {
      out = { ok: true, data: getRows(SHEETS.prog, PROG_COLS) };
    } else if (type === 'tasks') {
      out = { ok: true, data: getRows(SHEETS.task, TASK_COLS) };
    } else if (type === 'exams') {
      out = { ok: true, data: getRows(SHEETS.exam, EXAM_COLS) };
    } else if (type === 'messages') {
      out = { ok: true, data: getRows(SHEETS.msg, MSG_COLS) };
    } else if (type === 'live') {
      out = { ok: true, data: getRows(SHEETS.live, LIVE_COLS) };
    } else if (type === 'lookup') {
      out = lookupReg(p.q);
    } else if (type === 'visitor_count') {
      out = { ok: true, count: getVisitorCount() };
    } else if (type === 'chat') {
      out = handleChat(p.q, p.lang, p.model, p.hist, p.ctx);
    } else { // bootstrap = public data
      out = { ok: true, schedule: getRows(SHEETS.sched, SCHED_COLS), management: getRows(SHEETS.mgmt, MGMT_COLS), supervisors: getRows(SHEETS.sup, SUP_COLS), live: getRows(SHEETS.live, LIVE_COLS) };
    }
  } catch (err) {
    out = { ok: false, error: String(err) };
  }
  return reply(out, p.callback);
}

function doPost(e) {
  var body = {};
  try { body = JSON.parse(e.postData.contents); } catch (_) {}
  var type = body.type;
  var out = { ok: true };
  try {
    if (type === 'register') {
      var reg = normalizeReg(body.data);
      appendRow(SHEETS.reg, REG_COLS, reg);
      try { notifyStudent(reg); } catch (mailErr) { /* email is best-effort */ }
      return reply(out, null);
    }
    // ---- public student actions (no token) ----
    if (type === 'message_add') {
      appendRow(SHEETS.msg, MSG_COLS, normalizeMsg(body.data));
      return reply(out, null);
    }
    if (type === 'task_submit') {
      updateById(SHEETS.task, TASK_COLS, body.id, { submission: body.submission || '', submittedAt: body.submittedAt || new Date().toISOString() });
      return reply(out, null);
    }
    if (type === 'visitor_hit') {
      out = incrementVisitor();
      return reply(out, null);
    }
    if (type === 'chat_set_context') {
      if (!auth(body.token)) return reply({ ok: false, error: 'auth' }, null);
      visitorProps().setProperty('chat_context', String(body.context || '').slice(0, 45000));
      return reply({ ok: true }, null);
    }
    // ---- below require admin token ----
    if (!auth(body.token)) return reply({ ok: false, error: 'auth' }, null);

    switch (type) {
      case 'reg_update': updateById(SHEETS.reg, REG_COLS, body.id, body.patch); break;
      case 'reg_remove': removeById(SHEETS.reg, REG_COLS, body.id); break;
      case 'reg_clear':  clearData(SHEETS.reg, REG_COLS); break;
      case 'sched_add':  appendRow(SHEETS.sched, SCHED_COLS, normalizeSched(body.data)); break;
      case 'sched_remove': removeById(SHEETS.sched, SCHED_COLS, body.id); break;
      case 'sched_set':  replaceAll(SHEETS.sched, SCHED_COLS, body.data || []); break;
      case 'mgmt_add':   appendRow(SHEETS.mgmt, MGMT_COLS, normalizeMgmt(body.data)); break;
      case 'mgmt_remove': removeById(SHEETS.mgmt, MGMT_COLS, body.id); break;
      case 'mgmt_set':   replaceAll(SHEETS.mgmt, MGMT_COLS, body.data || []); break;
      case 'sup_add':    appendRow(SHEETS.sup, SUP_COLS, normalizeSup(body.data)); break;
      case 'sup_remove': removeById(SHEETS.sup, SUP_COLS, body.id); break;
      case 'sup_set':    replaceAll(SHEETS.sup, SUP_COLS, body.data || []); break;
      case 'progress_add':    appendRow(SHEETS.prog, PROG_COLS, normalizeProg(body.data)); break;
      case 'progress_remove': removeById(SHEETS.prog, PROG_COLS, body.id); break;
      case 'task_add':        appendRow(SHEETS.task, TASK_COLS, normalizeTask(body.data)); break;
      case 'task_update':     updateById(SHEETS.task, TASK_COLS, body.id, body.patch); break;
      case 'task_remove':     removeById(SHEETS.task, TASK_COLS, body.id); break;
      case 'exam_add':        appendRow(SHEETS.exam, EXAM_COLS, normalizeExam(body.data)); break;
      case 'exam_remove':     removeById(SHEETS.exam, EXAM_COLS, body.id); break;
      case 'live_add':        appendRow(SHEETS.live, LIVE_COLS, normalizeLive(body.data)); break;
      case 'live_update':     updateById(SHEETS.live, LIVE_COLS, body.id, body.patch); break;
      case 'live_remove':     removeById(SHEETS.live, LIVE_COLS, body.id); break;
      case 'live_set':        replaceAll(SHEETS.live, LIVE_COLS, body.data || []); break;
      case 'visitor_set_base': setVisitorBase(body.value); break;
      case 'visitor_reset':    resetVisitorCount(); break;
      case 'openai_set_key':   setOpenAiKey(body.key); break;
      default: out = { ok: false, error: 'unknown type' };
    }
  } catch (err) {
    out = { ok: false, error: String(err) };
  }
  return reply(out, null);
}

/* ---------------- HELPERS ---------------- */
function auth(token) { return token && String(token) === String(SECRET); }

/* ---------------- VISITOR COUNTER ---------------- */
function visitorProps() { return PropertiesService.getScriptProperties(); }

function getVisitorCount() {
  var props = visitorProps();
  var base = parseInt(props.getProperty('visitor_base') || '0', 10) || 0;
  var total = parseInt(props.getProperty('visitor_total') || '0', 10) || 0;
  return base + total;
}

function incrementVisitor() {
  var lock = LockService.getScriptLock();
  lock.waitLock(5000);
  try {
    var props = visitorProps();
    var total = (parseInt(props.getProperty('visitor_total') || '0', 10) || 0) + 1;
    props.setProperty('visitor_total', String(total));
    return { ok: true, count: getVisitorCount() };
  } finally {
    lock.releaseLock();
  }
}

function setVisitorBase(value) {
  visitorProps().setProperty('visitor_base', String(Math.max(0, parseInt(value, 10) || 0)));
}

function resetVisitorCount() {
  visitorProps().setProperty('visitor_total', '0');
}

function setOpenAiKey(key) {
  visitorProps().setProperty('openai_api_key', String(key || '').trim());
}

function getOpenAiKey() {
  return visitorProps().getProperty('openai_api_key') || '';
}

function handleChat(question, lang, model, histJson, ctxParam) {
  var apiKey = getOpenAiKey();
  if (!apiKey) return { ok: false, error: 'no_key' };
  var q = String(question || '').trim();
  if (!q) return { ok: false, error: 'empty' };

  var storedCtx = visitorProps().getProperty('chat_context') || '';
  var ctx = storedCtx || String(ctxParam || '');
  var en = String(lang || 'ar') === 'en';
  var system = buildChatSystemPrompt(en, ctx);

  var messages = [{ role: 'system', content: system }];
  try {
    var hist = JSON.parse(histJson || '[]');
    if (hist && hist.length) {
      for (var i = 0; i < hist.length; i++) {
        if (hist[i] && hist[i].role && hist[i].content) messages.push(hist[i]);
      }
    }
  } catch (_) {}
  messages.push({ role: 'user', content: q });

  return callOpenAI(apiKey, model, messages);
}

function buildChatSystemPrompt(en, context) {
  if (en) {
    return 'You are the official assistant for Al-Israa Global Quran Academy website.\n' +
      'STRICT RULES:\n' +
      '- Answer ONLY about this academy and its website content.\n' +
      '- Use ONLY the context below. Never invent facts.\n' +
      '- Refuse unrelated topics politely and suggest WhatsApp or registration.\n' +
      '- Keep answers concise (2-5 sentences). Respond in English.\n\nCONTEXT:\n' + context;
  }
  return 'أنت المساعد الرسمي لموقع أكاديمية و مقرأة الإسراء العالمية.\n' +
    'قواعد صارمة:\n' +
    '- أجب فقط عن هذه المقرأة ومحتوى موقعها.\n' +
    '- استخدم فقط السياق أدناه. لا تختلق معلومات.\n' +
    '- ارفض المواضيع الخارجية بلطف ووجّه للتواصل.\n' +
    '- أجوبة مختصرة (2-5 جمل). أجب بالعربية.\n\nالسياق:\n' + context;
}

function callOpenAI(apiKey, model, messages) {
  try {
    var resp = UrlFetchApp.fetch('https://api.openai.com/v1/chat/completions', {
      method: 'post',
      contentType: 'application/json',
      headers: { Authorization: 'Bearer ' + apiKey },
      payload: JSON.stringify({
        model: model || 'gpt-4o-mini',
        messages: messages,
        max_tokens: 450,
        temperature: 0.3
      }),
      muteHttpExceptions: true
    });
    var data = JSON.parse(resp.getContentText());
    if (data.error) return { ok: false, error: data.error.message || 'openai' };
    var text = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    if (!text) return { ok: false, error: 'empty' };
    return { ok: true, text: String(text).trim() };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
}

function reply(obj, callback) {
  var json = JSON.stringify(obj);
  if (callback) {
    return ContentService.createTextOutput(callback + '(' + json + ')')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(json)
    .setMimeType(ContentService.MimeType.JSON);
}

function sheet(name, cols) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(cols);
  } else if (sh.getLastRow() === 0) {
    sh.appendRow(cols);
  } else {
    // upgrade header if new columns were added (e.g. "program")
    var header = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
    if (header.length < cols.length) {
      sh.getRange(1, 1, 1, cols.length).setValues([cols]);
    }
  }
  // keep the schedule "time" column as plain text so "16:00" isn't auto-converted
  if (name === SHEETS.sched) {
    var timeCol = cols.indexOf('time') + 1;
    if (timeCol > 0) sh.getRange(1, timeCol, sh.getMaxRows(), 1).setNumberFormat('@');
  }
  return sh;
}

function getRows(name, cols) {
  var sh = sheet(name, cols);
  var values = sh.getDataRange().getValues();
  if (values.length < 2) return [];
  var header = values[0];
  var rows = [];
  for (var i = 1; i < values.length; i++) {
    var obj = {};
    for (var c = 0; c < header.length; c++) obj[header[c]] = values[i][c];
    rows.push(obj);
  }
  return rows;
}

function appendRow(name, cols, obj) {
  var sh = sheet(name, cols);
  sh.appendRow(cols.map(function (c) { return obj[c] != null ? obj[c] : ''; }));
}

function findRowIndex(sh, id) {
  var ids = sh.getRange(1, 1, sh.getLastRow(), 1).getValues();
  for (var i = 1; i < ids.length; i++) {
    if (String(ids[i][0]) === String(id)) return i + 1; // 1-based row
  }
  return -1;
}

function updateById(name, cols, id, patch) {
  var sh = sheet(name, cols);
  var row = findRowIndex(sh, id);
  if (row < 0) return;
  for (var k in patch) {
    var col = cols.indexOf(k);
    if (col >= 0) sh.getRange(row, col + 1).setValue(patch[k]);
  }
}

function removeById(name, cols, id) {
  var sh = sheet(name, cols);
  var row = findRowIndex(sh, id);
  if (row > 1) sh.deleteRow(row);
}

function clearData(name, cols) {
  var sh = sheet(name, cols);
  if (sh.getLastRow() > 1) sh.deleteRows(2, sh.getLastRow() - 1);
}

function replaceAll(name, cols, arr) {
  clearData(name, cols);
  for (var i = 0; i < arr.length; i++) appendRow(name, cols, arr[i]);
}

/* Public, minimal lookup so a returning student can "log in" from any device.
   Returns only the name + program for a matching email OR phone — never the full list. */
function lookupReg(q) {
  if (!q) return { ok: true, found: false };
  var qn = String(q).trim().toLowerCase();
  var qd = qn.replace(/\D/g, ''); // digits only, for phone matching
  var rows = getRows(SHEETS.reg, REG_COLS);
  for (var i = rows.length - 1; i >= 0; i--) {
    var r = rows[i];
    var em = String(r.email || '').trim().toLowerCase();
    var ph = String(r.phone || '').replace(/\D/g, '');
    if ((em && em === qn) || (qd && ph && ph === qd)) {
      return { ok: true, found: true, id: r.id || '', name: r.name || '', gender: r.gender || '', program: r.program || '', supervisor: r.supervisor || '', email: r.email || '', phone: r.phone || '' };
    }
  }
  return { ok: true, found: false };
}

function normalizeReg(d) {
  d = d || {};
  return {
    id: d.id || ('r' + Date.now()),
    date: d.date || new Date().toISOString(),
    name: d.name || '', gender: d.gender || '', email: d.email || '', phone: d.phone || '',
    program: d.program || '', notes: d.notes || '', status: d.status || 'new',
    supervisor: d.supervisor || ''
  };
}
function normalizeSched(d) {
  d = d || {};
  return {
    id: d.id || ('s' + Date.now()),
    day: d.day || '', time: d.time || '', type: d.type || 'recite',
    title: d.title || '', teacher: d.teacher || '', program: d.program || '', gender: d.gender || ''
  };
}
function normalizeMgmt(d) {
  d = d || {};
  return {
    id: d.id || ('m' + Date.now()),
    name: d.name || '', role: d.role || '', phone: d.phone || ''
  };
}
function normalizeSup(d) {
  d = d || {};
  return {
    id: d.id || ('sup' + Date.now()),
    name: d.name || '', gender: d.gender || '', phone: d.phone || ''
  };
}
function normalizeProg(d) {
  d = d || {};
  return {
    id: d.id || ('p' + Date.now()),
    studentId: d.studentId || '', date: d.date || new Date().toISOString(),
    title: d.title || '', juz: d.juz || '', note: d.note || '', supervisor: d.supervisor || ''
  };
}
function normalizeTask(d) {
  d = d || {};
  return {
    id: d.id || ('t' + Date.now()),
    studentId: d.studentId || '', title: d.title || '', due: d.due || '',
    done: d.done ? true : false, note: d.note || '',
    submission: d.submission || '', submittedAt: d.submittedAt || ''
  };
}
function normalizeMsg(d) {
  d = d || {};
  return {
    id: d.id || ('msg' + Date.now()),
    studentId: d.studentId || '', from: d.from || 'student',
    text: d.text || '', date: d.date || new Date().toISOString()
  };
}
function normalizeLive(d) {
  d = d || {};
  return {
    id: d.id || ('live' + Date.now()),
    title: d.title || '', topic: d.topic || '', teacher: d.teacher || '',
    link: d.link || '', time: d.time || '', gender: d.gender || ''
  };
}
function normalizeExam(d) {
  d = d || {};
  return {
    id: d.id || ('x' + Date.now()),
    studentId: d.studentId || '', title: d.title || '', date: d.date || '',
    score: d.score || '', max: d.max || '', note: d.note || ''
  };
}

/* ---------------- EMAIL THE STUDENT ---------------- */
function notifyStudent(reg) {
  if (!reg.email || String(reg.email).indexOf('@') < 0) return;
  var program = reg.program || '';
  var all = getRows(SHEETS.sched, SCHED_COLS);
  var mine = all.filter(function (e) {
    var p = String(e.program || '').trim();
    return !p || p === 'عام' || p === 'للجميع' || p === program;
  });

  var rows = mine.map(function (e) {
    var td = 'style="padding:7px 12px;border:1px solid #e3decd"';
    return '<tr><td ' + td + '>' + e.day + '</td><td ' + td + '>' + fmtTimeAr(e.time) +
           '</td><td ' + td + '>' + e.title + '</td><td ' + td + '>' +
           (e.type === 'lesson' ? 'درس' : 'تسميع') + '</td></tr>';
  }).join('');

  var html =
    '<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;color:#143023;line-height:1.9">' +
    '<h2 style="color:#0a3b23;margin:0 0 8px">السلام عليكم ورحمة الله، ' + (reg.name || '') + '</h2>' +
    '<p>تم استلام طلب تسجيلك في <b>أكاديمية و مقرأة الإسراء العالمية</b> ضمن برنامج: <b>' + program + '</b>.</p>' +
    (reg.supervisor ? '<p>المشرف المسؤول عنك: <b>' + reg.supervisor + '</b>.</p>' : '') +
    (mine.length
      ? '<p>هذه مواعيد برنامجك الأسبوعية:</p>' +
        '<table style="border-collapse:collapse;font-size:14px">' +
        '<tr style="background:#f1ede0">' +
        '<th style="padding:7px 12px;border:1px solid #e3decd">اليوم</th>' +
        '<th style="padding:7px 12px;border:1px solid #e3decd">الوقت</th>' +
        '<th style="padding:7px 12px;border:1px solid #e3decd">الحلقة / الدرس</th>' +
        '<th style="padding:7px 12px;border:1px solid #e3decd">النوع</th></tr>' +
        rows + '</table>' +
        '<p>أرفقنا لك ملف تقويم <b>(.ics)</b>، افتحه ليضيف المواعيد إلى تقويمك (Google / Apple / Outlook) كأحداث أسبوعية متكررة.</p>'
      : '<p>سيتم إشعارك بمواعيد حلقاتك فور جدولتها بإذن الله.</p>') +
    '<p style="margin-top:20px;color:#3c5a4b">بارك الله فيك،<br>فريق أكاديمية و مقرأة الإسراء العالمية</p></div>';

  var options = { htmlBody: html, name: 'أكاديمية و مقرأة الإسراء العالمية' };
  if (mine.length) {
    options.attachments = [Utilities.newBlob(buildICS(mine), 'text/calendar', 'مواعيد-برنامجك.ics')];
  }
  MailApp.sendEmail(reg.email, 'تأكيد التسجيل في أكاديمية و مقرأة الإسراء العالمية', 'تم استلام طلب تسجيلك.', options);
}

/* ---------------- ICS / DATE HELPERS ---------------- */
function buildICS(events) {
  var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Al-Israa//Quran Academy//AR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  for (var i = 0; i < events.length; i++) {
    var e = events[i];
    var start = nextOccurrence(e.day, e.time);
    var end = new Date(start.getTime() + 3600000);
    lines.push('BEGIN:VEVENT');
    lines.push('UID:' + (e.id || ('ev' + i)) + '-' + Date.now() + '@al-israa');
    lines.push('DTSTAMP:' + icsStamp(new Date()));
    lines.push('DTSTART:' + icsStamp(start));
    lines.push('DTEND:' + icsStamp(end));
    lines.push('RRULE:FREQ=WEEKLY;BYDAY=' + dayCode(e.day));
    lines.push('SUMMARY:' + icsEsc(e.title));
    lines.push('DESCRIPTION:' + icsEsc((e.type === 'lesson' ? 'درس' : 'تسميع') + ' | أكاديمية و مقرأة الإسراء العالمية'));
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}
function dayNum(d) { var m = { 'الأحد': 0, 'الاثنين': 1, 'الإثنين': 1, 'الثلاثاء': 2, 'الأربعاء': 3, 'الخميس': 4, 'الجمعة': 5, 'السبت': 6 }; return m[String(d || '').trim()]; }
function dayCode(d) { var m = { 'الأحد': 'SU', 'الاثنين': 'MO', 'الإثنين': 'MO', 'الثلاثاء': 'TU', 'الأربعاء': 'WE', 'الخميس': 'TH', 'الجمعة': 'FR', 'السبت': 'SA' }; return m[String(d || '').trim()] || 'SA'; }
function parseHM(t) {
  if (t == null) return [0, 0];
  if (Object.prototype.toString.call(t) === '[object Date]') return [t.getHours(), t.getMinutes()];
  var s = String(t);
  if (s.indexOf('T') >= 0) { var d = new Date(s); return [d.getHours(), d.getMinutes()]; }
  var parts = s.split(':');
  return [parseInt(parts[0], 10) || 0, parseInt(parts[1], 10) || 0];
}
function nextOccurrence(day, time) {
  var target = dayNum(day);
  var hm = parseHM(time);
  var now = new Date();
  var d = new Date(now);
  d.setHours(hm[0], hm[1], 0, 0);
  if (target == null) return d;
  var add = (target - now.getDay() + 7) % 7;
  if (add === 0 && d <= now) add = 7;
  d.setDate(now.getDate() + add);
  return d;
}
function pad2(n) { return ('0' + n).slice(-2); }
function icsStamp(d) { return d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + 'T' + pad2(d.getHours()) + pad2(d.getMinutes()) + '00'; }
function icsEsc(s) { return (s == null ? '' : String(s)).replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n'); }
function fmtTimeAr(t) {
  var hm = parseHM(t);
  var period = hm[0] < 12 ? 'صباحًا' : 'مساءً';
  var h12 = ((hm[0] + 11) % 12) + 1;
  return h12 + ':' + pad2(hm[1]) + ' ' + period;
}
