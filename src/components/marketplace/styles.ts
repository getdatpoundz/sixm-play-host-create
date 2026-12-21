const focus =
  "focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

export const primaryButton = `eyebrow inline-flex items-center justify-center gap-2 bg-primary px-6 py-3.5 text-sm text-primary-foreground transition-colors hover:bg-foreground hover:text-background disabled:pointer-events-none disabled:opacity-60 ${focus}`;
export const outlineButton = `eyebrow inline-flex items-center justify-center gap-2 border border-foreground/40 px-6 py-3.5 text-sm text-foreground transition-colors hover:border-foreground disabled:pointer-events-none disabled:opacity-60 ${focus}`;
export const dangerButton = `eyebrow inline-flex items-center justify-center gap-2 border border-destructive/70 px-6 py-3.5 text-sm text-foreground transition-colors hover:bg-destructive hover:text-destructive-foreground disabled:pointer-events-none disabled:opacity-60 ${focus}`;
export const fieldClass =
  "rounded-none border-input bg-background px-4 text-base shadow-none focus-visible:ring-2 md:text-base";
export const labelClass = "eyebrow text-xs text-foreground/80";
