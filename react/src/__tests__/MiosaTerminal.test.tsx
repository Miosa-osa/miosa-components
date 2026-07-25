import React from "react";
import { render, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Sandbox } from "@miosa/sdk";

const mockSandboxGet = vi.fn();
const mockCreate = vi.fn<Parameters<Sandbox["terminal"]["create"]>, ReturnType<Sandbox["terminal"]["create"]>>();
const mockDelete = vi.fn<Parameters<Sandbox["terminal"]["delete"]>, ReturnType<Sandbox["terminal"]["delete"]>>();
const mockDispose = vi.fn();

vi.mock("../utils/client.js", () => ({
  getClient: () => ({ sandboxes: { get: mockSandboxGet } }),
}));

vi.mock("@xterm/xterm", () => ({
  Terminal: class {
    cols = 80;
    rows = 24;
    loadAddon(): void {}
    open(): void {}
    write(): void {}
    onData(): void {}
    focus(): void {}
    dispose = mockDispose;
  },
}));

vi.mock("@xterm/addon-fit", () => ({
  FitAddon: class { fit(): void {} },
}));

const sockets: Array<{ url: string; protocols: string | string[] | undefined; close: ReturnType<typeof vi.fn> }> = [];

class TestWebSocket extends EventTarget implements WebSocket {
  static readonly CONNECTING = 0;
  static readonly OPEN = 1;
  static readonly CLOSING = 2;
  static readonly CLOSED = 3;
  readonly CONNECTING = 0;
  readonly OPEN = 1;
  readonly CLOSING = 2;
  readonly CLOSED = 3;
  readonly readyState = TestWebSocket.OPEN;
  binaryType: BinaryType = "blob";
  bufferedAmount = 0;
  extensions = "";
  onclose: ((event: CloseEvent) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;
  onmessage: ((event: MessageEvent) => void) | null = null;
  onopen: ((event: Event) => void) | null = null;
  protocol = "";
  close = vi.fn();
  send = vi.fn();
  readonly url: string;
  constructor(url: string | URL, readonly protocols: string | string[] | undefined = undefined) {
    super();
    this.url = String(url);
    sockets.push(this);
  }
}

const { MiosaTerminal } = await import("../components/MiosaTerminal.js");

describe("MiosaTerminal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sockets.length = 0;
    globalThis.WebSocket = TestWebSocket;
    mockCreate.mockResolvedValue({
      session_id: "term_1",
      ws_url: "https://terminal.example/ws",
      token: "ticket_1",
      protocol: "miosa-pty-v1",
    });
    mockDelete.mockResolvedValue(undefined);
    mockSandboxGet.mockResolvedValue({ terminal: { create: mockCreate, delete: mockDelete } });
  });

  it("creates an authenticated session and deletes it on unmount", async () => {
    const view = render(<MiosaTerminal sandboxId="sb_1" apiKey="key_1" />);
    await waitFor(() => expect(sockets).toHaveLength(1));
    expect(mockCreate).toHaveBeenCalledWith({ cols: 80, rows: 24 });
    expect(sockets[0]?.url).toBe("wss://terminal.example/ws?token=ticket_1");
    expect(sockets[0]?.protocols).toEqual(["miosa-pty-v1"]);

    view.unmount();
    await waitFor(() => expect(mockDelete).toHaveBeenCalledWith("term_1"));
    expect(sockets[0]?.close).toHaveBeenCalled();
    expect(mockDispose).toHaveBeenCalled();
  });
});
