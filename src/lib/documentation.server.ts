import type { DocumentationGroup, DocumentationTopic } from "./documentation";
import type { FeatureAccess, FeatureId } from "./features";
import { featureAllowed, loadFeatureAccess, readClient } from "./features.server";

/** Confirmed SIXM guidance; no undocumented launcher commands or API contracts. Kept on the server until the guides open. */
const documentationGroups: { title: string; topics: (Omit<DocumentationTopic, "adminOnly"> & { feature?: FeatureId })[] }[] = [
  { title: "Play", topics: [
    { slug: "before-installing", title: "Before you install", status: "Before release", text: "The Windows launcher is complete. Current development focuses on synchronizing player movement and shared gameplay between clients and hosted servers. Public downloads will open alongside public servers; no release date has been announced.", steps: ["Create a SIXM account with your email and password, then confirm your email.", "You will need Windows x64 and your own compatible GTA VI installation. Final supported versions and requirements will be confirmed before release.", "Follow official Discord updates. Do not treat illustrated launcher previews as installation instructions."] },
    { slug: "install-launcher", title: "Install SIXM", status: "Coming with public servers", text: "Launcher downloads are temporarily unavailable. The public installation guide will be completed when the downloadable release and its requirements are confirmed.", steps: ["Keep Windows security protections enabled.", "GTA VI game files are not included with SIXM.", "Registration does not unlock an early launcher download."] },
    { slug: "join-server", title: "Join a server", status: "Planned", text: "Public Free Roam servers follow the current networking work. The goal is to meet friends at the airport, find them on the map and drive together.", steps: ["Public gameplay is not available through this website yet.", "Players connect inside the launcher. There is no join link from the website; server addresses can only be copied.", "Free Roam worlds hold 2 to 32 players each, in up to three independent rooms. Rooms are never combined into a larger world."] },
    { slug: "account-help", title: "Account & support", status: "Available", text: "Use Sign in to access your SIXM account. The website and separate Windows launcher use the same account, with independent sessions.", steps: ["Confirm your registration email before signing in.", "Use Forgot password on the account page to request a recovery link.", "For help, join the official Discord. Never post passwords, recovery links or private contact details."] },
  ] },
  {
    title: "Host",
    topics: [
      {
        slug: "create-server",
        feature: "server_hosting",
        title: "Create your server",
        status: "In testing",
        text: "You can register a server in your dashboard and receive its license today. Running it needs the SIXM development build, which is not publicly downloadable yet. SIXM provides the platform; you host the server yourself.",
        steps: [
          "SIXM RP servers support 2 to 32 seats. Private Duo has 2 seats and Squad has 4.",
          "Host Server in the launcher runs your server on one port for HTTPS and UDP. The default is 30121; any port from 1024 to 65535 works, with optional UPnP.",
          "A dedicated server needs Node.js 24 or newer and reads its settings from a JSON file.",
          "The current server does not check your license yet. Public server listings, remote console and file management are not available.",
        ],
      },
      {
        slug: "fivem-import",
        feature: "developer_tools",
        title: "Import a FiveM setup",
        status: "In testing",
        text: "The import tool analyses your server.cfg, fxmanifest.lua and __resource.lua files and reports the resources and dependencies to review. It does not translate, run or deploy FiveM resources.",
        steps: [
          "Keep a backup of your existing server and resources.",
          "Open the import check at joinsixm.com/fivem-import and choose your server folder or a ZIP of it. The files stay in your browser and are not uploaded.",
          "Review the report: scripts need rewriting, maps and vehicles wait on SIXM, and escrow-protected resources are never opened.",
          "Automatic conversion is planned, not available.",
        ],
      },
      {
        slug: "server-agent",
        feature: "developer_tools",
        title: "Server agent API",
        status: "Specification",
        text: "The server agent is the outbound connection a SIXM server will open to SIXM's cloud to report its status and receive staff actions. Version 1 of the cloud side is built and documented for the server team; no released SIXM server includes an agent yet, so dashboards stay offline until one does.",
        steps: [
          "The server registers with its license at /api/public/sixm-agent/v1/register and receives a session that lasts one hour.",
          "Every 30 seconds it reports name, address, active players, reserved seats, capacity, tick rate and rooms. A server is listed as online only while these reports arrive.",
          "Staff actions wait in a queue, are delivered with each report and count as done only when the server confirms them. Confirming twice changes nothing.",
          "A player is shown on a server only after their own SIXM account proves it with a one-use ticket. Game traffic and seat credentials never pass through the cloud.",
        ],
      },
      {
        slug: "networking",
        feature: "server_hosting",
        title: "Networking & synchronization",
        status: "In development",
        text: "Our current focus is consistent multiplayer synchronization between clients and hosted servers: player movement, shared gameplay state and responsiveness under varying network conditions.",
        steps: [
          "SIXM RP simulation runs at 30 updates per second over UDP.",
          "Players use Direct Connect with an IPv4 address and port, then confirm the server's certificate fingerprint.",
          "Seat counts are configuration limits, not performance benchmarks. Perfect synchronization is a development goal, not a current guarantee.",
        ],
      },
  ] },
  { title: "Create scripts", topics: [
    { slug: "publish-script", title: "Publish your first script", status: "Available", text: "Share free scripts through the SIXM Script Marketplace. Sign in and open Publish a script to create your submission.", steps: ["Set your creator name and describe what your script does.", "Include installation instructions, category, version and changelog.", "Upload a ZIP of up to 50 MB and accept the submission terms.", "Submit for SIXM review. Your script appears publicly only after approval."] },
    { slug: "script-versions", title: "Versions & review", status: "Available", text: "Manage your listings and submit new file releases through My scripts. Each new file release is reviewed before it can be downloaded publicly.", steps: ["Use a new version and describe the changes.", "Read review feedback and correct rejected submissions.", "Review is not a security or compatibility guarantee; document the requirements of your script."] },
    { slug: "script-interfaces", title: "Scripting status", status: "Reference pending", text: "The SIXM RP server has no public third-party scripting interface, resource manifest or resource loader yet. The Luau scripts that ship with SIXM are fixed built-in components.", steps: ["Do not assume FiveM events, exports, natives or fxmanifest formats are supported.", "A marketplace approval does not confirm that a script runs on a SIXM server.", "Script, map and vehicle package loading will be documented when a loader and manifest format exist."] },
  ] },
  { title: "Reference", topics: [
    { slug: "script-library", title: "Downloads & your library", status: "Available", text: "Browse approved free scripts in the marketplace. Sign in to download a release and keep it in your script library.", steps: ["Read the listing’s installation guide and compatibility requirements.", "My scripts includes your downloaded library and your published scripts.", "Report a problematic script using its listing page."] },
    { slug: "safety", title: "Safety & compatibility", status: "Guidance", text: "Community scripts are independent creator submissions. SIXM review does not guarantee that a script is secure or compatible with every server.", steps: ["Back up your server before installing or adapting resources.", "Read instructions and inspect unfamiliar scripts before using them.", "Never share account secrets or private contact details in public posts."] },
    { slug: "paid-scripts", title: "Free & paid scripts", status: "Free now · Paid later", text: "The current marketplace supports free scripts. Selling and buying paid scripts are planned for a later stage.", steps: ["No paid checkout or creator payout system is available yet.", "New scripts are reviewed before approval, including future paid listings."] },
  ] },
];

