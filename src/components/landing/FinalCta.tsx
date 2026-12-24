import { cn } from "@/lib/utils";
import { useEffect, useRef, useState } from "react";
import car from "@/assets/sixm-roadmap-car.png.asset.json";

const stages = [
  ["Open today", "Accounts & free scripts", "Register, set up your profile, browse approved releases and submit your own scripts.", "done"],
  ["In development", "Multiplayer networking", "The Windows launcher is complete. Player movement and shared gameplay synchronization are the current focus.", "now"],
  ["Next", "Public servers & downloads", "Public Free Roam and the launcher download come after networking is ready.", "later"],
  ["After that", "Your server. Your creations.", "Own-server hosting and FiveM adaptation follow. Paid scripts come later.", "later"],
] as const;

/** Scroll explores the plan; it never represents actual release progress. */
export function FinalCta() {
  const section = useRef<HTMLElement>(null);
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    const update = () => {
      frame = 0;
      const element = section.current;
      if (!element) return;
      const rect = element.getBoundingClientRect();
      const distance = Math.max(1, rect.height - window.innerHeight);
      setProgress(reduced.matches ? 0 : Math.min(1, Math.max(0, (80 - rect.top) / distance)));
    };
    const schedule = () => { if (!frame) frame = window.requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    reduced.addEventListener("change", schedule);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      reduced.removeEventListener("change", schedule);
    };
  }, []);
  const active = Math.min(3, Math.floor(progress * 4));
  return (
    <section ref={section} id="roadmap" aria-labelledby="roadmap-title" className="relative min-h-[220svh] bg-background motion-reduce:min-h-0">
      <div className="sticky top-20 mx-auto max-w-7xl px-5 py-10 sm:py-16 motion-reduce:static">
        <div className="grid gap-4 lg:grid-cols-2 lg:items-end lg:gap-20">
          <div>
            <p className="eyebrow text-primary">The road ahead</p>
            <h2 id="roadmap-title" className="display mt-3 text-5xl sm:text-7xl">Roadmap.</h2>
          </div>
          <p className="max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-lg">
            Scroll to follow the journey. This is our planned direction, not a completion meter.
            No public release date has been announced.
          </p>
        </div>
        <div className="relative mt-6 h-32 overflow-hidden border-b-2 border-primary/40 sm:mt-10 sm:h-48" aria-hidden="true" data-testid="roadmap-road">
          <div className="absolute inset-x-0 bottom-3 border-t border-dashed border-foreground/25" />
          <div className="absolute bottom-4 w-40 sm:w-72" style={{ left: `${progress * 100}%`, transform: `translateX(-${progress * 100}%)` }} data-testid="roadmap-car">
            <img src={car.url} alt="" width={1983} height={793} loading="lazy" className="block h-auto w-full" />
          </div>
        </div>
        <ol className="mt-6 grid grid-cols-2 gap-x-5 gap-y-6 sm:mt-8 lg:grid-cols-4 lg:gap-8">
          {stages.map(([label, title, text, state], index) => (
            <li
              key={label}
              aria-current={index === active ? "step" : undefined}
              className="min-w-0"
            >
              <div className="mb-3 flex items-center gap-3">
                <span className={cn("flex size-7 shrink-0 items-center justify-center border font-mono text-xs transition-colors motion-reduce:transition-none", index === active ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground")}>0{index + 1}</span>
                <p className={cn("eyebrow text-xs", state === "done" ? "text-primary" : state === "now" ? "text-signal" : "text-muted-foreground")}>{label}</p>
              </div>
              <h3 className={cn("display text-xl transition-colors sm:text-2xl", index === active ? "text-primary" : "text-foreground")}>{title}</h3>
              <p className="mt-2 hidden text-sm leading-relaxed text-muted-foreground lg:block motion-reduce:block">{text}</p>
            </li>
          ))}
        </ol>
        <div className="mt-6 border-t border-border pt-4 lg:hidden motion-reduce:hidden">
          {stages.map(([label, , text], index) => (
            <p key={label} hidden={index !== active} className="min-h-16 text-sm leading-relaxed text-muted-foreground">
              {text}
              </p>
          ))}
        </div>
      </div>
    </section>
  );
}
