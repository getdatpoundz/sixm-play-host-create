import { useDiscordState } from "@/components/account/useDiscordState";
import { canDownloadBuild, type TesterAccess } from "@/lib/tester";
import { cn } from "@/lib/utils";

/** Where the account stands. Draw entry and granted access are separate facts, so access has its own row. */
export function BetaStatus({ userId, access, entered }: { userId: string; access: TesterAccess; entered: boolean }) {
  const { data, isPending } = useDiscordState(userId);
  const granted = canDownloadBuild(access);
  const discord = isPending
    ? "Checking…"
    : !data
      ? "Could not be checked"
      : data.member
        ? "In the SIXM server"
        : data.linked
          ? "Connected, not in the server"
          : "Not connected";
  const rows = [
    // The beta card only opens for a signed-in account, and signing in requires a confirmed email.
    { label: "Email", value: "Confirmed", done: true },
    { label: "Discord", value: discord, done: Boolean(data?.member) },
    { label: "Draw", value: entered ? "Entered" : "Not in the draw", done: entered },
    { label: "Access", value: granted ? "Granted" : access === "revoked" ? "Not approved" : "Not granted", done: granted },
  ];
  return (
    <dl aria-label="Your beta status" data-testid="beta-status" className="divide-y divide-border border-y border-border text-sm">
      {rows.map(({ label, value, done }) => (
        <div key={label} className="flex items-baseline justify-between gap-4 py-3">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className={cn("text-right font-semibold", done && "text-primary")}>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
