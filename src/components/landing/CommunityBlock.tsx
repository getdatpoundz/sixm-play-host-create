import { DiscordButton, RegistrationButton } from "@/components/landing/Buttons";
import { cn } from "@/lib/utils";
import previewIcon from "@/assets/sixm-community-preview.png.asset.json";
import feedbackIcon from "@/assets/sixm-community-feedback.png.asset.json";
import devIcon from "@/assets/sixm-community-dev-talk.png.asset.json";
import creatorIcon from "@/assets/sixm-community-creator-collabs.png.asset.json";

// The channels named in SIXM's own Discord.
const channels = [
  ["#preview", "First looks at what the team is building.", previewIcon],
  ["#feedback", "Suggestions that shape what comes next.", feedbackIcon],
  ["#dev-talk", "C++, networking, Lua and server tools.", devIcon],
  ["#creator-collabs", "First looks, interviews and playtests for creators.", creatorIcon],
] as const;

/** The recurring "this is where the people are" block. */
export function CommunityBlock({ id, className }: { id?: string; className?: string }) {
  return (
    <section {...(id ? { id } : {})} aria-labelledby="community-block-title" className={cn("bg-hero", className)}>
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-16 sm:py-24 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.2fr)] lg:items-center lg:gap-16">
        <div className="reveal">
          <p className="eyebrow text-primary">Community</p>
          <h2 id="community-block-title" className="display mt-4 text-4xl sm:text-5xl xl:text-6xl">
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
          {channels.map(([name, text, icon]) => (
            <li key={name} className="reveal lift relative flex min-h-56 flex-col justify-end border border-foreground/25 bg-background/20 p-5 xl:min-h-60 xl:p-6">
              <img src={icon.url} alt="" width={512} height={512} loading="lazy" className="absolute right-3 top-2 size-28 object-contain xl:size-32" />
              <p className="relative mt-20 break-words font-mono text-lg font-semibold tracking-tight text-primary xl:text-xl">{name}</p>
              <p className="relative mt-5 text-sm leading-relaxed text-foreground/85">{text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
