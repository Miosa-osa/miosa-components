import { render } from "@testing-library/svelte";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Sandbox } from "@miosa/sdk";
import MiosaFileTree from "./MiosaFileTree.svelte";

const tree = vi.fn<Parameters<Sandbox["files"]["tree"]>, ReturnType<Sandbox["files"]["tree"]>>().mockResolvedValue({
  path: "/workspace", name: "workspace", type: "dir", children: [
    { path: "/workspace/index.ts", name: "index.ts", type: "file" },
  ],
});
const iterator = {
  next: vi.fn().mockResolvedValue({ done: true, value: undefined }),
  return: vi.fn().mockResolvedValue({ done: true, value: undefined }),
  [Symbol.asyncIterator]() { return this; },
} satisfies AsyncIterableIterator<never>;
const watchFiles = vi.fn<Parameters<Sandbox["files"]["watch"]>, ReturnType<Sandbox["files"]["watch"]>>().mockReturnValue(iterator);

vi.mock("@miosa/sdk", () => ({
  Miosa: vi.fn().mockImplementation(() => ({
    sandboxes: {
      get: vi.fn().mockResolvedValue({
        files: { tree, watch: watchFiles },
      }),
    },
  })),
}));

describe("MiosaFileTree", () => {
  beforeEach(() => { vi.clearAllMocks(); });
  it("renders tree container with correct role", () => {
    const { container } = render(MiosaFileTree, {
      props: { sandboxId: "sb-3", apiKey: "key_test" },
    });
    expect(container.querySelector('[role="tree"]')).toBeTruthy();
  });

  it("shows loading state initially", () => {
    const { getByText } = render(MiosaFileTree, {
      props: { sandboxId: "sb-3", apiKey: "key_test" },
    });
    expect(getByText("Loading…")).toBeTruthy();
  });

  it("loads tree and consumes the watch iterator", async () => {
    const view = render(MiosaFileTree, { props: { sandboxId: "sb-3", apiKey: "key_test" } });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(view.container.textContent).toContain("index.ts");
    expect(tree).toHaveBeenCalledWith("/workspace", 4);
    expect(watchFiles).toHaveBeenCalledOnce();
    view.unmount();
    expect(iterator.return).toHaveBeenCalled();
  });
});
