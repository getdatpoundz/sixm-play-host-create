import { ChevronDown, Download, FolderOpen, Play, Settings2 } from "lucide-react";

import { DownloadButton, ReleaseMeta } from "@/components/landing/Buttons";
import { SectionHeading } from "@/components/landing/SectionHeading";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

const steps = [
  {
    icon: Download,
    title: "Download when available",
    text: "Downloads are temporarily unavailable. Once released, extract the launcher ZIP and open SIXM.exe.",
  },
  {
    icon: FolderOpen,
    title: "Select GTA VI",
    text: "Choose your existing GTA VI installation folder. SIXM checks your installation and identifies the required components.",
  },
  {
    icon: Settings2,
    title: "Automatic Setup",
    text: "Approve the required components and let SIXM prepare your separate game profile and dependencies.",
  },
  {
    icon: Play,
    title: "Start Your Session",
    text: "Prepare your save file, create a private room or join a friend using an invitation code. Launch your game through SIXM.",
  },
];

const requirements = [
  {
    title: "What you need",
    items: [
      "Windows x64",
      "A compatible GTA VI installation",
      "GTA VI version 1.0.2.1 for the current Alpha",
      "Internet connection during initial setup",
      "An individual compatible save file for in-game testing",
      "Chrome or Edge",
    ],
  },
  {
    title: "Good to know",
    items: [
      "Additional third-party components, including VODKA 0.8.1 and VISE 0.9.1, are required. The launcher can prepare them once you approve.",
      "GTA VI game files are not included.",
      "The current Alpha is experimental and unsigned.",
      "Keep Windows security protections enabled and stop if a component is blocked.",
    ],
  },
];

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-title"
      className="mx-auto max-w-7xl px-5 py-24 sm:py-32"
    >
      <SectionHeading
        eyebrow="How it works"
        title="How the launcher works."
        id="how-it-works-title"
      >
        Create your account now. These setup steps are for when launcher downloads return.
      </SectionHeading>

      <ol className="relative mt-16 grid gap-10 lg:grid-cols-4 lg:gap-8">
        <span
          aria-hidden="true"
          className="absolute bottom-0 left-7 top-0 w-px bg-linear-to-b from-primary/70 to-border lg:bottom-auto lg:left-0 lg:right-0 lg:top-7 lg:h-px lg:w-auto lg:bg-linear-to-r"
        />
        {steps.map((step, index) => (
          <li
            key={step.title}
            className="reveal relative grid grid-cols-[3.5rem_minmax(0,1fr)] gap-5 lg:block"
          >
            <span className="flex h-14 w-14 items-center justify-center border border-primary/60 bg-background text-primary">
              <step.icon className="h-6 w-6" aria-hidden="true" />
            </span>
            <div className="lg:mt-7">
              <p className="font-mono text-xs text-muted-foreground">STEP 0{index + 1}</p>
              <h3 className="display mt-2 text-3xl">{step.title}</h3>
              <p className="mt-3 text-muted-foreground">{step.text}</p>
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-16 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-border pt-10">
        <DownloadButton describedBy="steps-release" />
        <ReleaseMeta id="steps-release" />
      </div>

      <Collapsible className="mt-8 border border-border bg-surface">
        <CollapsibleTrigger className="group flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
          <span className="eyebrow">Alpha requirements</span>
          <ChevronDown
            className="h-5 w-5 shrink-0 transition-transform group-data-[state=open]:rotate-180"
            aria-hidden="true"
          />
        </CollapsibleTrigger>
        <CollapsibleContent>
          <div className="grid gap-10 border-t border-border px-5 py-8 md:grid-cols-2">
            {requirements.map((group) => (
              <div key={group.title}>
                <h3 className="eyebrow text-primary">{group.title}</h3>
                <ul className="mt-4 grid gap-3">
                  {group.items.map((item) => (
                    <li key={item} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
                      <span className="mt-2.5 h-1.5 w-1.5 bg-primary" aria-hidden="true" />
                      <span className="text-foreground/85">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </CollapsibleContent>
      </Collapsible>
    </section>
  );
}
