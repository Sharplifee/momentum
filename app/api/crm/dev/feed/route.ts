import { NextRequest, NextResponse } from "next/server";
import { staffFromSession } from "@/lib/apiAuth";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { toFeed, type LogRow } from "@/lib/signals";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const COLS = "id, ts, event_type, name, status, http_path, http_method, http_status, error_message, payload, request_id, actor_type";

/**
 * Settings → Developer live feed. Owner only. `after` = the newest id the
 * screen already has; returns everything newer (up to 400 rows), already put
 * into plain words. Without `after` it returns the latest 300.
 *
 * Not wrapped in withEventLog on purpose: the screen asks every few seconds and
 * the middleware already records each ask once. The feed hides its own asks.
 */
export async function GET(req: NextRequest) {
  const staff = await staffFromSession(["owner"]);
  if (!staff) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const after = Number(req.nextUrl.searchParams.get("after") ?? 0);
  const db = supabaseAdmin();
  let q = db.from("event_log").select(COLS).order("id", { ascending: false });
  q = after > 0 ? q.gt("id", after).limit(400) : q.limit(300);
  const { data, error } = await q;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const rows = (data ?? []) as LogRow[];
  const newest = rows.reduce((m, r) => Math.max(m, r.id), after);
  return NextResponse.json({ items: toFeed(rows), newest }, { headers: { "Cache-Control": "no-store" } });
}
