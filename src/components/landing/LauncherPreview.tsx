import { Heart, Play, Server, Users } from "lucide-react";

const servers = [
  { name: "Nordljus RP", tag: "Seriöst rollspel · Svenska", players: "184 / 256" },
  { name: "Kustlinjen", tag: "Ekonomi & företag · Svenska", players: "97 / 128" },
  { name: "Midnatt City", tag: "Gatulopp & gäng · Engelska", players: "212 / 300" },
];

export function LauncherPreview() {
  return (
    <div className="relative border border-border bg-surface shadow-glow">
      <div className="flex items-center justify-between gap-4 border-b border-border px-4 py-3 sm:px-6">
        <div className="flex items-center gap-5">
          <span className="eyebrow text-primary">Servrar</span>
          <span className="eyebrow hidden text-muted-foreground sm:inline">Hosta</span>
          <span className="eyebrow hidden text-muted-foreground sm:inline">Docs</span>
        </div>
        <span className="border border-border px-2 py-1 font-mono text-xs text-muted-foreground">
          Förhandsvisning · exempeldata
        </span>
      </div>

      <div className="grid gap-4 p-4 sm:p-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <p className="eyebrow mb-3 text-muted-foreground">Topp-servrar</p>
          <ul className="divide-y divide-border border border-border">
            {servers.map((s, i) => (
              <li
                key={s.name}
                className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 bg-card px-4 py-3"
              >
                <span className="display text-2xl text-muted-foreground">{i + 1}</span>
                <div className="min-w-0">
                  <p className="truncate font-semibold">{s.name}</p>
                  <p className="truncate text-sm text-muted-foreground">{s.tag}</p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <span className="hidden items-center gap-1.5 font-mono text-xs text-muted-foreground sm:flex">
                    <Users className="h-3.5 w-3.5" /> {s.players}
                  </span>
                  <span className="eyebrow bg-foreground px-3 py-1.5 text-xs text-background">
                    Anslut
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="grid min-w-0 gap-4">
          <div className="border border-border bg-card p-4">
            <div className="flex items-center justify-between">
              <p className="eyebrow">Din server</p>
              <span className="flex items-center gap-1.5 font-mono text-xs text-primary">
                <span className="h-1.5 w-1.5 rounded-full bg-primary" /> Online
              </span>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              Körs på den här datorn. Dela adressen med dina vänner.
            </p>
            <p className="mt-3 flex items-center gap-2 border border-border bg-surface px-3 py-2 font-mono text-xs">
              <Server className="h-3.5 w-3.5 shrink-0 text-signal" />
              <span className="truncate">203.0.113.24:30120</span>
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center justify-between border border-border bg-card p-4">
              <span className="eyebrow">Favoriter</span>
              <Heart className="h-4 w-4 text-muted-foreground" />
            </div>
            <div className="flex items-center justify-between border border-border bg-primary p-4 text-primary-foreground">
              <span className="eyebrow">Spela</span>
              <Play className="h-4 w-4 fill-current" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
