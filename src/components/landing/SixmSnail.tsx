import { SixmMark } from "./HeroBackdrop";

// Drawn at two different sizes so the nearer eye sits in front of the far one.
function Eye({ transform }: { transform: string }) {
  return (
    <g transform={transform}>
      <circle r="57" fill="var(--primary)" />
      <path d="M-46 2A46 46 0 0 1 36-25" stroke="var(--snail-shine)" strokeWidth="7" fill="none" />
      <ellipse rx="44" ry="45" fill="var(--foreground)" strokeWidth="5" />
      <path d="M-38 15Q-10 48 32 22C13 52-28 45-38 15" fill="var(--snail-silver)" stroke="none" />
      <g stroke="none">
        <ellipse cx="-11" cy="4" rx="28" ry="32" fill="var(--snail-ink)" />
        <circle cx="-19" cy="-10" r="10" fill="var(--foreground)" />
        <circle cx="-2" cy="9" r="4.5" fill="var(--foreground)" />
      </g>
    </g>
  );
}

export function SixmSnail({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 576 410"
      className={className}
      role="img"
      aria-label="The SIXM racing snail, with a lime green body and a wheel for a shell"
      stroke="var(--snail-ink)"
      strokeWidth="9"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    >
      <g stroke="none">
        <ellipse cx="288" cy="360" rx="225" ry="12" fill="var(--snail-ink)" />
        <path
          fill="var(--snail-metal)"
          d="M376 96h160l-18 17H376zm50 35h138l-8 9H426zm23 126h96l-15 12h-81zM8 359h140v4H4z"
        />
        <path
          fill="var(--primary)"
          d="M415 162h124l-13 12H415zm50 115h50l-5 5h-45zM36 341h99v6H28z"
        />
        <path
          fill="var(--foreground)"
          d="m27 158 5 17 16 6-16 5-5 17-5-17-16-5 16-6zm277-134 6 19 18 5-18 6-6 19-6-19-18-6 18-5z"
        />
      </g>

      {/* Offset tyre and machined rim around the SIXM hub. */}
      <g transform="rotate(-10 360 202)">
        <path fill="var(--snail-metal)" d="M340 59h34a144 144 0 0 1 0 288h-34z" />
        <path
          strokeWidth="6"
          d="m421 128 38-23m-17 49 40-19m-29 48 40-14m-35 45 39-9m-45 45 39-7m-53 40 38-3"
        />
        <circle cx="340" cy="203" r="144" fill="var(--snail-graphite)" />
        <circle cx="340" cy="203" r="121" stroke="var(--snail-metal)" strokeWidth="13" />
        <path d="M241 133a121 121 0 0 1 178-22" stroke="var(--snail-silver)" strokeWidth="8" />
        <path d="M437 132a121 121 0 0 1-13 157" stroke="var(--primary)" strokeWidth="9" />
        <circle cx="340" cy="203" r="97" fill="var(--snail-ink)" strokeWidth="5" />
        <circle cx="340" cy="203" r="91" stroke="var(--snail-metal)" strokeWidth="3" />
        <g transform="translate(280 143)" stroke="none">
          <SixmMark size={120} className="text-primary" />
        </g>
      </g>

      {/* The feelers meet the head behind the eyes. */}
      <path fill="var(--primary)" d="m111 222-20-85 20-5 32 78 28-83 26 6-18 96z" />
      <path
        fill="var(--primary)"
        d="M65 252c0-39 24-70 73-70 47 0 79 25 96 62 26 57 70 70 164 65 58-3 100-23 125-14 16 6 4 25-16 37-30 18-87 28-180 28H122c-40 0-60-9-56-26 3-10 20-18 34-19-24-15-35-36-35-63Z"
      />
      <path
        stroke="none"
        fill="var(--snail-mid)"
        d="M76 332c56 8 85-17 108-3 27 16 101 13 191 6 61-5 113-17 146-35-2 17-42 43-106 49-85 9-196 6-295 6-29 0-55-3-44-23Z"
      />
      <path d="M100 315q38 14 67-1" strokeWidth="6" />
      <path d="M83 250q-1-42 51-51" stroke="var(--snail-shine)" strokeWidth="10" />
      <path
        d="M104 264c14 8 44 3 62-14-2 45-53 56-62 14Z"
        fill="var(--snail-ink)"
        strokeWidth="6"
      />
      <path d="M123 282q11-11 25-4-10 12-25 4" fill="var(--snail-shine)" stroke="none" />
      <path d="M158 245q8-2 15 7" strokeWidth="6" />
      <path d="M180 268h18m-14 9h9" stroke="var(--snail-mid)" strokeWidth="5" />
      <g fill="var(--snail-ink)" stroke="none" transform="translate(241 296) skewX(-20)">
        <path d="M0 0h13v13H0zm26 0h13v13H26zm26 0h13v13H52zM13 13h13v13H13zm26 0h13v13H39zm26 0h13v13H65z" />
      </g>
      <Eye transform="translate(89 118) scale(.9)" />
      <Eye transform="translate(192 97) scale(1.09)" />
    </svg>
  );
}
