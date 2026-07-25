import { mount } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Sandbox } from "@miosa/sdk";
import MiosaFileTree from "./MiosaFileTree.vue";

const tree = vi.fn<Parameters<Sandbox["files"]["tree"]>, ReturnType<Sandbox["files"]["tree"]>>().mockResolvedValue({
  path: "/workspace", name: "workspace", type: "dir", children: [
    { path: "/workspace/index.ts", name: "index.ts", type: "file" },
    { path: "/workspace/src", name: "src", type: "dir", children: [{ path: "/workspace/src/app.ts", name: "app.ts", type: "file" }] },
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
        files: {
          tree,
          watch: watchFiles,
        },
      }),
    },
  })),
}));

describe("MiosaFileTree", () => {
  beforeEach(() => { vi.clearAllMocks(); });
  it("renders tree container", () => {
    const wrapper = mount(MiosaFileTree, {
      props: { sandboxId: "sb-3", apiKey: "key_test" },
    });
    expect(wrapper.find(".miosa-filetree").exists()).toBe(true);
  });

  it("shows loading state initially", () => {
    const wrapper = mount(MiosaFileTree, {
      props: { sandboxId: "sb-3", apiKey: "key_test" },
    });
    expect(wrapper.find(".miosa-filetree__state").text()).toContain("Loading");
  });

  it("loads the canonical tree and starts watching", async () => {
    const wrapper = mount(MiosaFileTree, { props: { sandboxId: "sb-3", apiKey: "key_test" } });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(wrapper.text()).toContain("index.ts");
    expect(tree).toHaveBeenCalledWith("/workspace", 4);
    expect(watchFiles).toHaveBeenCalledOnce();
    wrapper.unmount();
    expect(iterator.return).toHaveBeenCalled();
  });
});
