import { mount } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Usage } from "@miosa/sdk";
import MiosaUsage from "./MiosaUsage.vue";

const current = vi.fn<Parameters<Usage["current"]>, ReturnType<Usage["current"]>>().mockResolvedValue({ total_credits: 42 });
const report = vi.fn<Parameters<Usage["report"]>, ReturnType<Usage["report"]>>().mockResolvedValue({ total_credits: 21 });

vi.mock("@miosa/sdk", () => ({
  Miosa: vi.fn().mockImplementation(() => ({
    usage: { current, report },
  })),
}));

describe("MiosaUsage", () => {
  beforeEach(() => { vi.clearAllMocks(); });
  it("renders loading state initially", () => {
    const wrapper = mount(MiosaUsage, {
      props: { externalUserId: "user-1", apiKey: "key_test" },
    });
    expect(wrapper.find(".miosa-usage__state").text()).toContain("Loading");
  });

  it("renders usage data after load", async () => {
    const wrapper = mount(MiosaUsage, {
      props: { externalUserId: "user-1", apiKey: "key_test" },
    });
    await new Promise((r) => setTimeout(r, 0));
    await wrapper.vm.$nextTick();
    expect(wrapper.text()).toContain("42 credits");
    expect(current).toHaveBeenCalledOnce();
  });

  it("uses report for historical periods", async () => {
    const wrapper = mount(MiosaUsage, { props: { externalUserId: "user-1", apiKey: "key_test", period: "last_7" } });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(wrapper.text()).toContain("21 credits");
    expect(report).toHaveBeenCalledWith({ period_start: expect.any(String) });
  });
});
