import type { QueryClient } from "@tanstack/react-query";
import { rootRouteId, useRouteContext } from "@tanstack/react-router";

import { useAuth } from "@/components/account/AuthProvider";
import { ALL_CLOSED, type FeatureAccess, type FeatureId } from "@/lib/features";
import { getFeatureAccess } from "@/lib/features.functions";

export const featuresKey = ["features"] as const;

/** Loaded once by the root route for every page. When it cannot load, everything stays closed. */
export async function loadFeatures(queryClient: QueryClient): Promise<FeatureAccess> {
  try {
    return await queryClient.fetchQuery({ queryKey: featuresKey, queryFn: () => getFeatureAccess(), staleTime: 60_000 });
  } catch {
    return ALL_CLOSED;
  }
}

export function useFeatures(): FeatureAccess {
  return useRouteContext({ from: rootRouteId, select: (context) => context.features as FeatureAccess | undefined }) ?? ALL_CLOSED;
}

/** `allowed`: this person can use it. `adminOnly`: they can only because they are an admin. */
export function useFeature(feature: FeatureId): { allowed: boolean; adminOnly: boolean } {
  const isPublic = useFeatures()[feature];
  const { isAdmin } = useAuth();
  return { allowed: isPublic || isAdmin, adminOnly: !isPublic && isAdmin };
}
