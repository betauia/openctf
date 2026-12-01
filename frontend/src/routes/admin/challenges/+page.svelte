<script lang="ts">
  import ChallengeModal from "#components/challenges/ChallengeModal.svelte";
  import FilterMenu from "#components/challenges/FilterMenu.svelte";
  import type { FlagResult } from "#components/challenges/FlagField.svelte";
  import CategoryBadge from "#components/ui/CategoryBadge.svelte";
  import EmptyState from "#components/ui/EmptyState.svelte";
  import SearchInput from "#components/ui/SearchInput.svelte";
  import SegmentedControl from "#components/ui/SegmentedControl.svelte";
  import * as api from "#library/api.js";
  import { matchesFilter } from "#library/filters.js";
  import type { ChallengeFilter } from "#library/filters.js";
  import type { AdminChallenge } from "#library/types.js";
  import { errorMessage, formatDateTime, formatLabel } from "#library/utils.js";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  const VISIBILITIES = [
    { value: null, label: "All" },
    { value: true, label: "Visible" },
    { value: false, label: "Hidden" },
  ];

  let query = $state("");
  let visibility = $state<boolean | null>(null);
  let filter = $state<ChallengeFilter>({});
  let openId = $state<string | null>(null);
  let openTab = $state<"overview" | "solves">("overview");

  let visibleCount = $derived(data.challenges.filter((c) => c.is_visible).length);
  let totalPoints = $derived(data.challenges.reduce((sum, c) => sum + c.points, 0));
  let totalSolves = $derived(data.challenges.reduce((sum, c) => sum + c.solves, 0));
  let solved = $derived(new Set(data.solvedIds));
  let shown = $derived(data.challenges.filter(matches));
  let openChallenge = $derived(data.challenges.find((c) => c.id === openId));

  function matches(challenge: AdminChallenge) {
    if (visibility !== null && challenge.is_visible !== visibility) return false;
    if (!matchesFilter(challenge, filter, solved.has(challenge.id))) return false;
    const needle = query.trim().toLowerCase();
    return (
      !needle ||
      challenge.title.toLowerCase().includes(needle) ||
      (challenge.author ?? "").toLowerCase().includes(needle)
    );
  }

  function showChallenge(id: string, tab: "overview" | "solves") {
    openTab = tab;
    openId = id;
  }

  function toggleCategory(category: string) {
    filter = { ...filter, cat: filter.cat === category ? null : category };
  }

  function filterByDifficulty(difficulty: string) {
    filter = { ...filter, diff: [difficulty] };
  }

  function remoteLabel(challenge: AdminChallenge) {
    if (challenge.connection_info) return challenge.connection_info;
    if (challenge.docker_image) return `docker: ${challenge.docker_image}:${challenge.docker_port}`;
    return null;
  }

  async function submitFlag(flag: string, challengeId?: string): Promise<FlagResult> {
    try {
      const result = await api.submitFlag(flag, challengeId);
      if (!result.correct) return { ok: false, message: "Incorrect flag, try again." };
      return { ok: true, message: result.points ? `Correct! +${result.points} points` : "Already solved" };
    } catch (e) {
      return { ok: false, message: errorMessage(e, "Submission failed.") };
    }
  }
</script>

<svelte:head><title>Admin: Challenges</title></svelte:head>

