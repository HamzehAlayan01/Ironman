/**
 * The Google Apps Script that lives in Hamzeh's own Google account (script.google.com).
 * More → Calendar fills in the app URL + key and offers it as one copy-paste.
 * It reads busy times from his calendars, asks /api/calendar/plan where things go,
 * and rewrites the "Road to 42K" calendar. Runs every Saturday 6 AM and on "re-plan".
 *
 * ANY change to the script text: bump SCRIPT_VERSION and add an entry to AppScript.MD (repo root) —
 * he has to re-paste and redeploy it by hand. Planning rules belong in schedule.ts instead (no re-paste).
 */
export const SCRIPT_VERSION = 1;

export function gcalScript(appUrl: string, key: string): string {
  return `// Road to 42K — calendar planner
// 1) Save, choose "setup" in the toolbar, Run, allow access (it's your own script).
// 2) Deploy → New deployment → Web app → Execute as: Me · Who has access: Anyone → copy the /exec URL into the app.
// Updating later: paste over this file, Save, then Deploy → Manage deployments → ✏ → Version: New version → Deploy.
// Only start/end times of your events are sent to the app — never titles or details.

const VERSION = ${SCRIPT_VERSION}; // see AppScript.MD in the repo
const APP = ${JSON.stringify(appUrl)};
const KEY = ${JSON.stringify(key)};
const CAL_NAME = "Road to 42K";
const COLORS = {
  lift: CalendarApp.EventColor.MAUVE,
  run: CalendarApp.EventColor.PALE_BLUE,
  race: CalendarApp.EventColor.RED,
  meal_prep: CalendarApp.EventColor.PALE_GREEN,
};

/** Run once: creates the calendar, the Saturday 6 AM trigger, and plans this week. */
function setup() {
  calendar_();
  ScriptApp.getProjectTriggers()
    .filter(function (t) { return t.getHandlerFunction() === "plan"; })
    .forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger("plan").timeBased().onWeekDay(ScriptApp.WeekDay.SATURDAY).atHour(6).inTimezone("Asia/Amman").create();
  Logger.log(JSON.stringify(plan(), null, 2));
}

/** Reads your week, asks the app, rewrites the Road to 42K calendar from now on. */
function plan() {
  const cal = calendar_();
  const now = new Date();
  const ahead = new Date(now.getTime() + 15 * 86400000);
  const busy = [];
  CalendarApp.getAllCalendars().forEach(function (c) {
    const id = c.getId();
    if (id === cal.getId() || c.isHidden() || /#(holiday|contacts|weeknum)@/.test(id)) return;
    c.getEvents(now, ahead).forEach(function (e) {
      if (e.isAllDayEvent()) return;
      if (e.getMyStatus() === CalendarApp.GuestStatus.NO) return;
      busy.push({ start: e.getStartTime().toISOString(), end: e.getEndTime().toISOString() });
    });
  });

  const res = UrlFetchApp.fetch(APP + "/api/calendar/plan", {
    method: "post",
    contentType: "application/json",
    payload: JSON.stringify({ key: KEY, version: VERSION, now: now.toISOString(), busy: busy }),
    muteHttpExceptions: true,
  });
  const out = JSON.parse(res.getContentText() || "{}");
  if (res.getResponseCode() !== 200) throw new Error("The app said: " + (out.error || res.getResponseCode()));

  cal.getEvents(now, new Date(out.until)).forEach(function (e) {
    if (e.getStartTime() >= now) e.deleteEvent();
  });
  out.sessions.forEach(function (s) {
    const ev = cal.createEvent(s.title, new Date(s.start), new Date(s.end), { description: s.description });
    ev.removeAllReminders();
    ev.addPopupReminder(s.kind === "race" ? 90 : 30);
    if (COLORS[s.kind]) ev.setColor(COLORS[s.kind]);
  });
  return { placed: out.sessions.length, warnings: out.warnings, until: out.until };
}

/** The app's "re-plan" button calls this. */
function doPost(e) {
  var body = {};
  try { body = JSON.parse(e.postData.contents); } catch (err) {}
  if (body.key !== KEY) return json_({ error: "Wrong key" });
  try {
    return json_(plan());
  } catch (err) {
    return json_({ error: String((err && err.message) || err) });
  }
}

function calendar_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty("CAL");
  var cal = id ? CalendarApp.getCalendarById(id) : null;
  if (!cal) {
    cal = CalendarApp.getCalendarsByName(CAL_NAME)[0] ||
      CalendarApp.createCalendar(CAL_NAME, { color: CalendarApp.Color.TEAL, summary: "Runs, lifts and meal prep — placed by the Road to 42K app." });
    cal.setTimeZone("Asia/Amman");
    props.setProperty("CAL", cal.getId());
  }
  return cal;
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
`;
}
