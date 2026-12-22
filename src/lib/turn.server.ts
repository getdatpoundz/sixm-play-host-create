// TURN credentials broker for the signed-in SIXM desktop launcher.
// Nothing here logs: requests, tokens and credentials must never reach the server logs.

export type TurnEnv = {
  supabaseUrl: string | undefined;
  publishableKey: string | undefined;
  turnKeyId: string | undefined;
  turnKeyToken: string | undefined;
};

export type TurnFetch = (input: string, init: RequestInit) => Promise<Response>;

const ORIGIN = /^http:\/\/127\.0\.0\.1:([1-9][0-9]{0,4})$/;
const BEARER = /^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/;
const TURN_URL = /^turns?:turn\.cloudflare\.com(?::([0-9]{1,5}))?(?:\?transport=(?:udp|tcp))?$/;
const KEY_ID = /^[A-Za-z0-9]{8,64}$/;
const TTL_SECONDS = 3600;
const MAX_BODY = 256;
const TIMEOUT_MS = 8000;

function allowedOrigin(request: Request): string | null {
  const origin = request.headers.get("origin");
  if (!origin) return null;
  const port = ORIGIN.exec(origin)?.[1];
  return port && Number(port) <= 65535 ? origin : null;
}

function reply(status: number, body: unknown, origin: string | null): Response {
  const headers: Record<string, string> = { "cache-control": "no-store", vary: "Origin" };
  if (origin) {
    headers["access-control-allow-origin"] = origin;
    headers["access-control-allow-methods"] = "POST, OPTIONS";
    headers["access-control-allow-headers"] = "authorization, content-type, accept";
    headers["access-control-max-age"] = "600";
  }
  if (body === null) return new Response(null, { status, headers });
  headers["content-type"] = "application/json";
  return new Response(JSON.stringify(body), { status, headers });
}

function turnUrlAllowed(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const match = TURN_URL.exec(value);
  return match !== null && match[1] !== "53";
}

export async function handleTurnRequest(
  request: Request,
  env: TurnEnv,
  fetchFn: TurnFetch,
): Promise<Response> {
  const origin = allowedOrigin(request);
  // A browser-style origin other than the local launcher is refused; a native client sends none.
  if (request.headers.get("origin") && !origin) return reply(403, { error: "forbidden" }, null);
  if (request.method === "OPTIONS") return reply(204, null, origin);
  if (request.method !== "POST") return reply(405, { error: "method_not_allowed" }, origin);

  const token = BEARER.exec(request.headers.get("authorization") ?? "")?.[1];
  if (!token) return reply(401, { error: "unauthorized" }, origin);

  let parsed: unknown;
  try {
    const text = await request.text();
    if (text.length > MAX_BODY) return reply(400, { error: "invalid" }, origin);
    parsed = JSON.parse(text);
  } catch {
    return reply(400, { error: "invalid" }, origin);
  }
  if (
    typeof parsed !== "object" ||
    parsed === null ||
    Array.isArray(parsed) ||
    Object.keys(parsed).length > 0
  ) {
    return reply(400, { error: "invalid" }, origin);
  }

  if (!env.supabaseUrl || !env.publishableKey) return reply(503, { error: "unavailable" }, origin);

  // The database verifies the session token, the account state and both rate limits as the caller.
  let state: unknown;
  try {
    const gate = await fetchFn(`${env.supabaseUrl}/rest/v1/rpc/sixm_turn_gate`, {
      method: "POST",
      headers: {
        apikey: env.publishableKey,
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: "{}",
      redirect: "manual",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (gate.status === 401 || gate.status === 403) return reply(401, { error: "unauthorized" }, origin);
    if (gate.status !== 200) return reply(503, { error: "unavailable" }, origin);
    state = ((await gate.json()) as { state?: unknown } | null)?.state;
  } catch {
    return reply(503, { error: "unavailable" }, origin);
  }
  if (state === "limited") return reply(429, { error: "limited" }, origin);
  if (state !== "ok") return reply(403, { error: "forbidden" }, origin);

  if (!env.turnKeyId || !env.turnKeyToken || !KEY_ID.test(env.turnKeyId)) {
    return reply(503, { error: "unavailable" }, origin);
  }

  let data: unknown;
  try {
    const response = await fetchFn(
      `https://rtc.live.cloudflare.com/v1/turn/keys/${env.turnKeyId}/credentials/generate-ice-servers`,
      {
        method: "POST",
        headers: { authorization: `Bearer ${env.turnKeyToken}`, "content-type": "application/json" },
        body: JSON.stringify({ ttl: TTL_SECONDS }),
        redirect: "manual",
        signal: AbortSignal.timeout(TIMEOUT_MS),
      },
    );
    if (response.status !== 200 && response.status !== 201) {
      return reply(502, { error: "unavailable" }, origin);
    }
    data = await response.json();
  } catch {
    return reply(502, { error: "unavailable" }, origin);
  }

  const raw = (data as { iceServers?: unknown } | null)?.iceServers;
  const list: unknown[] = Array.isArray(raw) ? raw : raw && typeof raw === "object" ? [raw] : [];
  const iceServers: { urls: string[]; username: string; credential: string }[] = [];
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const entry = item as Record<string, unknown>;
    const username = entry["username"];
    const credential = entry["credential"];
    if (typeof username !== "string" || !username) continue;
    if (typeof credential !== "string" || !credential) continue;
    const all: unknown[] = Array.isArray(entry["urls"]) ? entry["urls"] : [entry["urls"]];
    const urls = all.filter(turnUrlAllowed);
    if (urls.length > 0) iceServers.push({ urls, username, credential });
  }
  if (iceServers.length === 0) return reply(502, { error: "unavailable" }, origin);
  return reply(200, { iceServers }, origin);
}
