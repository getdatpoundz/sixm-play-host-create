import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Plan } from "@/lib/servers";

export const plansKey = ["membership-plans"] as const;

/** The public plan list, as set by the SIXM admin. */
export function usePlans() {
  return useQuery({
    queryKey: plansKey,
    queryFn: async (): Promise<Plan[]> => {
      const { data, error } = await supabase
        .from("membership_plans")
        .select("id, name, price_cents, slot_limit, slots_open_ended, license_limit, public_listing, purchasable")
        .order("sort");
      if (error) throw error;
      return (data ?? []).map((row) => ({
        id: row.id,
        name: row.name,
        priceCents: row.price_cents,
        slotLimit: row.slot_limit,
        slotsOpenEnded: row.slots_open_ended,
        licenseLimit: row.license_limit,
        publicListing: row.public_listing,
        purchasable: row.purchasable,
      }));
    },
  });
}
