/**
 * The Developer screen's dictionary: every way activity comes into or goes out
 * of Momentum, every scheduled job, and how to say each logged event in plain
 * words. Pure data and functions (no database, no React) so the page, the
 * feed API and the settings API all read the same list.
 */

export type Direction = "in" | "out";
export type Tone = "ok" | "fail" | "off" | "info";

export type Connection = {
  id: string;
  name: string;
  what: string;
  direction: Direction;
  /** Switch id this connection is controlled by. Absent = always on. */
  switchId?: string;
  /** Shown instead of a switch when there is none. */
  alwaysOnWhy?: string;
  /** What switching it off means, asked before turning it off. */
  offWarning?: string;
};

export const CONNECTIONS: Connection[] = [
  { id: "website_form", direction: "in", name: "Website quote form", what: "Someone asks for a quote on the website.",
    alwaysOnWhy: "Always on. Switching it off would lose customers." },
  { id: "facebook_leads", direction: "in", name: "Facebook & Instagram lead forms", what: "Facebook tells us the moment someone fills out an ad form.",
    alwaysOnWhy: "Always on. Switching it off would lose customers." },
  { id: "texts_in", direction: "in", name: "Texts coming in", what: "Customer replies, plus delivery receipts for texts we sent.",
    alwaysOnWhy: "Always on. Every reply is saved, even when Norma is off." },
  { id: "crew_gps", direction: "in", name: "Crew phone locations", what: "Crew phones report where they are, so visits log themselves.",
    switchId: "crew_gps", offWarning: "Crew phones will stop recording where they are, and visits won't log themselves until you switch this back on." },
  { id: "customer_app", direction: "in", name: "Customer app", what: "Customers checking their schedule, weather, messages and account.",
    alwaysOnWhy: "Always on." },
  { id: "payments", direction: "in", name: "Payments (Stripe)", what: "Card payments and payment updates from Stripe.",
    alwaysOnWhy: "Always on. Money is never switched off from here." },
  { id: "crm_use", direction: "in", name: "Team using the CRM", what: "You and the crew opening pages and doing things in this app.",
    alwaysOnWhy: "Always on." },
  { id: "website_visits", direction: "in", name: "Website visitors", what: "People opening the public website.",
    alwaysOnWhy: "Always on." },
  { id: "bots", direction: "in", name: "Bots & unknown requests", what: "Automated scanners poking at addresses that don't exist. Nothing is there for them.",
    alwaysOnWhy: "Nothing to switch. They get turned away." },

  { id: "texts_out", direction: "out", name: "Texts going out", what: "Every text to customers and the team, sent through Pingram.",
    switchId: "texts_out", offWarning: "No texts will go out at all: customer reminders, Norma's replies, new-lead alerts to the team and the nightly report. Nothing is queued to send later." },
  { id: "norma_auto", direction: "out", name: "Norma's automatic replies", what: "Norma (the AI) answers customer texts on her own.",
    switchId: "norma_auto", offWarning: "Customer texts will still be saved, but Norma won't answer them. A person will have to reply." },
  { id: "phone_alerts", direction: "out", name: "Phone notifications", what: "Alerts to the crew and customer iPhone apps.",
    switchId: "job:push-send", offWarning: "Phone notifications will wait in line and won't be sent until you switch this back on." },
  { id: "fb_reporting", direction: "out", name: "Results reported to Facebook", what: "Tells Facebook which ads turned into leads and sales, so it can find more people like them.",
    switchId: "fb_reporting", offWarning: "Facebook won't hear about new leads or sales, so the ads lose their best signal. Reports aren't saved for later." },
];

export type Job = {
  id: string;
  name: string;
  what?: string;
  /** pg_cron job name, when the database schedules it. */
  pg?: string;
  /** Route the job calls. Present = it is an app job gated by switch `job:<id>`. */
  path?: string;
  /** Schedule kept in vercel.json (UTC cron), for jobs Vercel fires. */
  vercel?: string;
  /** Runs so often that a normal run is hidden from the feed by default. */
  routine?: boolean;
  offWarning?: string;
};

