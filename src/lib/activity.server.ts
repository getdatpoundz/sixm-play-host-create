import { supabaseAdmin } from "@/integrations/supabase/client.server";

import {
  ACTIVITY_PAGE_SIZE,
  deviceOf,
  isActivityFilter,
  isBot,
  isCountedPath,
  liveSchema,
  visitSchema,
  type ActivityPage,
  type LiveVisits,
} from "./activity";
import { isAdmin, type Caller } from "./marketplace.server";
import { PUBLISHED_ORIGINS } from "./site";

const MAX_BODY = 1000;

/** Counts one report from an open page. The address and browser details are read here and never stored. */
export async function recordVisit(request: Request): Promise<number> {
  // Browsers set Origin themselves, so other sites and previews are not counted.
  if (!PUBLISHED_ORIGINS.includes(request.headers.get("origin") ?? "")) return 403;
  const agent = request.headers.get("user-agent") ?? "";
  if (isBot(agent)) return 204;
  const body = await request.text();
  if (body.length > MAX_BODY) return 400;
  let raw: unknown;
  try {
    raw = JSON.parse(body);
  } catch {
    return 400;
  }
  const visit = visitSchema.safeParse(raw);
  if (!visit.success || !isCountedPath(visit.data.path)) return 400;
  const country = request.headers.get("cf-ipcountry") ?? "";
  const { error } = await supabaseAdmin.rpc("site_visit_ping", {
    _id: visit.data.id,
    _path: visit.data.path,
    _device: deviceOf(agent),
    // XX means unknown; an empty value is shown as unknown too.
    _country: /^[A-Z]{2}$/.test(country) && country !== "XX" ? country : "",
    _leave: visit.data.leave,
  });
  if (error) {
    console.error("site_visit_ping", error.message);
    return 503;
  }
  return 204;
}

export async function getLiveVisits(caller: Caller): Promise<LiveVisits | null> {
  if (!(await isAdmin(caller))) return null;
  const { data, error } = await supabaseAdmin.rpc("admin_live_visits");
  const parsed = liveSchema.safeParse(data);
  if (error || !parsed.success) {
    console.error("admin_live_visits", error?.message);
    throw new Error("Could not load live visits");
  }
  return parsed.data;
}

export async function getActivity(caller: Caller, input: { filter: string; page: number }): Promise<ActivityPage | null> {
  if (!(await isAdmin(caller))) return null;
  const page = Math.max(1, Math.min(10_000, Math.floor(input.page) || 1));
  const { data, error } = await supabaseAdmin.rpc("admin_activity", {
    _category: isActivityFilter(input.filter) ? input.filter : "all",
    _limit: ACTIVITY_PAGE_SIZE + 1,
    _offset: (page - 1) * ACTIVITY_PAGE_SIZE,
  });
  if (error) {
    console.error("admin_activity", error.message);
    throw new Error("Could not load the activity log");
  }
  return { items: data.slice(0, ACTIVITY_PAGE_SIZE), more: data.length > ACTIVITY_PAGE_SIZE };
}
