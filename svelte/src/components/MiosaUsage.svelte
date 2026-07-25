<script lang="ts">
  import { Miosa } from "@miosa/sdk";
  import type { UsageSummary } from "@miosa/sdk";

  interface Props {
    externalUserId: string;
    apiKey: string;
    period?: "current" | "last_30" | "last_7";
    theme?: "light" | "dark";
  }

  let { externalUserId, apiKey, period = "current", theme = "light" }: Props = $props();

  let usage = $state<UsageSummary | null>(null);
  let loading = $state(true);
  let error = $state<Error | null>(null);

  async function loadUsage() {
    loading = true;
    error = null;
    try {
      const client = new Miosa({ apiKey });
      void externalUserId;
      usage = period === "current"
        ? await client.usage.current()
        : await client.usage.report({ period_start: periodStart(period) });
    } catch (e) {
      error = e instanceof Error ? e : new Error(String(e));
    } finally {
      loading = false;
    }
  }

  $effect(() => {
    void externalUserId;
    void period;
    loadUsage();
  });

  function fmt(n: number, unit: string) {
    return `${n.toLocaleString(undefined, { maximumFractionDigits: 2 })} ${unit}`;
  }

  function periodStart(value: "last_30" | "last_7"): string {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() - (value === "last_7" ? 7 : 30));
    return date.toISOString();
  }
</script>

<div
  class={`miosa-usage miosa-usage--${theme}`}
  role="region"
  aria-label="Usage statistics"
>
  {#if loading}
    <div class="miosa-usage__state">Loading usage…</div>
  {:else if error}
    <div class="miosa-usage__state miosa-usage__state--error" role="alert">{error.message}</div>
  {:else if usage}
    <dl class="miosa-usage__list">
      <div class="miosa-usage__item">
        <dt>Credits</dt>
        <dd>{fmt(usage.total_credits ?? 0, "credits")}</dd>
      </div>
    </dl>
  {:else}
    <div class="miosa-usage__state">No usage data.</div>
  {/if}
</div>

<style>
  .miosa-usage {
    font-family: system-ui, sans-serif;
    font-size: 14px;
    border-radius: 8px;
    padding: 16px;
    background: #111;
    color: #ccc;
  }
  .miosa-usage--light {
    background: #f9f9f9;
    color: #333;
  }
  .miosa-usage__state {
    color: #888;
  }
  .miosa-usage__state--error {
    color: #e05c5c;
  }
  .miosa-usage__list {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 12px;
    margin: 0;
  }
  .miosa-usage__item {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .miosa-usage__item dt {
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    opacity: 0.6;
  }
  .miosa-usage__item dd {
    margin: 0;
    font-weight: 600;
    font-size: 16px;
  }
</style>
