import { redirect } from "@tanstack/react-router";

import { pageHead } from "@/lib/seo";

// Keep the existing screens and loaders available for the public launch.
export const betaSignupOnly = true;

export const upcomingSections = {
  "/docs": {
    name: "Documentation",
    description: "We’ll publish setup guides here as SIXM gets closer to public testing.",
  },
  "/marketplace": {
    name: "Marketplace",
    description: "Script publishing, downloads and your library will open with the marketplace.",
  },
  "/servers": {
    name: "Servers",
    description:
      "Our goal for the beta is one official SIXM community server where everyone can test together. The public directory will follow.",
  },
} as const;

export type UpcomingPath = keyof typeof upcomingSections;

export const upcomingPaths = Object.keys(upcomingSections) as UpcomingPath[];

export function upcomingHead(path: UpcomingPath) {
  const { name, description } = upcomingSections[path];
  const head = pageHead({ title: name + " coming soon — SIXM", description, path });
  return { ...head, meta: [...head.meta, { name: "robots", content: "noindex" }] };
}

// Redirect old bookmarks before loading a script, server, or account-specific data.
export function redirectIfComingSoon(path: UpcomingPath) {
  if (betaSignupOnly) throw redirect({ to: path, replace: true });
}
