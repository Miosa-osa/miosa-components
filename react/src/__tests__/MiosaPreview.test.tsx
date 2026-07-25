import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import type { Sandbox } from "@miosa/sdk";

const mockSandboxGet = vi.fn();
const mockExposeInfo = vi.fn<Parameters<Sandbox["exposeInfo"]>, ReturnType<Sandbox["exposeInfo"]>>();

vi.mock("../utils/client.js", () => ({
  getClient: () => ({
    sandboxes: { get: mockSandboxGet },
  }),
}));

const { MiosaPreview } = await import("../components/MiosaPreview.js");

describe("MiosaPreview", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockExposeInfo.mockResolvedValue({
      url: "https://3000-abcd1234.sandbox.cliniciq.com/",
      class: "ephemeral_preview",
      url_class: "ephemeral_preview",
      stable_for_embedding: false,
      recommended_next_action: "publish_when_ready",
    });
    mockSandboxGet.mockResolvedValue({
      id: "sb_test123",
      exposeInfo: mockExposeInfo,
    });
  });

  it("renders iframe when previewToken is provided", async () => {
    render(
      <MiosaPreview
        sandboxId="sb_test123"
        previewToken="tok_abc"
        previewUrl="https://3000-abcd1234.sandbox.cliniciq.com/"
        theme="dark"
      />,
    );

    await waitFor(() => {
      const frame = screen.getByTitle("Sandbox preview");
      expect(frame).toBeTruthy();
      expect(frame.getAttribute("src")).toContain("mt=tok_abc");
      expect(frame.getAttribute("src")).toContain("sandbox.cliniciq.com");
    });
  });

  it("shows skeleton while loading", () => {
    // Never resolves — keeps component in loading state
    mockSandboxGet.mockImplementation(() => new Promise(() => undefined));

    render(<MiosaPreview sandboxId="sb_test123" apiKey="key_test" />);
    const container = document.querySelector(".miosa-preview");
    expect(container).toBeTruthy();
  });

  it("shows error state and calls onError when fetch fails", async () => {
    mockSandboxGet.mockRejectedValue(new Error("Network error"));
    const onError = vi.fn();

    render(
      <MiosaPreview sandboxId="sb_fail" apiKey="key_test" onError={onError} />,
    );

    await waitFor(() => {
      expect(onError).toHaveBeenCalledWith(expect.any(Error));
    });

    expect(screen.getByRole("alert")).toBeTruthy();
    expect(screen.getByText(/Preview unavailable/)).toBeTruthy();
  });

  it("resolves the canonical exposeInfo URL via apiKey", async () => {
    render(<MiosaPreview sandboxId="sb_test123" apiKey="key_test" />);

    await waitFor(() => {
      const frame = screen.getByTitle("Sandbox preview");
      expect(frame.getAttribute("src")).toContain("sandbox.cliniciq.com");
      expect(mockExposeInfo).toHaveBeenCalledOnce();
    });
  });

  it("applies theme class to root element", async () => {
    render(
      <MiosaPreview
        sandboxId="sb_test123"
        previewToken="tok_abc"
        previewUrl="https://3000-abcd1234.sandbox.cliniciq.com/"
        theme="light"
      />,
    );
    const container = document.querySelector(".miosa-preview--light");
    expect(container).toBeTruthy();
  });

  it("forwards className prop", () => {
    render(
      <MiosaPreview
        sandboxId="sb_test123"
        previewToken="tok_abc"
        previewUrl="https://3000-abcd1234.sandbox.cliniciq.com/"
        className="my-custom"
      />,
    );
    const container = document.querySelector(".my-custom");
    expect(container).toBeTruthy();
  });
});