export const JOBS: Job[] = [
  { id: "push-send", pg: "momentum-push-send", path: "/api/cron/push-send", routine: true, name: "Send waiting phone notifications" },
  { id: "meta-leads-poll", pg: "momentum-meta-leads-poll", path: "/api/cron/meta-leads-poll", routine: true, name: "Double-check Facebook for missed leads" },
  { id: "capi-drain", pg: "meta-capi-drain", path: "/api/cron/capi-drain", routine: true, name: "Send waiting reports to Facebook" },
  { id: "scheduled-sends", pg: "momentum-scheduled-sends", path: "/api/cron/scheduled-sends", routine: true, name: "Send texts held overnight (quiet hours)" },
  { id: "nudges", pg: "momentum-nudges-hourly", vercel: "0 15 * * *", path: "/api/cron/nudges", name: "Follow up with leads who stopped replying",
    offWarning: "Leads who go quiet won't get follow-up texts." },
  { id: "proof-sms", pg: "momentum-proof-sms-every15", path: "/api/cron/proof-sms", name: "Text customers proof their visit was done",
    offWarning: "Customers won't get proof-of-service texts." },
  { id: "materialize", pg: "momentum-materialize-0700utc", path: "/api/cron/materialize", name: "Put repeat visits on the schedule 2 weeks out",
    offWarning: "Recurring customers' visits will stop being added to the schedule." },
  { id: "parcel", pg: "momentum-parcel-daily", path: "/api/cron/parcel", name: "Find exact lot lines for new addresses" },
  { id: "dispatch", pg: "momentum-dispatch-1200utc", path: "/api/cron/dispatch", name: "Text each crew its stops for the day",
    offWarning: "Crews won't get their morning stop list by text." },
  { id: "weather", pg: "momentum-weather-1210utc", path: "/api/cron/weather", name: "Check today's jobs for rain" },
  { id: "readiness", pg: "momentum-readiness-1220utc", path: "/api/cron/readiness", name: "Morning-of texts to customers who need a heads-up",
    offWarning: "Customers flagged for a heads-up won't get the morning text." },
  { id: "stale", pg: "momentum-stale-1230utc", path: "/api/cron/stale", name: "Flag old quotes and unanswered texts" },
  { id: "housekeeping", pg: "momentum-housekeeping-1500utc", path: "/api/cron/housekeeping", name: "Overdue invoices and daily cleanup",
    offWarning: "Overdue invoices won't be marked or reminded." },
  { id: "reminders", pg: "momentum-reminders-0000utc", path: "/api/cron/reminders", name: "Day-before reminder texts to customers",
    offWarning: "Customers won't get their day-before reminder." },
  { id: "digest", pg: "momentum-digest-0200utc", path: "/api/cron/digest", name: "Nightly report text to the owner" },
  { id: "service-verification", vercel: "0 2 * * *", path: "/api/cron/service-verification", name: "End-of-day check that every visit got logged" },
  { id: "tracking-sweep", vercel: "0 4 * * *", path: "/api/cron/tracking-sweep", name: "Clear out old phone location points" },

  { id: "db:momentum-tracking-sweep", pg: "momentum-tracking-sweep", name: "Close visits automatically from phone locations" },
  { id: "db:momentum-service-monitor", pg: "momentum-service-monitor", name: "Watch visits while they happen" },
  { id: "db:meta-audience-maintenance", pg: "meta-audience-maintenance", name: "Refresh Facebook audience lists" },
  { id: "db:meta-queue-reaper", pg: "meta-queue-reaper", routine: true, name: "Stop retrying Facebook reports that keep failing" },
  { id: "db:meta-audience-sync", pg: "meta-audience-sync", name: "Send the customer list to Facebook weekly" },
  { id: "db:meta-tracking-watchdog", pg: "meta-tracking-watchdog", routine: true, name: "Check Facebook tracking is healthy" },
  { id: "db:momentum-behavior-grade-0300utc", pg: "momentum-behavior-grade-0300utc", name: "Score each customer's reliability" },
  { id: "db:momentum-labor-generate-0400utc", pg: "momentum-labor-generate-0400utc", name: "Turn yesterday's crew hours into labor costs" },
  { id: "db:ad-rules-evaluate", pg: "ad-rules-evaluate", name: "Check ad spending limits" },
  { id: "db:ad-economics-recalibrate", pg: "ad-economics-recalibrate", name: "Refresh ad cost math" },
  { id: "db:momentum-purge-portal-codes", pg: "momentum-purge-portal-codes", routine: true, name: "Clear expired customer sign-in codes" },
  { id: "db:momentum-purge-oauth", pg: "momentum-purge-oauth", routine: true, name: "Clear expired app sign-ins" },
];

