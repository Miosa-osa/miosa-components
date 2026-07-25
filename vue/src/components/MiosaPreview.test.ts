import { mount } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Sandbox } from "@miosa/sdk";
import MiosaPreview from "./MiosaPreview.vue";

const exposeInfo = vi.fn<Parameters<Sandbox["exposeInfo"]>, ReturnType<Sandbox["exposeInfo"]>>().mockResolvedValue({
  url: "https://3000-sb1.sandbox.cliniciq.com",
  class: "ephemeral_preview",
  url_class: "ephemeral_preview",
  stable_for_embedding: false,
  recommended_next_action: "publish_when_ready",
});

vi.mock("@miosa/sdk", () => ({
  Miosa: vi.fn().mockImplementation(() => ({
    sandboxes: {
      get: vi.fn().mockResolvedValue({
        exposeInfo,
      }),
    },
  })),
}));

describe("MiosaPreview", () => {
  beforeEach(() => { vi.clearAllMocks(); });
  it("renders loading state initially", () => {
    const wrapper = mount(MiosaPreview, {
      props: { sandboxId: "sb-1", apiKey: "key_test" },
    });
    expect(wrapper.find(".miosa-preview__loading").exists()).toBe(true);
  });

  it("renders iframe after token resolution", async () => {
    const wrapper = mount(MiosaPreview, {
      props: { sandboxId: "sb-1", apiKey: "key_test" },
    });
    await new Promise((r) => setTimeout(r, 0));
    await wrapper.vm.$nextTick();
    const iframe = wrapper.find("iframe");
    expect(iframe.exists()).toBe(true);
    expect(iframe.attributes("src")).toContain("sandbox.cliniciq.com");
    expect(exposeInfo).toHaveBeenCalledOnce();
  });

  it("uses previewToken prop with a server-provided previewUrl", async () => {
    const wrapper = mount(MiosaPreview, {
      props: {
        sandboxId: "sb-1",
        previewUrl: "https://3000-sb1.sandbox.cliniciq.com/",
        previewToken: "direct_tok",
      },
    });
    await new Promise((r) => setTimeout(r, 0));
    await wrapper.vm.$nextTick();
    const iframe = wrapper.find("iframe");
    expect(iframe.exists()).toBe(true);
    expect(iframe.attributes("src")).toContain("direct_tok");
  });

  it("emits error when previewToken is provided without previewUrl or apiKey", async () => {
    const wrapper = mount(MiosaPreview, {
      props: { sandboxId: "sb-1", previewToken: "direct_tok" },
    });
    await new Promise((r) => setTimeout(r, 0));
    await wrapper.vm.$nextTick();
    expect(wrapper.emitted("error")).toBeTruthy();
  });

  it("emits error when neither previewToken nor apiKey given", async () => {
    const wrapper = mount(MiosaPreview, {
      props: { sandboxId: "sb-1" },
    });
    await new Promise((r) => setTimeout(r, 0));
    await wrapper.vm.$nextTick();
    expect(wrapper.emitted("error")).toBeTruthy();
  });
});
