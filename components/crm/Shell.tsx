"use client";


import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState , useEffect} from "react";
import { GlobalSearch } from "@/components/crm/GlobalSearch";
import { AccountMenu } from "@/components/crm/AccountMenu";
import { LocationReporter } from "@/components/crm/LocationReporter";
import { OfflineBanner } from "./OfflineBanner";
import { LiveRefresh } from "@/components/crm/LiveRefresh";

type NavItem = { href: string; label: string; icon: string; roles: string[] };
type NavGroup = { group: string; items: NavItem[] };

const NAV: NavGroup[] = [
  { group: "", items: [
    { href: "/crm", label: "Dashboard", icon: "📊", roles: ["owner", "manager"] },
    { href: "/crm/today", label: "Today", icon: "☀️", roles: ["crew"] },
    { href: "/crm/schedule", label: "Schedule", icon: "🗓️", roles: ["owner", "manager", "crew"] },
    { href: "/crm/tracker", label: "Tracker", icon: "🧭", roles: ["owner", "manager"] },
    { href: "/crm/leads", label: "Leads", icon: "🌱", roles: ["owner", "manager"] },
    { href: "/crm/messages", label: "Norma", icon: "💬", roles: ["owner", "manager", "crew"] },
    { href: "/crm/customers", label: "Customers", icon: "👥", roles: ["owner", "manager"] },
    { href: "/crm/accounting", label: "Accounting", icon: "💵", roles: ["owner"] },
  ]},
  { group: "More", items: [
    { href: "/crm/settings", label: "Settings", icon: "🛠️", roles: ["owner"] },
  ]},
];

// mobile bottom tabs — the four crews reach for outdoors
const MOBILE_TABS: NavItem[] = [
  { href: "/crm", label: "Home", icon: "📊", roles: ["owner", "manager"] },
  { href: "/crm/today", label: "Today", icon: "☀️", roles: ["crew"] },
  { href: "/crm/schedule", label: "Schedule", icon: "🗓️", roles: ["owner", "manager", "crew"] },
  { href: "/crm/tracker", label: "Tracker", icon: "🧭", roles: ["owner", "manager"] },
  { href: "/crm/leads", label: "Leads", icon: "🌱", roles: ["owner", "manager"] },
  { href: "/crm/messages", label: "Norma", icon: "💬", roles: ["owner", "manager", "crew"] },
];


const ICON_PATHS: Record<string, string> = {
  "🏠": "M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10",
  "☀️": "M12 3v2M12 19v2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M3 12h2M19 12h2M5.6 18.4L7 17M17 7l1.4-1.4M12 8a4 4 0 100 8 4 4 0 000-8z",
  "🗓️": "M7 3v3M17 3v3M4 8h16M6 5h12a2 2 0 012 2v12a2 2 0 01-2 2H6a2 2 0 01-2-2V7a2 2 0 012-2z",
  "🧭": "M12 3a9 9 0 100 18 9 9 0 000-18zM15 9l-2 5-4 2 2-5 4-2z",
  "📊": "M5 20V10M12 20V4M19 20v-7",
  "🌱": "M12 20v-6M12 14c0-4 3-7 8-7 0 5-3 8-8 7zM12 14c0-3-2.5-5.5-6.5-5.5C5.5 12 8 14.5 12 14z",
  "💬": "M21 12a8 8 0 01-8 8H4l2.3-2.9A8 8 0 1121 12z",
  "🤖": "M12 3v3M8 6h8a3 3 0 013 3v6a3 3 0 01-3 3H8a3 3 0 01-3-3V9a3 3 0 013-3zM9 12h.01M15 12h.01M9 15.5h6",
  "👥": "M16 19v-1a4 4 0 00-8 0v1M12 11a3 3 0 100-6 3 3 0 000 6zM19 19v-1a3 3 0 00-2-2.8M15.5 5.3a3 3 0 010 5.4",
  "💵": "M3 7h18v10H3zM12 10a2 2 0 100 4 2 2 0 000-4zM6 10h.01M18 14h.01",
  "📈": "M4 19h16M4 15l4-4 3 3 5-6 4 4",
  "⚙️": "M12 9a3 3 0 100 6 3 3 0 000-6zM4.5 12a7.5 7.5 0 01.2-1.7l-2-1.5 2-3.4 2.3 1a7.6 7.6 0 013-1.7L10.5 2h3l.5 2.7a7.6 7.6 0 013 1.7l2.3-1 2 3.4-2 1.5a7.5 7.5 0 010 3.4l2 1.5-2 3.4-2.3-1a7.6 7.6 0 01-3 1.7l-.5 2.7h-3l-.5-2.7a7.6 7.6 0 01-3-1.7l-2.3 1-2-3.4 2-1.5A7.5 7.5 0 014.5 12z",
  "🧪": "M9 3h6M10 3v5l-5.2 9A2 2 0 006.6 20h10.8a2 2 0 001.8-3L14 8V3M8 15h8",
  "🛠️": "M14.7 6.3a4 4 0 00-5.4 5.1L3 17.6V21h3.4l6.2-6.3a4 4 0 005.1-5.4l-2.6 2.6-2.3-2.3 2.6-2.6z",
};
function NavIcon({ name }: { name: string }) {
  const d = ICON_PATHS[name];
  if (!d) return <span className="text-base">{name}</span>;
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

/* Settings badge count for the desktop sidebar. Owners only, and remembered
   for ten minutes per tab so a page change doesn't cost a round trip. */
function useBlockers(enabled: boolean) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    const KEY = "mo_blockers";
    try {
      const c = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as { n: number; at: number } | null;
      if (c && Date.now() - c.at < 10 * 60_000) { setN(c.n); return; }
    } catch { /* storage unavailable */ }
    fetch("/api/crm/status").then((r) => r.json()).then((d) => {
      const v = d.blockers ?? 0; setN(v);
      try { sessionStorage.setItem(KEY, JSON.stringify({ n: v, at: Date.now() })); } catch { /* ignore */ }
    }).catch(() => {});
  }, [enabled]);
  return n;
}