export const SWITCH_IDS = new Set<string>([
  ...CONNECTIONS.map((c) => c.switchId).filter(Boolean) as string[],
  ...JOBS.filter((j) => j.path).map((j) => `job:${j.id}`),
]);

export function jobBySlug(slug: string): Job | undefined {
  return JOBS.find((j) => j.id === slug);
}

/* ---------------- schedule in plain words, Mountain time ---------------- */

const TZ = "America/Denver";
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function utcToLocal(h: number, m: number, dow?: number): { time: string; day?: string } {
  const now = new Date();
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), h, m));
  if (dow !== undefined) d.setUTCDate(d.getUTCDate() + ((dow - d.getUTCDay() + 7) % 7));
  const time = d.toLocaleTimeString("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit" });
  const day = dow !== undefined ? d.toLocaleDateString("en-US", { timeZone: TZ, weekday: "long" }) : undefined;
  return { time, day };
}

/** "*\/5 * * * *" → "Every 5 minutes"; "0 2 * * *" → "Daily at 7:00 PM". UTC in, Mountain out. */
export function scheduleText(expr: string | undefined | null): string {
  if (!expr) return "";
  const p = expr.trim().split(/\s+/);
  if (p.length !== 5) return expr;
  const [mi, ho, dom, mon, dow] = p;
  if (dom !== "*" || mon !== "*") return expr;
  if (mi === "*" && ho === "*" && dow === "*") return "Every minute";
  const every = /^\*\/(\d+)$/.exec(mi);
  if (every && ho === "*" && dow === "*") return `Every ${every[1]} minutes`;
  if (/^\d+$/.test(mi) && ho === "*" && dow === "*") return "Every hour";
  if (/^\d+$/.test(mi) && /^\d+$/.test(ho)) {
    if (dow === "*") return `Daily at ${utcToLocal(+ho, +mi).time}`;
    if (/^\d$/.test(dow)) { const t = utcToLocal(+ho, +mi, +dow); return `${t.day ?? DAYS[+dow]}s at ${t.time}`; }
  }
  return expr;
}

/* ---------------- events in plain words ---------------- */

export type LogRow = {
  id: number;
  ts: string;
  event_type: string;
  name: string;
  status: string | null;
  http_path: string | null;
  http_method: string | null;
  http_status: number | null;
  error_message: string | null;
  payload: Record<string, any> | null;
  request_id: string | null;
  actor_type: string | null;
};

export type FeedItem = {
  key: string;
  id: number;
  ts: string;
  channel: string;
  direction: Direction | "job" | "problem" | "inside";
  text: string;
  tone: Tone;
  routine: boolean;
  /** Higher = a more finished record of the same request; the client keeps the highest. */
  rank: number;
  /** Scheduled job this line is about, when it is one. */
  job?: string;
};

function mask(p: unknown): string {
  const d = String(p ?? "").replace(/\D/g, "");
  if (d.length < 10) return "a number";
  const n = d.slice(-10);
  return `(${n.slice(0, 3)}) ···-··${n.slice(8)}`;
}

const CRM_PAGES: Record<string, string> = {
  "": "the dashboard", today: "Today", schedule: "the schedule", calendar: "the calendar", tracker: "the crew tracker", leads: "leads",
  messages: "messages", customers: "customers", accounting: "accounting", money: "money", settings: "settings", more: "More",
  jobs: "jobs", expenses: "expenses", routes: "routes", account: "the account page", notifications: "notifications", login: "the sign-in page",
};

function crmPage(path: string): string {
  const seg = path.replace(/^\/crm\/?/, "").split("/");
  const first = seg[0] ?? "";
  if (first === "settings" && seg[1]) return `settings → ${seg[1].replace(/-/g, " ")}`;
  return CRM_PAGES[first] ?? first.replace(/-/g, " ");
}

const SKIP_KEYS = new Set(["ref_id", "date", "simulated", "enabled", "backup_snapshot", "msg", "query", "referer"]);
const human = (k: string) => k.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/_/g, " ").toLowerCase();

