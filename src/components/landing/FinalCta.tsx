import car from "@/assets/sixm-roadmap-branded-car.png.asset.json";
import { SectionHeading } from "@/components/landing/SectionHeading";

const roadmap = [
  [
    "Built",
    "Multiplayer foundation",
    "The Windows launcher is built and the first version of our multiplayer networking is working.",
  ],
  [
    "In development",
    "Better sync",
    "We’re refining how player movement and changes in the world appear on everyone’s screen.",
  ],
  [
    "Beta goal",
    "One SIXM community server",
    "We want everyone to be able to test together on one official server run by the SIXM team.",
  ],
  [
    "Coming soon",
    "More ways to play",
    "Documentation, the script marketplace and the server directory will open later.",
  ],
] as const;

export function FinalCta() {
  return (
    <section id="roadmap" aria-labelledby="roadmap-title" className="site-width py-16 sm:py-20">
      <div className="grid items-center gap-8 md:grid-cols-2">
        <SectionHeading id="roadmap-title" eyebrow="Roadmap" title="The road to beta">
          Our first goal is to make driving together feel consistent for everyone. We haven’t set a
          public release date.
        </SectionHeading>
        <img
          src={car.url}
          alt=""
          width={1920}
          height={647}
          loading="lazy"
          className="mx-auto h-auto w-full max-w-md"
        />
      </div>
      <ol className="mt-10 grid gap-8 border-t border-border pt-8 sm:grid-cols-2 lg:grid-cols-4">
        {roadmap.map(([label, title, text]) => (
          <li key={label}>
            <p
              className={
                label === "In development" ? "marker text-sm" : "text-sm text-muted-foreground"
              }
            >
              {label}
            </p>
            <h3 className="mt-3 text-xl font-semibold">{title}</h3>
            <p className="mt-2 leading-relaxed text-secondary-text">{text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
