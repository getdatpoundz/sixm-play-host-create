import { useAuth } from "@/components/account/AuthProvider";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";

import { SectionHeading } from "@/components/landing/SectionHeading";

const paths = [
  {
    label: "Play",
    status: "In development",
    text: "Free Roam is the first goal. Meet friends, find each other on the map and drive together.",
    to: "/account",
    action: "Create account",
  },
  {
    label: "Host (admin)",
    status: "Registration open",
    text: "Register your server and get a license. Running it requires the development build.",
    to: "/server-hosting",
    action: "Explore hosting (admin)",
  },
  {
    label: "Create",
    status: "Available now",
    text: "Share free scripts with the community. SIXM reviews each script and release before listing it.",
    to: "/marketplace/publish",
    action: "Publish a script",
  },
] as const;

export function AudiencePaths() {
  const { isAdmin, status: authStatus } = useAuth();
  return (
    <section id="platform" aria-labelledby="platform-title" className="site-width py-16 sm:py-20">
      <SectionHeading id="platform-title" eyebrow="Platform" title="Where to start with SIXM" />
      <div className="mt-10">
        {paths
          .filter((path) => path.to !== "/server-hosting" || isAdmin)
          .map(({ label, status, text, to, action }) => (
            <article
              key={label}
              className="grid gap-4 border-t border-border py-8 md:grid-cols-[1fr_2fr_auto] md:items-center md:gap-8"
            >
              <div>
                <h3 className="headline text-4xl sm:text-5xl">{label}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{status}</p>
              </div>
              <p className="max-w-lg leading-relaxed text-secondary-text">{text}</p>
              <Link
                to={to}
                search={to === "/account" && authStatus !== "signedIn" ? { mode: "signup" } : {}}
                className="inline-flex items-center gap-2 py-2 font-medium transition-colors hover:text-primary"
              >
                {to === "/account" && authStatus === "signedIn" ? "Your account" : action}{" "}
                <ArrowUpRight aria-hidden="true" />
              </Link>
            </article>
          ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-6 rounded-xl bg-card p-6 sm:p-8">
        <div>
          <h3 className="display text-2xl">Script marketplace</h3>
          <p className="mt-2 text-secondary-text">
            Browse approved community scripts for free. Paid scripts are planned for later.
          </p>
        </div>
        <Link
          to="/marketplace"
          className="inline-flex items-center gap-2 rounded-md border border-input px-4 py-3 font-medium hover:bg-accent"
        >
          Explore scripts <ArrowUpRight aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