/** "{overdue: 0, reminded: 2, flagged: []}" → "0 overdue, 2 reminded, 0 flagged". */
function summarize(pl: Record<string, any>): string {
  const parts: string[] = [];
  for (const [k, v] of Object.entries(pl ?? {})) {
    if (SKIP_KEYS.has(k)) continue;
    if (typeof v === "number") parts.push(`${v} ${human(k)}`);
    else if (Array.isArray(v)) parts.push(`${v.length} ${human(k)}`);
    else if (v && typeof v === "object") parts.push(`${Object.keys(v).length} ${human(k)}`);
    if (parts.length >= 4) break;
  }
  return parts.join(", ");
}

const BOTISH = /(\.php|\.env|wp-|\/\.git|xmlrpc|\.asp|cgi-bin|phpmyadmin|\.json$|\.xml$|\.txt$|_error|\/rest\/v1)/i;

function result(tone: Tone, verbOk: string, verbFail: string, code?: number | null): { text: string; tone: Tone } {
  return tone === "fail" ? { text: `${verbFail}${code ? ` (error ${code})` : ""}`, tone } : { text: verbOk, tone };
}

/**
 * One log row → one plain sentence. Returns null for rows the feed doesn't
 * show (its own polling, browser-side duplicates of a server row).
 */
