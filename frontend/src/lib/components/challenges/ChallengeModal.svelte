<script lang="ts">
  import { untrack } from "svelte";
  import CopyButton from "#components/CopyButton.svelte";
  import ChallengeHeader from "#components/challenges/ChallengeHeader.svelte";
  import FilesCard from "#components/challenges/FilesCard.svelte";
  import FlagField from "#components/challenges/FlagField.svelte";
  import type { FlagResult } from "#components/challenges/FlagField.svelte";
  import SolvesList from "#components/challenges/SolvesList.svelte";
  import * as api from "#library/api.js";
  import type { ChallengeFilter } from "#library/filters.js";
  import type { Challenge, ChallengeFile, Solve } from "#library/types.js";
  import { errorMessage } from "#library/utils.js";
  import { Check, ChevronDown, ChevronUp, Play, Square } from "lucide-svelte";

  let {
    challenge,
    solved,
    onclose,
    onsubmit,
    onfilter,
    initialTab = "overview",
    admin = false,
  }: {
    challenge: Challenge;
    solved: boolean;
    onclose: () => void;
    onfilter: (filter: ChallengeFilter) => void;
    onsubmit: (flag: string) => Promise<FlagResult>;
    initialTab?: "overview" | "solves";
    admin?: boolean;
  } = $props();

  let tab = $state<"overview" | "solves">(untrack(() => initialTab));
  let descExpanded = $state(false);
  let instanceId = $state<string | null>(null);
  let connection = $state<{ host: string; port: string } | null>(null);
  let connectionBusy = $state(false);
  let connectionError = $state("");
  let solves = $state<Solve[] | null>(null);
  let solvesError = $state("");

  let id = $derived(challenge.id);
  let files = $derived((admin ? api.adminChallengeFiles(id) : api.challengeFiles(id)).catch((): ChallengeFile[] => []));
  let description = $derived(challenge.description ?? "No description provided.");
  let descLong = $derived(description.length > 200 || description.split("\n").length > 4);
  let collapsed = $derived(descLong && !descExpanded);

  $effect(() => {
    if (tab === "solves") loadSolves();
  });

  async function loadSolves() {
    try {
      solves = await api.challengeSolves(id);
      solvesError = "";
    } catch (e) {
      solvesError = errorMessage(e, "Failed to load.");
    }
  }

  function closeOnEscape(event: KeyboardEvent) {
    if (event.key === "Escape") onclose();
  }

  function closeOnBackdrop(event: MouseEvent) {
    if (event.target === event.currentTarget) onclose();
  }

  function parseConnection(info: string) {
    const parts = info.trim().split(/\s+/);
    const port = parts.findLast((part) => /^\d+$/.test(part)) ?? "—";
    const host = parts.findLast((part) => part !== port && !/^(nc|ncat|telnet)$/i.test(part)) ?? info;
    return { host, port };
  }

  async function startInstance() {
    connectionError = "";
    if (!challenge.docker_image) {
      connection = parseConnection(challenge.connection_info ?? "");
      return;
    }
    connectionBusy = true;
    try {
      const instance = await api.createInstance(id);
      instanceId = instance.id;
      connection = { host: instance.host_ip ?? "—", port: instance.host_port ?? "—" };
    } catch (e) {
      connectionError = errorMessage(e, "Could not start an instance.");
    }
    connectionBusy = false;
  }

  async function stopInstance() {
    connectionError = "";
    try {
      if (instanceId) await api.stopInstance(instanceId);
      instanceId = null;
      connection = null;
    } catch (e) {
      connectionError = errorMessage(e, "Could not stop the instance.");
    }
  }
</script>

<svelte:window onkeydown={closeOnEscape} />

