import { DiscordButton, RegistrationButton } from "@/components/landing/Buttons";
import { cn } from "@/lib/utils";

// The channels named in SIXM's own Discord.
const channels = [
  ["#preview", "First looks at what the team is building."],
  ["#feedback", "Suggestions that shape what comes next."],
  ["#dev-talk", "C++, networking, Lua and server tools. Share a project and where you want to help."],
  ["#creator-collabs", "For streamers and video makers: first looks, interviews and playtests."],
] as const;

/** The recurring "this is where the people are" block. */
export function CommunityBlock({ id, className }: { id?: string; className?: string }) {
  return (
    <section {...(id ? { id } : {})} aria-labelledby="community-block-title" className={cn("bg-hero", className)}>
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 sm:py-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:items-center lg:gap-20">
        <div className="reveal">
          <p className="eyebrow text-primary">Community</p>
          <h2 id="community-block-title" className="display mt-4 text-4xl sm:text-6xl">
            Built in the open,<br />with the people who play.
          </h2>
          <p className="mt-5 max-w-md text-lg text-foreground/85">
            SIXM is shaped on Discord. Follow development, say what your server needs and meet the
            developers and creators building it.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <DiscordButton />
            <RegistrationButton />
          </div>
          <p className="mt-5 max-w-md text-sm text-foreground/70">
            Keep private contact details out of public channels.
          </p>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2">
          {channels.map(([name, text]) => (
            <li key={name} className="reveal lift border border-foreground/15 bg-background/60 p-5">
              <p className="font-mono text-sm text-primary">{name}</p>
              <p className="mt-3 text-sm text-foreground/85">{text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
