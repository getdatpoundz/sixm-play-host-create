import { createFileRoute } from "@tanstack/react-router";

import { AccountShell } from "@/components/account/AccountShell";
import { TesterPanel } from "@/components/tester/TesterPanel";
import { pageHead } from "@/lib/seo";

const title = "SIXM Beta Access — Private Alpha Builds";
const description =
  "Beta access for approved SIXM accounts. Invite five people to SIXM for a chance at access, or download the private Windows alpha build.";

export const Route = createFileRoute("/tester")({
  staticData: { sitemap: false },
  head: () => {
    const head = pageHead({ title, description, path: "/tester" });
    return { ...head, meta: [...head.meta, { name: "robots", content: "noindex" }] };
  },
  component: TesterPage,
});

function TesterPage() {
  return (
    <AccountShell
      eyebrow="SIXM beta"
      title={
        <>
          Beta <span className="text-primary">access</span>.
        </>
      }
      intro="Private alpha builds for accounts approved by the SIXM team. Invite five people to SIXM for a chance at access. Public launcher downloads are not open yet."
    >
      <TesterPanel />
    </AccountShell>
  );
}
