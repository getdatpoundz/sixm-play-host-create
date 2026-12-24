import { cn } from "@/lib/utils";

const stages = [
  ["Open today", "Accounts & free scripts", "Register, set up your profile, browse approved releases and submit your own scripts.", "done"],
  ["In development", "Multiplayer networking", "The Windows launcher is complete. Player movement and shared gameplay synchronization are the current focus.", "now"],
  ["Next", "Public servers & downloads", "Public Free Roam and the launcher download come after networking is ready.", "later"],
  ["After that", "Your server. Your creations.", "Own-server hosting and FiveM adaptation follow. Paid scripts come later.", "later"],
] as const;

/** "Where we stand": what is open, what is being built and what follows. */
export function FinalCta() {
  return (
    <section id="roadmap" aria-labelledby="roadmap-title" className="bg-background">
      <div className="mx-auto max-w-7xl px-5 py-16 sm:py-24">
        <div className="reveal grid gap-6 lg:grid-cols-2 lg:items-end lg:gap-20">
          <div>
            <p className="eyebrow text-primary">Where we stand</p>
            <h2 id="roadmap-title" className="display mt-4 text-4xl sm:text-6xl">A clear direction, not a countdown.</h2>
          </div>
          <p className="text-lg text-muted-foreground">
            This is the order things happen in. No public release date has been announced.
          </p>
        </div>
        <ol className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stages.map(([label, title, text, state]) => (
            <li
              key={label}
              className={cn(
                "reveal border-t-2 bg-card p-6",
                state === "done" ? "border-primary" : state === "now" ? "border-signal" : "border-foreground/25",
              )}
            >
              <p className={cn("eyebrow text-xs", state === "done" ? "text-primary" : state === "now" ? "text-signal" : "text-muted-foreground")}>
                {label}
              </p>
              <h3 className="display mt-4 text-2xl">{title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
