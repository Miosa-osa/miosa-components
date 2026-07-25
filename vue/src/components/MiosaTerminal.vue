<script setup lang="ts">
import { Miosa } from "@miosa/sdk";
import { onMounted, onUnmounted, ref } from "vue";
import { parseTerminalSession, terminalOutput } from "../utils/terminal";

const props = withDefaults(
  defineProps<{
    sandboxId: string;
    apiKey: string;
    theme?: "light" | "dark";
  }>(),
  { theme: "dark" },
);

const emit = defineEmits<{
  resize: [cols: number, rows: number];
  error: [err: Error];
}>();

const containerRef = ref<HTMLDivElement | null>(null);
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
let fitAddon: FitAddon | null = null;
let ws: WebSocket | null = null;
let deleteSession: (() => Promise<void>) | null = null;
let resizeObserver: ResizeObserver | null = null;
let disposed = false;

async function initTerminal() {
  if (!containerRef.value) return;
  try {
    const [xtermModule, fitModule] = await Promise.all([
      import("@xterm/xterm"),
      import("@xterm/addon-fit"),
    ]);
    if (disposed) return;
    const { Terminal } = xtermModule as XtermModule;
    const { FitAddon } = fitModule as FitModule;
    terminal = new Terminal({
      theme: props.theme === "light" ? { background: "#ffffff", foreground: "#333" } : undefined,
      cursorBlink: true,
      fontFamily: "JetBrains Mono, Menlo, monospace",
    });
    fitAddon = new FitAddon();
    terminal.loadAddon(fitAddon);
    terminal.open(containerRef.value);
    fitAddon.fit();

    const client = new Miosa({ apiKey: props.apiKey });
    const sandbox = await client.sandboxes.get(props.sandboxId);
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
    ws.onerror = () => emit("error", new Error("Terminal WebSocket error"));

    terminal.onData((data) => {
      if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: "input", data }));
    });
    terminal.onResize(({ cols, rows }) => {
      if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: "resize", cols, rows }));
      emit("resize", cols, rows);
    });

    resizeObserver = new ResizeObserver(() => fitAddon?.fit());
    resizeObserver.observe(containerRef.value);
  } catch (e) {
    emit("error", e instanceof Error ? e : new Error(String(e)));
  }
}

onMounted(initTerminal);
onUnmounted(() => {
  disposed = true;
  resizeObserver?.disconnect();
  ws?.close();
  terminal?.dispose();
  void deleteSession?.().catch((error: unknown) => {
    emit("error", error instanceof Error ? error : new Error(String(error)));
  });
  deleteSession = null;
});
</script>

<template>
  <div
    ref="containerRef"
    :class="['miosa-terminal', `miosa-terminal--${theme}`]"
    role="region"
    aria-label="Sandbox terminal"
  />
</template>

<style scoped>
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
