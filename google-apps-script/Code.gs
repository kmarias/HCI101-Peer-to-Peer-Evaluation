/**
 * HCI101 Final Project – Peer Evaluation collector.
 * Paste this into Extensions → Apps Script of a new Google Sheet, then deploy it as a web app.
 * See README.md in this folder.
 */

// ---- change these two before deploying ----
const READ_KEY = 'CHANGE-ME';            // instructor password for the results page
const CODE_SECRET = 'CHANGE-ME-TOO';     // any long random text; student access codes are made from it

const ACCEPTING = true;                  // set to false to close the form
const REQUIRE_CODES = true;              // students must type their personal access code

// Teams in presentation order. Keep names identical to the scoring system (js/data.js).
const TEAMS = [
  { id: 'findback', project: 'FindBack', team: 'Parlixeonuis', members: ['Jesu Bezalleel Arielle S. Baluis', 'Cedji B. Teoxon', 'Prince Eco F. Barlisan', 'Alexis John C. Parba'] },
  { id: 'counterflow', project: 'CounterFlow', team: 'Atlas 4', members: ['Joenhyl A. Madanguit', 'Jeams Xander M. Rendon', 'Cedrick Eddie Paul Galapon', 'Francisco III G. Nuyad'] },
  { id: 'hulambai', project: 'HulamBai', team: 'WeByte', members: ['Jhulliene Mach D. Diwatin', 'Ashlee Venisse R. Fundal', 'Jerryme S. Tohoy'] },
  { id: 'sukattrack', project: 'SukatTrack', team: 'SpamEverything', members: ['John Ray P. Mamaradlo', 'Hiroji Adlaon', 'John Teddy Deloria', 'Denz Hamilton Tayone'] },
  { id: 'studyhub', project: 'StudyHub', team: 'MEAN GURLS', members: ['Lovely Shyne S. Gonzaga', 'Elaidiah F. Cempron', 'Aira M. Cabuñas', 'Ronalyn A. Castrence'] },
  { id: 'studynest', project: 'StudyNest', team: 'Team Number 3', members: ['Ivan Mar Deniega', 'Scott James Henry C. Jose', 'Justin Rey A. Santillan'] },
  { id: 'pawhaven', project: 'PawHaven', team: 'Team PawHaven', members: ['Jean Xandra M. Rendon', 'Marcherie Kate T. Tilaon', 'Reanie G. Lambino', 'Alexie Vel Paster'] }
];

const ITEMS = ['attendance', 'quality', 'deadlines', 'communication'];
const SUB_HEADERS = ['Received', 'Team ID', 'Project', 'Evaluator', 'Member rated', 'Attended and participated', 'Quality of work',
  'Met deadlines', 'Communication and cooperation', 'Average (4 items)', 'Share of work %', 'Comments (by evaluator)'];

/* ---------------- web app ---------------- */

