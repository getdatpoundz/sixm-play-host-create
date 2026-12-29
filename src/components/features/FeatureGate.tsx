import { Suspense, type ReactNode } from "react";

import { useAuth } from "@/components/account/AuthProvider";
import { LoadingPanel } from "@/components/account/Fields";
import { ComingSoon } from "@/components/landing/ComingSoon";
import { SiteHeader } from "@/components/landing/SiteHeader";
import type { FeatureId } from "@/lib/features";

import { useFeature } from "./useFeatures";

function Loading() {
  return (
    <div className="min-h-svh bg-background pt-16">
      <SiteHeader />
      <LoadingPanel label="Loading" />
    </div>
  );
}

/** Shows a feature page when it is open or the visitor is an admin, and "Coming soon" otherwise. The server checks again. */
export function FeatureGate({ feature, children }: { feature: FeatureId; children: ReactNode }) {
  const { allowed } = useFeature(feature);
  const { status, checkingRole } = useAuth();
  if (allowed) return <Suspense fallback={<Loading />}>{children}</Suspense>;
  if (status === "signedIn" && checkingRole) return <Loading />;
  return <ComingSoon feature={feature} />;
}
