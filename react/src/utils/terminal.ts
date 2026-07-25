export interface TerminalSession {
  sessionId: string;
  websocketUrl: string;
  protocols: string[];
}

function record(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === "object"
    ? (value as Record<string, unknown>)
    : undefined;
}

function firstString(
  source: Record<string, unknown>,
  keys: string[],
): string | undefined {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === "string" && value.length > 0) return value;
  }
  return undefined;
}

export function parseTerminalSession(value: unknown): TerminalSession {
  const envelope = record(value);
  const session = record(envelope?.["data"]) ?? envelope;
  if (!session) throw new Error("Terminal create returned an invalid response");

  const sessionId = firstString(session, ["session_id", "id", "pty_id"]);
  const rawUrl = firstString(session, [
    "ws_url",
    "websocket_url",
    "terminal_ws_url",
    "url",
  ]);
  if (!sessionId || !rawUrl) {
    throw new Error("Terminal create response omitted session_id or ws_url");
  }

  const url = new URL(rawUrl);
  url.protocol = url.protocol === "http:" ? "ws:" : url.protocol === "https:" ? "wss:" : url.protocol;
  const token = firstString(session, ["token", "ticket", "access_token"]);
  if (token && !url.searchParams.has("token") && !url.searchParams.has("ticket")) {
    url.searchParams.set("token", token);
  }

  const protocols = Array.isArray(session["protocols"])
    ? session["protocols"].filter((item): item is string => typeof item === "string")
    : [];
  const protocol = firstString(session, ["protocol", "subprotocol"]);
  if (protocol) protocols.push(protocol);
  if (protocols.length === 0) protocols.push("miosa-pty-v1");

  return { sessionId, websocketUrl: url.toString(), protocols };
}

export function terminalOutput(data: string): string {
  try {
    const message = JSON.parse(data) as Record<string, unknown>;
    if (message["type"] === "output" && typeof message["data"] === "string") {
      return message["data"];
    }
  } catch {
    // Raw terminal frames are also valid protocol payloads.
  }
  return data;
}
