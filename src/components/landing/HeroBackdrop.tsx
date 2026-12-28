import symbol from "@/assets/sixm-symbol-v2.png.asset.json";

export function HeroBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -left-40 -top-10 -z-10 h-[30rem] w-[34rem] bg-hero-symbol opacity-60 sm:-left-32 sm:h-[44rem] sm:w-[50rem]"
      style={{ maskImage: `url(${symbol.url})`, maskSize: "contain", maskRepeat: "no-repeat", maskPosition: "center" }}
    />
  );
}
