import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { useAuth } from "@/components/account/AuthProvider";
import { LoadingPanel } from "@/components/account/Fields";

import { outlineButton, primaryButton } from "./styles";

/** Shows its content to signed-in members; the server checks the account again on every request. */
export function RequireAccount({ reason, children }: { reason: string; children: ReactNode }) {
  const { status } = useAuth();
  if (status === "loading") return <LoadingPanel label="Checking your session" />;
  if (status === "signedOut") {
    return (
      <section className="mt-8 max-w-xl border border-border bg-card p-5 sm:p-8">
        <h2 className="display text-2xl">Sign in to continue</h2>
        <p className="mt-3 text-secondary-text">{reason}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/account" className={primaryButton}>
            Sign in
          </Link>
          <Link to="/account" search={{ mode: "signup" }} className={outlineButton}>
            Create an account
          </Link>
        </div>
      </section>
    );
  }
  return <>{children}</>;
}
