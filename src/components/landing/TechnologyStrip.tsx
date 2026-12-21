import { Braces, CodeXml, Cog, Database, Monitor, Moon, Palette, Pause, Play } from "lucide-react";
import { useEffect, useState } from "react";

const technologies = [
  { name: "Rust", role: "Engine", icon: Cog, mark: "R" },
  { name: "Lua 5.4", role: "Scripts", icon: Moon, mark: "Lua" },
  { name: "JavaScript", role: "Interface", icon: Braces, mark: "JS" },
  { name: "HTML5", role: "Interface", icon: CodeXml, mark: "5" },
  { name: "CSS", role: "Interface", icon: Palette, mark: "CSS" },
  { name: "MariaDB", role: "Data", icon: Database, mark: null },
  { name: "Windows", role: "Platform", icon: Monitor, mark: null },
] as const;

export function TechnologyStrip() {
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPlaying(!preference.matches);
    const update = () => setPlaying(!preference.matches);
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);

  return (
    <section aria-labelledby="technology-title" className="mx-auto max-w-[88rem] px-4 pb-12 pt-6 sm:px-6 sm:pb-16">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h2 id="technology-title" className="eyebrow text-muted-foreground">Built on proven technology</h2>
        </div>
        <button
          type="button"
          onClick={() => setPlaying((value) => !value)}
          className="inline-flex h-10 shrink-0 items-center gap-2 border border-border px-3 text-xs font-semibold text-muted-foreground transition-colors hover:border-primary hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        >
          {playing ? <Pause className="h-3.5 w-3.5" aria-hidden="true" /> : <Play className="h-3.5 w-3.5" aria-hidden="true" />}
          {playing ? "Pause animation" : "Play animation"}
        </button>
      </div>
      <div className="technology-window overflow-hidden border border-border">
        <div className="technology-track flex w-max" style={{ animationPlayState: playing ? "running" : "paused" }}>
          {[0, 1].map((copy) => (
            <ul key={copy} aria-hidden={copy === 1 ? true : undefined} className="flex">
              {technologies.map(({ name, role, icon: Icon, mark }) => (
                <li key={name} className="technology-tile group flex shrink-0 flex-col items-center justify-center border-r border-border bg-background py-7 transition-colors duration-300 hover:bg-card">
                  <div className="relative flex h-14 w-14 items-center justify-center rounded-xl bg-foreground text-background transition-transform duration-300 group-hover:-translate-y-1">
                    {mark ? <span className="font-mono text-lg font-black tracking-tighter">{mark}</span> : <Icon className="h-7 w-7" strokeWidth={1.7} aria-hidden="true" />}
                  </div>
                  <h3 className="display mt-5 text-xl group-hover:text-primary">{name}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{role}</p>
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </section>
  );
}