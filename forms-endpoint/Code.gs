/**
 * eddychang.com — form endpoint (Google Apps Script web app).
 *
 * Receives the Contact and Home Evaluation forms from eddychang.com, appends each
 * submission to a tab in this spreadsheet and emails Eddy. No third-party service.
 *
 * Setup (once):
 *   1. Create a Google Sheet named "eddychang.com form submissions".
 *   2. Extensions -> Apps Script. Paste this file over Code.gs (sh paste.sh code). Save.
 *   3. Deploy -> New deployment -> type: Web app.
 *        Execute as: Me.   Who has access: Anyone.
 *      Copy the web-app URL (ends in /exec).
 *   4. Put that URL in site.config.json -> "forms_endpoint", rebuild, push.
 *   5. Send a real test from the site; check the sheet and your inbox.
 *
 * Every later code change: paste, then Deploy -> Manage deployments -> pencil -> New version.
 */

const NOTIFY_TO = 'echang@royallepage.ca';
const MAX_FIELD = 4000;

// Column order per form. Anything else submitted lands in "Other".
const COLUMNS = {
  'Contact': ['name', 'email', 'phone', 'topic', 'message'],
  'Home Evaluation': ['name', 'email', 'phone', 'address', 'city', 'postal_code',
                      'property_type', 'size', 'bedrooms', 'bathrooms', 'features', 'notes'],
};

function doGet() {
  return json_({ ok: true, service: 'eddychang.com forms' });
}

function doPost(e) {
  try {
    const data = parse_(e);
    if (data.website) return json_({ ok: true });            // honeypot filled: a bot, pretend success
    const form = COLUMNS[data.form] ? data.form : null;
    if (!form) return json_({ ok: false, error: 'Unknown form' });
    if (!data.name || !isEmail_(data.email)) {
      return json_({ ok: false, error: 'Name and a valid email are required' });
    }
    record_(form, data);
    notify_(form, data);
    return json_({ ok: true });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'Server error' });
  }
}

// The site posts JSON with a text/plain content type (no CORS preflight);
// a plain HTML form post lands in e.parameter instead. Accept both.
function parse_(e) {
  let raw = {};
  const body = e && e.postData && e.postData.contents;
  if (body) {
    try { raw = JSON.parse(body); } catch (_) { raw = (e && e.parameter) || {}; }
  } else {
    raw = (e && e.parameter) || {};
  }
  const clean = {};
  Object.keys(raw).forEach(k => {
    clean[k] = String(raw[k] == null ? '' : raw[k]).trim().slice(0, MAX_FIELD);
  });
  return clean;
}

function isEmail_(s) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s || '');
}

function record_(form, data) {
  const ss = SpreadsheetApp.getActive();
  const cols = COLUMNS[form];
  let sh = ss.getSheetByName(form);
  if (!sh) {
    sh = ss.insertSheet(form);
    sh.appendRow(['Received', ...cols.map(label_), 'Other', 'Page']);
    sh.setFrozenRows(1);
  }
  const known = new Set(['form', 'page', 'website', ...cols]);
  const other = Object.keys(data)
    .filter(k => !known.has(k) && data[k])
    .map(k => `${k}: ${data[k]}`)
    .join('\n');
  sh.appendRow([new Date(), ...cols.map(c => data[c] || ''), other, data.page || '']);
}

function notify_(form, data) {
  const lines = COLUMNS[form].filter(c => data[c]).map(c => `${label_(c)}: ${data[c]}`);
  if (data.page) lines.push(`Page: ${data.page}`);
  MailApp.sendEmail({
    to: NOTIFY_TO,
    replyTo: data.email,
    subject: `${form} — ${data.name} (eddychang.com)`,
    body: lines.join('\n') + '\n\nSaved to: ' + SpreadsheetApp.getActive().getUrl(),
  });
}

function label_(key) {
  return key.replace(/_/g, ' ').replace(/^\w/, c => c.toUpperCase());
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
