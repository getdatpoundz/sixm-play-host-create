import { ComingSoon } from "@/components/landing/ComingSoon";
import { betaSignupOnly, upcomingHead } from "@/lib/upcoming";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute, stripSearchParams, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { z } from "zod";

import { MarketplaceShell, PageHeading } from "@/components/marketplace/MarketplaceShell";
import { ScriptCard } from "@/components/marketplace/ScriptCard";
import { fieldClass, outlineButton, primaryButton } from "@/components/marketplace/styles";
import { Input } from "@/components/ui/input";
import { CATEGORIES, PAGE_SIZE, isCategory } from "@/lib/marketplace";
import { listScripts } from "@/lib/marketplace.functions";
import { pageHead } from "@/lib/seo";
import { cn } from "@/lib/utils";

const title = "Free GTA 6 Server Scripts — SIXM Script Marketplace";
const description =
  "Browse free custom scripts for SIXM GTA 6 (GTA VI) multiplayer servers, reviewed by SIXM before listing. Download them for your server or publish your own.";

const searchSchema = z.object({
  q: z.string().default("").catch(""),
  category: z.string().default("").catch(""),
  page: z.number().int().default(1).catch(1),
  officialPage: z.number().int().default(1).catch(1),
});

type Filters = { q: string; category: string; page: number; official?: boolean };

const listOptions = (filters: Filters) =>
  queryOptions({
    queryKey: ["marketplace", "list", filters],
    queryFn: () => listScripts({ data: filters }),
  });

export const Route = createFileRoute("/marketplace/")({
  staticData: { sitemap: !betaSignupOnly },
  validateSearch: searchSchema,
  search: { middlewares: [stripSearchParams({ q: "", category: "", page: 1, officialPage: 1 })] },
  loaderDeps: ({ search }) => ({
    q: search.q,
    category: search.category,
    page: search.page,
    officialPage: search.officialPage,
  }),
  loader: ({ context, deps }) =>
    betaSignupOnly
      ? undefined
      : Promise.all([
          context.queryClient.ensureQueryData(
            listOptions({ q: deps.q, category: deps.category, page: deps.page }),
          ),
          context.queryClient.ensureQueryData(
            listOptions({
              q: deps.q,
              category: deps.category,
              page: deps.officialPage,
              official: true,
            }),
          ),
        ]),
  head: () =>
    betaSignupOnly
      ? upcomingHead("/marketplace")
      : pageHead({ title, description, path: "/marketplace" }),
  errorComponent: MarketplaceError,
  notFoundComponent: () => (
    <MarketplaceShell>
      <PageHeading eyebrow="Script marketplace" title="Page not found" />
    </MarketplaceShell>
  ),
  component: betaSignupOnly ? () => <ComingSoon path="/marketplace" /> : MarketplacePage,
});

function MarketplaceError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <MarketplaceShell>
      <PageHeading eyebrow="Script marketplace" title="Scripts could not load">
        Something went wrong on our side.
      </PageHeading>
      <button
        type="button"
        className={cn(primaryButton, "mt-8")}
        onClick={() => {
          void router.invalidate();
          reset();
        }}
      >
        Try again
      </button>
    </MarketplaceShell>
  );
}

const chip =
  "inline-flex min-h-10 items-center rounded-md border px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring";

