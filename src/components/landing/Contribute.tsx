import { Code2, Video } from "lucide-react";

import { DiscordButton, RegistrationButton } from "@/components/landing/Buttons";

export function Contribute() {
  return (
    <section id="contribute" aria-labelledby="contribute-title" className="px-4 pb-4 sm:px-6 sm:pb-6">
      <div className="mx-auto grid max-w-[88rem] bg-primary text-primary-foreground lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        <div className="flex flex-col justify-between px-6 py-14 sm:px-10 sm:py-20 lg:px-14">
          <div>
            <p className="eyebrow">Build SIXM with us</p>
            <h2 id="contribute-title" className="display mt-5 max-w-2xl text-6xl sm:text-8xl">
              Be there from the start.
            </h2>
            <p className="mt-6 max-w-xl text-lg text-primary-foreground/80 sm:text-xl">
              Create your account, follow networking progress and help build an independent GTA VI multiplayer platform.
            </p>
          </div>
          <div className="mt-10 flex flex-wrap gap-3">
            <RegistrationButton tone="inverse" />
            <DiscordButton tone="inverse" />
          </div>
        </div>

        <div className="border-t border-primary-foreground/25 px-6 py-10 sm:px-10 lg:border-l lg:border-t-0 lg:px-12 lg:py-16">
          <article className="grid grid-cols-[auto_minmax(0,1fr)] gap-5 border-b border-primary-foreground/25 pb-9">
            <Code2 className="mt-1 h-7 w-7" aria-hidden="true" />
            <div>
              <p className="eyebrow">01 / Developers</p>
              <h3 className="display mt-4 text-3xl">Help shape what comes next.</h3>
              <p className="mt-3 text-primary-foreground/80">
                Into C++, game networking, Lua or tools for server owners? In <span className="font-mono">dev-talk</span>, share one project and what you would like to build.
              </p>
            </div>
          </article>
          <article className="grid grid-cols-[auto_minmax(0,1fr)] gap-5 py-9">
            <Video className="mt-1 h-7 w-7" aria-hidden="true" />
            <div>
              <p className="eyebrow">02 / Creators</p>
              <h3 className="display mt-4 text-3xl">Tell the SIXM story.</h3>
              <p className="mt-3 text-primary-foreground/80">
                Select <strong>Make videos or stream</strong> under Channels & Roles on Discord to unlock <span className="font-mono">creator-collabs</span>.
              </p>
            </div>
          </article>
          <p className="border-t border-primary-foreground/25 pt-5 text-sm text-primary-foreground/70">
            Keep private contact details out of public posts. Use <span className="font-mono">preview</span> for first looks and <span className="font-mono">feedback</span> for suggestions.
          </p>
        </div>
      </div>
    </section>
  );
}
