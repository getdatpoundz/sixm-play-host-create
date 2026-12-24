import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import * as profile from "./profile.server";

// Each handler changes only the profile of the verified session account; no user id comes from the client.
export const saveProfileName = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => z.strictObject({ name: z.string().max(64) }).parse(data))
  .handler(({ data, context }) => profile.saveName(context, data.name));

export const setProfileAvatar = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => z.strictObject({ path: z.string().max(120) }).parse(data))
  .handler(({ data, context }) => profile.setAvatar(context, data.path));

export const removeProfileAvatar = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(({ context }) => profile.removeAvatar(context));
