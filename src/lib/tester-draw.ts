// Beta draw answers and limits shared by the admin screen and the server. Safe for the browser.
import { z } from "zod";

export const DRAW_MAX_WINNERS = 100;

const winner = z.object({
  user_id: z.string(),
  /** Null once the account has been deleted; the selection stays on record. */
  email: z.string().nullable(),
  tickets: z.number(),
  ticket_number: z.number(),
  round_tickets: z.number(),
  status: z.string().nullable(),
});
export const drawSchema = z.object({
  id: z.string(),
  admin: z.string(),
  created_at: z.string(),
  entrants: z.number(),
  tickets: z.number(),
  winners: z.array(winner),
});
export type BetaDraw = z.infer<typeof drawSchema>;

export const drawOverviewSchema = z.object({
  entrants: z.number(),
  tickets: z.number(),
  checks_due: z.number(),
  bonus_enabled: z.boolean(),
  /** SIXM Verified role changes Discord has not confirmed yet, and the latest reason. */
  roles_pending: z.number(),
  role_error: z.string().nullable(),
  draws: z.array(drawSchema),
});
export type BetaDrawOverview = z.infer<typeof drawOverviewSchema>;

export const drawInput = z.strictObject({
  winners: z.number().int().min(1).max(DRAW_MAX_WINNERS),
  requestId: z.string().uuid(),
});
export type DrawInput = z.infer<typeof drawInput>;

/** The number of people an admin typed, or null when it cannot be drawn from this many entrants. */
export function parseWinnerCount(text: string, entrants: number): number | null {
  if (!/^\d{1,3}$/.test(text.trim())) return null;
  const count = Number(text);
  return count >= 1 && count <= Math.min(DRAW_MAX_WINNERS, entrants) ? count : null;
}

/** What happened to a selected account since the draw. */
export function selectionStatus(status: string | null, email: string | null): string {
  if (email === null) return "Account deleted";
  if (status === "approved") return "Approved";
  if (status === "revoked") return "Denied or revoked";
  return "Awaiting your decision";
}
