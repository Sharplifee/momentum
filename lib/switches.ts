/**
 * On/off switches set from Settings → Developer.
 *
 * Stored as one JSON object in system_config.signal_switches: { "<id>": false }
 * means that connection or job is switched off. Anything missing is ON, so a
 * new connection never starts life switched off by accident.
 *
 * Plain fetch against PostgREST so the same code runs in middleware (Edge) and
 * in route handlers (Node). Read through a 10-second cache: a switch takes
 * effect within ~10 s and the hot paths (texting, the every-minute jobs) do not
 * pay a database round trip each time.
 *
 * Fails OPEN: if the switches cannot be read, everything stays on. A database
 * blip must never silently stop the business.
 */

const TTL_MS = 10_000;
let cache: { at: number; value: Record<string, boolean> } | null = null;

export async function readSwitches(fresh = false): Promise<Record<string, boolean>> {
  if (!fresh && cache && Date.now() - cache.at < TTL_MS) return cache.value;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return cache?.value ?? {};
  try {
    const res = await fetch(`${url.replace(/\/$/, "")}/rest/v1/system_config?key=eq.signal_switches&select=value`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      cache: "no-store",
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return cache?.value ?? {};
    const rows = (await res.json()) as { value?: Record<string, unknown> }[];
    const raw = rows?.[0]?.value ?? {};
    const value: Record<string, boolean> = {};
    for (const [k, v] of Object.entries(raw)) if (typeof v === "boolean") value[k] = v;
    cache = { at: Date.now(), value };
    return value;
  } catch {
    return cache?.value ?? {};
  }
}

/** True unless the owner switched `id` off. */
export async function isOn(id: string): Promise<boolean> {
  const s = await readSwitches();
  return s[id] !== false;
}

/** Forget the cached copy (after a write in this same instance). */
export function clearSwitchCache() {
  cache = null;
}