export function describe(r: LogRow): Omit<FeedItem, "key" | "id" | "ts" | "rank"> | null {
  const path = r.http_path ?? "";
  const failed = r.status === "fail" || r.status === "error" || r.event_type === "error" || (r.http_status ?? 0) >= 500;
  const tone: Tone = r.status === "skipped" ? "off" : failed ? "fail" : "ok";
  const pl = r.payload ?? {};

  if (path.startsWith("/api/crm/dev")) return null;
  if (r.event_type === "fetch") return null;

  // A page someone actually looked at (the browser reports it). The server's own
  // page requests include link prefetches nobody opened, so those are skipped below.
  if (r.name === "page.view") {
    if (path.startsWith("/crm")) return { channel: "crm_use", direction: "in", tone: "ok", routine: false, text: `Someone opened ${crmPage(path)} in the CRM` };
    if (path.startsWith("/app") || path.startsWith("/portal")) return { channel: "customer_app", direction: "in", tone: "ok", routine: false, text: "A customer opened the customer app" };
    return { channel: "website_visits", direction: "in", tone: "ok", routine: false, text: path === "/" ? "Someone opened the website" : `Someone opened the website's ${path.replace(/^\//, "")} page` };
  }
  if (r.event_type === "action") return null; // taps and clicks: the page view above says it

  // ---- app errors
  if (r.event_type === "error") {
    const msg = String(r.error_message ?? "unknown error");
    const react = /Minified React error #(\d+)/.exec(msg);
    const where = r.name === "window.error" ? (path.startsWith("/crm") ? `on ${crmPage(path)} in the CRM` : "on someone's screen") : path ? `at ${path}` : "";
    return { channel: "problems", direction: "problem", tone: "fail", routine: false,
      text: react ? `A screen ${where} loaded with a glitch and redrew itself (code ${react[1]})` : `Something broke ${where}: ${msg.slice(0, 120)}` };
  }

  // ---- automation steps (what the code actually did)
  if (r.event_type === "job_step" && r.name.startsWith("automation.")) {
    const t = r.name.slice("automation.".length);
    if (t === "sms.send") return { channel: "texts_out", direction: "out", tone, routine: false, text: `Text sent to ${mask(pl.to)}${pl.template ? ` (${String(pl.template).replace(/_/g, " ")})` : ""}` };
    if (t === "sms.send.switched_off") return { channel: "texts_out", direction: "out", tone: "off", routine: false, text: `Text to ${mask(pl.to)} not sent: texting is switched off` };
    if (t === "sms.send.queued_quiet_hours") return { channel: "texts_out", direction: "out", tone: "info", routine: false, text: `Text to ${mask(pl.to)} held until morning (quiet hours)` };
    if (t === "sms.send.blocked_opt_out") return { channel: "texts_out", direction: "out", tone: "info", routine: false, text: `Text to ${mask(pl.to)} not sent: they opted out` };
    if (t === "sms.send.no_phone") return { channel: "texts_out", direction: "out", tone: "info", routine: false, text: "Text skipped: no phone number on file" };
    if (t === "sms.send.budget_exhausted") return { channel: "texts_out", direction: "out", tone: "fail", routine: false, text: "Text not sent: test-mode send limit reached" };
    if (t.startsWith("sms.send")) return { channel: "texts_out", direction: "out", tone, routine: false, text: `Texting: ${t.replace("sms.send.", "").replace(/[._]/g, " ")}` };
    if (t.startsWith("sms.status.")) return { channel: "texts_out", direction: "out", tone, routine: false, text: `Texting service: ${t.replace("sms.status.sms_", "text ").replace(/[._]/g, " ")}` };
    if (t.startsWith("sms.inbound")) return { channel: "texts_in", direction: "in", tone, routine: false, text: `Incoming text: ${t.replace("sms.inbound.", "").replace(/[._]/g, " ")}` };
    if (t === "nora.switched_off") return { channel: "norma_auto", direction: "out", tone: "off", routine: false, text: "Norma didn't answer a text: her replies are switched off" };
    if (t.startsWith("nora")) return { channel: "norma_auto", direction: "out", tone, routine: false, text: `Norma: ${t.replace(/^nora\.?/, "").replace(/[._]/g, " ") || "worked on a reply"}` };
    if (t === "meta.capi.switched_off") return { channel: "fb_reporting", direction: "out", tone: "off", routine: false, text: "Didn't tell Facebook about a result: reporting is switched off" };
    if (t === "dev.switch") return { channel: "crm_use", direction: "inside", tone: "info", routine: false, text: `${pl.by ?? "Someone"} switched "${pl.name ?? pl.id}" ${pl.on ? "on" : "off"}` };
    if (t === "crm.settings") return { channel: "crm_use", direction: "inside", tone: "info", routine: false, text: `${pl.by ?? "Someone"} changed a setting (${String(pl.kind ?? "").replace(/_/g, " ")})` };
    if (t.startsWith("cron.")) {
      const slug = t.slice(5).split(".")[0].replace(/_/g, "-");
      const job = jobBySlug(slug);
      const name = job?.name ?? slug.replace(/-/g, " ");
      if (slug === "digest" && pl.msg) return { channel: "jobs", direction: "job", tone, routine: false, job: slug, text: `${name}: "${String(pl.msg).replace(/^Momentum digest [\d-]+: /, "")}"` };
      const sum = summarize(pl);
      return { channel: "jobs", direction: "job", tone, routine: Boolean(job?.routine) && tone === "ok", job: slug,
        text: `${name}: ${tone === "fail" ? "hit a problem" : "done"}${sum ? ` (${sum})` : ""}` };
    }
    return { channel: "inside", direction: "inside", tone, routine: false, text: `Automation: ${t.replace(/[._]/g, " ")}` };
  }

  // ---- database changes
  if (r.event_type === "db_change") {
    const [, table, op] = r.name.split(".");
    if (table === "tracked_devices") return { channel: "crew_gps", direction: "in", tone, routine: true, text: "A crew phone checked in" };
    const verb = op === "insert" ? "added" : op === "update" ? "updated" : op === "delete" ? "removed" : op;
    return { channel: "inside", direction: "inside", tone, routine: false, text: `Saved: ${String(table ?? "").replace(/_/g, " ")} ${verb}` };
  }

  // ---- requests (prefer the server's response row; the dedupe happens upstream)
  if (r.event_type !== "request" && r.event_type !== "response") {
    return { channel: "inside", direction: "inside", tone, routine: false, text: r.name.replace(/[._]/g, " ") };
  }
  const m = r.http_method ?? "GET";
  const code = r.http_status;

  if (path.startsWith("/api/cron/")) {
    const slug = path.split("/")[3] ?? "";
    const job = jobBySlug(slug);
    const name = job?.name ?? slug.replace(/-/g, " ");
    if (r.status === "skipped" || pl.switched_off) return { channel: "jobs", direction: "job", tone: "off", routine: false, text: `${name}: skipped, switched off` };
    if (r.event_type === "request") return { channel: "jobs", direction: "job", tone: "info", routine: Boolean(job?.routine), job: slug, text: `${name}: starting` };
    return { channel: "jobs", direction: "job", routine: Boolean(job?.routine) && tone === "ok", job: slug, ...result(tone, `${name}: ran`, `${name}: failed`, code) };
  }
  if (path === "/api/leads") return m === "POST"
    ? { channel: "website_form", direction: "in", routine: false, ...result(tone, "New quote request came in", "Quote request failed to save", code) }
    : { channel: "bots", direction: "in", tone: "info", routine: false, text: "Something opened the quote address directly" };
  if (path.startsWith("/api/meta/leadgen")) return m === "GET"
    ? { channel: "facebook_leads", direction: "in", tone, routine: false, text: "Facebook checked the connection" }
    : { channel: "facebook_leads", direction: "in", routine: false, ...result(tone, "Facebook sent a new lead", "Facebook lead couldn't be saved", code) };
  if (path.startsWith("/api/meta/capi")) return { channel: "fb_reporting", direction: "out", routine: false, ...result(tone, "Website reported a visit to Facebook", "Report to Facebook failed", code) };
  if (path.startsWith("/api/sms/inbound")) return { channel: "texts_in", direction: "in", routine: false, ...result(tone, "Texting service checked in (a reply or delivery receipt)", "Incoming text couldn't be processed", code) };
  if (path.startsWith("/api/sms/send") || path.startsWith("/api/crm/sms")) return { channel: "texts_out", direction: "out", routine: false, ...result(tone, "Someone sent a text from the CRM", "Text from the CRM failed", code) };
  if (path.startsWith("/api/crm/location")) return { channel: "crew_gps", direction: "in", routine: false, ...result(tone, "Someone changed their location-sharing setting", "Location-sharing setting didn't save", code) };
  if (path.startsWith("/api/tracking/ping")) return { channel: "crew_gps", direction: "in", routine: tone === "ok", ...result(tone, "A crew phone reported its location", "Crew location report failed", code) };
  if (path.startsWith("/api/tracking/")) return { channel: "crew_gps", direction: "in", routine: false, ...result(tone, "Looked up a property's lot lines", "Lot-line lookup failed", code) };
  if (path.startsWith("/api/payments/webhook")) return { channel: "payments", direction: "in", routine: false, ...result(tone, "Stripe sent a payment update", "Stripe payment update failed", code) };
  if (path.startsWith("/api/payments")) return { channel: "payments", direction: "in", routine: false, ...result(tone, "A customer opened checkout", "Checkout failed to open", code) };
  if (path.startsWith("/api/nora") || path.startsWith("/api/wayne")) return { channel: "norma_auto", direction: "out", routine: false, ...result(tone, "Norma was asked for a reply", "Norma couldn't reply", code) };
  if (path.startsWith("/api/crm/assistant")) return { channel: "norma_auto", direction: "out", routine: false, ...result(tone, "Norma drafted a reply for the team", "Norma's draft failed", code) };
  if (path.startsWith("/api/push/register") || path.startsWith("/api/crm/push-token")) return { channel: "phone_alerts", direction: "out", routine: false, ...result(tone, "A phone signed up for notifications", "Phone sign-up for notifications failed", code) };
  if (path.startsWith("/api/crm/ping") || path.startsWith("/api/crm/status")) return { channel: "crm_use", direction: "in", routine: true, ...result(tone, "The CRM is open on a device (staying connected)", "A device lost its connection", code) };
  if (path.startsWith("/api/weather")) return { channel: "customer_app", direction: "in", routine: false, ...result(tone, "Customer app checked the weather", "Weather check failed", code) };
  if (path.startsWith("/api/portal") || path === "/app" || path.startsWith("/portal")) return { channel: "customer_app", direction: "in", routine: false, ...result(tone, "A customer used the customer app", "Customer app request failed", code) };
  if (path.startsWith("/api/webhooks/crew")) return { channel: "crm_use", direction: "in", routine: false, ...result(tone, "Crew app sent an update", "Crew app update failed", code) };
  if (path.startsWith("/api/health")) return { channel: "inside", direction: "inside", routine: true, ...result(tone, "Health check answered", "Health check failed", code) };
  if (path.startsWith("/api/crm/")) {
    const what = path.split("/")[3]?.replace(/-/g, " ") ?? "something";
    return { channel: "crm_use", direction: "in", routine: false, ...result(tone, `Team action in the CRM: ${what}`, `Team action failed: ${what}`, code) };
  }
  if (path === "/crm" || path.startsWith("/crm/")) return null; // counted from page views
  if (path === "/" || path === "/quote" || path.startsWith("/legal") || path === "/terms" || path === "/privacy") {
    return { channel: "website_visits", direction: "in", tone, routine: false, text: path === "/" ? (m === "GET" ? "Someone opened the website" : "Something posted to the home page") : `Someone opened the website's ${path.replace(/^\//, "").replace(/\//g, " ")} page` };
  }
  if (BOTISH.test(path) || path.startsWith("/api/")) {
    return { channel: "bots", direction: "in", tone: "info", routine: false, text: `Unknown visitor asked for ${path.slice(0, 60)} (nothing there)` };
  }
  return { channel: "bots", direction: "in", tone: "info", routine: false, text: `Request for ${path.slice(0, 60)}` };
}

