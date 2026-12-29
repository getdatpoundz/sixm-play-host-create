import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function SectionHeading({
  eyebrow,
  title,
  children,
  id,
  className,
  as: Heading = "h2",
}: {
  as?: "h1" | "h2";
  eyebrow: string;
  title: string;
  children?: ReactNode;
  id?: string;
  className?: string;
}) {
  return (
    <div className={cn("max-w-3xl", className)}>
      <p className="marker text-sm text-secondary-text">{eyebrow}</p>
      <Heading {...(id ? { id } : {})} className="headline mt-3 text-4xl sm:text-6xl">
        {title}
      </Heading>
      {children ? <p className="mt-4 max-w-xl text-lg text-secondary-text">{children}</p> : null}
    </div>
  );
}
