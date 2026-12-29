import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";

import { LoadingPanel, Notice } from "@/components/account/Fields";
import { plansKey, usePlans } from "@/components/dashboard/usePlans";
import { fieldClass, outlineButton } from "@/components/marketplace/styles";
import { Input } from "@/components/ui/input";
import type { Plan } from "@/lib/servers";
import { savePlan } from "@/lib/servers.functions";

function PlanRow({ plan }: { plan: Plan }) {
  const queryClient = useQueryClient();
  const save = useServerFn(savePlan);
  const [price, setPrice] = useState(String(plan.priceCents / 100));
  const [slots, setSlots] = useState(String(plan.slotLimit));
  const [licenses, setLicenses] = useState(plan.licenseLimit === null ? "" : String(plan.licenseLimit));
  const saving = useMutation({
    mutationFn: save,
    onSuccess: (result) => (result.ok ? queryClient.invalidateQueries({ queryKey: plansKey }) : undefined),
  });
  const input = `${fieldClass} h-10 w-28`;
  return (
    <tr className="border-b border-border last:border-0">
      <th scope="row" className="p-3 text-left font-semibold">{plan.name}</th>
      <td className="p-3"><Input aria-label={`${plan.name} monthly price in dollars`} inputMode="decimal" value={price} onChange={(event) => setPrice(event.target.value)} className={input} /></td>
      <td className="p-3"><Input aria-label={`${plan.name} seat limit`} inputMode="numeric" value={slots} onChange={(event) => setSlots(event.target.value)} className={input} /></td>
      <td className="p-3"><Input aria-label={`${plan.name} license limit`} inputMode="numeric" placeholder="Not set" value={licenses} onChange={(event) => setLicenses(event.target.value)} className={input} /></td>
      <td className="p-3">
        <button
          type="button"
          disabled={saving.isPending}
          className={`${outlineButton} px-4 py-2`}
          onClick={() => saving.mutate({ data: { id: plan.id, priceCents: Math.round(Number(price) * 100), slotLimit: Number(slots), licenseLimit: licenses.trim() === "" ? null : Number(licenses) } })}
        >
          Save plan (admin)
        </button>
        <span role="status" className="ml-3 text-sm text-muted-foreground">
          {saving.data?.ok ? "Saved" : saving.data ? saving.data.error : saving.isError ? "Could not save" : ""}
        </span>
      </td>
    </tr>
  );
}

/** Admin-set plan prices and limits. Paid plans stay unbuyable until billing opens, whatever is entered here. */
export function Plans() {
  const { data, isPending, isError } = usePlans();
  return (
    <section aria-labelledby="admin-plans">
      <h2 id="admin-plans" className="display text-4xl">
        Membership plans (admin)
      </h2>
      <p className="mt-2 max-w-2xl text-muted-foreground">Prices and limits shown on the hosting page and used for server setup. Paid plans cannot be bought yet; an empty license limit means not decided.</p>
      {isPending ? <LoadingPanel label="Loading plans" /> : isError ? (
        <div className="mt-6 max-w-xl"><Notice tone="error">The plans could not load.</Notice></div>
      ) : (
        <div className="mt-6 overflow-x-auto border border-border">
          <table className="w-full min-w-[44rem] text-sm">
            <thead className="eyebrow border-b border-border bg-card text-left text-xs text-muted-foreground">
              <tr><th className="p-3 font-normal">Plan</th><th className="p-3 font-normal">Price / month ($)</th><th className="p-3 font-normal">Seat limit</th><th className="p-3 font-normal">Server licenses</th><th className="p-3" /></tr>
            </thead>
            <tbody>{data.map((plan) => <PlanRow key={plan.id} plan={plan} />)}</tbody>
          </table>
        </div>
      )}
    </section>
  );
}
