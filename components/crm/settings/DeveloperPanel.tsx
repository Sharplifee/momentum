"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Dot, Group, Row, RowCard, Tag, Footnote, type Tone as UiTone } from "./ui";
import { Switch, useSettingsSave, SaveStatus } from "./client";
import type { FeedItem, Tone } from "@/lib/signals";

export type ConnView = {
  id: string; name: string; what: string; direction: "in" | "out"; switchId: string | null; alwaysOnWhy: string | null;
  offWarning: string | null; on: boolean | null; count24: number; fails24: number; last: string | null;
};
export type JobView = {
  id: string; name: string; on: boolean; offWarning: string | null; schedule: string; frequent: boolean;
  last: string | null; runs24: number; fails24: number;
};

const TZ = "America/Denver";
const POLL_MS = 4000;
const KEEP = 400;

const clock = (ts: string) => new Date(ts).toLocaleTimeString("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit", second: "2-digit" });

function ago(ts: string | null, now: number): string {
  if (!ts) return "never";
  const s = Math.max(0, Math.round((now - new Date(ts).getTime()) / 1000));
  if (s < 45) return "just now";
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} hr ago`;
  return new Date(ts).toLocaleString("en-US", { timeZone: TZ, month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

const TONE_DOT: Record<Tone, UiTone> = { ok: "sage", fail: "coral", off: "gold", info: "faint" };

const CHANNEL_NAME: Record<string, string> = {
  website_form: "Website form", facebook_leads: "Facebook leads", texts_in: "Texts in", crew_gps: "Crew phones", customer_app: "Customer app",
  payments: "Payments", crm_use: "CRM", website_visits: "Website", bots: "Bots", texts_out: "Texts out", norma_auto: "Norma",
  phone_alerts: "Notifications", fb_reporting: "Facebook reports", jobs: "Timed job", problems: "Problem", inside: "Behind the scenes",
};

type Filter = "all" | "in" | "out" | "job" | "problem";
const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "Everything" }, { id: "in", label: "Coming in" }, { id: "out", label: "Going out" },
  { id: "job", label: "Timed jobs" }, { id: "problem", label: "Problems" },
];

function mergeFeed(cur: FeedItem[], add: FeedItem[]): FeedItem[] {
  if (!add.length) return cur;
  const m = new Map(cur.map((i) => [i.key, i]));
  for (const i of add) {
    const p = m.get(i.key);
    if (!p || i.rank > p.rank || (i.rank === p.rank && i.id > p.id)) m.set(i.key, i);
  }
  return [...m.values()].sort((a, b) => b.id - a.id).slice(0, KEEP);
}

export function DeveloperPanel({ connections, jobs, feed, newest }: { connections: ConnView[]; jobs: JobView[]; feed: FeedItem[]; newest: number }) {
  const router = useRouter();
  const [tab, setTab] = useState<"live" | "switches">("live");
  const [items, setItems] = useState<FeedItem[]>(feed);
  const [live, setLive] = useState(true);
  const [routine, setRoutine] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");
  const [lastPoll, setLastPoll] = useState<number | null>(null);
  const [pollErr, setPollErr] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const newestRef = useRef(newest);
  const { save, busy, msg } = useSettingsSave();
  const [pending, setPending] = useState<Record<string, boolean>>({});

  // server re-renders (after a switch flips) bring a fresh first page — fold it in
  useEffect(() => { setItems((c) => mergeFeed(c, feed)); if (newest > newestRef.current) newestRef.current = newest; }, [feed, newest]);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);

  const poll = useCallback(async () => {
    if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
    try {
      const res = await fetch(`/api/crm/dev/feed?after=${newestRef.current}`, { cache: "no-store" });
      if (!res.ok) { setPollErr(res.status === 401 ? "Signed out. Reload to sign back in." : `Feed stopped answering (error ${res.status}).`); return; }
      const j = (await res.json()) as { items: FeedItem[]; newest: number };
      setPollErr(null);
      setLastPoll(Date.now());
      if (j.newest > newestRef.current) newestRef.current = j.newest;
      if (j.items.length) {
        setItems((c) => mergeFeed(c, j.items));
        setFresh(new Set(j.items.map((i) => i.key)));
      }
    } catch {
      setPollErr("No connection. Trying again…");
    }
  }, []);

  useEffect(() => {
    if (!live) return;
    void poll();
    const t = setInterval(poll, POLL_MS);
    return () => clearInterval(t);
  }, [live, poll]);

  // keep the switch screen's numbers current while it is open
  useEffect(() => {
    if (tab !== "switches") return;
    const t = setInterval(() => router.refresh(), 60_000);
    return () => clearInterval(t);
  }, [tab, router]);

  const shown = useMemo(() => items.filter((i) => {
    if (!routine && i.routine) return false;
    if (filter === "all") return true;
    if (filter === "problem") return i.tone === "fail" || i.direction === "problem";
    if (filter === "job") return i.direction === "job";
    return i.direction === filter;
  }), [items, routine, filter]);

  const hidden = items.filter((i) => i.routine).length;
  const hourAgo = now - 3600_000;
  const lastHour = items.filter((i) => new Date(i.ts).getTime() > hourAgo);
  const stat = {
    in: lastHour.filter((i) => i.direction === "in" && i.channel !== "bots").length,
    out: lastHour.filter((i) => i.direction === "out").length,
    jobs: lastHour.filter((i) => i.direction === "job").length,
    bad: lastHour.filter((i) => i.tone === "fail").length,
  };

  const flip = async (id: string, name: string, next: boolean, warning: string | null) => {
    if (!next && warning && !window.confirm(`Switch off "${name}"?\n\n${warning}`)) return;
    setPending((p) => ({ ...p, [id]: next }));
    const r = await save("signal_switch", { id, on: next });
    if (!r.ok) setPending((p) => { const c = { ...p }; delete c[id]; return c; });
    else setTimeout(() => setPending((p) => { const c = { ...p }; delete c[id]; return c; }), 4000);
  };
  const stateOf = (id: string, on: boolean) => (id in pending ? pending[id] : on);

  const offCount = connections.filter((c) => c.switchId && !stateOf(c.switchId, Boolean(c.on))).length + jobs.filter((j) => !stateOf(j.id, j.on)).length;

  return (
    <div className="space-y-5 pb-10">
      <SaveStatus msg={msg} />

      {/* tabs */}
      <div role="tablist" className="grid grid-cols-2 gap-1 rounded-full bg-white/[0.05] p-1">
        {(["live", "switches"] as const).map((k) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={`flex h-9 items-center justify-center gap-2 rounded-full text-[14px] font-medium transition ${tab === k ? "bg-[color:var(--ink)] text-[#0a0a0a]" : "text-[color:var(--body)]"}`}>
            {k === "live" ? <>Live feed {live && <span className="relative inline-flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sage opacity-60" /><span className="relative inline-flex h-2 w-2 rounded-full bg-sage" /></span>}</> : <>Switches {offCount > 0 && <span className="rounded-full bg-gold/20 px-1.5 text-[11px] text-gold">{offCount} off</span>}</>}
          </button>
        ))}
      </div>

      {tab === "live" ? (
        <>
          {/* last hour at a glance */}
          <div className="grid grid-cols-4 gap-2">
            {[{ l: "Came in", v: stat.in, t: "text-[color:var(--ink)]" }, { l: "Went out", v: stat.out, t: "text-[color:var(--ink)]" },
              { l: "Timed jobs", v: stat.jobs, t: "text-[color:var(--ink)]" }, { l: "Problems", v: stat.bad, t: stat.bad ? "text-coral" : "text-[color:var(--ink)]" }].map((s) => (
              <div key={s.l} className="mo-card px-3 py-3 text-center">
                <div className={`text-[22px] font-semibold tabular-nums leading-none ${s.t}`}>{s.v}</div>
                <div className="mo-eyebrow mt-1.5 text-[9px]">{s.l}</div>
              </div>
            ))}
          </div>
          <p className="-mt-3 text-center text-[11px] text-[color:var(--faint)]">Last hour, from what this screen has loaded</p>

          {/* live / paused + filters */}
          <div className="flex items-center justify-between gap-3">
            <button type="button" onClick={() => setLive((v) => !v)} className="flex items-center gap-2 text-[13px] text-[color:var(--body)]">
              <Dot tone={pollErr ? "coral" : live ? "sage" : "gold"} />
              {pollErr ? pollErr : live ? `Live · checked ${lastPoll ? ago(new Date(lastPoll).toISOString(), now) : "now"}` : "Paused · tap to resume"}
            </button>
            {live && !pollErr && <button type="button" onClick={() => setLive(false)} className="text-[13px] font-medium text-[color:var(--ink)]">Pause</button>}
          </div>
          <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
            {FILTERS.map((f) => (
              <button key={f.id} type="button" onClick={() => setFilter(f.id)}
                className={`h-8 shrink-0 rounded-full px-3.5 text-[13px] transition ${filter === f.id ? "bg-[color:var(--ink)] text-[#0a0a0a]" : "bg-white/[0.06] text-[color:var(--body)]"}`}>
                {f.label}
              </button>
            ))}
          </div>

          <RowCard>
            <Row label="Show routine check-ins" sub={`Things that happen every minute and went fine${hidden ? ` · ${hidden} hidden` : ""}`}
              trail={<Switch on={routine} onChange={setRoutine} label="Show routine check-ins" />} />
          </RowCard>

          <div className="mo-card divide-y divide-[color:var(--border)] p-0">
            {shown.length === 0 && <p className="px-4 py-8 text-center text-[13px] text-[color:var(--body)]">Nothing here yet. New activity appears the moment it happens.</p>}
            {shown.slice(0, 250).map((i) => (
              <div key={i.key} className={`flex items-start gap-3 px-4 py-2.5 transition-colors duration-[2000ms] ${fresh.has(i.key) ? "bg-white/[0.05]" : ""}`}>
                <Dot tone={TONE_DOT[i.tone]} className="mt-[7px]" />
                <div className="min-w-0 flex-1">
                  <p className={`text-[14px] leading-snug ${i.tone === "fail" ? "text-coral" : "text-[color:var(--ink)]"}`}>{i.text}</p>
                  <p className="mt-0.5 text-[11px] text-[color:var(--faint)]">{CHANNEL_NAME[i.channel] ?? i.channel} · {clock(i.ts)}</p>
                </div>
              </div>
            ))}
          </div>
          <Footnote>Green worked · gold was switched off or held · red failed · grey is just information</Footnote>
        </>
      ) : (
        <>
          {(["in", "out"] as const).map((dir) => (
            <Group key={dir} label={dir === "in" ? "Coming in" : "Going out"}>
              <RowCard>
                {connections.filter((c) => c.direction === dir).map((c) => {
                  const on = c.switchId ? stateOf(c.switchId, Boolean(c.on)) : true;
                  const tone: UiTone = c.switchId && !on ? "gold" : c.fails24 ? "coral" : c.count24 ? "sage" : "faint";
                  const stats = c.switchId && !on ? "Switched off" : c.count24 ? `${c.count24} in the last day · last ${ago(c.last, now)}${c.fails24 ? ` · ${c.fails24} failed` : ""}` : "Quiet in the last day";
                  return (
                    <Row key={c.id} lead={<Dot tone={tone} />} label={<span className="block whitespace-normal">{c.name}</span>}
                      sub={<><span className="block">{c.what}</span><span className={`mt-0.5 block text-[11px] ${c.fails24 ? "text-coral" : "text-[color:var(--faint)]"}`}>{stats}</span>{!c.switchId && c.alwaysOnWhy && <span className="mt-0.5 block text-[11px] text-[color:var(--faint)]">{c.alwaysOnWhy}</span>}</>}
                      trail={c.switchId
                        ? <Switch on={on} disabled={busy} label={`${c.name} on or off`} onChange={(v) => flip(c.switchId!, c.name, v, c.offWarning)} />
                        : <Tag tone="faint">Always on</Tag>} />
                  );
                })}
              </RowCard>
            </Group>
          ))}

          {([true, false] as const).map((freq) => (
            <Group key={String(freq)} label={freq ? "Timed jobs · all day long" : "Timed jobs · daily & weekly"}>
              <RowCard>
                {jobs.filter((j) => j.frequent === freq).map((j) => {
                  const on = stateOf(j.id, j.on);
                  const tone: UiTone = !on ? "gold" : j.fails24 ? "coral" : "sage";
                  const runs = !on ? "Switched off" : `${j.schedule}${j.last ? ` · last ran ${ago(j.last, now)}` : ""}${j.fails24 ? ` · ${j.fails24} failed today` : ""}`;
                  return (
                    <Row key={j.id} lead={<Dot tone={tone} />} label={<span className="block whitespace-normal">{j.name}</span>}
                      sub={<span className={j.fails24 && on ? "text-coral" : ""}>{!on ? `${j.schedule} · switched off` : runs}</span>}
                      trail={<Switch on={on} disabled={busy} label={`${j.name} on or off`} onChange={(v) => flip(j.id, j.name, v, j.offWarning)} />} />
                  );
                })}
              </RowCard>
            </Group>
          ))}
          <Footnote>Times are Mountain · Switching off logs who did it and when · Payments, sign-in and new leads can't be switched off here</Footnote>
        </>
      )}
    </div>
  );
}
