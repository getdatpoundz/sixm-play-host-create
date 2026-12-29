import { DiscordButton, RegistrationButton } from "./Buttons";
import { HeroBackdrop } from "./HeroBackdrop";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";
import { SixmSnail } from "./SixmSnail";
import { upcomingSections, type UpcomingPath } from "@/lib/upcoming";

export function ComingSoon({ path }: { path: UpcomingPath }) {
  const { name, description } = upcomingSections[path];
  return (
    <div className="flex min-h-svh flex-col">
      <SiteHeader />
      <main className="relative isolate flex flex-1 items-center bg-surface pt-16">
        <HeroBackdrop />
        <div className="site-width grid items-center gap-8 py-14 md:grid-cols-[1.3fr_1fr] md:py-24">
          <div>
            <p className="marker text-sm text-secondary-text">{name}</p>
            <h1 className="headline mt-4 text-6xl lg:text-8xl">Coming soon</h1>
            <p className="mt-5 max-w-md text-lg text-secondary-text">{description}</p>
            <p className="mt-3 max-w-md text-secondary-text">
              Enter the beta draw or join our Discord for community events.
            </p>
            <div className="mt-7 flex flex-wrap gap-3 max-[380px]:flex-col">
              <RegistrationButton />
              <DiscordButton />
            </div>
          </div>
          <SixmSnail className="mx-auto w-4/5 max-w-sm" />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
