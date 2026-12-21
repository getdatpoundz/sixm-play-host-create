import { Check, Copy, Loader, Search, Star } from "lucide-react";
import type { ReactNode } from "react";

import { SectionHeading } from "@/components/landing/SectionHeading";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

function Row({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-b border-border px-4 py-3.5 last:border-b-0",
        className,
      )}
    >
      {children}
    </div>
  );
}

function Pill({ children, active = false }: { children: ReactNode; active?: boolean }) {
  return (
    <span
      className={cn(
        "eyebrow border px-2.5 py-1 text-xs",
        active ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground",
      )}
    >
      {children}
    </span>
  );
}

function ServerBrowserMock() {
  const rows = [
    { name: "Local test environment", tag: "Free roam sandbox · This PC", fav: true },
    { name: "Private room", tag: "Invite only · Friends", fav: true },
    { name: "Roleplay test build", tag: "Test environment", fav: false },
  ];
  return (
    <div className="grid gap-4">
      <div className="flex items-center gap-3 border border-border bg-background px-4 py-3 text-sm text-muted-foreground">
        <Search className="h-4 w-4 shrink-0" /> Search test environments
      </div>
      <div className="flex flex-wrap gap-2">
        <Pill active>All</Pill>
        <Pill>Favorites</Pill>
        <Pill>Local</Pill>
        <Pill>Test</Pill>
      </div>
      <div className="border border-border bg-card">
        {rows.map((row) => (
          <Row key={row.name}>
            <div className="min-w-0">
              <p className="truncate font-semibold">{row.name}</p>
              <p className="truncate text-sm text-muted-foreground">{row.tag}</p>
            </div>
            <Star
              className={cn("h-4 w-4", row.fav ? "fill-primary text-primary" : "text-muted-foreground")}
            />
          </Row>
        ))}
      </div>
    </div>
  );
}

function FriendsMock() {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="border border-border bg-card p-5">
        <p className="eyebrow text-xs text-muted-foreground">Your private room</p>
        <p className="display mt-4 text-4xl text-primary">7K4Q-92XM</p>
        <p className="mt-2 text-sm text-muted-foreground">Share this invitation code with a friend.</p>
        <p className="eyebrow mt-5 inline-flex items-center gap-2 bg-foreground px-3 py-2 text-xs text-background">
          <Copy className="h-3.5 w-3.5" /> Copy code
        </p>
      </div>
      <div className="border border-border bg-card p-5">
        <p className="eyebrow text-xs text-muted-foreground">Join a friend</p>
        <p className="mt-4 border border-border bg-background px-4 py-3 font-mono text-sm text-muted-foreground">
          Enter invitation code
        </p>
        <p className="eyebrow mt-5 inline-flex border border-border px-3 py-2 text-xs">Join room</p>
      </div>
    </div>
  );
}

function SetupMock() {
  const checks = [
    { label: "GTA VI installation found", state: "done" },
    { label: "Game compatibility check", state: "done" },
    { label: "Separate game profile", state: "working" },
    { label: "Required components", state: "approval" },
    { label: "Setup permissions", state: "approval" },
  ];
  return (
    <div className="border border-border bg-card">
      {checks.map((check) => (
        <Row key={check.label}>
          <p className="truncate font-semibold">{check.label}</p>
          {check.state === "done" ? (
            <span className="flex items-center gap-1.5 font-mono text-xs text-primary">
              <Check className="h-4 w-4" /> Ready
            </span>
          ) : check.state === "working" ? (
            <span className="flex items-center gap-1.5 font-mono text-xs text-signal">
              <Loader className="h-4 w-4" /> Preparing
            </span>
          ) : (
            <span className="eyebrow border border-border px-2.5 py-1 text-xs">Approve</span>
          )}
        </Row>
      ))}
    </div>
  );
}

function ManagementMock() {
  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border border-border bg-card p-5">
        <div className="min-w-0">
          <p className="truncate font-semibold">Local test server</p>
          <p className="truncate text-sm text-muted-foreground">Runs on this PC</p>
        </div>
        <span className="flex items-center gap-2 font-mono text-xs text-primary">
          <span className="h-1.5 w-1.5 rounded-full bg-primary" /> Running
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        <Pill active>Restart</Pill>
        <Pill>Stop</Pill>
        <Pill>Settings</Pill>
      </div>
      <div className="border border-border bg-background p-4 font-mono text-xs leading-relaxed text-muted-foreground">
        <p>[server] Starting local test server</p>
        <p>[server] Resources loaded</p>
        <p className="text-primary">[server] Ready for connections</p>
      </div>
    </div>
  );
}