function doGet(e) {
  const p = (e && e.parameter) || {};
  try {
    if (p.action === 'roster') {
      return out_({ ok: true, accepting: ACCEPTING, requireCodes: REQUIRE_CODES,
        teams: TEAMS.map(t => ({ id: t.id, project: t.project, team: t.team, members: t.members })) });
    }
    if (p.action === 'verify') {
      const t = team_(p.team);
      if (!t || t.members.indexOf(p.name) < 0) return out_({ ok: false, error: 'Name not found in that team.' });
      if (REQUIRE_CODES && norm_(p.code) !== codeFor_(t.id, p.name)) return out_({ ok: false, error: 'That access code is not correct. Check the slip from your instructor.' });
      const prev = previous_(t.id, p.name);
      return out_({ ok: true, accepting: ACCEPTING, submittedAt: prev ? prev.at : null });
    }
    if (p.action === 'results') {
      if (p.key !== READ_KEY) return out_({ ok: false, error: 'Wrong read key.' });
      return out_({ ok: true, teams: TEAMS, submissions: submissions_(), codes: REQUIRE_CODES ? allCodes_() : null, accepting: ACCEPTING });
    }
    return out_({ ok: false, error: 'Unknown request.' });
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.type !== 'submit') return out_({ ok: false, error: 'Unknown request.' });
    if (!ACCEPTING) return out_({ ok: false, error: 'The peer evaluation form is closed.' });

    const t = team_(d.team);
    if (!t || t.members.indexOf(d.evaluator) < 0) return out_({ ok: false, error: 'Name not found in that team.' });
    if (REQUIRE_CODES && norm_(d.code) !== codeFor_(t.id, d.evaluator)) return out_({ ok: false, error: 'That access code is not correct.' });

    const mates = t.members.filter(m => m !== d.evaluator);
    const ratings = d.ratings || [];
    if (ratings.length !== mates.length) return out_({ ok: false, error: 'Rate every teammate (and not yourself).' });
    let low = false;
    for (const r of ratings) {
      if (mates.indexOf(r.member) < 0) return out_({ ok: false, error: 'Unexpected name: ' + r.member });
      for (const k of ITEMS) {
        const v = Number(r[k]);
        if (!(v >= 1 && v <= 5 && Math.round(v) === v)) return out_({ ok: false, error: 'Every rating must be from 1 to 5.' });
        if (v <= 2) low = true;
      }
      if (r.share !== '' && r.share != null) {
        const s = Number(r.share);
        if (!(s >= 0 && s <= 100)) return out_({ ok: false, error: 'Share of work must be from 0 to 100.' });
      }
    }
    if (new Set(ratings.map(r => r.member)).size !== ratings.length) return out_({ ok: false, error: 'Each teammate can be rated only once.' });
    const comments = String(d.comments || '').trim().slice(0, 3000);
    if (low && comments.length < 10) return out_({ ok: false, error: 'Comments are required when you give a rating of 1 or 2.' });

    // One submission per student: a new one replaces the old one.
    const sh = sheet_('Submissions', SUB_HEADERS);
    deleteRows_(sh, t.id, d.evaluator);
    const now = new Date();
    const rows = ratings.map(r => {
      const vals = ITEMS.map(k => Number(r[k]));
      return [now, t.id, t.project, d.evaluator, r.member].concat(vals,
        [vals.reduce((a, b) => a + b, 0) / 4, r.share === '' || r.share == null ? '' : Number(r.share), comments]);
    });
    sh.getRange(sh.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
    writeSummary_();
    return out_({ ok: true, at: now.toISOString() });
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

/* ---------------- data ---------------- */

function submissions_() {
  const sh = sheet_('Submissions', SUB_HEADERS);
  const vals = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, SUB_HEADERS.length).getValues() : [];
  const by = {};
  vals.forEach(r => {
    const k = r[1] + '|' + r[3];
    if (!by[k]) by[k] = { team: r[1], evaluator: r[3], at: new Date(r[0]).toISOString(), comments: r[11], ratings: [] };
    by[k].ratings.push({ member: r[4], attendance: r[5], quality: r[6], deadlines: r[7], communication: r[8], share: r[10] });
  });
  return Object.keys(by).map(k => by[k]);
}

function previous_(teamId, name) {
  return submissions_().filter(s => s.team === teamId && s.evaluator === name)[0] || null;
}

function deleteRows_(sh, teamId, evaluator) {
  const n = sh.getLastRow();
  if (n < 2) return;
  const vals = sh.getRange(2, 1, n - 1, 4).getValues();
  for (let i = vals.length - 1; i >= 0; i--) {
    if (vals[i][1] === teamId && vals[i][3] === evaluator) sh.deleteRow(i + 2);
  }
}

/* A readable "Summary" tab: one row per student with the average teammates gave them. */
function writeSummary_() {
  const subs = submissions_();
  const rows = [];
  TEAMS.forEach(t => t.members.forEach(m => {
    const got = [];
    subs.filter(s => s.team === t.id && s.evaluator !== m).forEach(s => s.ratings.filter(r => r.member === m).forEach(r =>
      got.push((Number(r.attendance) + Number(r.quality) + Number(r.deadlines) + Number(r.communication)) / 4)));
    const avg = got.length ? got.reduce((a, b) => a + b, 0) / got.length : '';
    const r1 = avg === '' ? '' : Math.round(avg * 10) / 10;
    const pts = r1 === '' ? '' : r1 >= 4.5 ? 10 : r1 >= 3.5 ? 8 : r1 >= 2.5 ? 6 : 4;
    const submitted = subs.some(s => s.team === t.id && s.evaluator === m);
    rows.push([t.project, m, got.length + ' of ' + (t.members.length - 1), avg === '' ? '' : Math.round(avg * 100) / 100, pts, submitted ? 'yes' : 'no']);
  }));
  const sh = sheet_('Summary', []);
  sh.clear();
  const head = ['Project', 'Member', 'Rated by', 'Average (1–5)', 'Criterion 12 points (/10)', 'Submitted own form'];
  sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold');
  sh.getRange(2, 1, rows.length, head.length).setValues(rows);
  sh.setFrozenRows(1);
}

/* ---------------- access codes ---------------- */

function codeFor_(teamId, name) {
  const sig = Utilities.computeHmacSha256Signature(teamId + '|' + name, CODE_SECRET, Utilities.Charset.UTF_8);
  const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O, 1/I/L
  let s = '';
  for (let i = 0; i < 6; i++) s += ABC[(sig[i] + 256) % ABC.length];
  return s;
}
function allCodes_() {
  const out = {};
  TEAMS.forEach(t => t.members.forEach(m => { out[t.id + '|' + m] = codeFor_(t.id, m); }));
  return out;
}
const norm_ = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

/* ---------------- helpers ---------------- */

function team_(id) { return TEAMS.filter(t => t.id === id)[0] || null; }

function sheet_(name, headers) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    if (headers.length) { sh.appendRow(headers); sh.setFrozenRows(1); sh.getRange(1, 1, 1, headers.length).setFontWeight('bold'); }
  }
  return sh;
}

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

/* Run this once from the editor (select it, then ▶ Run) to see every student's access code in the log. */
function showCodes() {
  TEAMS.forEach(t => t.members.forEach(m => Logger.log(t.project + ' · ' + m + ' · ' + codeFor_(t.id, m))));
}
