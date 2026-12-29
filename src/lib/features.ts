import { pageHead } from "@/lib/seo";

/** Platform features that open to the public one at a time. Until then only admins can use them. */
export const FEATURES = {
  marketplace: {
    name: "Marketplace",
    path: "/marketplace",
    description: "Script publishing, downloads and your library will open with the marketplace.",
  },
  server_hosting: {
    name: "Server Hosting",
    path: "/server-hosting",
    description: "Server registration, licenses and management tools will open with hosting.",
  },
  server_browser: {
    name: "Server Browser",
    path: "/servers",
    description:
      "Our goal for the beta is one official SIXM community server where everyone can test together. The public directory will follow.",
  },
  documentation: {
    name: "Documentation",
    path: "/docs",
    description: "We’ll publish setup guides here as SIXM gets closer to public testing.",
  },
  developer_tools: {
    name: "Developer Tools",
    path: "/developers",
    description:
      "The FiveM compatibility checker and technical references for server developers will open here.",
  },
  public_download: {
    name: "Public Download",
    path: "/download",
    description:
      "The Windows launcher will be available to everyone here. Private beta downloads stay with approved testers.",
  },
} as const;

export type FeatureId = keyof typeof FEATURES;
/** True for every feature that is open to everyone. */
export type FeatureAccess = Record<FeatureId, boolean>;

export const FEATURE_IDS = Object.keys(FEATURES) as FeatureId[];

/** Anything unknown or missing counts as closed. */
export function parseFeatureAccess(rows: { feature: string; is_public: boolean }[] | null | undefined): FeatureAccess {
  const open = new Set((rows ?? []).filter((row) => row.is_public === true).map((row) => row.feature));
  return {
    marketplace: open.has("marketplace"),
    server_hosting: open.has("server_hosting"),
    server_browser: open.has("server_browser"),
    documentation: open.has("documentation"),
    developer_tools: open.has("developer_tools"),
    public_download: open.has("public_download"),
  };
}

export const ALL_CLOSED: FeatureAccess = parseFeatureAccess([]);

/** Head tags for a feature page: the page's own once open, a noindex "coming soon" head before that. */
export function featureHead(feature: FeatureId, isPublic: boolean | undefined, openHead: ReturnType<typeof pageHead>) {
  if (isPublic) return openHead;
  const { name, path, description } = FEATURES[feature];
  const head = pageHead({ title: `${name} coming soon — SIXM`, description, path });
  return { ...head, meta: [...head.meta, { name: "robots", content: "noindex" }] };
}

/** Leaves the pages of closed features out of the sitemap. */
export function openSitemapPaths(paths: string[], access: FeatureAccess): string[] {
  const closed = new Set<string>(FEATURE_IDS.filter((id) => !access[id]).map((id) => FEATURES[id].path));
  return paths.filter((path) => !closed.has(path.replace(/\/$/, "")));
}
