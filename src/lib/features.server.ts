import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getRequestHeader } from "@tanstack/react-start/server";

import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Database } from "@/integrations/supabase/types";

import { parseFeatureAccess, type FeatureAccess, type FeatureId } from "./features";
import type { ActionResult } from "./marketplace";

type Db = SupabaseClient<Database>;

/** The bearer token sent with this request, if any. The database verifies it. */
export function requestToken(): string | null {
  const header = getRequestHeader("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  return token.split(".").length === 3 ? token : null;
}

/** Reads as the token's account, or as a visitor without one, so database access rules always apply. */
export function readClient(token: string | null = null): Db {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("The SIXM backend is not configured");
  return createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        headers.delete("Authorization");
        if (token) headers.set("Authorization", `Bearer ${token}`);
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
}

/** Asks the database as the caller. Any failure means no access. */
export async function featureAllowed(client: Pick<Db, "rpc">, feature: FeatureId): Promise<boolean> {
  const { data, error } = await client.rpc("feature_allowed", { _feature: feature });
  return !error && data === true;
}

export async function loadFeatureAccess(): Promise<FeatureAccess> {
  const { data, error } = await readClient()
    .from("feature_access")
    .select("feature, is_public")
    .abortSignal(AbortSignal.timeout(4000));
  if (error) console.error("feature_access", error.message);
  return parseFeatureAccess(error ? null : data);
}

const SET_ERRORS: Record<string, string> = {
  forbidden: "Only SIXM admins can do that.",
  no_file: "Choose a public launcher file before opening the download.",
};

/** The database checks the admin role again and writes the change and its log entry together. */
export async function setFeatureAccess(
  caller: { userId: string; email: string },
  input: { feature: FeatureId; isPublic: boolean },
): Promise<ActionResult> {
  const { data, error } = await supabaseAdmin.rpc("feature_access_set", {
    _admin: caller.userId,
    _email: caller.email,
    _feature: input.feature,
    _public: input.isPublic,
  });
  if (error) console.error("feature_access_set", error.message);
  if (!error && data === "ok") return { ok: true };
  return { ok: false, error: SET_ERRORS[data ?? ""] ?? "The change could not be saved. Try again." };
}
