import { AdminTag } from "@/components/features/AdminTag";
import { useFeature } from "@/components/features/useFeatures";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";

import migrationArtwork from "@/assets/sixm-fivem-folders.png.asset.json";
import { SectionHeading } from "@/components/landing/SectionHeading";

const steps = [
  ["Folder or ZIP", "The check starts with a FiveM server folder or ZIP file."],
  ["Configuration", "The tool reads your configuration and resource manifests."],
  ["Resources", "Check the report for dependencies and resources that need work."],
  ["Next steps", "Identify scripts to rewrite and assets that need SIXM support."],
] as const;

export function ServerOwners() {
  const tools = useFeature("developer_tools");
  const hosting = useFeature("server_hosting");
  return (
    <section
      id="server-owners"
      aria-labelledby="server-owners-title"
      className="site-width py-16 sm:py-20"
    >
      <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
        <div>
          <SectionHeading
            eyebrow="Migration preview"
            id="server-owners-title"
            title="FiveM to SIXM"
          >
            We’re testing a compatibility checker for FiveM communities. It reads your setup in the
            browser and shows which resources need changes before a move to SIXM.
          </SectionHeading>
          {tools.allowed ? null : (
            <p className="mt-5 text-sm text-muted-foreground">
              The checker is coming soon. Your files stay on your device.
            </p>
          )}
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm font-medium">
            <Link
              to="/partners"
              search={{ type: "server_owner" }}
              className="inline-flex items-center gap-2 rounded-md border border-input px-4 py-3 transition-colors hover:bg-card"
            >
              Partner as a server owner <ArrowUpRight aria-hidden="true" />
            </Link>
            {tools.allowed ? (
              <Link to="/fivem-import" className="py-2 hover:text-primary">
                Check your setup
                <AdminTag feature="developer_tools" />
              </Link>
            ) : null}
            {hosting.allowed ? (
              <Link to="/server-hosting" className="py-2 hover:text-primary">
                Server hosting
                <AdminTag feature="server_hosting" />
              </Link>
            ) : null}
          </div>
        </div>
        <figure>
          <img
            src={migrationArtwork.url}
            alt="FiveM and SIXM server folders with code, resources and configuration files between them"
            width={1536}
            height={1024}
            loading="lazy"
            className="mx-auto h-auto w-full max-w-lg"
          />
          <figcaption className="text-center text-sm text-muted-foreground">
            The check reports compatibility issues. It can’t convert or run your resources.
          </figcaption>
        </figure>
      </div>
      <ol className="mt-10 grid gap-6 border-t border-border pt-8 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map(([title, text], index) => (
          <li key={title}>
            <h3 className="flex items-center gap-3 font-semibold">
              <span className="text-sm font-medium text-muted-foreground">{index + 1}</span>
              {title}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-secondary-text">{text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
