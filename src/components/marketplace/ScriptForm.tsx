import { useId, type ReactNode } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { CATEGORIES, SCRIPT_BUCKET, validateScriptFile } from "@/lib/marketplace";
import { cn } from "@/lib/utils";

import { fieldClass, labelClass } from "./styles";

export type ListingValues = {
  title: string;
  summary: string;
  description: string;
  installGuide: string;
  category: string;
};

export type VersionValues = { version: string; changelog: string; file: File | null; agreed: boolean };

export const emptyListing: ListingValues = { title: "", summary: "", description: "", installGuide: "", category: "" };
export const emptyVersion: VersionValues = { version: "1.0.0", changelog: "", file: null, agreed: false };

export function Field({ label, hint, children }: { label: string; hint?: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className="grid gap-2">
      <Label htmlFor={id} className={labelClass}>
        {label}
      </Label>
      {children(id)}
      {hint ? <p className="text-sm text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function ListingFields({ value, onChange }: { value: ListingValues; onChange: (value: ListingValues) => void }) {
  const set = (patch: Partial<ListingValues>) => onChange({ ...value, ...patch });
  return (
    <div className="grid gap-6">
      <Field label="Title">
        {(id) => (
          <Input id={id} value={value.title} maxLength={80} onChange={(event) => set({ title: event.target.value })} className={cn(fieldClass, "h-12")} />
        )}
      </Field>
      <Field label="Short summary" hint="One or two sentences shown in the marketplace list.">
        {(id) => (
          <Input id={id} value={value.summary} maxLength={160} onChange={(event) => set({ summary: event.target.value })} className={cn(fieldClass, "h-12")} />
        )}
      </Field>
      <fieldset className="grid gap-3">
        <legend className={cn(labelClass, "mb-3")}>Category</legend>
        <div role="radiogroup" aria-label="Category" className="flex flex-wrap gap-2">
          {CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              role="radio"
              aria-checked={value.category === category}
              onClick={() => set({ category })}
              className={cn(
                "eyebrow border px-3 py-2 text-xs transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                value.category === category
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-foreground/30 text-foreground/80 hover:border-foreground",
              )}
            >
              {category}
            </button>
          ))}
        </div>
      </fieldset>
      <Field label="Description" hint="What the script does, what it needs and how it can be configured.">
        {(id) => (
          <Textarea id={id} rows={8} value={value.description} maxLength={8000} onChange={(event) => set({ description: event.target.value })} className={cn(fieldClass, "py-3")} />
        )}
      </Field>
      <Field label="Install guide" hint="Step-by-step instructions for server owners. Optional, but recommended.">
        {(id) => (
          <Textarea id={id} rows={6} value={value.installGuide} maxLength={8000} onChange={(event) => set({ installGuide: event.target.value })} className={cn(fieldClass, "py-3")} />
        )}
      </Field>
    </div>
  );
}

export function VersionFields({ value, onChange }: { value: VersionValues; onChange: (value: VersionValues) => void }) {
  const set = (patch: Partial<VersionValues>) => onChange({ ...value, ...patch });
  const agreeId = useId();
  return (
    <div className="grid gap-6">
      <Field label="Version" hint="For example 1.0.0.">
        {(id) => (
          <Input id={id} value={value.version} maxLength={14} onChange={(event) => set({ version: event.target.value })} className={cn(fieldClass, "h-12 max-w-48 font-mono")} />
        )}
      </Field>
      <Field label="What is new in this version" hint="Optional.">
        {(id) => (
          <Textarea id={id} rows={3} value={value.changelog} maxLength={2000} onChange={(event) => set({ changelog: event.target.value })} className={cn(fieldClass, "py-3")} />
        )}
      </Field>
      <Field label="Script file (.zip)" hint="One .zip archive, up to 50 MB.">
        {(id) => (
          <Input
            id={id}
            type="file"
            accept=".zip,application/zip"
            onChange={(event) => set({ file: event.target.files?.[0] ?? null })}
            className={cn(fieldClass, "h-12 py-2.5 file:mr-4 file:text-foreground")}
          />
        )}
      </Field>
      <div className="flex items-start gap-3">
        <input
          id={agreeId}
          type="checkbox"
          checked={value.agreed}
          onChange={(event) => set({ agreed: event.target.checked })}
          className="mt-1 h-4 w-4 shrink-0 accent-primary"
        />
        <label htmlFor={agreeId} className="text-sm text-foreground/85">
          I made this script or have the right to share it, it contains no malicious or hidden code, and I
          accept that SIXM reviews it before it is listed.
        </label>
      </div>
    </div>
  );
}

/** Checks the file and terms, then stores the archive in the creator's private folder. */
export async function uploadScriptFile(userId: string, value: VersionValues): Promise<{ filePath: string; fileName: string }> {
  if (!value.file) throw new Error("Choose the .zip file to upload.");
  const problem = validateScriptFile(value.file);
  if (problem) throw new Error(problem);
  if (!value.agreed) throw new Error("Confirm the creator rules before you submit.");
  const filePath = `${userId}/${crypto.randomUUID()}.zip`;
  const { error } = await supabase.storage
    .from(SCRIPT_BUCKET)
    .upload(filePath, value.file, { contentType: "application/zip", upsert: false });
  if (error) throw new Error("The file could not be uploaded. Check your connection and try again.");
  return { filePath, fileName: value.file.name };
}
