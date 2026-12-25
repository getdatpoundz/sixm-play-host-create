import { z } from "zod";

// Shared, client-safe rules for SIXM servers, plans and licenses.
// Capacity figures follow the SIXM 0.20.65 integration reference: they are configuration limits, not benchmarks.

export type FeatureStatus = "Live" | "In testing" | "Preview" | "Planned" | "Unavailable";

export const MODES = {
  rp: { label: "SIXM RP", min: 2, max: 32, note: "2 to 32 seats. Active and reserved seats are counted separately." },
  freeroam: { label: "Free Roam", min: 2, max: 32, note: "2 to 32 seats per world. Rooms are independent and never added together." },
  duo: { label: "Private Duo", min: 2, max: 2, note: "Always 2 seats." },
  squad: { label: "Squad", min: 4, max: 4, note: "Always 4 seats." },
} as const;
export type ServerMode = keyof typeof MODES;
export const MODE_IDS = Object.keys(MODES) as ServerMode[];

export function isMode(value: unknown): value is ServerMode {
  return typeof value === "string" && Object.hasOwn(MODES, value);
}

/** Highest seat count any current SIXM mode supports. */
export const RUNTIME_MAX_SEATS = 32;

export const LICENSE_PREFIX = "sixm_live_";
export const LICENSE_PATTERN = /^sixm_live_[0-9a-f]{40}$/;

/** Seats a server can really offer: the lowest of the plan limit, the mode limit and the configured seats. */
export function effectiveCapacity(planSlots: number, mode: ServerMode, configuredSeats: number): number {
  return Math.max(0, Math.min(planSlots, MODES[mode].max, configuredSeats));
}

export function seatsProblem(mode: ServerMode, seats: number): string | null {
  const { min, max, label } = MODES[mode];
  if (!Number.isInteger(seats)) return "Seats must be a whole number.";
  if (seats < min || seats > max) {
    return min === max ? `${label} always has ${min} seats.` : `${label} supports ${min} to ${max} seats.`;
  }
  return null;
}

export function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
}

const SLUG = /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/;
const DISCORD_INVITE = /^https:\/\/(discord\.gg|discord\.com\/invite)\/[A-Za-z0-9-]{2,32}$/;

const details = {
  name: z.string().trim().min(3, "Give the server a name of at least 3 characters.").max(60, "Keep the name under 60 characters."),
  description: z.string().trim().max(2000, "Keep the description under 2,000 characters."),
  mode: z.enum(["rp", "freeroam", "duo", "squad"]),
  region: z.string().trim().max(40, "Keep the region under 40 characters."),
  language: z.string().trim().max(40, "Keep the language under 40 characters."),
  seats: z.number().int("Seats must be a whole number."),
  discordUrl: z
    .string()
    .trim()
    .refine((value) => value === "" || DISCORD_INVITE.test(value), "Use a Discord invite link such as https://discord.gg/yourserver."),
};

const seatsFitMode = (value: { mode: ServerMode; seats: number }, ctx: z.RefinementCtx) => {
  const problem = seatsProblem(value.mode, value.seats);
  if (problem) ctx.addIssue({ code: "custom", path: ["seats"], message: problem });
};

export const serverDetailsSchema = z.strictObject(details).superRefine(seatsFitMode);
export const newServerSchema = z
  .strictObject({
    ...details,
    slug: z.string().trim().regex(SLUG, "Use 3 to 40 lowercase letters, numbers and hyphens for the address name."),
  })
  .superRefine(seatsFitMode);

export type ServerDetails = z.infer<typeof serverDetailsSchema>;
export type NewServer = z.infer<typeof newServerSchema>;

export type Plan = {
  id: string;
  name: string;
  priceCents: number;
  slotLimit: number;
  slotsOpenEnded: boolean;
  /** null: the owner has not decided this limit yet. */
  licenseLimit: number | null;
  publicListing: boolean;
  purchasable: boolean;
};

export const planEditSchema = z.strictObject({
  id: z.string().regex(/^[a-z]{3,20}$/),
  priceCents: z.number().int().min(0).max(10_000_000),
  slotLimit: z.number().int().min(2).max(4096),
  licenseLimit: z.number().int().min(1).max(1000).nullable(),
});
export type PlanEdit = z.infer<typeof planEditSchema>;

export function formatPrice(cents: number): string {
  if (cents === 0) return "$0";
  return `$${cents % 100 === 0 ? cents / 100 : (cents / 100).toFixed(2)}`;
}

export function slotLabel(plan: Pick<Plan, "slotLimit" | "slotsOpenEnded">): string {
  return `${plan.slotLimit}${plan.slotsOpenEnded ? "+" : ""}`;
}

/** Slot entitlements above what the current runtime supports are sold as planned, never as available. */
export function slotStatus(plan: Pick<Plan, "slotLimit">): FeatureStatus {
  return plan.slotLimit > RUNTIME_MAX_SEATS ? "Planned" : "Live";
}

/** A plan can be chosen only when it is free; paid plans wait for billing. */
export function planSelectable(plan: Pick<Plan, "priceCents" | "purchasable">): boolean {
  return plan.purchasable && plan.priceCents === 0;
}

export type ServerSummary = {
  id: string;
  slug: string;
  name: string;
  mode: ServerMode;
  seats: number;
  capacity: number;
  planName: string;
  createdAt: string;
};

export type ServerDetail = ServerSummary & {
  description: string;
  region: string;
  language: string;
  discordUrl: string;
  licenseHint: string | null;
  licenseIssuedAt: string | null;
};

export type DashboardData = {
  servers: ServerSummary[];
  serverLimit: number;
  planName: string;
  publishedScripts: number;
  libraryScripts: number;
  isAdmin: boolean;
};

export function maskedLicense(hint: string | null): string {
  return hint ? `${LICENSE_PREFIX}${"•".repeat(12)}${hint}` : "No license issued";
}
