import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Star } from "lucide-react";

import { useAuth } from "@/components/account/AuthProvider";
import { supabase } from "@/integrations/supabase/client";
import { parseRooms } from "@/lib/agent";
import { parseDirectory } from "@/lib/servers";
import { getFavourites, setFavourite } from "@/lib/servers.functions";

/** Public servers that are connected and reporting right now. The database returns approved fields only. */
export function useDirectory(slug?: string) {
  return useQuery({
    queryKey: ["servers", "directory", slug ?? null],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("server_directory", slug ? { p_slug: slug } : {});
      if (error) throw new Error("directory unavailable");
      return parseDirectory(data, parseRooms);
    },
    refetchInterval: 30_000,
  });
}

export function useFavourites() {
  const { status } = useAuth();
  const signedIn = status === "signedIn";
  const queryClient = useQueryClient();
  const list = useQuery({ queryKey: ["servers", "favourites"], enabled: signedIn, queryFn: useServerFn(getFavourites) });
  const change = useMutation({ mutationFn: useServerFn(setFavourite), onSuccess: () => queryClient.invalidateQueries({ queryKey: ["servers", "favourites"] }) });
  const ids = signedIn ? (list.data ?? []) : [];
  return { signedIn, ids, busy: change.isPending, toggle: (serverId: string) => change.mutate({ data: { serverId, on: !ids.includes(serverId) } }) };
}

export function FavouriteButton({ serverId, name, favourites }: { serverId: string; name: string; favourites: ReturnType<typeof useFavourites> }) {
  if (!favourites.signedIn) return null;
  const on = favourites.ids.includes(serverId);
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? `Remove ${name} from saved servers` : `Save ${name}`}
      disabled={favourites.busy}
      onClick={() => favourites.toggle(serverId)}
      className="inline-flex h-10 w-10 shrink-0 items-center justify-center border border-foreground/30 transition-colors hover:border-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
    >
      <Star aria-hidden="true" className={`h-4 w-4 ${on ? "fill-primary text-primary" : ""}`} />
    </button>
  );
}
