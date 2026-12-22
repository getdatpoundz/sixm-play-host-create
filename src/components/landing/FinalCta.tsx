import { Link } from "@tanstack/react-router";
import { DiscordButton, RegistrationButton } from "@/components/landing/Buttons";

const stages = [
  ["Open today", "SIXM accounts & free script marketplace", "Register, browse approved releases and submit your own scripts."],
  ["In development", "Multiplayer networking", "The Windows launcher is complete. Player movement and shared gameplay synchronization are the current focus."],
  ["Next", "Public servers & launcher downloads", "Public Free Roam comes after networking is ready."],
  ["After that", "Your server. Your creations.", "Own-server hosting and FiveM adaptation follow. Paid scripts come later."],
];

export function FinalCta() {
  return (
    <section id="roadmap" aria-labelledby="community-title" className="border-y border-border bg-surface">
      <div className="mx-auto max-w-7xl px-5 py-16 sm:py-24">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:gap-20">
          <div>
            <p className="eyebrow text-primary">Progress / Community</p>
            <h2 id="community-title" className="display mt-4 text-5xl sm:text-7xl">Be part of<br />what comes next.</h2>
            <p className="mt-5 max-w-md text-lg text-muted-foreground">A clear direction, not a countdown. Follow development and help shape an independent multiplayer platform.</p>
            <p className="mt-4 text-sm text-muted-foreground">No public release date has been announced.</p>
          </div>
          <ol className="border-t border-border">
            {stages.map(([label, title, text]) => <li key={label} className="grid gap-3 border-b border-border py-5 sm:grid-cols-[8rem_minmax(0,1fr)]"><p className="eyebrow text-xs text-primary">{label}</p><div><h3 className="display text-2xl">{title}</h3><p className="mt-1 text-sm text-muted-foreground">{text}</p></div></li>)}
          </ol>
        </div>
        <div id="contribute" className="mt-10 grid gap-6 border-b border-border pb-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] md:items-center">
          <div><h3 className="eyebrow text-sm">Developers wanted</h3><p className="mt-2 text-sm text-muted-foreground">Into C++, networking, Lua or server tools? Bring your ideas and experience.</p></div>
          <div><h3 className="eyebrow text-sm">Creators welcome</h3><p className="mt-2 text-sm text-muted-foreground">Make videos, stream or tell the SIXM story. Meet us on Discord.</p></div>
          <DiscordButton size="sm" />
        </div>
        <div className="mt-10 grid gap-7 bg-primary px-6 py-9 text-primary-foreground sm:px-10 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
          <div><p className="eyebrow text-xs">Early access</p><h3 className="display mt-3 text-5xl sm:text-6xl">Be one of the first in.</h3><p className="mt-3 max-w-xl text-primary-foreground/85">Register now to be one of the first to get early access when public servers and downloads open. Registration does not unlock immediate gameplay or tester access.</p></div>
          <div className="flex flex-col items-start gap-4"><RegistrationButton tone="inverse" /><Link to="/tester" className="eyebrow text-xs underline underline-offset-4 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary-foreground">Tester access</Link></div>
        </div>
      </div>
    </section>
  );
}
