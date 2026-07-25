import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import type { Sandbox } from "@miosa/sdk";
import MiosaTerminal from "./MiosaTerminal.vue";

const create = vi.fn<Parameters<Sandbox["terminal"]["create"]>, ReturnType<Sandbox["terminal"]["create"]>>().mockResolvedValue({
  session_id: "term_1", ws_url: "https://terminal.example/ws", token: "ticket", protocol: "miosa-pty-v1",
});
const deleteSession = vi.fn<Parameters<Sandbox["terminal"]["delete"]>, ReturnType<Sandbox["terminal"]["delete"]>>().mockResolvedValue(undefined);

vi.mock("@miosa/sdk", () => ({
  Miosa: vi.fn().mockImplementation(() => ({
    sandboxes: {
      get: vi.fn().mockResolvedValue({
        terminal: { create, delete: deleteSession },
      }),
    },
  })),
}));

// xterm is a peer dep — mock dynamic import
vi.mock("@xterm/xterm", () => ({
  Terminal: vi.fn().mockImplementation(() => ({
    loadAddon: vi.fn(),
    open: vi.fn(),
    onData: vi.fn(),
    onResize: vi.fn(),
    dispose: vi.fn(),
  })),
}));

vi.mock("@xterm/addon-fit", () => ({
  FitAddon: vi.fn().mockImplementation(() => ({ fit: vi.fn() })),
}));

Object.defineProperty(globalThis, "WebSocket", {
  value: vi.fn().mockImplementation(() => ({
    send: vi.fn(),
    close: vi.fn(),
    addEventListener: vi.fn(),
    set onmessage(_: unknown) {},
    set onerror(_: unknown) {},
  })),
  writable: true,
  configurable: true,
});

describe("MiosaTerminal", () => {
  it("renders terminal container", () => {
    const wrapper = mount(MiosaTerminal, {
      props: { sandboxId: "sb-4", apiKey: "key_test" },
    });
    expect(wrapper.find(".miosa-terminal").exists()).toBe(true);
  });

  it("applies dark theme class by default", () => {
    const wrapper = mount(MiosaTerminal, {
      props: { sandboxId: "sb-4", apiKey: "key_test" },
    });
    expect(wrapper.find(".miosa-terminal--dark").exists()).toBe(true);
  });

  it("creates and deletes the terminal session", async () => {
    const wrapper = mount(MiosaTerminal, { props: { sandboxId: "sb-4", apiKey: "key_test" } });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(create).toHaveBeenCalledWith({ cols: undefined, rows: undefined });
    wrapper.unmount();
    expect(deleteSession).toHaveBeenCalledWith("term_1");
  });
});
