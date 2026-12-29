import type { FeatureId } from "@/lib/features";

import { useFeature } from "./useFeatures";

/** A discreet "(Admin)" next to a feature's name. It disappears when that feature opens to everyone. */
export function AdminTag({ feature }: { feature: FeatureId }) {
  if (!useFeature(feature).adminOnly) return null;
  return (
    <>
      {" "}
      <span className="whitespace-nowrap text-[max(0.75rem,0.45em)] font-normal opacity-70">(Admin)</span>
    </>
  );
}
