import { useState, type FormEvent } from "react";

import { Notice, SubmitButton } from "@/components/account/Fields";
import { fieldClass, labelClass } from "@/components/marketplace/styles";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { MODES, MODE_IDS, effectiveCapacity, isMode, seatsProblem, slugify, type ServerDetails, type ServerMode } from "@/lib/servers";

export type ServerFormValue = ServerDetails & { slug: string };

const empty: ServerFormValue = { name: "", slug: "", description: "", mode: "rp", region: "", language: "", seats: 32, discordUrl: "" };

/** Server details. With `withSlug` it also asks for the address name, which cannot be changed later. */
export function ServerForm({
  initial,
  withSlug = false,
  planSlots,
  submitLabel,
  busy,
  error,
  onSubmit,
}: {
  initial?: ServerFormValue;
  withSlug?: boolean;
  /** Seat limit of the plan, to show what the server can really offer. */
  planSlots: number;
  submitLabel: string;
  busy: boolean;
  error: string | null;
  onSubmit: (value: ServerFormValue) => void;
}) {
  const [value, setValue] = useState<ServerFormValue>(initial ?? empty);
  const [slugTouched, setSlugTouched] = useState(false);
  const set = (patch: Partial<ServerFormValue>) => setValue((current) => ({ ...current, ...patch }));
  const mode = MODES[value.mode];
  const fixedSeats = mode.min === mode.max;
  const problem = seatsProblem(value.mode, value.seats);
  const capacity = effectiveCapacity(planSlots, value.mode, value.seats);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!problem) onSubmit(value);
  };

  return (
    <form onSubmit={submit} className="grid gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="server-name" className={labelClass}>Server name</Label>
          <Input
            id="server-name"
            required
            minLength={3}
            maxLength={60}
            value={value.name}
            onChange={(event) => set({ name: event.target.value, ...(withSlug && !slugTouched ? { slug: slugify(event.target.value) } : {}) })}
            className={`${fieldClass} h-12`}
          />
        </div>
        {withSlug ? (
          <div className="grid gap-2">
            <Label htmlFor="server-slug" className={labelClass}>Address name</Label>
            <Input
              id="server-slug"
              required
              pattern="[a-z0-9][a-z0-9-]{1,38}[a-z0-9]"
              aria-describedby="server-slug-hint"
              value={value.slug}
              onChange={(event) => {
                setSlugTouched(true);
                set({ slug: event.target.value.toLowerCase() });
              }}
              className={`${fieldClass} h-12 font-mono`}
            />
            <p id="server-slug-hint" className="text-sm text-muted-foreground">Lowercase letters, numbers and hyphens. It identifies your server and cannot be changed later.</p>
          </div>
        ) : null}
      </div>

      <div className="grid gap-2">
        <Label htmlFor="server-description" className={labelClass}>Description</Label>
        <Textarea id="server-description" rows={4} maxLength={2000} value={value.description} onChange={(event) => set({ description: event.target.value })} className={fieldClass} />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="server-mode" className={labelClass}>Mode</Label>
          <Select
            value={value.mode}
            onValueChange={(next) => {
              if (!isMode(next)) return;
              const bounds = MODES[next satisfies ServerMode];
              set({ mode: next, seats: Math.min(bounds.max, Math.max(bounds.min, value.seats)) });
            }}
          >
            <SelectTrigger id="server-mode" className={`${fieldClass} h-12`}><SelectValue /></SelectTrigger>
            <SelectContent className="rounded-md">
              {MODE_IDS.map((id) => (
                <SelectItem key={id} value={id} className="rounded-md">
                  {MODES[id].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-sm text-muted-foreground">{mode.note}</p>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="server-seats" className={labelClass}>Configured seats</Label>
          <Input
            id="server-seats"
            type="number"
            inputMode="numeric"
            required
            min={mode.min}
            max={mode.max}
            disabled={fixedSeats}
            value={Number.isFinite(value.seats) ? value.seats : ""}
            onChange={(event) => set({ seats: event.target.value === "" ? Number.NaN : Number(event.target.value) })}
            aria-describedby="server-seats-hint"
            className={`${fieldClass} h-12`}
          />
          <p id="server-seats-hint" className="text-sm text-muted-foreground">
            {problem ?? `Players can use ${capacity} seats: the lowest of your plan (${planSlots}), the mode (${mode.max}) and this setting.`}
          </p>
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-3">
        <div className="grid gap-2">
          <Label htmlFor="server-region" className={labelClass}>Region</Label>
          <Input id="server-region" maxLength={40} placeholder="Europe" value={value.region} onChange={(event) => set({ region: event.target.value })} className={`${fieldClass} h-12`} />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="server-language" className={labelClass}>Language</Label>
          <Input id="server-language" maxLength={40} placeholder="English" value={value.language} onChange={(event) => set({ language: event.target.value })} className={`${fieldClass} h-12`} />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="server-discord" className={labelClass}>Discord invite</Label>
          <Input id="server-discord" type="url" placeholder="https://discord.gg/…" value={value.discordUrl} onChange={(event) => set({ discordUrl: event.target.value })} className={`${fieldClass} h-12`} />
        </div>
      </div>

      {error ? <Notice tone="error">{error}</Notice> : null}
      <div className="max-w-xs"><SubmitButton busy={busy}>{submitLabel}</SubmitButton></div>
    </form>
  );
}