{#snippet endpoint(value: string, label: string)}
  <div class="flex-1 p-3.5">
    <div class="mb-1 font-mono text-sm font-semibold text-muted-text">
      {value}
    </div>
    <div class="text-3xs tracking-[0.12em] uppercase text-text/28">{label}</div>
  </div>
{/snippet}

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="fixed inset-0 z-100 flex items-center justify-center bg-black/65" onclick={closeOnBackdrop}>
  <div
    role="dialog"
    aria-modal="true"
    aria-label={challenge.title}
    class="flex w-[34rem] max-w-[96vw] max-h-[90vh] flex-col overflow-hidden rounded-xl bg-raised border border-text/8"
  >
    <ChallengeHeader {challenge} {solved} bind:tab {onclose} {onfilter} />

    {#if tab === "overview"}
      <div class="flex-1 flex flex-col gap-4 overflow-y-auto p-6">
        <div class="relative">
          <p
            class={[
              "m-0 whitespace-pre-wrap text-body leading-[1.75] text-text/70",
              collapsed && "max-h-23 overflow-hidden",
            ]}
          >
            {description}
          </p>
          {#if collapsed}
            <div
              class="absolute right-0 bottom-5.5 left-0 h-9.5 pointer-events-none
                bg-[linear-gradient(transparent,var(--raised-color))]"
            ></div>
          {/if}
          {#if descLong}
            <button
              onclick={() => (descExpanded = !descExpanded)}
              class="inline-flex items-center gap-1 pt-1 px-0 pb-0 border-none bg-transparent text-label
                tracking-[0.04em] cursor-pointer text-accent hover:underline"
            >
              {#if descExpanded}
                <ChevronUp size="1rem" /> Show less
              {:else}
                <ChevronDown size="1rem" /> Show more
              {/if}
            </button>
          {/if}
        </div>

        {#if solved}
          <div
            class="flex items-center gap-2 h-[2.5rem] px-3.5 rounded-md bg-correct/10 border border-correct/25
              text-body text-correct"
          >
            <Check size="0.875rem" class="shrink-0" />
            Your team has solved this challenge
          </div>
        {:else}
          <FlagField large label="Flag for {challenge.title}" placeholder="Submit flag & press enter" {onsubmit} />
        {/if}

        {#if challenge.connection_info || challenge.docker_image}
          <div class="overflow-hidden card">
            {#if connection}
              <div class="flex items-center gap-2 py-2.5 px-3.5 border-b border-correct/20 bg-correct/12">
                <span class="w-2 h-2 shrink-0 rounded-full bg-correct"></span>
                <span class="text-2xs font-bold tracking-widest text-correct"> RUNNING </span>
              </div>
              <div class="flex items-center pr-3.5 border-b border-border-subtle">
                {@render endpoint(connection.host, "HOST")}
                {@render endpoint(connection.port, "PORT")}
                <div class="shrink-0 flex items-center gap-1.5 pr-3.5">
                  <CopyButton
                    text={instanceId ? `nc ${connection.host} ${connection.port}` : (challenge.connection_info ?? "")}
                    class="icon-btn"
                  />
                  <button
                    onclick={stopInstance}
                    title="Stop"
                    aria-label="Stop instance"
                    class="w-7 h-7 flex items-center justify-center rounded border border-wrong/30 text-2xs
                      cursor-pointer text-wrong bg-wrong/12 transition-colors duration-150 hover:bg-wrong/25"
                  >
                    <Square size="0.875rem" />
                  </button>
                </div>
              </div>
            {:else}
              <div class="flex items-center justify-between py-3 px-3.5">
                <div>
                  <div class="text-body font-bold text-text">Create Instance</div>
                  <div class="mt-0.5 text-label text-text/32">Creates for all team members</div>
                </div>
                <button
                  onclick={startInstance}
                  disabled={connectionBusy}
                  title="Start"
                  aria-label="Start instance"
                  class="shrink-0 w-7.5 h-7.5 flex items-center justify-center rounded-full
                    border border-text/10 text-label cursor-pointer text-muted-text bg-text/8
                    transition-colors duration-150 hover:enabled:bg-text/14
                    disabled:opacity-50 disabled:cursor-default"
                >
                  <Play size="1rem" />
                </button>
              </div>
            {/if}

            {#if connectionError}
              <div class="py-2 px-3.5 text-label text-wrong border-t border-border-subtle">
                {connectionError}
              </div>
            {/if}
          </div>
        {/if}

        {#await files then fileList}
          {#if fileList.length > 0}
            <FilesCard challengeId={id} files={fileList} {admin} />
          {/if}
        {/await}
      </div>
    {:else}
      <SolvesList {solves} error={solvesError} />
    {/if}
  </div>
</div>