/**
 * `role` is the EFFECTIVE role — crew while previewing — so the nav and page
 * guards behave exactly as they would on a crew phone. `realRole` is who the
 * person actually is, and is what the banner and the account menu show.
 */


/**
 * Admin ⇄ Crew, always on screen.
 *
 * This was a line inside the account dropdown, which meant it was effectively
 * invisible — you had to already know it existed to find it. It is a segmented
 * control in the header now, so an owner can see which side they are on without
 * opening anything, and switch in one tap.
 *
 * Only owners and managers see it. A crew account has nothing to switch to.
 */
function ModeSwitch({ previewing, full = false }: { previewing?: boolean; full?: boolean }) {
  const [busy, setBusy] = useState(false);
  const go = async (view: "crew" | null) => {
    if (busy) return;
    setBusy(true);
    await fetch("/api/crm/view-as", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ view }),
    }).catch(() => null);
    // Full reload: the role is resolved server-side, so a client route change
    // would leave the old navigation on screen.
    window.location.href = view === "crew" ? "/crm/today" : "/crm";
  };

  const base =
    "min-h-[32px] rounded-full px-3.5 text-[12px] font-semibold tracking-[-0.01em] transition disabled:opacity-60";
  const on = "bg-[color:var(--ink)] text-[#0a0a0a]";
  const off = "text-[color:var(--body)] hover:text-[color:var(--ink)]";

  return (
    <div
      className={`mo-segment flex shrink-0 items-center gap-0.5 p-0.5 ${full ? "w-full" : ""}`}
      role="group"
      aria-label="Switch between admin and crew"
    >
      <button disabled={busy} onClick={() => go(null)}
        className={`${base} ${full ? "flex-1 py-2" : ""} ${previewing ? off : on}`}>
        Admin
      </button>
      <button disabled={busy} onClick={() => go("crew")}
        className={`${base} ${full ? "flex-1 py-2" : ""} ${previewing ? on : off}`}>
        Crew
      </button>
    </div>
  );
}

