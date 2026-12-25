import { AGENT_ACTIONS, SESSION_TOKEN, ackSchema, heartbeatSchema, registerSchema, verifyPlayerSchema, type AgentAction } from "./agent";

// Cloud side of the SIXM server agent API. Called by a SIXM server, never by the website.
// Nothing here logs: licenses, session tokens and player tickets must never reach the server logs.

export type AgentRpc = (fn: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: unknown }>;

const MAX_BODY = 16 * 1024;
const STATUS: Record<string, number> = {
  unauthorized: 401,
  forbidden: 403,
  not_found: 404,
  expired: 410,
  rate_limit: 429,
  invalid: 400,
  protocol: 400,
};

function reply(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
}
const failure = (error: string) => reply(STATUS[error] ?? 400, { ok: false, error: error === "protocol" ? "unsupported_protocol" : error });

async function digest(value: string): Promise<string> {
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function newToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return `sixm_agent_${Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("")}`;
}

const isAction = (value: string): value is AgentAction => (AGENT_ACTIONS as readonly string[]).includes(value);
const record = (value: unknown): Record<string, unknown> | null =>
  typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : null;

export async function handleAgentRequest(request: Request, action: string, rpc: AgentRpc): Promise<Response> {
  // Browsers always send an origin on cross-site posts; a server agent sends none.
  if (request.headers.get("origin")) return failure("forbidden");
  if (!isAction(action)) return failure("not_found");
  if (request.method !== "POST") return reply(405, { ok: false, error: "method_not_allowed" });

  let body: unknown;
  try {
    const text = await request.text();
    if (text.length > MAX_BODY) return failure("invalid");
    body = JSON.parse(text);
  } catch {
    return failure("invalid");
  }

  const call = async (fn: string, args: Record<string, unknown>) => {
    const { data, error } = await rpc(fn, args);
    return error ? null : record(data);
  };
  const unavailable = () => reply(503, { ok: false, error: "unavailable" });

  if (action === "register") {
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) return failure("invalid");
    const token = newToken();
    const result = await call("server_agent_register", {
      _verifier: await digest(parsed.data.license),
      _token_digest: await digest(token),
      _version: parsed.data.version,
      _protocol: parsed.data.protocol,
      _capabilities: parsed.data.capabilities,
    });
    if (!result) return unavailable();
    if (result["ok"] !== true) return failure(String(result["error"]));
    return reply(200, {
      ok: true,
      token,
      serverId: result["server_id"],
      slug: result["slug"],
      name: result["name"],
      mode: result["mode"],
      capacity: result["capacity"],
      capabilities: result["capabilities"],
      expiresIn: result["expires_in"],
      heartbeatSeconds: result["heartbeat_seconds"],
    });
  }

  const token = /^Bearer (\S+)$/.exec(request.headers.get("authorization") ?? "")?.[1];
  if (!token || !SESSION_TOKEN.test(token)) return failure("unauthorized");
  const session = await digest(token);

  if (action === "heartbeat") {
    const parsed = heartbeatSchema.safeParse(body);
    if (!parsed.success) return failure("invalid");
    const value = parsed.data;
    const result = await call("server_agent_heartbeat", {
      _token_digest: session,
      _name: value.name,
      _address: value.address,
      _active: value.players,
      _reserved: value.reserved,
      _capacity: value.capacity,
      _tick: value.tickRate,
      _rooms: value.rooms,
      _players: value.roster.map((player) => ({ account_id: player.accountId, roster_id: player.id, ping: player.ping })),
    });
    if (!result) return unavailable();
    if (result["ok"] !== true) return failure(String(result["error"]));
    return reply(200, { ok: true, commands: result["commands"], playersAccepted: result["players_accepted"], heartbeatSeconds: result["heartbeat_seconds"] });
  }

  if (action === "ack") {
    const parsed = ackSchema.safeParse(body);
    if (!parsed.success) return failure("invalid");
    const result = await call("server_agent_ack", { _token_digest: session, _command: parsed.data.id, _result: parsed.data.result, _detail: parsed.data.detail });
    if (!result) return unavailable();
    if (result["ok"] !== true) return failure(String(result["error"]));
    return reply(200, { ok: true, duplicate: result["duplicate"] === true, result: result["result"] });
  }

  const parsed = verifyPlayerSchema.safeParse(body);
  if (!parsed.success) return failure("invalid");
  const result = await call("server_agent_verify_player", { _token_digest: session, _ticket_digest: await digest(parsed.data.ticket) });
  if (!result) return unavailable();
  if (result["ok"] !== true) return failure(String(result["error"]));
  return reply(200, { ok: true, accountId: result["account_id"], displayName: result["display_name"] });
}
