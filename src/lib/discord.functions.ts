import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import { discordReturn } from "./discord";
import * as discord from "./discord.server";

export const getDiscordState = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth])
  .handler(({ context }) => discord.getDiscordState(context));
export const startDiscord = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((value: unknown) => discordReturn.parse(value))
  .handler(({ context, data }) => discord.startDiscord(context, data));
export const checkDiscord = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .handler(({ context }) => discord.checkDiscord(context));
export const disconnectDiscord = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .handler(({ context }) => discord.disconnectDiscord(context));