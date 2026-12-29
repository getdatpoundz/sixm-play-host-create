import { supabaseAdmin } from "@/integrations/supabase/client.server";

import { recheckForDraw } from "./discord.server";
import type { ActionResult } from "./marketplace";
import { isAdmin, type Caller } from "./marketplace.server";
import { drawOverviewSchema, drawSchema, type BetaDraw, type BetaDrawOverview, type DrawInput } from "./tester-draw";

const fail = (error: string) => ({ ok: false as const, error });
const NOT_ADMIN = "Only SIXM admins can do that.";

/** Live totals and past draws, counted in the database. Null for everyone who is not an admin. */
export async function getDraw(caller: Caller): Promise<BetaDrawOverview | null> {
  if (!(await isAdmin(caller))) return null;
  const { data, error } = await supabaseAdmin.rpc("beta_draw_overview", { _admin: caller.userId });
  const parsed = drawOverviewSchema.safeParse(data);
  if (error || !parsed.success) {
    console.error("beta_draw_overview", error?.message ?? "unexpected answer");
    throw new Error("Could not load the beta draw");
  }
  return parsed.data;
}

/** Checks one small batch of older referrals with Discord. The screen repeats it until none are left. */
export async function refreshDraw(caller: Caller): Promise<ActionResult<{ checked: number; unanswered: number }>> {
  if (!(await isAdmin(caller))) return fail(NOT_ADMIN);
  return recheckForDraw(caller.userId);
}

/** Starts the new signup rules once. Pressing again returns the original start. */
export async function startSignupRules(caller: Caller): Promise<ActionResult<{ startedAt: string }>> {
  if (!(await isAdmin(caller))) return fail(NOT_ADMIN);
  const { data, error } = await supabaseAdmin.rpc("beta_signup_rules_start", { _admin: caller.userId });
  if (error || !data) {
    console.error("beta_signup_rules_start", error?.message ?? "refused");
    return fail("The new signup rules could not be started. Try again.");
  }
  return { ok: true, startedAt: data };
}

const DRAW_ERRORS: Record<string, string> = {
  forbidden: NOT_ADMIN,
  checks_due: "Some Discord memberships need a new Discord check first. Prepare the draw again.",
  too_many: "There are fewer eligible entrants than people to select. Nothing was drawn.",
};

/** The database picks and records everything in one step; repeating a request returns the same draw. */
export async function runDraw(caller: Caller, input: DrawInput): Promise<ActionResult<{ draw: BetaDraw }>> {
  if (!(await isAdmin(caller))) return fail(NOT_ADMIN);
  const { data, error } = await supabaseAdmin.rpc("beta_draw_run", {
    _admin: caller.userId,
    _winners: input.winners,
    _request: input.requestId,
  });
  if (error) {
    console.error("beta_draw_run", error.message);
    return fail("The draw could not be completed. Try again.");
  }
  const result = data as { ok?: boolean; error?: string; draw?: unknown } | null;
  if (!result?.ok) return fail(DRAW_ERRORS[result?.error ?? ""] ?? "The draw was refused. Nothing was drawn.");
  const draw = drawSchema.safeParse(result.draw);
  return draw.success ? { ok: true, draw: draw.data } : fail("The draw was recorded, but could not be shown. Reload the page.");
}
