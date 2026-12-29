import { ArrowUpRight, Youtube } from "lucide-react";

import { DiscordButton } from "@/components/landing/Buttons";
import { SectionHeading } from "@/components/landing/SectionHeading";
import { YOUTUBE_URL } from "@/lib/site";
import { cn } from "@/lib/utils";

const channels = [
  ["#preview", "See what the team is building"],
  ["#feedback", "Suggest changes for your community"],
  ["#dev-talk", "Talk about multiplayer sync and development"],
  ["#creator-collabs", "Find interviews, previews and playtests"],
] as const;

export function CommunityBlock({ id, className }: { id?: string; className?: string }) {
  return (
    <section
      id={id}
      aria-labelledby="community-block-title"
      className={cn("border-y border-border bg-surface", className)}
    >
      <div className="site-width grid items-center gap-10 py-16 lg:grid-cols-2 lg:gap-16 lg:py-20">
        <div>
          <SectionHeading
            id="community-block-title"
            eyebrow="Community"
            title="Join us on Discord for events"
          >
            Find community events, get playtest announcements and meet other players before the
            beta.
          </SectionHeading>
          <div className="mt-8 flex flex-wrap gap-3">
            <DiscordButton />
          </div>
          <a
            href={YOUTUBE_URL}
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex items-center gap-2 py-2 text-sm text-secondary-text transition-colors hover:text-primary"
          >
            <Youtube aria-hidden="true" /> @joinsixm on YouTube <ArrowUpRight aria-hidden="true" />
          </a>
        </div>
        <div>
          <dl className="divide-y divide-border border-y border-border">
            {channels.map(([name, text]) => (
              <div
                key={name}
                className="grid items-baseline gap-1 py-5 sm:grid-cols-[10rem_1fr] sm:gap-3"
              >
                <dt className="font-semibold">{name}</dt>
                <dd className="text-secondary-text">{text}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-sm text-muted-foreground">
            Keep private contact details out of public channels.
          </p>
        </div>
      </div>
    </section>
  );
}
