import React, { useEffect, useState } from "react";
import { cn } from "../utils/cn.js";
import { getClient } from "../utils/client.js";
import type { MiosaBaseProps } from "../types.js";
import type { UsageSummary } from "@miosa/sdk";

export interface MiosaUsageProps extends MiosaBaseProps {
  externalUserId: string;
  apiKey: string;
  period?: "7d" | "30d" | "90d";
}

type LoadState =
  | { status: "loading" }
  | { status: "ready"; summary: UsageSummary }
  | { status: "error"; error: Error };

function periodStart(period: "7d" | "30d" | "90d"): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - Number.parseInt(period, 10));
  return date.toISOString();
}

export function MiosaUsage({
  externalUserId,
  apiKey,
  period = "30d",
  theme = "dark",
  onError,
  className,
}: MiosaUsageProps): React.ReactElement {
  const [state, setState] = useState<LoadState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    setState({ status: "loading" });

    async function load(): Promise<void> {
      try {
        const client = getClient(apiKey);
        void externalUserId;
        const summary = await client.usage.report({ period_start: periodStart(period) });
        if (!cancelled) setState({ status: "ready", summary });
      } catch (err) {
        const error = err instanceof Error ? err : new Error(String(err));
        if (!cancelled) {
          setState({ status: "error", error });
          onError?.(error);
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [externalUserId, apiKey, period, onError]);

  const base = "miosa-usage";

  if (state.status === "loading") {
    return (
      <div
        className={cn(base, `${base}--${theme}`, className)}
        aria-busy="true"
        aria-label="Loading usage"
      >
        <div className={`${base}__skeleton`} />
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div
        className={cn(base, `${base}--error`, `${base}--${theme}`, className)}
        role="alert"
      >
        <span className={`${base}__error-text`}>{state.error.message}</span>
      </div>
    );
  }

  return (
    <div
      className={cn(base, `${base}--${theme}`, className)}
      data-miosa-theme={theme}
    >
      <div className={`${base}__header`}>
        <span className={`${base}__total`}>
          {(state.summary.total_credits ?? 0).toLocaleString()} credits
        </span>
        <span className={`${base}__period`}>{period}</span>
      </div>
      {state.summary.period_start && state.summary.period_end && (
        <span className={`${base}__range`}>
          {state.summary.period_start} - {state.summary.period_end}
        </span>
      )}
    </div>
  );
}
