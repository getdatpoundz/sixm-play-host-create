import { ArrowRight, Download } from "lucide-react";

export function FinalCta() {
  return (
    <section className="px-5 pb-5" aria-labelledby="slut-cta-rubrik">
      <div className="relative isolate mx-auto max-w-[88rem] overflow-hidden bg-primary text-primary-foreground">
        <span
          aria-hidden="true"
          className="display pointer-events-none absolute -bottom-14 -right-4 -z-10 text-[15rem] leading-none text-primary-foreground/8 sm:text-[22rem]"
        >
          SIXM
        </span>
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-10 sm:py-24">
          <p className="eyebrow">SIXM · Spela / Hosta / Skapa</p>
          <h2 id="slut-cta-rubrik" className="display mt-5 max-w-4xl text-6xl sm:text-8xl">
            Nästa värld. Dina regler.
          </h2>
          <p className="mt-6 max-w-xl text-lg text-primary-foreground/80 sm:text-xl">
            Börja som spelare, bygg en community eller skapa innehåll som gör servern till din
            egen.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <a
              href="https://sixm-downloads.seyedpourarya.chatgpt.site/SIXM_Van_0.15.0.zip"
              download="SIXM_Van_0.15.0.zip"
              aria-describedby="slut-cta-nedladdning"
              className="eyebrow inline-flex items-center gap-2 bg-primary-foreground px-6 py-4 text-base text-primary"
            >
              <Download className="h-5 w-5" aria-hidden="true" />
              Ladda ner SIXM Launcher
            </a>
            <a
              href="#spela"
              className="eyebrow inline-flex items-center gap-2 border border-primary-foreground/40 px-6 py-4 text-base transition-colors hover:bg-primary-foreground hover:text-primary"
            >
              Utforska plattformen <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
          <p id="slut-cta-nedladdning" className="mt-3 text-sm text-primary-foreground/70">
            Alpha 0.15.0 · Windows x64 · 36,4 MB
          </p>
        </div>
      </div>
    </section>
  );
}