<div class="flex justify-center">
  <div class="w-full max-w-[64rem] pt-6 pb-10 px-6 flex flex-col gap-6">
    <div class="flex flex-col gap-1">
      <h1 class="text-2xl font-bold text-text/92 m-0">Challenges</h1>
      <p class="m-0 text-xs text-text/45">Challenges are added through the import, there is no editor yet.</p>
    </div>

    <div class="flex flex-wrap gap-2 text-xs">
      <span class="pill text-text/70">{data.challenges.length} total</span>
      <span class="pill text-correct">{visibleCount} visible</span>
      <span class="pill text-text/50">{data.challenges.length - visibleCount} hidden</span>
      <span class="pill font-bold text-pts bg-pts/8 border-pts/20 tabular-nums">{totalPoints} pts</span>
      <span class="pill text-text/70">{totalSolves} solves</span>
    </div>

    <section class="card p-4 flex flex-col gap-4">
      <div class="flex flex-wrap items-center gap-3">
        <FilterMenu challenges={data.challenges} {filter} shown={shown.length} onchange={(next) => (filter = next)} />
        <SearchInput bind:value={query} placeholder="Search title or author" class="flex-1 min-w-[12rem]" />
        <SegmentedControl
          options={VISIBILITIES}
          value={visibility}
          onchange={(value) => (visibility = value)}
          class="w-[15rem]"
        />
      </div>

      {#if shown.length === 0}
        <EmptyState>No challenges found</EmptyState>
      {:else}
        <div class="overflow-x-auto">
          <table class="w-full min-w-[56rem] border-separate border-spacing-x-0 border-spacing-y-0.5">
            <thead>
              <tr>
                <th class="th text-left">Title</th>
                <th class="th text-center">Category</th>
                <th class="th text-center">Difficulty</th>
                <th class="th text-center">Points</th>
                <th class="th text-center">Solves</th>
                <th class="th text-center">Visibility</th>
                <th class="th text-left">Remote</th>
                <th class="th text-center">Files</th>
                <th class="th text-left">Updated</th>
              </tr>
            </thead>
            <tbody
              class="[&>tr:first-child>td:first-child]:rounded-tl-lg [&>tr:first-child>td:last-child]:rounded-tr-lg
                [&>tr:last-child>td:first-child]:rounded-bl-lg [&>tr:last-child>td:last-child]:rounded-br-lg"
            >
              {#each shown as challenge (challenge.id)}
                {@const remote = remoteLabel(challenge)}
                {@const challengeDifficulty = challenge.difficulty.toLowerCase()}
                <tr class={["[&>td]:bg-elevated", !challenge.is_visible && "opacity-60"]}>
                  <td class="td">
                    <button
                      onclick={() => showChallenge(challenge.id, "overview")}
                      class="p-0 bg-transparent border-none text-left text-body text-muted-text font-medium
                        cursor-pointer hover:text-text"
                    >
                      {challenge.title}
                    </button>
                    {#if challenge.author}
                      <div class="text-2xs text-text/40">{challenge.author}</div>
                    {/if}
                  </td>
                  <td class="td text-center">
                    <button
                      onclick={() => toggleCategory(challenge.category)}
                      title="Only show {formatLabel(challenge.category)}"
                      aria-pressed={filter.cat === challenge.category}
                      class="p-0 bg-transparent border-none cursor-pointer transition-opacity duration-100
                        hover:opacity-75"
                    >
                      <CategoryBadge category={challenge.category} icon />
                    </button>
                  </td>
                  <td class="td text-center">
                    <button
                      onclick={() => filterByDifficulty(challengeDifficulty)}
                      title="Only show {formatLabel(challenge.difficulty)}"
                      aria-pressed={filter.diff?.includes(challengeDifficulty) ?? false}
                      class="inline-flex items-center gap-1 py-0.5 px-1.75 border-none text-2xs tracking-[0.07em]
                        cursor-pointer transition-opacity duration-100 hover:opacity-75
                        diff-{challengeDifficulty}"
                    >
                      {formatLabel(challenge.difficulty)}
                    </button>
                  </td>
                  <td class="td text-body font-bold text-pts text-center">{challenge.points}</td>
                  <td class="td text-xs text-text/45 text-center">
                    <button
                      onclick={() => showChallenge(challenge.id, "solves")}
                      title="See who solved {challenge.title}"
                      class="px-1.5 py-0.5 rounded bg-transparent border-none text-text/45 tabular-nums cursor-pointer
                        transition-colors duration-100 hover:text-text hover:bg-text/6"
                    >
                      {challenge.solves}
                    </button>
                  </td>
                  <td class="td text-center">
                    {#if challenge.is_visible}
                      <span
                        class="text-3xs tracking-[0.1em] text-correct bg-correct/12 border border-correct/28 py-px
                          px-1.5"
                      >
                        Visible
                      </span>
                    {:else}
                      <span class="text-3xs tracking-[0.1em] text-text/45 bg-text/6 border border-text/15 py-px px-1.5">
                        Hidden
                      </span>
                    {/if}
                  </td>
                  <td class="td max-w-[14rem] truncate font-mono text-2xs text-text/55" title={remote ?? undefined}>
                    {remote ?? "—"}
                  </td>
                  <td class="td text-xs text-text/45 text-center">{challenge.files.length}</td>
                  <td class="td text-2xs text-text/45 whitespace-nowrap">{formatDateTime(challenge.updated_at)}</td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      {/if}
    </section>
  </div>
</div>

{#if openChallenge}
  {#key openChallenge.id}
    <ChallengeModal
      challenge={openChallenge}
      solved={solved.has(openChallenge.id)}
      onclose={() => (openId = null)}
      onfilter={(next) => {
        filter = next;
        openId = null;
      }}
      onsubmit={(flag) => submitFlag(flag, openChallenge?.id)}
      initialTab={openTab}
    />
  {/key}
{/if}
