import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import type { Sandbox } from "@miosa/sdk";

const mockSandboxGet = vi.fn();

vi.mock("../utils/client.js", () => ({
  getClient: () => ({
    sandboxes: { get: mockSandboxGet },
  }),
}));

const { MiosaFileTree } = await import("../components/MiosaFileTree.js");

const MOCK_TREE = {
  path: "/workspace",
  name: "workspace",
  type: "dir" as const,
  children: [
  {
    path: "/workspace/src",
    name: "src",
    type: "dir" as const,
    children: [
      { path: "/workspace/src/index.ts", name: "index.ts", type: "file" as const },
    ],
  },
  { path: "/workspace/package.json", name: "package.json", type: "file" as const },
] };

const mockTree = vi.fn<Parameters<Sandbox["files"]["tree"]>, ReturnType<Sandbox["files"]["tree"]>>();
const watchReturn = vi.fn().mockResolvedValue({ done: true, value: undefined });
const watchIterator = {
  next: vi.fn().mockResolvedValue({ done: true, value: undefined }),
  return: watchReturn,
  [Symbol.asyncIterator]() { return this; },
} satisfies AsyncIterableIterator<never>;
const mockWatch = vi.fn<Parameters<Sandbox["files"]["watch"]>, ReturnType<Sandbox["files"]["watch"]>>();

describe("MiosaFileTree", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockTree.mockResolvedValue(MOCK_TREE);
    mockWatch.mockReturnValue(watchIterator);
    mockSandboxGet.mockResolvedValue({
      id: "sb_test123",
      files: {
        tree: mockTree,
        watch: mockWatch,
      },
    });
  });

  it("calls canonical tree arguments and closes the watch iterator", async () => {
    const view = render(<MiosaFileTree sandboxId="sb_test123" apiKey="key_test" />);
    await waitFor(() => expect(mockTree).toHaveBeenCalledWith("/workspace", 4));
    expect(mockWatch).toHaveBeenCalledOnce();
    view.unmount();
    expect(watchReturn).toHaveBeenCalledOnce();
  });

  it("renders file tree after loading", async () => {
    render(<MiosaFileTree sandboxId="sb_test123" apiKey="key_test" />);

    await waitFor(() => {
      expect(screen.getByText("src")).toBeTruthy();
      expect(screen.getByText("package.json")).toBeTruthy();
    });
  });

  it("shows loading state initially", () => {
    // Never resolves
    mockSandboxGet.mockImplementation(() => new Promise(() => undefined));

    render(<MiosaFileTree sandboxId="sb_test123" apiKey="key_test" />);
    const container = document.querySelector('[aria-busy="true"]');
    expect(container).toBeTruthy();
  });

  it("expands directory on click", async () => {
    render(<MiosaFileTree sandboxId="sb_test123" apiKey="key_test" />);

    await waitFor(() => screen.getByText("src"));
    fireEvent.click(screen.getByText("src").closest("button")!);

    await waitFor(() => {
      expect(screen.getByText("index.ts")).toBeTruthy();
    });
  });

  it("calls onSelect when a file is clicked", async () => {
    const onSelect = vi.fn();
    render(
      <MiosaFileTree
        sandboxId="sb_test123"
        apiKey="key_test"
        onSelect={onSelect}
      />,
    );

    await waitFor(() => screen.getByText("package.json"));
    fireEvent.click(screen.getByText("package.json").closest("button")!);
    expect(onSelect).toHaveBeenCalledWith(
      expect.objectContaining({ name: "package.json", type: "file" }),
    );
  });

  it("shows error state on fetch failure", async () => {
    mockSandboxGet.mockRejectedValue(new Error("Fetch failed"));
    const onError = vi.fn();

    render(
      <MiosaFileTree sandboxId="sb_fail" apiKey="key_test" onError={onError} />,
    );

    await waitFor(() => expect(onError).toHaveBeenCalled());
    expect(screen.getByRole("alert")).toBeTruthy();
  });
});
