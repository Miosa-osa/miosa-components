import { render } from "@testing-library/svelte";
import { describe, expect, it, vi } from "vitest";
import type { Sandbox } from "@miosa/sdk";
import MiosaShareButton from "./MiosaShareButton.svelte";

const previewToken = vi.fn<Parameters<Sandbox["previewToken"]>, ReturnType<Sandbox["previewToken"]>>().mockResolvedValue({
  token: "tok_share", url: "https://3000-sb2.sandbox.cliniciq.com?mt=tok_share",
  expires_at: "2026-07-21T01:00:00Z", scope: "read",
});
const share = vi.fn<Parameters<Sandbox["previews"]["share"]>, ReturnType<Sandbox["previews"]["share"]>>().mockResolvedValue({ share_url: "https://share.example/p/1" });

vi.mock("@miosa/sdk", () => ({
  Miosa: vi.fn().mockImplementation(() => ({
    sandboxes: {
      get: vi.fn().mockResolvedValue({
        previewToken,
        previews: { share },
      }),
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
    const { getByRole } = render(MiosaShareButton, {
      props: { sandboxId: "sb-2", apiKey: "key_test" },
    });
    const btn = getByRole("button", { name: /share/i });
    expect(btn).toBeTruthy();
    expect(btn.textContent?.trim()).toBe("Share");
  });

  it("button is not disabled initially", () => {
    const { getByRole } = render(MiosaShareButton, {
      props: { sandboxId: "sb-2", apiKey: "key_test" },
    });
    const btn = getByRole("button", { name: /share/i });
    expect((btn as HTMLButtonElement).disabled).toBe(false);
  });

  it("uses previewToken and emits the canonical URL", async () => {
    const { getByRole, container } = render(MiosaShareButton, { props: { sandboxId: "sb-2", apiKey: "key_test" } });
    (getByRole("button") as HTMLButtonElement).click();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(previewToken).toHaveBeenCalledWith(86400, "read");
    expect(container.textContent).toContain("sandbox.cliniciq.com");
  });
});
