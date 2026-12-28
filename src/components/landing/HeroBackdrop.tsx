import city from "@/assets/hero-city.jpg";

export function HeroBackdrop() {
  return (
    <div className="scene" aria-hidden="true">
      <img src={city} alt="" width={1792} height={1008} fetchPriority="high" />
    </div>
  );
}
