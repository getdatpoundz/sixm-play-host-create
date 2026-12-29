import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useState, type ReactNode } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NAME_HINT, NAME_MAX } from "@/lib/profile";
import { cn } from "@/lib/utils";

const inputClass =
  "h-12 rounded-md border-input bg-background px-4 text-base shadow-none focus-visible:ring-2 md:text-base";

export function EmailField({
  id,
  label = "Email",
  value,
  onChange,
}: {
  id: string;
  label?: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id} className="text-sm font-medium text-secondary-text">
        {label}
      </Label>
      <Input
        id={id}
        type="email"
        name="email"
        autoComplete="email"
        inputMode="email"
        required
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={inputClass}
      />
    </div>
  );
}

export function NameField({
  id,
  value,
  onChange,
  onBlur,
  error,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  error: string | null;
}) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id} className="text-sm font-medium text-secondary-text">
        Display name
      </Label>
      <Input
        id={id}
        name="display-name"
        autoComplete="nickname"
        spellCheck={false}
        required
        maxLength={NAME_MAX}
        aria-invalid={error ? true : undefined}
        aria-describedby={`${id}-hint`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
        className={inputClass}
      />
      <p id={`${id}-hint`} role={error ? "alert" : undefined} className={cn("text-sm", error ? "text-foreground" : "text-muted-foreground")}>
        {error ?? NAME_HINT}
      </p>
    </div>
  );
}

export function PasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete,
  minLength,
  hint,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: "current-password" | "new-password";
  minLength?: number;
  hint?: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="grid gap-2">
      <Label htmlFor={id} className="text-sm font-medium text-secondary-text">
        {label}
      </Label>
      <div className="relative">
        <Input
          id={id}
          type={visible ? "text" : "password"}
          name={id}
          autoComplete={autoComplete}
          required
          {...(minLength ? { minLength } : {})}
          {...(hint ? { "aria-describedby": `${id}-hint` } : {})}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={cn(inputClass, "pr-12")}
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          aria-pressed={visible}
          className="absolute inset-y-0 right-0 inline-flex w-12 items-center justify-center text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        >
          {visible ? (
            <EyeOff className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Eye className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>
      {hint ? (
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function SubmitButton({ busy, children }: { busy: boolean; children: ReactNode }) {
  return (
    <button
      type="submit"
      disabled={busy}
      className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-primary px-5 py-3 font-semibold text-base text-primary-foreground transition-colors hover:bg-foreground hover:text-background focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-70"
    >
      {busy ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : null}
      {children}
    </button>
  );
}

export function Notice({
  tone,
  children,
}: {
  tone: "error" | "success";
  children: ReactNode;
}) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "rounded-sm border-l-2 bg-surface px-4 py-3 text-sm",
        tone === "error" ? "border-destructive text-foreground" : "border-primary text-foreground",
      )}
    >
      {children}
    </div>
  );
}

export function LoadingPanel({ label }: { label: string }) {
  return (
    <div role="status" className="flex min-h-48 items-center justify-center gap-3 text-muted-foreground">
      <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}
