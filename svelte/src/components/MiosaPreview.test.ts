import { render } from "@testing-library/svelte";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Sandbox } from "@miosa/sdk";
import MiosaPreview from "./MiosaPreview.svelte";

const exposeInfo = vi.fn<Parameters<Sandbox["exposeInfo"]>, ReturnType<Sandbox["exposeInfo"]>>().mockResolvedValue({
  url: "https://3000-sb1.sandbox.cliniciq.com", class: "ephemeral_preview", url_class: "ephemeral_preview",
  stable_for_embedding: false, recommended_next_action: "publish_when_ready",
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
    const { getByText } = render(MiosaPreview, {
      props: { sandboxId: "sb-1", apiKey: "key_test" },
    });
    expect(getByText("Loading preview…")).toBeTruthy();
  });

  it("renders container with correct role", () => {
    const { container } = render(MiosaPreview, {
      props: { sandboxId: "sb-1", apiKey: "key_test" },
    });
    expect(container.querySelector('[role="region"]')).toBeTruthy();
  });

  it("renders iframe after resolution with previewToken and previewUrl props", async () => {
    const { container } = render(MiosaPreview, {
      props: {
        sandboxId: "sb-1",
        previewUrl: "https://3000-sb1.sandbox.cliniciq.com/",
        previewToken: "direct_tok",
      },
    });
    await new Promise((r) => setTimeout(r, 0));
    const iframe = container.querySelector("iframe");
    expect(iframe).toBeTruthy();
    expect(iframe?.getAttribute("src")).toContain("direct_tok");
  });

  it("shows error state when previewToken is provided without previewUrl or apiKey", async () => {
    const { container } = render(MiosaPreview, {
      props: { sandboxId: "sb-1", previewToken: "direct_tok" },
    });
    await new Promise((r) => setTimeout(r, 0));
    const errorEl = container.querySelector(".miosa-preview__error");
    expect(errorEl?.textContent).toContain("previewUrl is required");
  });

  it("shows error state when no credentials given", async () => {
    const { container } = render(MiosaPreview, {
      props: { sandboxId: "sb-1" },
    });
    await new Promise((r) => setTimeout(r, 0));
    const errorEl = container.querySelector(".miosa-preview__error");
    expect(errorEl?.textContent).toBeTruthy();
  });

  it("uses exposeInfo with api key auth", async () => {
    const { container } = render(MiosaPreview, { props: { sandboxId: "sb-1", apiKey: "key_test" } });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(container.querySelector("iframe")?.getAttribute("src")).toContain("cliniciq.com");
    expect(exposeInfo).toHaveBeenCalledOnce();
  });
});
