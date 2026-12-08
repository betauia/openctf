<script lang="ts">
  import { untrack } from "svelte";
  import ChallengeHeader from "#components/challenges/ChallengeHeader.svelte";
  import FilesCard from "#components/challenges/FilesCard.svelte";
  import FlagField from "#components/challenges/FlagField.svelte";
  import InstanceCard from "#components/challenges/InstanceCard.svelte";
  import type { FlagResult } from "#components/challenges/FlagField.svelte";
  import { backdropClick } from "#library/ui/dismiss.js";
  import SolvesList from "#components/challenges/SolvesList.svelte";
  import * as api from "#library/api/api.js";
  import type { ChallengeFilter } from "#library/challenges/filters.js";
  import type { Challenge, ChallengeFile, Solve } from "#library/types.js";
  import { errorMessage } from "#library/utils.js";
  import { Check, ChevronDown } from "lucide-svelte";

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
  let solves = $state<Solve[] | null>(null);
  let solvesError = $state("");

  let files = $derived(
    (admin ? api.adminChallengeFiles(challenge.id) : api.challengeFiles(challenge.id)).catch((): ChallengeFile[] => []),
  );
  let description = $derived(challenge.description ?? "No description provided.");
  let descLong = $derived(description.length > 200 || description.split("\n").length > 4);
  let collapsed = $derived(descLong && !descExpanded);

  $effect(() => {
    if (tab === "solves") loadSolves();
  });

  async function loadSolves() {
    try {
      solves = await api.challengeSolves(challenge.id);
      solvesError = "";
    } catch (e) {
      solvesError = errorMessage(e, "Failed to load.");
    }
  }

  function closeOnEscape(event: KeyboardEvent) {
    if (event.key === "Escape") onclose();
  }
</script>

<svelte:window onkeydown={closeOnEscape} />

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="fixed inset-0 z-100 flex items-center justify-center bg-black/65" onclick={backdropClick(onclose)}>
  <div
    role="dialog"
    aria-modal="true"
    aria-label={challenge.title}
    class="flex w-[34rem] max-w-[96vw] max-h-[90vh] flex-col overflow-hidden rounded-xl bg-raised"
  >
    <ChallengeHeader {challenge} {solved} bind:tab {onclose} {onfilter} />

    <div class={["relative flex flex-1 flex-col overflow-hidden", tab === "solves" && "min-h-72"]}>
      <div class={["flex flex-1 flex-col gap-4 overflow-y-auto p-6", tab !== "overview" && "invisible"]}>
        <div class="relative">
          <p
            class={["whitespace-pre-wrap text-body leading-[1.75] text-soft", collapsed && "max-h-23 overflow-hidden"]}
          >
            {description}
          </p>
          {#if collapsed}
            <div
              class="absolute right-0 bottom-5.5 left-0 h-9.5 pointer-events-none
                bg-[linear-gradient(in_oklch,transparent,var(--raised-color))]"
            ></div>
          {/if}
          {#if descLong}
            <button
              onclick={() => (descExpanded = !descExpanded)}
              class="inline-flex items-center gap-1 pt-1 px-0 pb-0 text-label
                tracking-[0.04em] text-accent hover:underline"
            >
              <ChevronDown size="1rem" class="transition-transform {descExpanded ? 'rotate-180' : ''}" />
              {descExpanded ? "Show less" : "Show more"}
            </button>
          {/if}
        </div>

        {#if solved}
          <div
            class="flex items-center gap-2 h-10 px-4 rounded-md bg-correct/10
              text-body text-correct"
          >
            <Check size="0.875rem" class="shrink-0" />
            Your team has solved this challenge
          </div>
        {:else}
          <FlagField large label="Flag for {challenge.title}" placeholder="Submit flag & press enter" {onsubmit} />
        {/if}

        {#if challenge.connection_info || challenge.docker_image}
          <InstanceCard {challenge} />
        {/if}

        {#await files then fileList}
          {#if fileList.length > 0}
            <FilesCard challengeId={challenge.id} files={fileList} {admin} />
          {/if}
        {/await}
      </div>
      {#if tab === "solves"}
        <div class="absolute inset-0 flex flex-col bg-raised">
          <SolvesList {solves} error={solvesError} />
        </div>
      {/if}
    </div>
  </div>
</div>
