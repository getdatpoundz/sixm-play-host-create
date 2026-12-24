import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import { AVATAR_BUCKET, type Profile } from "@/lib/profile";

export const profileKey = (userId: string | null) => ["profile", userId] as const;

/** The signed-in account's own name and picture, read as that account. */
export function useProfile(userId: string | null) {
  return useQuery({
    queryKey: profileKey(userId),
    enabled: Boolean(userId),
    queryFn: async (): Promise<Profile> => {
      const { data, error } = await supabase
        .from("profiles")
        .select("display_name, avatar_path")
        .eq("user_id", userId ?? "")
        .maybeSingle();
      if (error) throw error;
      return { displayName: data?.display_name ?? null, avatarPath: data?.avatar_path ?? null };
    },
  });
}

/** Pictures are private: they are fetched with the session and shown from memory. */
export function useAvatarUrl(path: string | null) {
  return useQuery({
    queryKey: ["avatar", path],
    enabled: Boolean(path),
    staleTime: Infinity,
    queryFn: async (): Promise<string> => {
      const { data, error } = await supabase.storage.from(AVATAR_BUCKET).download(path ?? "");
      if (error) throw error;
      return URL.createObjectURL(data);
    },
  }).data ?? null;
}
