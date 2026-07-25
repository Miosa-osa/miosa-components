import { render } from "@testing-library/svelte";
import { describe, expect, it, vi } from "vitest";
import type { Usage } from "@miosa/sdk";
import MiosaUsage from "./MiosaUsage.svelte";

const current = vi.fn<Parameters<Usage["current"]>, ReturnType<Usage["current"]>>().mockImplementation(() => new Promise(() => undefined));
const report = vi.fn<Parameters<Usage["report"]>, ReturnType<Usage["report"]>>().mockResolvedValue({ total_credits: 17 });

vi.mock("@miosa/sdk", () => ({
  Miosa: vi.fn().mockImplementation(() => ({
    usage: { current, report },
  })),
}));

describe("MiosaUsage", () => {
  it("renders loading state initially", () => {
    const { getByText } = render(MiosaUsage, {
      props: { externalUserId: "user-1", apiKey: "key_test" },
    });
    expect(getByText("Loading usage…")).toBeTruthy();
  });

  it("has correct aria region", () => {
    const { container } = render(MiosaUsage, {
      props: { externalUserId: "user-1", apiKey: "key_test" },
    });
    expect(
      container.querySelector('[aria-label="Usage statistics"]'),
    ).toBeTruthy();
  });

  it("uses report for historical periods", async () => {
    const { container } = render(MiosaUsage, { props: { externalUserId: "user-1", apiKey: "key_test", period: "last_7" } });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(container.textContent).toContain("17 credits");
    expect(report).toHaveBeenCalledWith({ period_start: expect.any(String) });
  });
});
