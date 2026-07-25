import React, { useEffect, useRef, useState } from "react";
import { cn } from "../utils/cn.js";
import { getClient } from "../utils/client.js";
import type { MiosaAuth, MiosaBaseProps } from "../types.js";

export type MiosaPreviewProps = MiosaBaseProps &
  MiosaAuth & {
    sandboxId: string;
    /** Exact server-provided preview URL. Prefer this for white-label tenants. */
    previewUrl?: string;
  };

type State =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "ready"; url: string }
  | { status: "error"; error: Error };

export function MiosaPreview({
  sandboxId,
  previewToken,
  previewUrl,
  apiKey,
  theme = "dark",
  onError,
  className,
}: MiosaPreviewProps): React.ReactElement {
  const [state, setState] = useState<State>({ status: "idle" });
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    setState({ status: "loading" });

    let cancelled = false;

    async function resolve(): Promise<void> {
      try {
        if (previewUrl) {
          const url = previewToken
            ? appendQuery(previewUrl, "mt", previewToken)
            : previewUrl;
          if (!cancelled) setState({ status: "ready", url });
          return;
        }

        if (previewToken) {
          throw new Error("previewUrl is required when previewToken is provided without apiKey");
        }

        if (!apiKey) {
          throw new Error("apiKey or previewUrl is required to resolve a sandbox preview");
        }

        const client = getClient(apiKey);
        const sandbox = await client.sandboxes.get(sandboxId);
        const { url } = await sandbox.exposeInfo();
        if (!cancelled) setState({ status: "ready", url });
      } catch (err) {
        const error = err instanceof Error ? err : new Error(String(err));
        if (!cancelled) {
          setState({ status: "error", error });
          onError?.(error);
        }
      }
    }

    void resolve();

    return () => {
      cancelled = true;
      mountedRef.current = false;
    };
  }, [sandboxId, previewToken, previewUrl, apiKey, onError]);

  const base = "miosa-preview";

  if (state.status === "error") {
    return (
      <div
        className={cn(base, `${base}--error`, `${base}--${theme}`, className)}
        role="alert"
      >
        <span className={`${base}__error-text`}>
          Preview unavailable: {state.error.message}
        </span>
      </div>
    );
  }

  return (
    <div
      className={cn(base, `${base}--${theme}`, className)}
      data-miosa-theme={theme}
    >
      {state.status !== "ready" && (
        <div className={`${base}__skeleton`} aria-label="Loading preview" />
      )}
      {state.status === "ready" && (
        <iframe
          src={state.url}
          className={`${base}__frame`}
          title="Sandbox preview"
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
          loading="lazy"
        />
      )}
    </div>
  );
}

function appendQuery(url: string, key: string, value: string): string {
  const parsed = new URL(url);
  parsed.searchParams.set(key, value);
  return parsed.toString();
}
