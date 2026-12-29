import { Navigate } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { useAuth } from "@/components/account/AuthProvider";
import { LoadingPanel } from "@/components/account/Fields";

/** Do not mount restricted pages or their data queries until the account role is known. */
export function RequireAdmin({ children }: { children: ReactNode }) {
  const { isAdmin, checkingRole } = useAuth();
  if (checkingRole) return <LoadingPanel label="Checking your session" />;
  if (!isAdmin) return <Navigate to="/" replace />;
  return <>{children}</>;
}