/** Topics about a feature stay out for anyone who cannot use that feature. */
export function visibleDocumentation(allowed: (feature: FeatureId) => boolean, open: FeatureAccess): DocumentationGroup[] {
  return documentationGroups
    .map(({ title, topics }) => ({
      title,
      topics: topics
        .filter((topic) => !topic.feature || allowed(topic.feature))
        .map(({ feature, ...topic }) => ({ ...topic, adminOnly: feature ? !open[feature] : false })),
    }))
    .filter((group) => group.topics.length > 0);
}

/** Null when the caller may not read the guides. */
export async function getDocumentation(token: string | null): Promise<DocumentationGroup[] | null> {
  const client = readClient(token);
  const [docs, hosting, tools, open] = await Promise.all([
    featureAllowed(client, "documentation"),
    featureAllowed(client, "server_hosting"),
    featureAllowed(client, "developer_tools"),
    loadFeatureAccess(),
  ]);
  if (!docs) return null;
  return visibleDocumentation((feature) => (feature === "server_hosting" ? hosting : feature === "developer_tools" && tools), open);
}

const DEVELOPER_TOPICS = ["server-agent", "script-interfaces"];

export async function getDeveloperTopics(token: string | null): Promise<DocumentationTopic[] | null> {
  if (!(await featureAllowed(readClient(token), "developer_tools"))) return null;
  return documentationGroups
    .flatMap((group) => group.topics)
    .filter((topic) => DEVELOPER_TOPICS.includes(topic.slug))
    .map(({ feature: _feature, ...topic }) => ({ ...topic, adminOnly: false }));
}