function MarketplacePage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const category = isCategory(search.category) ? search.category : "";
  const { data } = useSuspenseQuery(listOptions({ q: search.q, category: search.category, page: search.page }));
  const { data: official } = useSuspenseQuery(listOptions({ q: search.q, category: search.category, page: search.officialPage, official: true }));
  const [text, setText] = useState(search.q);
  useEffect(() => setText(search.q), [search.q]);

  const pages = Math.max(1, Math.ceil(data.total / PAGE_SIZE));
  const filtered = Boolean(search.q || category);

  function submit(event: FormEvent) {
    event.preventDefault();
    void navigate({ to: ".", search: (prev) => ({ ...prev, q: text.trim(), page: 1, officialPage: 1 }) });
  }

  return (
    <MarketplaceShell>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <PageHeading eyebrow="Free scripts" title="Script marketplace">
          Find server scripts from SIXM and independent creators. Every listing goes through review.
        </PageHeading>
        <Link to="/marketplace/publish" className={primaryButton}>
          Publish a script
        </Link>
      </div>

      <form onSubmit={submit} role="search" className="mt-8 flex max-w-2xl gap-2">
        <label htmlFor="script-search" className="sr-only">
          Search scripts
        </label>
        <Input
          id="script-search"
          type="search"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Search scripts"
          className={cn(fieldClass, "h-12")}
        />
        <button type="submit" className={cn(outlineButton, "shrink-0 px-4")} aria-label="Search">
          <Search className="h-4 w-4" aria-hidden="true" />
        </button>
      </form>

      <nav aria-label="Categories" className="mt-4 flex flex-wrap gap-2">
        <Link
          from={Route.fullPath}
          to="."
          search={(prev) => ({ ...prev, category: "", page: 1, officialPage: 1 })}
          aria-current={category === "" ? "true" : undefined}
          className={cn(
            chip,
            category === ""
              ? "border-input bg-accent text-foreground"
              : "border-transparent bg-surface text-secondary-text hover:bg-card",
          )}
        >
          All
        </Link>
        {CATEGORIES.map((item) => (
          <Link
            key={item}
            from={Route.fullPath}
            to="."
            search={(prev) => ({ ...prev, category: item, page: 1, officialPage: 1 })}
            aria-current={category === item ? "true" : undefined}
            className={cn(
              chip,
              category === item
                ? "border-input bg-accent text-foreground"
                : "border-transparent bg-surface text-secondary-text hover:bg-card",
            )}
          >
            {item}
          </Link>
        ))}
      </nav>

      <section
        aria-labelledby="official-scripts"
        className="mt-10 border border-border bg-surface p-5 sm:p-8"
      >
        <h2 id="official-scripts" className="display text-2xl sm:text-3xl">
          Official SIXM scripts
        </h2>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          The SIXM team publishes these releases. Check each release’s instructions for runtime
          compatibility.
        </p>
        {official.items.length ? (
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {official.items.map((script) => (
              <li key={script.id}>
                <ScriptCard script={script} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-6 border-t border-border pt-5 text-muted-foreground">
            {filtered
              ? "No official releases match these filters."
              : "The SIXM team hasn’t published any scripts yet."}
          </p>
        )}
        {official.total > PAGE_SIZE ? <nav aria-label="Official pages" className="mt-6 flex flex-wrap items-center gap-4">
          <Link from={Route.fullPath} to="." search={prev => ({ ...prev, officialPage: Math.max(1, official.page - 1) })} disabled={official.page <= 1} className={outlineButton}>Previous official releases</Link>
          <span className="font-mono text-xs">Page {official.page} of {Math.ceil(official.total / PAGE_SIZE)}</span>
          <Link from={Route.fullPath} to="." search={prev => ({ ...prev, officialPage: official.page + 1 })} disabled={official.page >= Math.ceil(official.total / PAGE_SIZE)} className={outlineButton}>Next official releases</Link>
        </nav> : null}
      </section>

      <div className="mt-10">
        <h2 className="display text-2xl sm:text-3xl">Community scripts</h2>
        <p className="mt-3 text-muted-foreground">
          Independent creators publish these scripts after SIXM review.
        </p>
      </div>
      {data.items.length ? (
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.items.map((script) => (
            <li key={script.id}>
              <ScriptCard script={script} />
            </li>
          ))}
        </ul>
      ) : (
        <section className="mt-6 border border-border bg-surface p-5 sm:p-8">
          <h2 className="display text-xl">
            {filtered ? "No matching scripts" : "No community scripts yet"}
          </h2>
          <p className="mt-3 max-w-lg text-muted-foreground">
            {filtered
              ? "Try another search or category."
              : "Submit a free script for review to get it listed here."}
          </p>
          {filtered ? (
            <Link to="/marketplace" className={cn(outlineButton, "mt-6")}>
              Show all scripts
            </Link>
          ) : (
            <Link to="/marketplace/publish" className={cn(primaryButton, "mt-6")}>
              Publish a script
            </Link>
          )}
        </section>
      )}

      {pages > 1 ? (
        <nav aria-label="Pages" className="mt-10 flex flex-wrap items-center gap-4">
          <Link
            from={Route.fullPath}
            to="."
            search={(prev) => ({ ...prev, page: Math.max(1, data.page - 1) })}
            disabled={data.page <= 1}
            className={cn(outlineButton, data.page <= 1 && "pointer-events-none opacity-50")}
          >
            Previous
          </Link>
          <span className="font-mono text-sm text-muted-foreground">
            Page {data.page} of {pages}
          </span>
          <Link
            from={Route.fullPath}
            to="."
            search={(prev) => ({ ...prev, page: data.page + 1 })}
            disabled={data.page >= pages}
            className={cn(outlineButton, data.page >= pages && "pointer-events-none opacity-50")}
          >
            Next
          </Link>
        </nav>
      ) : null}
    </MarketplaceShell>
  );
}
