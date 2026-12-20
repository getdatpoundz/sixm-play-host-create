import heroCity from "@/assets/hero-city.jpg";

export function HeroBackdrop() {
  return (
    <img
      src={heroCity}
      alt="Rain-soaked city street at dusk with a black sports car under palm trees"
      width={1792}
      height={1008}
      fetchPriority="high"
      className="absolute inset-0 -z-20 h-full w-full object-cover object-right"
    />
  );
}
