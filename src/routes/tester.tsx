import { createFileRoute } from "@tanstack/react-router";

import { AccountShell } from "@/components/account/AccountShell";
import { TesterPanel } from "@/components/tester/TesterPanel";
import { pageHead } from "@/lib/seo";

const title = "SIXM Private Beta Draw — Tickets and Access";
const description =
  "Each eligible confirmed SIXM account gets one base ticket in the private beta draw. Qualified referrals add more. A ticket never guarantees access.";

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
      eyebrow="SIXM private beta"
      title="Private beta draw"
      intro="The private beta is our access programme. Approved testers receive an alpha build. Each eligible confirmed account gets one base ticket. A ticket does not guarantee access. Public launcher downloads are not open yet."
    >
      <TesterPanel />
    </AccountShell>
  );
}
