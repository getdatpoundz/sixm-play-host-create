import { Pause, Play } from "lucide-react";
import { useRef, useState } from "react";

import loop from "@/assets/city_street_loop.mp4.asset.json";
import heroCity from "@/assets/hero-city.jpg";

export function HeroBackdrop() {
  const video = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(false);

  const toggle = () => {
    const v = video.current;
    if (!v) return;
    if (v.paused) {
      void v.play();
      setPaused(false);
    } else {
      v.pause();
      setPaused(true);
    }
  };

  return (
    <>
      <img
        src={heroCity}
        alt="Regnvåt stadsgata i skymningen med en svart sportbil under palmer"
        width={1792}
        height={1008}
        fetchPriority="high"
        className="absolute inset-0 -z-20 h-full w-full object-cover object-right"
      />
      <video
        ref={video}
        src={loop.url}
        poster={heroCity}
        autoPlay
        muted
        loop
        playsInline
        aria-hidden="true"
        className="absolute inset-0 -z-20 h-full w-full object-cover object-right motion-reduce:hidden"
      />
      <button
        type="button"
        onClick={toggle}
        aria-label={paused ? "Spela bakgrundsvideon" : "Pausa bakgrundsvideon"}
        className="absolute right-5 top-5 z-10 border border-border bg-background/70 p-2.5 text-foreground backdrop-blur-sm transition-colors hover:border-foreground motion-reduce:hidden"
      >
        {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
      </button>
    </>
  );
}
