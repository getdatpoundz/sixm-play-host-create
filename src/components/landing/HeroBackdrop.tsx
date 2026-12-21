import symbol from "@/assets/sixm-symbol.png.asset.json";

export function HeroBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -bottom-20 -right-24 -z-10 h-[28rem] w-[32rem] bg-hero-symbol opacity-40 sm:-bottom-32 sm:-right-28 sm:h-[42rem] sm:w-[48rem] sm:opacity-100"
      style={{ maskImage: `url(${symbol.url})`, maskSize: "contain", maskRepeat: "no-repeat", maskPosition: "center" }}
    />
  );
}
