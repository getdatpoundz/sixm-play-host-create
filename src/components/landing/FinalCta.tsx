import { useAuth } from "@/components/account/AuthProvider";
import car from "@/assets/sixm-roadmap-branded-car.png.asset.json";
import { SectionHeading } from "@/components/landing/SectionHeading";

const stages = [
  [
    "Available now",
    "Accounts and free scripts",
    "Set up your profile, browse reviewed releases and submit scripts.",
  ],
  [
    "In development",
    "Multiplayer networking",
    "The Windows launcher is ready. Work is focused on keeping players and shared gameplay in sync.",
  ],
  [
    "Next",
    "Public servers and downloads",
    "Public Free Roam and the launcher download follow the networking work.",
  ],
] as const;

export function FinalCta() {
  const { isAdmin } = useAuth();
  const roadmap = [
    ...stages,
    isAdmin
      ? [
          "Later",
          "Self-hosting and FiveM migration (admin)",
          "Run your own server or adapt an existing one. Paid scripts are planned for a later stage.",
        ]
      : [
          "Later",
          "Paid scripts",
          "Paid releases are planned for a later stage of the marketplace.",
        ],
  ];
  return (
    <section id="roadmap" aria-labelledby="roadmap-title" className="site-width py-16 sm:py-20">
      <div className="grid items-center gap-8 md:grid-cols-2">
        <SectionHeading id="roadmap-title" eyebrow="Roadmap" title="The road to public servers">
          These are the planned stages of development. There’s no public release date yet.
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
