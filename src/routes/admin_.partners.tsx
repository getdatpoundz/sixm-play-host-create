import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";

import { LoadingPanel, Notice } from "@/components/account/Fields";
import { RequireAdmin } from "@/components/account/RequireAdmin";
import { AdminShell } from "@/components/admin/AdminShell";
import { PageHeading } from "@/components/marketplace/MarketplaceShell";
import { fieldClass, outlineButton } from "@/components/marketplace/styles";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatDate } from "@/lib/marketplace";
import {
  PARTNER_PAGE_SIZE,
  PARTNER_STATUSES,
  PARTNER_STATUS_IDS,
  PARTNER_TYPES,
  isPartnerStatus,
  type PartnerInquiry,
} from "@/lib/partners";
import { listPartners, setPartnerStatus } from "@/lib/partners.functions";

export const Route = createFileRoute("/admin_/partners")({
  staticData: { sitemap: false },
  validateSearch: (search: Record<string, unknown>): { page?: number } =>
    typeof search["page"] === "number" && Number.isInteger(search["page"]) && search["page"] > 1 ? { page: search["page"] } : {},
  head: () => ({ meta: [{ title: "SIXM" }, { name: "robots", content: "noindex" }] }),
  component: PartnersAdminPage,
});

function PartnersAdminPage() {
  return (
    <RequireAdmin>
      <AdminShell>
        <PageHeading eyebrow="Site management" title="Partnerships (Admin)">
          Enquiries sent from the Partnerships page, newest first.
        </PageHeading>
        <Inquiries />
      </AdminShell>
    </RequireAdmin>
  );
}

function Inquiries() {
  const page = Route.useSearch().page ?? 1;
  const load = useServerFn(listPartners);
  const { data, isPending, isError } = useQuery({ queryKey: ["admin", "partners", page], queryFn: () => load({ data: { page } }) });
  if (isPending) return <LoadingPanel label="Loading enquiries" />;
  if (isError || !data) {
    return <div className="mt-10 max-w-xl"><Notice tone="error">The enquiries could not load. Reload the page to try again.</Notice></div>;
  }
  const pages = Math.max(1, Math.ceil(data.total / PARTNER_PAGE_SIZE));
  return (
    <section aria-label="Partner enquiries" className="mt-10">
      <p className="text-sm text-muted-foreground">{data.total === 1 ? "1 enquiry" : `${data.total} enquiries`}</p>
      {data.items.length ? (
        <ul className="mt-4 grid gap-3">
          {data.items.map((item) => (
            <Inquiry key={item.id} item={item} />
          ))}
        </ul>
      ) : (
        <p className="mt-4 border border-border bg-card p-6 text-muted-foreground">No enquiries here yet.</p>
      )}
      {pages > 1 ? (
        <nav aria-label="Pages" className="mt-8 flex flex-wrap items-center gap-4">
          <Link from={Route.fullPath} to="." search={page > 2 ? { page: page - 1 } : {}} disabled={page <= 1} className={outlineButton}>Previous</Link>
          <span className="text-sm text-muted-foreground">Page {page} of {pages}</span>
          <Link from={Route.fullPath} to="." search={{ page: page + 1 }} disabled={page >= pages} className={outlineButton}>Next</Link>
        </nav>
      ) : null}
    </section>
  );
}

function Inquiry({ item }: { item: PartnerInquiry }) {
  const queryClient = useQueryClient();
  const save = useMutation({
    mutationFn: useServerFn(setPartnerStatus),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin", "partners"] }),
  });
  return (
    <li className="grid gap-5 border border-border bg-card p-5 md:grid-cols-[minmax(0,1fr)_12rem]">
      <div className="min-w-0 [overflow-wrap:anywhere]">
        <p className="text-sm text-muted-foreground">{PARTNER_TYPES[item.kind].label} · {formatDate(item.createdAt)}</p>
        <h2 className="display mt-1 text-2xl">{item.community}</h2>
        <p className="mt-1 text-sm">
          {item.name} · <a href={`mailto:${encodeURIComponent(item.email)}`} className="text-primary hover:underline">{item.email}</a>
        </p>
        {item.link ? (
          <a href={item.link} target="_blank" rel="noreferrer nofollow" className="mt-1 inline-block text-sm text-primary hover:underline">{item.link}</a>
        ) : null}
        <p className="mt-4 whitespace-pre-line text-secondary-text">{item.message}</p>
      </div>
      <div>
        <Select
          value={item.status}
          disabled={save.isPending}
          onValueChange={(status) => (isPartnerStatus(status) ? save.mutate({ data: { id: item.id, status } }) : undefined)}
        >
          <SelectTrigger aria-label={`Status for ${item.community}`} className={`${fieldClass} h-11`}><SelectValue /></SelectTrigger>
          <SelectContent>
            {PARTNER_STATUS_IDS.map((id) => <SelectItem key={id} value={id}>{PARTNER_STATUSES[id]}</SelectItem>)}
          </SelectContent>
        </Select>
        {save.isError || (save.data && !save.data.ok) ? <p role="alert" className="mt-2 text-sm">The status could not be saved. Try again.</p> : null}
      </div>
    </li>
  );
}
