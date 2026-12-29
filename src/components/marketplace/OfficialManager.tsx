import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";

import { LoadingPanel, Notice } from "@/components/account/Fields";
import { getOfficialCandidates, setOfficial } from "@/lib/marketplace.functions";

import { outlineButton } from "./styles";

export function OfficialManager() {
  const load = useServerFn(getOfficialCandidates);
  const save = useServerFn(setOfficial);
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ["marketplace", "official-candidates"], queryFn: () => load() });
  const action = useMutation({
    mutationFn: save,
    onSuccess: async result => {
      if (result.ok) await queryClient.invalidateQueries({ queryKey: ["marketplace"] });
    },
  });
  if (query.isPending) return <LoadingPanel label="Loading team uploads" />;
  if (query.isError) return <Notice tone="error">Team uploads could not load. Reload to try again.</Notice>;
  if (!query.data) return null;
  return (
    <section
      aria-labelledby="official-management"
      className="mt-10 border border-border bg-surface p-6"
    >
      <p className="eyebrow text-xs text-primary">Team publishing</p>
      <h2 id="official-management" className="display mt-2 text-3xl">
        Official SIXM releases (admin)
      </h2>
      <p className="mt-3 max-w-2xl text-muted-foreground">Only designate genuine scripts released by SIXM. These are your most recent 100 uploads. Designation does not approve a script or skip review.</p>
      {query.data.length ? <ul className="mt-5 grid gap-3">{query.data.map(script => (
        <li key={script.id} className="grid gap-3 border border-border bg-card p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
          <div className="min-w-0"><p className="break-words font-semibold">{script.title}</p><p className="mt-1 text-sm text-muted-foreground">{script.status} · {script.official ? "Official SIXM" : "Community"}</p></div>
              <button
                type="button"
                disabled={action.isPending}
                className={outlineButton}
                onClick={() =>
                  action.mutate({ data: { scriptId: script.id, official: !script.official } })
                }
              >
                {script.official ? "Remove official designation" : "Designate as official SIXM"}{" "}
                (admin)
              </button>
        </li>
      ))}</ul> : <p className="mt-5 text-muted-foreground">Upload your genuine SIXM package using Publish a script, then designate it here.</p>}
      {action.isError ? <div className="mt-4"><Notice tone="error">The designation could not be saved. Try again.</Notice></div> : null}
      {action.data ? <div className="mt-4"><Notice tone={action.data.ok ? "success" : "error"}>{action.data.ok ? "Designation saved. Only approved scripts appear publicly." : action.data.error}</Notice></div> : null}
    </section>
  );
}
