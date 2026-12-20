import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function SectionHeading({
  eyebrow,
  title,
  children,
  id,
  className,
}: {
  eyebrow: string;
  title: string;
  children?: ReactNode;
  id?: string;
  className?: string;
}) {
  return (
    <div className={cn("reveal max-w-3xl", className)}>
      <p className="eyebrow text-primary">{eyebrow}</p>
      <h2 {...(id ? { id } : {})} className="display mt-4 text-5xl sm:text-6xl lg:text-7xl">
        {title}
      </h2>
      {children ? (
        <p className="mt-5 max-w-xl text-lg text-muted-foreground sm:text-xl">{children}</p>
      ) : null}
    </div>
  );
}
