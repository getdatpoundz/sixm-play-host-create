import { FileCode2, FolderGit2, Library, Search, Server, Users } from "lucide-react";
import type { ReactNode } from "react";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

function PreviewRow({ icon: Icon, title, text, meta }: {
  icon: typeof Server;
  title: string;
  text: string;
  meta: string;
}) {
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 border-b border-border px-4 py-5 last:border-b-0 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:px-6">
      <span className="flex h-11 w-11 items-center justify-center border border-border text-primary">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="font-semibold">{title}</p>
        <p className="mt-1 text-sm text-muted-foreground">{text}</p>
      </div>
      <span className="eyebrow col-start-2 text-xs text-muted-foreground sm:col-start-auto">{meta}</span>
    </div>
  );
}

function ServerPreview() {
  return (
    <div>
      <div className="flex items-center gap-3 border-b border-border px-5 py-4 text-muted-foreground">
        <Search className="h-4 w-4" aria-hidden="true" />
        <span className="text-sm">Search public servers</span>
      </div>
      <PreviewRow icon={Server} title="Public server browser" text="Free Roam communities will be discovered here." meta="Coming next" />
      <PreviewRow icon={Users} title="Play with friends" text="Find your friends and join the same session." meta="Planned" />
      <div className="px-5 py-10 text-center sm:px-8 sm:py-14">
        <p className="display text-4xl text-foreground/35">Your next session starts here.</p>
        <p className="mt-3 text-sm text-muted-foreground">No live servers are shown in this interface preview.</p>
      </div>
    </div>
  );
}

function LibraryPreview() {
  return (
    <div>
      <div className="border-b border-border px-5 py-5 sm:px-6">
        <p className="eyebrow text-primary">Connected to your SIXM account</p>
      </div>
      <PreviewRow icon={Library} title="Your script library" text="Keep the community releases you download in one place." meta="Available" />
      <PreviewRow icon={FolderGit2} title="Creator submissions" text="Manage your listings and submit new versions for review." meta="Available" />
      <div className="px-5 py-10 sm:px-8 sm:py-14">
        <p className="max-w-md text-lg text-muted-foreground">
          Free scripts and creator submissions are already available on the website. Launcher integration is part of the platform vision.
        </p>
      </div>
    </div>
  );
}

function ImportPreview() {
  return (
    <div>
      <div className="grid gap-4 p-5 sm:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)] sm:p-8">
        <div className="flex min-h-48 flex-col items-center justify-center border border-dashed border-foreground/30 p-6 text-center">
          <FileCode2 className="h-9 w-9 text-primary" aria-hidden="true" />
          <p className="mt-4 font-mono text-sm">server.cfg</p>
          <p className="mt-2 text-sm text-muted-foreground">Read your existing setup</p>
        </div>
        <div className="border border-border">
          <PreviewRow icon={FolderGit2} title="Dependencies" text="Identify what needs attention." meta="Review" />
          <PreviewRow icon={Server} title="Resources" text="See what may need adapting." meta="Review" />
          <PreviewRow icon={FileCode2} title="Compatibility report" text="A guide, not automatic conversion." meta="In testing" />
        </div>
      </div>
    </div>
  );
}

// Replace a mock with a real screenshot by adding `screenshot` to that tab.
const tabs: { value: string; label: string; eyebrow: string; text: string; mock: ReactNode; screenshot?: string }[] = [
  {
    value: "servers",
    label: "Servers",
    eyebrow: "Public multiplayer / Next",
    text: "A clear home for public communities and playing together. Public servers open after the current networking work.",
    mock: <ServerPreview />,
  },
  {
    value: "library",
    label: "Script library",
    eyebrow: "Marketplace / Available on the website",
    text: "One account connects your downloaded scripts and creator submissions. Free marketplace features are available now.",
    mock: <LibraryPreview />,
  },
  {
    value: "import",
    label: "FiveM import",
    eyebrow: "Server tools / In testing",
    text: "The import tool reads server.cfg and flags dependencies and resources to review. Automatic compatibility is not promised.",
    mock: <ImportPreview />,
  },
];

export function LauncherShowcase() {
  return (
    <section id="launcher" aria-labelledby="launcher-title" className="px-4 py-16 sm:px-6 sm:py-24">
      <div className="mx-auto max-w-[88rem]">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(18rem,0.75fr)] lg:items-end">
          <div>
            <p className="eyebrow text-primary">SIXM Launcher / Interface Preview</p>
            <h2 id="launcher-title" className="display mt-4 max-w-4xl text-5xl sm:text-7xl">
              Your world. One starting point.
            </h2>
          </div>
          <p className="max-w-lg text-lg text-muted-foreground lg:justify-self-end">
            The launcher is complete. These illustrated screens show the product direction; they are not live feature demonstrations.
          </p>
        </div>

        <Tabs defaultValue="servers" className="mt-10 grid gap-5 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-8">
          <TabsList
            aria-label="Launcher interface previews"
            className="flex h-auto w-full justify-start gap-1 overflow-x-auto rounded-none bg-transparent p-0 lg:flex-col lg:items-stretch lg:overflow-visible"
          >
            {tabs.map((tab, index) => (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                className="eyebrow shrink-0 justify-start gap-4 rounded-none border-b-2 border-transparent px-4 py-4 text-sm text-muted-foreground hover:text-foreground data-[state=active]:border-primary data-[state=active]:bg-card data-[state=active]:text-primary data-[state=active]:shadow-none lg:border-b-0 lg:border-l-2 lg:px-5 lg:py-6 lg:text-base"
              >
                <span className="hidden font-mono text-xs tracking-normal lg:inline">0{index + 1}</span>
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>

          <div className="min-w-0">
            {tabs.map((tab) => (
              <TabsContent key={tab.value} value={tab.value} className="mt-0">
                <figure>
                  <div className="border border-border bg-surface">
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-border px-4 py-3 sm:px-5">
                      <p className="eyebrow truncate text-xs text-muted-foreground">SIXM / {tab.label}</p>
                      <span className="eyebrow border border-primary/60 px-2 py-1 text-[0.65rem] text-primary sm:text-xs">Interface Preview</span>
                    </div>
                    {tab.screenshot ? (
                      <img src={tab.screenshot} alt={`SIXM Launcher: ${tab.label}`} loading="lazy" className="aspect-video w-full object-cover" />
                    ) : (
                      <div role="img" aria-label={`Illustrative preview of the ${tab.label} screen`} className="min-h-80 bg-background">
                        {tab.mock}
                      </div>
                    )}
                  </div>
                  <figcaption className="mt-5 grid gap-2 sm:grid-cols-[13rem_minmax(0,1fr)] sm:gap-6">
                    <p className="eyebrow text-xs text-primary">{tab.eyebrow}</p>
                    <p className="max-w-2xl text-muted-foreground">{tab.text}</p>
                  </figcaption>
                </figure>
              </TabsContent>
            ))}
          </div>
        </Tabs>
      </div>
    </section>
  );
}