/** Same request logged up to three times (edge, handler start, handler end): keep the most finished one. */
export function rank(r: LogRow): number {
  if (r.event_type === "response") return 3;
  if (r.event_type === "request" && r.status === "skipped") return 4;
  if (r.event_type === "request" && r.status !== "pending") return 2;
  return 1;
}

export function toFeed(rows: LogRow[]): FeedItem[] {
  const best = new Map<string, LogRow>();
  for (const r of rows) {
    const k = r.request_id && (r.event_type === "request" || r.event_type === "response") ? `r:${r.request_id}`
      : r.name === "page.view" ? `v:${r.http_path}:${r.ts.slice(0, 19)}` : `e:${r.id}`;
    const prev = best.get(k);
    if (!prev || rank(r) > rank(prev)) best.set(k, r);
  }
  const out: FeedItem[] = [];
  for (const [key, r] of best) {
    const d = describe(r);
    if (d) out.push({ key, id: r.id, ts: r.ts, rank: rank(r), ...d });
  }
  // A job that reported what it did says it better than "ran": keep the report, drop the bare "ran".
  const reported = new Set(out.filter((i) => i.job && i.text.includes(": done") || (i.job === "digest" && i.text.includes('"'))).map((i) => `${i.job}@${i.ts.slice(0, 16)}`));
  return out.filter((i) => !(i.job && i.tone === "ok" && i.text.endsWith(": ran") && reported.has(`${i.job}@${i.ts.slice(0, 16)}`))).sort((a, b) => b.id - a.id);
}

