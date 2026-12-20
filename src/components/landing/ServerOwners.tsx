import { ArrowRight } from "lucide-react";

import hostImage from "@/assets/path-host.jpg";
import { DiscordButton, StatusTag } from "@/components/landing/Buttons";
import { SectionHeading } from "@/components/landing/SectionHeading";

const items = [
  {
    title: "Start with a local test server",
    text: "Create and manage a test server on your own PC straight from the launcher.",
    status: "Alpha",
  },
  {
    title: "Check your FiveM setup",
    text: "Analyze an existing FiveM configuration and see which resources require adaptation.",
    status: "Alpha",
  },
  {
    title: "Open your community to the public",
    text: "Public servers that players can discover in the server browser.",
    status: "Planned",
  },
] as const;

export function ServerOwners() {
  return (
    <section
      id="server-owners"
      aria-labelledby="server-owners-title"
      className="relative isolate overflow-hidden border-y border-border"
    >
      <img
        src={hostImage}
        alt=""
        width={1600}
        height={900}
        loading="lazy"
        className="absolute inset-0 -z-20 h-full w-full object-cover"
      />
      <div className="absolute inset-0 -z-10 bg-background/88" />
      <div className="mx-auto grid max-w-7xl gap-14 px-5 py-24 sm:py-32 lg:grid-cols-2 lg:gap-20">
        <div>
          <SectionHeading
            eyebrow="For server owners"
            title="Your community. Your server."
            id="server-owners-title"
          >
            Get to know SIXM early. Test locally today, tell us what your community needs and
            help shape hosting before public servers open.
          </SectionHeading>
          <div className="mt-9 flex flex-wrap gap-3">
            <DiscordButton />
            <a
              href="#roadmap"
              className="eyebrow inline-flex items-center gap-2 px-2 py-4 transition-colors hover:text-primary"
            >
              See the roadmap <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </div>
        <ul className="reveal self-end border-t border-border">
          {items.map((item) => (
            <li key={item.title} className="border-b border-border py-6">
              <StatusTag status={item.status} />
              <p className="display mt-4 text-3xl">{item.title}</p>
              <p className="mt-2 text-muted-foreground">{item.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