export function Shell({ role, name, email, realRole, previewing, children }: {
  role: string; name: string; email?: string;
  realRole?: string; previewing?: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const blockerCount = useBlockers(realRole === "owner");
  const [drawer, setDrawer] = useState(false);
  const can = (item: NavItem) => item.roles.includes(role);
  const isActive = (href: string) => (href === "/crm" ? pathname === "/crm" : pathname === href || pathname.startsWith(href + "/"));
  const moreActive = ["/crm/more", "/crm/settings", "/crm/account", "/crm/customers", "/crm/accounting", "/crm/expenses", "/crm/notifications"].some((h) => isActive(h));
  const mobileTabs = MOBILE_TABS.filter(can);

  const topOffset = 0;

  return (
    <div className="min-h-screen">
      {/* top bar — shifts below the preview banner when it is showing */}
      <header
        className="sticky z-30 border-b border-[color:var(--border)] bg-[color:var(--bg)]"
        style={{ top: topOffset, paddingTop: "env(safe-area-inset-top)" }}
      >
        <div className="flex h-[56px] items-center gap-3 px-4 md:px-6">
          <button onClick={() => setDrawer(!drawer)} className="rounded-full p-1.5 text-[color:var(--body)] hover:text-[color:var(--ink)] md:hidden" aria-label="Menu">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
          </button>
          <Link href={role === "crew" ? "/crm/today" : "/crm"} data-track="nav-home-logo" className="flex items-center gap-2.5 md:w-[208px]">
            <img src="/logo-mark.png" alt="Momentum" className="h-7 w-7 shrink-0 object-contain" />
            <span className="hidden font-display text-[19px] font-semibold tracking-[-0.04em] text-[color:var(--ink)] sm:block">Momentum<span className="ml-0.5 align-super text-[8px] font-medium tracking-normal text-[color:var(--body)]">©</span></span>
          </Link>
          <div className="mx-auto w-full max-w-md"><GlobalSearch /></div>
          {(realRole === "owner" || realRole === "manager") && <div className="hidden sm:block"><ModeSwitch previewing={previewing} /></div>}
          <AccountMenu name={name} email={email} role={realRole ?? role} previewing={previewing} />
        </div>
      </header>
      <OfflineBanner />

      <div className="flex">
        {/* desktop sidebar */}
        <aside className="sticky top-[57px] hidden h-[calc(100dvh-57px)] w-[232px] shrink-0 flex-col border-r border-[color:var(--border)] md:flex">
          <div className="flex-1 overflow-y-auto px-3 py-5">
            {NAV.map((g) => {
              const items = g.items.filter(can);
              if (!items.length) return null;
              return (
                <div key={g.group} className="mb-6">
                  <div className="mo-eyebrow px-3 pb-2 text-[color:var(--faint)]">{g.group || "Workspace"}</div>
                  <nav className="space-y-px">
                    {items.map((n) => {
                      const active = isActive(n.href);
                      return (
                        <Link key={n.href} href={n.href} prefetch data-track={`nav-${n.label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
                          className={`group relative flex items-center gap-2.5 rounded-lg px-3 py-[7px] text-[13.5px] font-medium transition ${active ? "text-[color:var(--ink)]" : "text-[color:var(--body)] hover:text-[color:var(--ink)]"}`}>
                          <span aria-hidden className={`absolute left-0 top-1/2 h-4 w-[2px] -translate-y-1/2 rounded-full transition ${active ? "bg-ribbon opacity-100" : "opacity-0"}`} />
                          <span className={`transition ${active ? "text-[color:var(--ink)]" : "text-[color:var(--faint)] group-hover:text-[color:var(--body)]"}`}><NavIcon name={n.icon} /></span>
                          {n.label}
                          {n.href === "/crm/settings" && blockerCount > 0 && (
                            <span className="ml-auto rounded-full border border-gold/50 px-1.5 text-[10px] font-semibold leading-4 text-gold">{blockerCount}</span>
                          )}
                        </Link>
                      );
                    })}
                  </nav>
                </div>
              );
            })}
          </div>
          <div className="px-6 pb-5 pt-3">
            <div className="mo-hairline-soft mb-3" />
            <div className="mo-eyebrow leading-[1.7] text-[color:var(--faint)]">Momentum Landscaping<br />South Salt Lake Valley · MT</div>
          </div>
        </aside>

        {/* mobile drawer */}
        {drawer && (
          <div className="fixed inset-0 z-50 md:hidden" onClick={() => setDrawer(false)}>
            <div className="absolute inset-0 bg-black/70" />
            {/* The drawer respects the phone's status bar and home indicator:
                its padding starts below the notch and ends above the bottom
                inset, so the View switch never sits under the clock. */}
            <aside className="absolute inset-y-0 left-0 w-[min(288px,84vw)] overflow-y-auto border-r border-[color:var(--border)] bg-[color:var(--bg)] px-3 shadow-pop" onClick={(e) => e.stopPropagation()}
              style={{ paddingTop: "calc(env(safe-area-inset-top, 0px) + 20px)", paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 24px)" }}>
              <div className="mb-5 flex items-center justify-between px-1">
                <span className="flex items-center gap-2.5">
                  <img src="/logo-mark.png" alt="" className="h-7 w-7 object-contain" />
                  <span className="font-display text-[17px] font-semibold tracking-[-0.03em] text-[color:var(--ink)]">Momentum</span>
                </span>
                <button type="button" onClick={() => setDrawer(false)} aria-label="Close menu"
                  className="grid h-9 w-9 place-items-center rounded-full border border-[color:var(--border)] text-[color:var(--body)]">
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
                </button>
              </div>
              {/* The header is cramped on a phone, so the switch lives here too —
                  the drawer is where a phone user looks for anything not a tab. */}
              {(realRole === "owner" || realRole === "manager") && (
                <div className="mb-5 px-1">
                  <div className="mo-eyebrow px-2 pb-2 text-[color:var(--faint)]">View</div>
                  <ModeSwitch previewing={previewing} full />
                </div>
              )}
              {NAV.map((g) => {
                const items = g.items.filter(can);
                if (!items.length) return null;
                return (
                  <div key={g.group} className="mb-5">
                    <div className="mo-eyebrow px-3 pb-2 text-[color:var(--faint)]">{g.group || "Workspace"}</div>
                    {items.map((n) => (
                      <Link key={n.href} href={n.href} prefetch data-track={`menu-${n.label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`} onClick={() => setDrawer(false)}
                        className={`relative flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium ${isActive(n.href) ? "bg-white/[0.06] text-[color:var(--ink)]" : "text-[color:var(--body)]"}`}>
                        <NavIcon name={n.icon} />{n.label}
                      </Link>
                    ))}
                  </div>
                );
              })}
              <div className="mt-4 px-3">
                <div className="mo-hairline-soft mb-3" />
                <div className="mo-eyebrow leading-[1.7] text-[color:var(--faint)]">Momentum Landscaping<br />South Salt Lake Valley · MT</div>
              </div>
            </aside>
          </div>
        )}

        {/* content */}
        <main data-sec={`crm-${(pathname ?? "").split("/")[2] || "dashboard"}`} className="mm-mask min-w-0 flex-1 px-4 py-6 pb-24 md:px-8 md:py-8 md:pb-10 lg:px-10">{children}</main>
      </div>

      {/* mobile bottom tabs */}
      <nav className="fixed inset-x-0 bottom-0 z-40 flex items-stretch gap-0.5 border-t border-[color:var(--border)] bg-[color:var(--bg)]/95 pt-0.5 backdrop-blur-xl md:hidden"
        style={{
          paddingLeft: "max(14px, env(safe-area-inset-left))",
          paddingRight: "max(14px, env(safe-area-inset-right))",
          paddingBottom: "env(safe-area-inset-bottom)",
        }}>
        {mobileTabs.map((n) => (
          <Link key={n.href} href={n.href} prefetch data-track={`tab-${n.label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
            className={`relative flex min-w-0 flex-1 flex-col items-center gap-1 py-2.5 text-[10.5px] font-medium leading-none transition ${isActive(n.href) ? "text-[color:var(--ink)]" : "text-[color:var(--body)]"}`}>
            {isActive(n.href) && <span className="absolute -top-px h-[2px] w-8 rounded-full bg-ribbon" />}
            <span className="grid h-8 w-full max-w-[46px] place-items-center"><NavIcon name={n.icon} /></span>
            <span className="w-full truncate px-0.5 text-center">{n.label}</span>
          </Link>
        ))}
        <Link href="/crm/more" prefetch data-track="tab-more" className={`relative flex min-w-0 flex-1 flex-col items-center gap-1 py-2.5 text-[10.5px] font-medium leading-none transition ${moreActive ? "text-[color:var(--ink)]" : "text-[color:var(--body)]"}`}>
          {moreActive && <span className="absolute -top-px h-[2px] w-8 rounded-full bg-ribbon" />}
          <span className="grid h-8 w-full max-w-[46px] place-items-center"><svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="5" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.4" fill="currentColor" stroke="none"/></svg></span>
          <span className="w-full truncate px-0.5 text-center">More</span>
        </Link>
      </nav>
      <LocationReporter role={role} />
      <LiveRefresh />
    </div>
  );
}
