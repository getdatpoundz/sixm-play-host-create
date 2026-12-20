export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg viewBox="0 0 64 64" className="h-8 w-8 shrink-0" aria-hidden="true">
        <path d="M18 8h38L46 56H8z" className="fill-primary" />
        <path
          d="M40 18H27l-6 28h17l3.6-15H30l1-5h7.5z M28.6 36h5l-1 5h-5z"
          fillRule="evenodd"
          className="fill-primary-foreground"
        />
      </svg>
      <span className="display text-2xl">SIXM</span>
    </span>
  );
}
