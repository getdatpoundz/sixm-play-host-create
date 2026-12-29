import { createFileRoute } from "@tanstack/react-router";

import { AccountShell } from "@/components/account/AccountShell";
import { TesterPanel } from "@/components/tester/TesterPanel";
import { pageHead } from "@/lib/seo";

const title = "SIXM Private Beta Draw — Tickets and Access";
const description =
  "Complete your SIXM signup to get one ticket in the private beta draw. Invites add more. A ticket never guarantees access.";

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
      title="SIXM private beta"
      intro="Get a ticket for a chance to test SIXM early. A ticket does not guarantee access."
    >
      <TesterPanel />
    </AccountShell>
  );
}
