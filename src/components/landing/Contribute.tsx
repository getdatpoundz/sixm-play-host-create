import { ArrowUpRight } from "lucide-react";

import { DiscordButton } from "@/components/landing/Buttons";
import { SectionHeading } from "@/components/landing/SectionHeading";

export function Contribute() {
  return (
    <section id="contribute" aria-labelledby="contribute-title" className="border-t border-border bg-surface">
      <div className="mx-auto max-w-7xl px-5 py-24 sm:py-32">
        <SectionHeading eyebrow="Build SIXM with us" title="Developers & creators wanted." id="contribute-title">
          Help build an independent multiplayer platform for GTA VI, or help tell its story.
        </SectionHeading>
        <div className="mt-12 grid border-t border-border md:grid-cols-2">
          <article className="border-b border-border py-8 md:border-b-0 md:border-r md:pr-12">
            <p className="eyebrow text-primary">01 / Developers</p>
            <h3 className="display mt-5 text-4xl">Help shape what comes next.</h3>
            <p className="mt-5 text-lg text-muted-foreground">Enjoy C++, game networking, Lua or building tools for server owners? We’re actively looking for people like you.</p>
            <p className="mt-5 leading-relaxed text-foreground/85">In <span className="font-mono text-primary">dev-talk</span>, share one project you’ve worked on and which part of SIXM you’d like to help build. A public repo or short demo is welcome.</p>
          </article>
          <article className="py-8 md:pl-12">
            <p className="eyebrow text-primary">02 / YouTubers, streamers & influencers</p>
            <h3 className="display mt-5 text-4xl">Tell the SIXM story.</h3>
            <p className="mt-5 text-lg text-muted-foreground">Want to film a first look, interview the team or follow a playtest?</p>
            <p className="mt-5 leading-relaxed text-foreground/85">On Discord, open <strong>Channels & Roles</strong> and select <strong>Make videos or stream</strong> to unlock <span className="font-mono text-primary">creator-collabs</span>. Share your channel and one video idea there.</p>
          </article>
        </div>
        <div className="mt-8 flex flex-col items-start justify-between gap-6 border-t border-border pt-8 sm:flex-row sm:items-center">
          <div className="max-w-xl">
            <p className="text-sm text-muted-foreground">Please keep private contact details out of your post.</p>
            <p className="mt-2 text-sm text-muted-foreground">Visit <span className="font-mono text-foreground">preview</span> for first looks and <span className="font-mono text-foreground">feedback</span> for suggestions.</p>
          </div>
          <div className="flex items-center gap-3"><ArrowUpRight className="hidden h-5 w-5 text-primary sm:block" aria-hidden="true" /><DiscordButton /></div>
        </div>
      </div>
    </section>
  );
}