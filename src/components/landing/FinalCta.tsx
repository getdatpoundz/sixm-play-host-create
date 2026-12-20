import { DiscordButton, DownloadButton, ReleaseMeta } from "@/components/landing/Buttons";

export function FinalCta() {
  return (
    <section className="px-5 pb-5" aria-labelledby="final-cta-title">
      <div className="relative isolate mx-auto max-w-[88rem] overflow-hidden bg-primary text-primary-foreground">
        <span
          aria-hidden="true"
          className="display pointer-events-none absolute -bottom-14 -right-4 -z-10 text-[15rem] leading-none text-primary-foreground/8 sm:text-[22rem]"
        >
          SIXM
        </span>
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-10 sm:py-28">
          <p className="eyebrow">Public Alpha 0.15.0</p>
          <h2 id="final-cta-title" className="display mt-5 max-w-4xl text-6xl sm:text-8xl">
            Be there from the start.
          </h2>
          <p className="mt-6 max-w-xl text-lg text-primary-foreground/80 sm:text-xl">
            Download the Alpha, join the community on Discord and help shape what SIXM becomes.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <DownloadButton tone="inverse" describedBy="final-release" />
            <DiscordButton tone="inverse" />
          </div>
          <ReleaseMeta id="final-release" className="mt-4 text-primary-foreground/70" />
        </div>
      </div>
    </section>
  );
}
