import { requireStaff } from "@/lib/crm";
import { Shell } from "@/components/crm/Shell";
import { PageHeader } from "@/components/ui";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { readSwitches } from "@/lib/switches";
import { CONNECTIONS, JOBS, scheduleText, tally, toFeed, type CountRow, type LogRow } from "@/lib/signals";
import { DeveloperPanel, type ConnView, type JobView } from "@/components/crm/settings/DeveloperPanel";

export const dynamic = "force-dynamic";

type CronRow = { jobname: string; schedule: string; active: boolean; last_run: string | null; last_status: string | null; runs_24h: number; fails_24h: number };

const FREQUENT = /^(\*|\*\/\d+|\d+) (\*) \* \* \*$/; // every minute / N minutes / hourly

/**
 * Settings → Developer. Everything that comes in, goes out or runs on a timer,
 * in plain words, with a live feed and the switches that actually stop things.
 * Every number here is read from the database on this request.
 */
export default async function DeveloperPage() {
  const { profile, role, realRole, previewing } = await requireStaff(["owner"]);
  const admin = supabaseAdmin();
  const [switches, cron, counts, latest] = await Promise.all([
    readSwitches(true),
    admin.rpc("dev_cron_jobs"),
    admin.rpc("dev_signal_counts", { p_hours: 24 }),
    admin.from("event_log").select("id, ts, event_type, name, status, http_path, http_method, http_status, error_message, payload, request_id, actor_type").order("id", { ascending: false }).limit(300),
  ]);
  const cronRows = (cron.data ?? []) as CronRow[];
  const t = tally((counts.data ?? []) as CountRow[]);
  const isOnSw = (id: string) => switches[id] !== false;

  const jobs: JobView[] = [];
  for (const j of JOBS) {
    const pg = j.pg ? cronRows.find((c) => c.jobname === j.pg) : undefined;
    if (j.pg && !pg && !j.path) continue; // removed from the database schedule
    const app = Boolean(j.path);
    const on = app ? isOnSw(`job:${j.id}`) && (pg ? pg.active : true) : Boolean(pg?.active);
    const sched = [pg?.schedule, j.vercel].filter(Boolean) as string[];
    const tj = t[`job:${j.id}`];
    jobs.push({
      id: app ? `job:${j.id}` : j.id, name: j.name, on, offWarning: j.offWarning ?? null,
      schedule: [...new Set(sched.map(scheduleText))].join(" + ") || "On demand",
      frequent: sched.some((s) => FREQUENT.test(s.trim())),
      last: (app ? tj?.last : null) ?? pg?.last_run ?? null,
      runs24: app ? tj?.count ?? 0 : Number(pg?.runs_24h ?? 0),
      fails24: app ? tj?.fails ?? 0 : Number(pg?.fails_24h ?? 0),
    });
  }
  // Anything scheduled in the database that the list above doesn't know yet still shows.
  for (const c of cronRows) {
    if (JOBS.some((j) => j.pg === c.jobname)) continue;
    jobs.push({ id: `db:${c.jobname}`, name: c.jobname.replace(/[-_]+/g, " ").replace(/\b\d{4}utc\b/i, "").trim(), on: c.active, offWarning: null,
      schedule: scheduleText(c.schedule), frequent: FREQUENT.test(c.schedule.trim()), last: c.last_run, runs24: Number(c.runs_24h), fails24: Number(c.fails_24h) });
  }

  const connections: ConnView[] = CONNECTIONS.map((c) => {
    const tc = c.id === "phone_alerts" ? t["job:push-send"] : t[c.id];
    const on = c.switchId ? isOnSw(c.switchId) && (c.switchId === "job:push-send" ? Boolean(cronRows.find((r) => r.jobname === "momentum-push-send")?.active) : true) : null;
    return { id: c.id, name: c.name, what: c.what, direction: c.direction, switchId: c.switchId ?? null, alwaysOnWhy: c.alwaysOnWhy ?? null,
      offWarning: c.offWarning ?? null, on, count24: tc?.count ?? 0, fails24: tc?.fails ?? 0, last: tc?.last ?? null };
  });

  const rows = (latest.data ?? []) as LogRow[];
  const feed = toFeed(rows);
  const newest = rows.reduce((m, r) => Math.max(m, r.id), 0);

  return (
    <Shell role={role} realRole={realRole} previewing={previewing} name={profile.full_name ?? ""} email={profile.email ?? undefined}>
      <div className="mx-auto max-w-2xl">
        <PageHeader breadcrumb={[{ label: "Settings", href: "/crm/settings" }, { label: "Developer", href: "/crm/settings/developer" }]} title="Developer"
          sub="Everything coming in, going out and running on a timer, live. Switches take effect within about 10 seconds." />
        <DeveloperPanel connections={connections} jobs={jobs} feed={feed} newest={newest} />
      </div>
    </Shell>
  );
}
