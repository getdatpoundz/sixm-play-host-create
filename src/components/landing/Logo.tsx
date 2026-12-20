import logo from "@/assets/sixm-logo.png.asset.json";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <img
      src={logo.url}
      alt="SIXM"
      width={1241}
      height={274}
      className={`h-7 w-auto shrink-0 ${className}`}
    />
  );
}
