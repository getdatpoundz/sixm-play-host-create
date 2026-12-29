import { featureHead } from "@/lib/features";
import { FeatureGate } from "@/components/features/FeatureGate";
import { AdminTag } from "@/components/features/AdminTag";
import { useFeature } from "@/components/features/useFeatures";
import { Link, createFileRoute } from "@tanstack/react-router";
import { Star } from "lucide-react";

import { LoadingPanel, Notice } from "@/components/account/Fields";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { SiteHeader } from "@/components/landing/SiteHeader";
import { fieldClass, labelClass, outlineButton, primaryButton } from "@/components/marketplace/styles";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { pageHead } from "@/lib/seo";
import { FavouriteButton, useDirectory, useFavourites } from "@/components/servers/directory";
import { MODES, MODE_IDS, isMode, seatLine } from "@/lib/servers";

type Search = { q?: string; mode?: string; saved?: boolean };

export const Route = createFileRoute("/servers/")({
  staticData: { sitemap: true },
  validateSearch: (search: Record<string, unknown>): Search => ({
    ...(typeof search["q"] === "string" && search["q"] ? { q: search["q"].slice(0, 60) } : {}),
    ...(typeof search["mode"] === "string" && search["mode"] ? { mode: search["mode"] } : {}),
    ...(search["saved"] === true || search["saved"] === "true" ? { saved: true } : {}),
  }),
  head: ({ match }) =>
    featureHead(
      "server_browser",
      match.context.features.server_browser,
      pageHead({
          title: "SIXM Servers — Public GTA 6 Multiplayer Servers",
          description:
            "Public SIXM servers for GTA 6 (GTA VI) that are online right now. Public servers are not open yet.",
          path: "/servers",
        }),
    ),
  component: () => (
    <FeatureGate feature="server_browser">
      <ServersPage />
    </FeatureGate>
  ),
});

function ServersPage() {
  const hosting = useFeature("server_hosting");
  const docs = useFeature("documentation");
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const directory = useDirectory();
  const favourites = useFavourites();
  const mode = isMode(search.mode) ? search.mode : null;
  const query = (search.q ?? "").trim().toLowerCase();
  const all = directory.data ?? [];
  const shown = all.filter(
    (server) =>
      (!mode || server.mode === mode) &&
      (!search.saved || favourites.ids.includes(server.id)) &&
      (!query || `${server.name} ${server.region} ${server.language}`.toLowerCase().includes(query)),
  );
  const set = (patch: Search) => void navigate({ to: ".", search: (previous) => ({ ...previous, ...patch }), replace: true });

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="site-width pb-20 pt-28">
        <p className="marker text-sm text-secondary-text">Server directory</p>
        <h1 className="headline mt-3 text-5xl sm:text-6xl">Public servers<AdminTag feature="server_browser" /></h1>
        <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
          This directory shows SIXM servers while they’re connected and reporting their status.
        </p>

        <form
          role="search"
          onSubmit={(event) => event.preventDefault()}
          className="mt-8 flex flex-col gap-4 border-y border-border py-6 sm:flex-row sm:items-end"
        >
          <div className="grid min-w-0 gap-2 sm:flex-1">
            <Label htmlFor="server-search" className={labelClass}>Search</Label>
            <Input id="server-search" type="search" maxLength={60} placeholder="Name, region or language" value={search.q ?? ""} onChange={(event) => set({ q: event.target.value })} className={`${fieldClass} h-12`} />
          </div>
          <div className="grid gap-2 sm:w-52">
            <Label htmlFor="server-mode-filter" className={labelClass}>Mode</Label>
            <Select value={mode ?? "all"} onValueChange={(next) => set({ mode: next === "all" ? "" : next })}>
              <SelectTrigger id="server-mode-filter" className={`${fieldClass} h-12`}><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All modes</SelectItem>
                {MODE_IDS.map((id) => (
                  <SelectItem key={id} value={id}>
                    {MODES[id].label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {favourites.signedIn ? (
            <button type="button" aria-pressed={search.saved === true} onClick={() => set({ saved: !search.saved })} className={`${search.saved ? primaryButton : outlineButton} h-12 px-4 py-0`}>
              <Star className="h-4 w-4" aria-hidden="true" /> Saved
            </button>
          ) : null}
        </form>

        <section aria-label="Online servers" className="mt-8">
          {directory.isPending ? <LoadingPanel label="Loading servers" /> : null}
          {directory.isError ? <div className="max-w-xl"><Notice tone="error">The server list could not load. Reload the page to try again.</Notice></div> : null}
          {directory.data && shown.length ? (
            <ul className="grid gap-2">
              {shown.map((server) => (
                <li key={server.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border border-border bg-card p-4 sm:p-5">
                  <div className="min-w-0">
                    <h2 className="display truncate text-2xl"><Link to="/servers/$slug" params={{ slug: server.slug }} className="hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring">{server.name}</Link></h2>
                    <p className="mt-1 truncate font-mono text-xs text-muted-foreground">{[MODES[server.mode].label, server.region, server.language].filter(Boolean).join(" · ")}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <p className="font-mono text-sm" aria-label={`${server.players} playing, ${server.reserved} reserved, ${server.capacity} seats`}>{seatLine(server)}</p>
                    <FavouriteButton serverId={server.id} name={server.name} favourites={favourites} />
                  </div>
                </li>
              ))}
            </ul>
          ) : null}
          {directory.data && !shown.length ? (
            <div className="rounded-xl border border-border bg-surface p-6 sm:p-8">
              {all.length ? (
                <p className="text-muted-foreground">No online server matches these filters.</p>
              ) : (
                <>
                  <h2 className="display text-3xl">No servers online</h2>
                  <p className="mt-3 max-w-2xl text-secondary-text">
                    Public servers haven’t opened yet. You’ll see them here when multiplayer is
                    ready.
                  </p>
                  <div className="mt-6 flex flex-wrap gap-3">
                    {hosting.allowed ? (
                      <Link to="/server-hosting" className={primaryButton}>
                        Host a server<AdminTag feature="server_hosting" />
                      </Link>
                    ) : null}
                    {docs.allowed ? <Link to="/docs" hash="join-server" className={outlineButton}>How joining will work</Link> : null}
                  </div>
                </>
              )}
            </div>
          ) : null}
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
