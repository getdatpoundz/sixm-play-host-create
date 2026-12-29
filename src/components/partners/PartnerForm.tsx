import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";

import { EmailField, Notice, SubmitButton } from "@/components/account/Fields";
import { fieldClass, labelClass } from "@/components/marketplace/styles";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { PARTNER_TYPES, PARTNER_TYPE_IDS, isPartnerType, partnerSchema, type PartnerType } from "@/lib/partners";
import { submitPartner } from "@/lib/partners.functions";

export function PartnerForm({ kind, onKind }: { kind: PartnerType | null; onKind: (kind: PartnerType) => void }) {
  const [values, setValues] = useState({ name: "", email: "", community: "", link: "", message: "" });
  const [trap, setTrap] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const set = (patch: Partial<typeof values>) => setValues((current) => ({ ...current, ...patch }));
  const send = useMutation({ mutationFn: useServerFn(submitPartner) });

  function submit(event: FormEvent) {
    event.preventDefault();
    if (send.isPending) return;
    const input = { ...values, kind: kind ?? "" };
    const checked = partnerSchema.safeParse(input);
    setProblem(checked.success ? null : (checked.error.issues[0]?.message ?? "Check the form."));
    if (checked.success) send.mutate({ data: { values: input, trap } });
  }

  if (send.data?.ok) {
    return (
      <div role="status" className="border border-border bg-card p-6 sm:p-8">
        <h2 className="display text-3xl">Thank you</h2>
        <p className="mt-3 text-secondary-text">
          Your partnership enquiry has reached the SIXM team. We’ll use the email you gave us if we get in touch.
        </p>
      </div>
    );
  }

  const failure = problem ?? (send.data ? send.data.error : send.isError ? "Your enquiry could not be sent. Try again." : null);
  return (
    <form noValidate onSubmit={submit} aria-label="Partnership enquiry" className="relative grid gap-5 border border-border bg-card p-6 sm:p-8">
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="partner-name" className={labelClass}>Your name</Label>
          <Input id="partner-name" autoComplete="name" maxLength={100} value={values.name} onChange={(event) => set({ name: event.target.value })} className={`${fieldClass} h-12`} />
        </div>
        <EmailField id="partner-email" value={values.email} onChange={(email) => set({ email })} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="partner-kind" className={labelClass}>I’m a</Label>
        <Select value={kind ?? ""} onValueChange={(next) => (isPartnerType(next) ? onKind(next) : undefined)}>
          <SelectTrigger id="partner-kind" className={`${fieldClass} h-12`}>
            <SelectValue placeholder="Choose one" />
          </SelectTrigger>
          <SelectContent>
            {PARTNER_TYPE_IDS.map((id) => (
              <SelectItem key={id} value={id}>
                {PARTNER_TYPES[id].label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="partner-community" className={labelClass}>Community, project or channel</Label>
          <Input id="partner-community" autoComplete="organization" maxLength={120} value={values.community} onChange={(event) => set({ community: event.target.value })} className={`${fieldClass} h-12`} />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="partner-link" className={labelClass}>Link (optional)</Label>
          <Input id="partner-link" inputMode="url" maxLength={280} placeholder="discord.gg/yourserver" value={values.link} onChange={(event) => set({ link: event.target.value })} className={`${fieldClass} h-12`} />
        </div>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="partner-message" className={labelClass}>What would you like to do together?</Label>
        <Textarea id="partner-message" rows={5} maxLength={2000} value={values.message} onChange={(event) => set({ message: event.target.value })} className={`${fieldClass} py-3`} />
      </div>
      <div aria-hidden="true" className="absolute -left-[9999px]">
        <label htmlFor="partner-website">Leave this empty</label>
        <input id="partner-website" name="website" tabIndex={-1} autoComplete="off" value={trap} onChange={(event) => setTrap(event.target.value)} />
      </div>
      {failure ? <Notice tone="error">{failure}</Notice> : null}
      <SubmitButton busy={send.isPending}>Send enquiry</SubmitButton>
      <p className="text-sm text-muted-foreground">Your details go to the SIXM team and aren’t shown publicly.</p>
    </form>
  );
}
