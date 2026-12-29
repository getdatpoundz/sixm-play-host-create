import { redirectIfComingSoon } from "@/lib/upcoming";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { useState } from "react";

import { LoadingPanel, Notice } from "@/components/account/Fields";
import { DownloadButton } from "@/components/landing/Buttons";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { SiteHeader } from "@/components/landing/SiteHeader";
import { outlineButton, primaryButton } from "@/components/marketplace/styles";
import { FavouriteButton, useDirectory, useFavourites } from "@/components/servers/directory";
import { MODES, seatLine } from "@/lib/servers";

export const Route = createFileRoute("/servers/$slug")({
  beforeLoad: () => redirectIfComingSoon("/servers"),
  staticData: { sitemap: false },
  // A listing exists only while the server is online, so these pages are not for search engines.
  head: () => ({ meta: [{ title: "Server — SIXM" }, { name: "description", content: "A public SIXM server and how to connect to it." }, { name: "robots", content: "noindex" }] }),
  component: ServerListingPage,
});

function ServerListingPage() {
  const { slug } = Route.useParams();
  const directory = useDirectory(slug);
  const favourites = useFavourites();
  const [copied, setCopied] = useState(false);
  const server = directory.data?.[0];
  const fact = "border border-border bg-card p-4";

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-5 pb-24 pt-28">
        <Link to="/servers" className="eyebrow text-xs text-primary hover:text-foreground">← All servers</Link>
        {directory.isPending ? <LoadingPanel label="Loading server" /> : null}
        {directory.isError ? <div className="mt-6 max-w-xl"><Notice tone="error">This server could not load. Reload the page to try again.</Notice></div> : null}
        {directory.data && !server ? (
          <div className="mt-6 max-w-2xl border border-border bg-card p-6 sm:p-8">
            <h1 className="display text-4xl">Server not listed</h1>
            <p className="mt-3 text-muted-foreground">This server is offline, private or does not exist. Servers are listed only while they are connected and reporting.</p>
            <Link to="/servers" className={`${outlineButton} mt-6`}>Back to servers</Link>
          </div>
        ) : null}
        {server ? (
          <>
            <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4 border-b border-border pb-6">
              <div className="min-w-0">
                <h1 className="headline text-4xl break-words sm:text-6xl">{server.name}</h1>
                <p className="mt-2 font-mono text-sm text-muted-foreground">{[MODES[server.mode].label, server.region, server.language].filter(Boolean).join(" · ")}</p>
              </div>
              <FavouriteButton serverId={server.id} name={server.name} favourites={favourites} />
            </div>
            <div className="mt-8 grid gap-8 [overflow-wrap:anywhere] lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
              <div>
                <p className="whitespace-pre-line text-foreground/85">{server.description || "This server has no description yet."}</p>
                {server.rooms.length ? (
                  <div className="mt-8 overflow-x-auto border border-border">
                    <table className="w-full text-left text-sm">
                      <caption className="sr-only">Rooms. Each room is separate; seats are never added together.</caption>
                      <thead className="eyebrow border-b border-border bg-card text-xs text-muted-foreground">
                        <tr>
                          <th className="p-3 font-normal">Room</th>
                          <th className="p-3 text-right font-normal">Players</th>
                        </tr>
                      </thead>
                      <tbody>
                        {server.rooms.map((room) => (
                          <tr key={room.id} className="border-b border-border last:border-0">
                            <td className="p-3">{room.name}</td>
                            <td className="p-3 text-right font-mono">
                              {room.players} / {room.capacity}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : null}
              </div>
              <aside className="grid content-start gap-3">
                <dl className="grid gap-3">
                  <div className={fact}><dt className="eyebrow text-xs text-muted-foreground">Players</dt><dd className="mt-1 font-mono text-lg">{seatLine(server)}</dd></div>
                  <div className={fact}><dt className="eyebrow text-xs text-muted-foreground">Address</dt><dd className="mt-1 break-all font-mono text-sm">{server.address ?? "Not shared by this server"}</dd></div>
                </dl>
                {server.address ? (
                  <button type="button" className={primaryButton} onClick={() => void navigator.clipboard.writeText(server.address ?? "").then(() => setCopied(true), () => setCopied(false))}>
                    {copied ? "Address copied" : "Copy address"}
                  </button>
                ) : null}
                <DownloadButton size="sm" className="w-full" describedBy="listing-connect" />
                <p id="listing-connect" className="text-sm text-muted-foreground">Paste the address into Direct Connect in the SIXM launcher and confirm the server's fingerprint. The website cannot open the launcher, and public launcher downloads are not open yet.</p>
                {server.discordUrl ? <a href={server.discordUrl} target="_blank" rel="noreferrer" className={outlineButton}>Server Discord <ArrowUpRight className="h-4 w-4" aria-hidden="true" /></a> : null}
              </aside>
            </div>
          </>
        ) : null}
      </main>
      <SiteFooter />
    </div>
  );
}
