import { createFileRoute } from "@tanstack/react-router";

import { AccountShell } from "@/components/account/AccountShell";
import { TesterPanel } from "@/components/tester/TesterPanel";
import { pageHead } from "@/lib/seo";

const title = "SIXM Beta Draw — Private Alpha Access";
const description =
  "Every confirmed SIXM account has a ticket in the private beta draw. Qualified referrals add more tickets, with no limit and no guaranteed access.";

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
      intro="Your confirmed SIXM account is one ticket in the draw for private alpha builds. Every qualified referral adds another. Public launcher downloads are not open yet."
    >
      <TesterPanel />
    </AccountShell>
  );
}
