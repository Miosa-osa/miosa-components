<script lang="ts">
  import { Miosa } from "@miosa/sdk";
  import { createEventDispatcher, onDestroy, onMount } from "svelte";
  import { parseTerminalSession, terminalOutput } from "../utils/terminal";

  interface Props {
    sandboxId: string;
    apiKey: string;
    theme?: "light" | "dark";
  }

  let { sandboxId, apiKey, theme = "dark" }: Props = $props();

  const dispatch = createEventDispatcher<{
    resize: { cols: number; rows: number };
    error: Error;
  }>();

  let containerEl = $state<HTMLDivElement | null>(null);
  interface XTerminal {
    cols: number;
    rows: number;
    loadAddon(addon: unknown): void;
    open(element: HTMLElement): void;
    write(data: string | Uint8Array): void;
    onData(callback: (data: string) => void): void;
    onResize(callback: (size: { cols: number; rows: number }) => void): void;
    dispose(): void;
  }
  interface FitAddon { fit(): void }
  interface XtermModule { Terminal: new (options?: Record<string, unknown>) => XTerminal }
  interface FitModule { FitAddon: new () => FitAddon }

  let terminal: XTerminal | null = null;
  let ws: WebSocket | null = null;
  let deleteSession: (() => Promise<void>) | null = null;
  let resizeObserver: ResizeObserver | null = null;
  let disposed = false;

  async function init() {
    if (!containerEl) return;
    try {
      const [xtermModule, fitModule] = await Promise.all([
        import("@xterm/xterm"),
        import("@xterm/addon-fit"),
      ]);
      if (disposed) return;
      const { Terminal } = xtermModule as XtermModule;
      const { FitAddon } = fitModule as FitModule;
      terminal = new Terminal({
        theme: theme === "light" ? { background: "#ffffff", foreground: "#333" } : undefined,
        cursorBlink: true,
        fontFamily: "JetBrains Mono, Menlo, monospace",
      });
      const fit = new FitAddon();
      terminal.loadAddon(fit);
      terminal.open(containerEl);
      fit.fit();

      const client = new Miosa({ apiKey });
      const sandbox = await client.sandboxes.get(sandboxId);
      const session = parseTerminalSession(
        await sandbox.terminal.create({ cols: terminal.cols, rows: terminal.rows }),
      );
      deleteSession = () => sandbox.terminal.delete(session.sessionId);
      if (disposed) {
        await deleteSession();
        terminal.dispose();
        return;
      }

      ws = new WebSocket(session.websocketUrl, session.protocols);
      ws.binaryType = "arraybuffer";
      ws.onopen = () => ws?.send(JSON.stringify({ type: "resize", cols: terminal?.cols, rows: terminal?.rows }));
      ws.onmessage = (event) => {
        if (typeof event.data === "string") terminal?.write(terminalOutput(event.data));
        else if (event.data instanceof ArrayBuffer) terminal?.write(new Uint8Array(event.data));
      };
      ws.onerror = () => dispatch("error", new Error("Terminal WebSocket error"));

      terminal.onData((data) => {
        if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: "input", data }));
      });
      terminal.onResize(({ cols, rows }: { cols: number; rows: number }) => {
        if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: "resize", cols, rows }));
        dispatch("resize", { cols, rows });
      });

      resizeObserver = new ResizeObserver(() => fit.fit());
      resizeObserver.observe(containerEl);
    } catch (e) {
      dispatch("error", e instanceof Error ? e : new Error(String(e)));
    }
  }

  onMount(init);
  onDestroy(() => {
    disposed = true;
    resizeObserver?.disconnect();
    ws?.close();
    terminal?.dispose();
    void deleteSession?.().catch((error: unknown) => {
      dispatch("error", error instanceof Error ? error : new Error(String(error)));
    });
    deleteSession = null;
  });
</script>

<div
  bind:this={containerEl}
  class={`miosa-terminal miosa-terminal--${theme}`}
  role="region"
  aria-label="Sandbox terminal"
></div>

<style>
  .miosa-terminal {
    width: 100%;
    height: 100%;
    overflow: hidden;
    border-radius: 6px;
    background: #0d0d0d;
    padding: 4px;
    box-sizing: border-box;
  }
  .miosa-terminal--light {
    background: #ffffff;
  }
</style>