/* ---------------- 24-hour tallies per connection ---------------- */

export type CountRow = { event_type: string; name: string; http_path: string; c: number; fails: number; last_ts: string | null };
export type Tally = { count: number; fails: number; offs: number; last: string | null };

/**
 * Turns the grouped counts into one tally per connection (and per app job, keyed
 * "job:<slug>"). A request is counted once: by its server response where the
 * route records one, otherwise by the edge request row.
 */
export function tally(rows: CountRow[]): Record<string, Tally> {
  const responded = new Set(rows.filter((r) => r.event_type === "response").map((r) => r.http_path));
  const out: Record<string, Tally> = {};
  const add = (k: string, r: CountRow, fails: number, offs = 0) => {
    const t = (out[k] ??= { count: 0, fails: 0, offs: 0, last: null });
    t.count += Number(r.c); t.fails += fails; t.offs += offs;
    if (r.last_ts && (!t.last || r.last_ts > t.last)) t.last = r.last_ts;
  };
  for (const r of rows) {
    if (r.event_type === "request" && responded.has(r.http_path) && r.http_path.startsWith("/api/")) {
      // only the switched-off skips live on the edge row alone; they're counted from the job_step/skip side
      continue;
    }
    if (r.event_type === "request" && r.http_path.startsWith("/api/cron/")) continue;
    const d = describe({ id: 0, ts: "", event_type: r.event_type, name: r.name, status: r.fails > 0 && r.fails === Number(r.c) ? "fail" : "ok",
      http_path: r.http_path || null, http_method: r.name.split(" ")[0] ?? null, http_status: null, error_message: null, payload: null, request_id: null, actor_type: null });
    if (!d) continue;
    if (r.http_path.startsWith("/api/cron/") && r.event_type === "response") add(`job:${r.http_path.split("/")[3]}`, r, Number(r.fails));
    add(d.channel, r, Number(r.fails));
  }
  return out;
}
