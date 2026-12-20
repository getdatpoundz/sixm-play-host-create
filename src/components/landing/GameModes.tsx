import coop from "@/assets/mode-coop.jpg";
import custom from "@/assets/mode-custom.jpg";
import freeroam from "@/assets/mode-freeroam.jpg";
import pvp from "@/assets/mode-pvp.jpg";
import racing from "@/assets/mode-racing.jpg";
import roleplay from "@/assets/mode-roleplay.jpg";
import { StatusTag } from "@/components/landing/Buttons";
import { SectionHeading } from "@/components/landing/SectionHeading";

const modes = [
  {
    title: "Free Roam",
    text: "Explore the open world with friends and create your own adventures.",
    status: "In Development",
    image: freeroam,
    alt: "Two sports cars and a motorbike on a coastal highway at sunset",
  },
  {
    title: "Roleplay",
    text: "Build a character, choose a career and live your own story.",
    status: "Planned",
    image: roleplay,
    alt: "A paramedic beside an ambulance outside a neon-lit diner",
  },
  {
    title: "Racing",
    text: "Line up on the streets and race friends through the city.",
    status: "Planned",
    image: racing,
    alt: "Three tuned cars launching off a start line on a wet street",
  },
  {
    title: "Co-op Missions",
    text: "Team up with a crew and take on missions built by the community.",
    status: "Planned",
    image: coop,
    alt: "A crew of four standing by a van, looking across a city street",
  },
  {
    title: "PvP Arenas",
    text: "Face off against other teams in competitive, round-based matches.",
    status: "Planned",
    image: pvp,
    alt: "Two teams facing each other in a smoke-filled container yard",
  },
  {
    title: "Custom Modes",
    text: "Stunts, minigames and ideas nobody has thought of yet.",
    status: "Planned",
    image: custom,
    alt: "A car jumping between glowing ramps high above a city",
  },
] as const;

export function GameModes() {
  return (
    <section
      id="game-modes"
      aria-labelledby="game-modes-title"
      className="mx-auto max-w-7xl px-5 py-24 sm:py-32"
    >
      <SectionHeading
        eyebrow="Explore game modes"
        title="A world of possibilities."
        id="game-modes-title"
      >
        Discover the experiences we are building towards.
      </SectionHeading>

      <ul className="mt-14 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {modes.map((mode) => (
          <li
            key={mode.title}
            className="reveal group relative isolate flex aspect-[4/3] flex-col justify-end overflow-hidden p-6"
          >
            <img
              src={mode.image}
              alt={mode.alt}
              width={1100}
              height={826}
              loading="lazy"
              className="absolute inset-0 -z-20 h-full w-full object-cover transition-transform duration-700 motion-safe:group-hover:scale-105"
            />
            <div className="absolute inset-0 -z-10 bg-linear-to-t from-background via-background/55 to-transparent" />
            <div className="absolute left-4 top-4">
              <StatusTag status={mode.status} />
            </div>
            <h3 className="display text-4xl sm:text-5xl">{mode.title}</h3>
            <p className="mt-2 max-w-sm text-foreground/85">{mode.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
