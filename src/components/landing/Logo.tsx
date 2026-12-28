import { cn } from "@/lib/utils";
import symbol from "@/assets/sixm-symbol-v2.png.asset.json";
import wordmark from "@/assets/sixm-wordmark.png.asset.json";

/**
 * The SIXM lockup: the angular symbol mark beside the SIXM wordmark.
 * Both images are white/lime on transparent, so the lockup belongs on dark surfaces.
 * The wrapper carries the height; the images fill it.
 */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={cn("inline-flex h-7 items-center gap-2", className)}>
      <img
        src={symbol.url}
        alt=""
        aria-hidden="true"
        width={1920}
        height={1649}
        className="h-full w-auto shrink-0"
      />
      <img
        src={wordmark.url}
        alt="SIXM"
        width={941}
        height={214}
        className="h-full w-auto"
      />
    </span>
  );
}
