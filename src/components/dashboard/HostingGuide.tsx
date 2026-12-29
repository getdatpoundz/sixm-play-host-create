import { AdminTag } from "@/components/features/AdminTag";
import { StatusBadge } from "./StatusBadge";

const steps = [
  ["Host from the launcher", "Host Server in the SIXM launcher runs your server on one port for both HTTPS and UDP. The default is 30121; any port from 1024 to 65535 works. UPnP is optional."],
  ["Run a dedicated server", "The dedicated server needs Node.js 24 or newer and reads its settings from a JSON file."],
  ["Let players connect", "Players use Direct Connect with your IPv4 address and port, then confirm your server's certificate fingerprint. There is no join link from the website yet."],
] as const;

/** Deployment facts from the current SIXM development build; nothing here starts or controls a server. */
export function HostingGuide() {
  return (
    <section aria-labelledby="hosting-guide" className="border border-border bg-card p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="hosting-guide" className="display text-2xl">
          Running your server<AdminTag feature="server_hosting" />
        </h2>
        <StatusBadge status="In testing" />
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        From the current development build. Public launcher downloads are not open, and SIXM does not provide server hardware.
      </p>
      <ol className="mt-5 grid gap-4">
        {steps.map(([title, text], index) => (
          <li key={title} className="grid grid-cols-[auto_minmax(0,1fr)] gap-4">
            <span className="font-mono text-sm text-primary">0{index + 1}</span>
            <div>
              <h3 className="font-semibold">{title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
