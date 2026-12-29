/** The same angular SIXM mark at watermark and shell scale. */
export function SixmMark({ className, size }: { className?: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 286 246"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M77 0h58L58 246H0zm80 0h54l8 27-112 126zm-60 176 77-72-45 142H71zm86-80 45-42 58 192h-59z" />
    </svg>
  );
}

export function HeroBackdrop() {
  return (
    <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" aria-hidden="true">
      <SixmMark className="absolute -left-[28%] top-0 w-[145%] max-w-none text-hero-symbol sm:-left-[12%] sm:-top-[12%] sm:w-[94%] lg:left-[max(-7rem,calc(50%-54rem))] lg:w-[57rem]" />
    </div>
  );
}
