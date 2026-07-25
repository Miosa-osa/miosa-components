import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import type { Sandbox } from "@miosa/sdk";
import MiosaShareButton from "./MiosaShareButton.vue";

const mockPreviewToken = vi.fn<Parameters<Sandbox["previewToken"]>, ReturnType<Sandbox["previewToken"]>>().mockResolvedValue({
  token: "tok_share",
  url: "https://3000-sb2.sandbox.cliniciq.com?mt=tok_share",
  expires_at: "2026-07-21T01:00:00Z",
  scope: "read",
});
const mockShare = vi.fn<Parameters<Sandbox["previews"]["share"]>, ReturnType<Sandbox["previews"]["share"]>>().mockResolvedValue({ share_url: "https://share.example/p/1" });

vi.mock("@miosa/sdk", () => ({
  Miosa: vi.fn().mockImplementation(() => ({
    sandboxes: {
      get: vi.fn().mockResolvedValue({ previewToken: mockPreviewToken, previews: { share: mockShare } }),
    },
  })),
}));

Object.defineProperty(globalThis, "navigator", {
  value: { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } },
  writable: true,
  configurable: true,
});

describe("MiosaShareButton", () => {
  it("renders share button", () => {
    const wrapper = mount(MiosaShareButton, {
      props: { sandboxId: "sb-2", apiKey: "key_test" },
    });
    expect(wrapper.find("button").text()).toBe("Share");
  });

  it("emits share event with URL on click", async () => {
    const wrapper = mount(MiosaShareButton, {
      props: { sandboxId: "sb-2", apiKey: "key_test" },
    });
    await wrapper.find("button").trigger("click");
    await new Promise((r) => setTimeout(r, 0));
    await wrapper.vm.$nextTick();
    const shareEvents = wrapper.emitted("share");
    expect(shareEvents?.[0]?.[0]).toContain("sandbox.cliniciq.com");
    expect(mockPreviewToken).toHaveBeenCalledWith(86400, "read");
  });

  it("uses previews.share for an explicit preview", async () => {
    const wrapper = mount(MiosaShareButton, { props: { sandboxId: "sb-2", apiKey: "key_test", previewId: "p1" } });
    await wrapper.find("button").trigger("click");
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(mockShare).toHaveBeenCalledWith("p1", { ttl_seconds: 86400 });
  });
});
