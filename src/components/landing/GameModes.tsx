import { StatusTag } from "@/components/landing/Buttons";
import { SectionHeading } from "@/components/landing/SectionHeading";

const modes = [
  {
    title: "Free Roam",
    text: "Explore the open world with friends and create your own adventures.",
    status: "In Development",
  },
  {
    title: "Roleplay",
    text: "Choose a career and help shape a community-driven GTA 6 roleplay (RP) world.",
    status: "Planned",
  },
  {
    title: "Racing",
    text: "Line up on the streets and race friends through the city.",
    status: "Planned",
  },
  {
    title: "Co-op Missions",
    text: "Team up with a crew and take on missions built by the community.",
    status: "Planned",
  },
  {
    title: "PvP Arenas",
    text: "Face off against other teams in competitive, round-based matches.",
    status: "Planned",
  },
  {
    title: "Custom Modes",
    text: "Stunts, minigames and ideas nobody has thought of yet.",
    status: "Planned",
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
        title="Your world. More ways to play."
        id="game-modes-title"
      >
        The trailer presents an open-world multiplayer vision. The modes below are development ideas, not experiences available to play today.
      </SectionHeading>

      <ul className="mt-14 grid border-t border-border sm:grid-cols-2 lg:grid-cols-3">
        {modes.map((mode) => (
          <li
            key={mode.title}
            className="flex flex-col items-start border-b border-border py-8 sm:px-6"
          >
            <StatusTag status={mode.status} />
            <h3 className="display mt-6 text-4xl">{mode.title}</h3>
            <p className="mt-2 max-w-sm text-foreground/85">{mode.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
