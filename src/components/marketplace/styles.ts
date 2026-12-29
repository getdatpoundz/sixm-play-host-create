const focus =
  "focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const button = `inline-flex items-center justify-center gap-2 rounded-md px-5 py-3 text-center text-sm font-semibold transition-colors disabled:pointer-events-none disabled:opacity-60 ${focus}`;
export const primaryButton = `${button} bg-primary text-primary-foreground hover:bg-foreground hover:text-background`;
export const outlineButton = `${button} border border-input text-foreground hover:bg-accent`;
export const dangerButton = `${button} border border-destructive/70 text-foreground hover:bg-destructive hover:text-destructive-foreground`;
export const fieldClass =
  "rounded-md border-input bg-background px-4 text-base shadow-none focus-visible:ring-2 md:text-base";
export const labelClass = "text-sm font-medium text-secondary-text";
export const tabClass =
  "shrink-0 border-b-2 border-transparent px-1 py-3 text-sm font-medium text-secondary-text transition-colors hover:text-foreground data-[status=active]:border-primary data-[status=active]:text-foreground";
