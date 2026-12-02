<script lang="ts">
  import CopyButton from "#components/CopyButton.svelte";
  import * as api from "#library/api.js";
  import type { Challenge } from "#library/types.js";
  import { errorMessage } from "#library/utils.js";
  import { Play, Square } from "lucide-svelte";

  let { challenge }: { challenge: Challenge } = $props();

  let instanceId = $state<string | null>(null);
  let connection = $state<{ host: string; port: string } | null>(null);
  let busy = $state(false);
  let error = $state("");

  let fixed = $derived(challenge.docker_image ? null : parseConnection(challenge.connection_info ?? ""));
  let shown = $derived(connection ?? fixed);

  function parseConnection(info: string) {
    const parts = info.trim().split(/\s+/);
    const port = parts.findLast((part) => /^\d+$/.test(part)) ?? "—";
    const host = parts.findLast((part) => part !== port && !/^(nc|ncat|telnet)$/i.test(part)) ?? info;
    return { host, port };
  }

  async function startInstance() {
    error = "";
    busy = true;
    try {
      const instance = await api.createInstance(challenge.id);
      instanceId = instance.id;
      connection = { host: instance.host_ip ?? "—", port: instance.host_port ?? "—" };
    } catch (e) {
      error = errorMessage(e, "Could not start an instance.");
    }
    busy = false;
  }

  async function stopInstance() {
    error = "";
    try {
      if (instanceId) await api.stopInstance(instanceId);
      instanceId = null;
      connection = null;
    } catch (e) {
      error = errorMessage(e, "Could not stop the instance.");
    }
  }
</script>

{#snippet endpoint(value: string, label: string)}
  <div class="flex-1 p-3.5">
    <div class="mb-1 font-mono text-sm font-semibold text-muted-text">
      {value}
    </div>
    <div class="text-2xs tracking-caps uppercase text-dim">{label}</div>
  </div>
{/snippet}

<div class="overflow-hidden card">
  {#if shown}
    {#if instanceId}
      <div class="flex items-center gap-2 py-2.5 px-3.5 border-b border-correct/20 bg-correct/12">
        <span class="w-2 h-2 shrink-0 rounded-full bg-correct"></span>
        <span class="text-2xs font-bold tracking-caps text-correct"> RUNNING </span>
      </div>
    {/if}
    <div class="flex items-center pr-3.5">
      {@render endpoint(shown.host, "HOST")}
      {@render endpoint(shown.port, "PORT")}
      <div class="shrink-0 flex items-center gap-1.5 pr-3.5">
        <CopyButton
          text={instanceId ? `nc ${shown.host} ${shown.port}` : (challenge.connection_info ?? "")}
          class="icon-btn"
        />
        {#if instanceId}
          <button
            onclick={stopInstance}
            title="Stop"
            aria-label="Stop instance"
            class="icon-btn border border-wrong/25 bg-wrong/10 text-wrong hover:not-disabled:text-wrong
              hover:not-disabled:bg-wrong/20"
          >
            <Square size="0.875rem" />
          </button>
        {/if}
      </div>
    </div>
  {:else}
    <div class="flex items-center justify-between py-3 px-3.5">
      <div>
        <div class="text-body font-bold text-text">Create Instance</div>
        <div class="mt-0.5 text-label text-dim">Starts a fresh instance for this challenge</div>
      </div>
      <button
        onclick={startInstance}
        disabled={busy}
        title="Start"
        aria-label="Start instance"
        class="icon-btn border border-text/10 bg-text/6 text-muted-text hover:not-disabled:bg-text/10
          disabled:opacity-50"
      >
        <Play size="1rem" />
      </button>
    </div>
  {/if}

  {#if error}
    <div class="py-2 px-3.5 text-label text-wrong border-t border-border-subtle">
      {error}
    </div>
  {/if}
</div>
