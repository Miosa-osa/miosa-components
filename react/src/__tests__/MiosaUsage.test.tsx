import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import type { Usage } from "@miosa/sdk";

const mockUsageReport = vi.fn<Parameters<Usage["report"]>, ReturnType<Usage["report"]>>();

vi.mock("../utils/client.js", () => ({
  getClient: () => ({
    usage: { report: mockUsageReport },
  }),
}));

const { MiosaUsage } = await import("../components/MiosaUsage.js");

describe("MiosaUsage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUsageReport.mockResolvedValue({
      total_credits: 12345,
      period_start: "2026-06-21T00:00:00Z",
      period_end: "2026-07-21T00:00:00Z",
    });
  });

  it("renders total and unit after loading", async () => {
    render(
      <MiosaUsage externalUserId="user_abc" apiKey="key_test" period="30d" />,
    );

    await waitFor(() => {
      expect(screen.getByText(/12,345 credits/)).toBeTruthy();
      expect(mockUsageReport).toHaveBeenCalledWith({ period_start: expect.any(String) });
    });
  });

  it("shows loading skeleton initially", () => {
    // Never resolves — keeps component in loading state
    mockUsageReport.mockImplementation(() => new Promise(() => undefined));

    render(<MiosaUsage externalUserId="user_abc" apiKey="key_test" />);
    const el = document.querySelector('[aria-busy="true"]');
    expect(el).toBeTruthy();
  });

  it("renders period label", async () => {
    render(
      <MiosaUsage externalUserId="user_abc" apiKey="key_test" period="7d" />,
    );

    await waitFor(() => {
      expect(screen.getByText("7d")).toBeTruthy();
    });
  });

  it("calls onError on API failure", async () => {
    mockUsageReport.mockRejectedValue(new Error("Forbidden"));
    const onError = vi.fn();

    render(
      <MiosaUsage
        externalUserId="user_fail"
        apiKey="key_test"
        onError={onError}
      />,
    );

    await waitFor(() => expect(onError).toHaveBeenCalled());
    expect(screen.getByRole("alert")).toBeTruthy();
  });
});