function MigrationMock() {
  const resources = [
    { name: "chat", state: "Ready" },
    { name: "garage", state: "Needs adaptation" },
    { name: "inventory", state: "Needs adaptation" },
    { name: "hud", state: "Needs review" },
  ];
  return (
    <div className="grid gap-4">
      <p className="border border-border bg-background px-4 py-3 font-mono text-xs text-muted-foreground">
        server.cfg · 4 resources analyzed
      </p>
      <div className="border border-border bg-card">
        {resources.map((resource) => (
          <Row key={resource.name}>
            <p className="truncate font-mono text-sm">{resource.name}</p>
            <span
              className={cn(
                "font-mono text-xs",
                resource.state === "Ready" ? "text-primary" : "text-signal",
              )}
            >
              {resource.state}
            </span>
          </Row>
        ))}
      </div>
    </div>
  );
}

// To use a real launcher screenshot, add `screenshot: importedImage` to a tab:
// the image then replaces that tab's drawn preview.
const tabs: {
  value: string;
  label: string;
  text: string;
  mock: ReactNode;
  screenshot?: string;
}[] = [
  {
    value: "browser",
    label: "Server Browser",
    text: "Explore the server browser interface, filter available test environments and manage favorites.",
    mock: <ServerBrowserMock />,
  },
  {
    value: "friends",
    label: "Play with Friends",
    text: "Create private rooms and exchange invitation codes with friends.",
    mock: <FriendsMock />,
  },
  {
    value: "setup",
    label: "Automatic Setup",
    text: "Let SIXM check your game installation and prepare the required components.",
    mock: <SetupMock />,
  },
  {
    value: "management",
    label: "Server Management",
    text: "Create and manage local test servers through the SIXM interface.",
    mock: <ManagementMock />,
  },
  {
    value: "migration",
    label: "FiveM Migration",
    text: "Analyze existing FiveM configurations and discover which resources require adaptation.",
    mock: <MigrationMock />,
  },
];

export function LauncherShowcase() {
  return (
    <section
      id="launcher"
      aria-labelledby="launcher-title"
      className="relative border-y border-border bg-surface"
    >
      <div className="relative mx-auto max-w-7xl px-5 py-24 sm:py-32">
        <SectionHeading
          eyebrow="Meet the SIXM Launcher"
          title="Everything starts here."
          id="launcher-title"
        >
          The launcher is complete. Public downloads will open with the public servers after multiplayer
          networking is ready. These are illustrated interface previews, not screenshots of the finished launcher.
        </SectionHeading>

        <Tabs
          defaultValue="browser"
          className="mt-14 grid gap-6 lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-10"
        >
          <TabsList
            aria-label="Launcher features"
            className="flex h-auto w-full justify-start gap-1 overflow-x-auto rounded-none bg-transparent p-0 lg:flex-col lg:items-stretch lg:overflow-visible"
          >
            {tabs.map((tab, index) => (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                className="eyebrow shrink-0 justify-start gap-4 rounded-none border-b-2 border-transparent px-4 py-4 text-sm text-muted-foreground hover:text-foreground data-[state=active]:border-primary data-[state=active]:bg-card data-[state=active]:text-primary data-[state=active]:shadow-none lg:border-b-0 lg:border-l-2 lg:py-5 lg:text-base"
              >
                <span className="hidden font-mono text-xs tracking-normal lg:inline">
                  0{index + 1}
                </span>
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>

          <div className="min-w-0">
            {tabs.map((tab) => (
              <TabsContent key={tab.value} value={tab.value} className="mt-0">
                <figure>
                  <div className="border border-border bg-background">
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-b border-border px-4 py-3">
                      <p className="eyebrow truncate text-xs text-muted-foreground">
                        SIXM Launcher · <span className="text-foreground">{tab.label}</span>
                      </p>
                      <span className="eyebrow border border-primary/60 px-2 py-1 text-xs text-primary">
                        Interface Preview
                      </span>
                    </div>
                    {tab.screenshot ? (
                      <img
                        src={tab.screenshot}
                        alt={`SIXM Launcher: ${tab.label}`}
                        loading="lazy"
                        className="aspect-video w-full object-cover"
                      />
                    ) : (
                      <div
                        role="img"
                        aria-label={`Illustrative preview of the ${tab.label} screen`}
                        className="min-h-80 p-4 sm:p-6"
                      >
                        {tab.mock}
                      </div>
                    )}
                  </div>
                  <figcaption className="mt-6 max-w-2xl text-lg text-foreground/85">
                    {tab.text}
                  </figcaption>
                </figure>
              </TabsContent>
            ))}
            <p className="mt-4 text-sm text-muted-foreground">
              Previews are illustrations, not live data or verified feature demonstrations. Public
              multiplayer is not available through this website.
            </p>
          </div>
        </Tabs>
      </div>
    </section>
  );
}
