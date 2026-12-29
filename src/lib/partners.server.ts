import { notifyOwner } from "@lovable.dev/email-js";

import { supabaseAdmin } from "@/integrations/supabase/client.server";

import type { ActionResult } from "./marketplace";
import { isAdmin, type Caller } from "./marketplace.server";
import {
  PARTNER_PAGE_SIZE,
  PARTNER_TYPES,
  isPartnerStatus,
  isPartnerType,
  partnerSchema,
  type PartnerList,
  type PartnerStatus,
} from "./partners";

const fail = (error: string) => ({ ok: false as const, error });

/** Stores the enquiry, then emails the project's owner. A filled trap field is a bot: stored, not emailed. */
export async function submitPartner(input: unknown, trap: string): Promise<ActionResult> {
  const parsed = partnerSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check the form.");
  const value = parsed.data;
  const id = crypto.randomUUID();
  const { error } = await supabaseAdmin.from("partner_inquiries").insert({ id, ...value, link: value.link || null });
  if (error) {
    console.error("partner_inquiries insert", error.code);
    return fail("Your enquiry could not be sent. Try again.");
  }
  if (trap) return { ok: true };
  await notifyOwner(
    {
      subject: "New SIXM partnership enquiry",
      text: `Type: ${PARTNER_TYPES[value.kind].label}\nName: ${value.name}\nEmail: ${value.email}\nCommunity or channel: ${value.community}\nLink: ${value.link || "None"}\n\n${value.message}`,
      replyTo: value.email,
    },
    { apiKey: process.env["LOVABLE_API_KEY"], idempotencyKey: `partner-${id}` },
  );
  return { ok: true };
}

export async function listPartners(caller: Caller, input: { page: number }): Promise<PartnerList | null> {
  if (!(await isAdmin(caller))) return null;
  const page = Math.max(1, Math.min(10000, Math.floor(input.page) || 1));
  const from = (page - 1) * PARTNER_PAGE_SIZE;
  const [total, rows] = await Promise.all([
    supabaseAdmin.from("partner_inquiries").select("id", { count: "exact", head: true }),
    supabaseAdmin
      .from("partner_inquiries")
      .select("id, name, email, kind, community, link, message, status, created_at")
      .order("created_at", { ascending: false })
      .order("id")
      .range(from, from + PARTNER_PAGE_SIZE - 1),
  ]);
  if (total.error || rows.error) throw new Error("Could not load partner enquiries");
  return {
    page,
    total: total.count ?? 0,
    items: rows.data.map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      kind: isPartnerType(row.kind) ? row.kind : "server_owner",
      community: row.community,
      link: row.link,
      message: row.message,
      status: isPartnerStatus(row.status) ? row.status : "new",
      createdAt: row.created_at,
    })),
  };
}

export async function setPartnerStatus(caller: Caller, input: { id: string; status: PartnerStatus }): Promise<ActionResult> {
  if (!(await isAdmin(caller))) return fail("Only SIXM admins can do that.");
  const { data, error } = await supabaseAdmin
    .from("partner_inquiries")
    .update({ status: input.status, updated_at: new Date().toISOString(), updated_by: caller.userId })
    .eq("id", input.id)
    .select("id");
  if (error || !data.length) return fail("The status could not be saved. Try again.");
  return { ok: true };
}
