import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight } from "lucide-react";

import { ScriptCard } from "@/components/marketplace/ScriptCard";
import { listScripts } from "@/lib/marketplace.functions";

const filters = { q: "", category: "", page: 1 };

export const marketplaceSpotlightOptions = queryOptions({
  queryKey: ["marketplace", "list", filters],
  queryFn: () => listScripts({ data: filters }),
  staleTime: 60_000,
});

export function MarketplaceSpotlight() {
  const { data } = useSuspenseQuery(marketplaceSpotlightOptions);
  const scripts = data.items.slice(0, 3);

  return (
    <section id="marketplace-spotlight" aria-labelledby="marketplace-spotlight-title" className="bg-primary text-primary-foreground">
      <div className="mx-auto max-w-[88rem] px-5 py-16 sm:px-10 sm:py-24">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(18rem,0.7fr)] lg:items-end">
          <div>
            <p className="eyebrow">Script Marketplace / Available now</p>
            <h2 id="marketplace-spotlight-title" className="display mt-4 max-w-4xl text-5xl sm:text-7xl">
              Free scripts. Real creators.
            </h2>
          </div>
          <div className="lg:justify-self-end">
            <p className="max-w-md text-lg text-primary-foreground/80">
              Download approved community releases or submit your own. Every new script and file release is reviewed before listing.
            </p>
            <Link
              to="/marketplace"
              className="eyebrow group mt-6 inline-flex items-center gap-3 border-b border-primary-foreground pb-2 transition-opacity hover:opacity-75"
            >
              Browse all scripts
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {scripts.length ? (
          <ul className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {scripts.map((script) => (
              <li key={script.id}>
                <ScriptCard script={script} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-12 grid gap-8 border-y border-primary-foreground/30 py-10 lg:grid-cols-[minmax(0,1.3fr)_minmax(18rem,0.7fr)] lg:items-center">
            <div>
              <p className="display max-w-3xl text-4xl sm:text-5xl">The first community release starts here.</p>
              <p className="mt-4 max-w-xl text-primary-foreground/80">
                No approved scripts are listed yet. Publish the first one and it will appear publicly after SIXM review.
              </p>
            </div>
            <Link
              to="/marketplace/publish"
              className="eyebrow inline-flex items-center justify-center gap-3 bg-primary-foreground px-7 py-4 text-primary transition-opacity hover:opacity-85 lg:justify-self-end"
            >
              Publish a script
              <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
