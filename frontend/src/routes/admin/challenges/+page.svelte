<script lang="ts">
  import AdminChallengeRow from "#components/admin/AdminChallengeRow.svelte";
  import AdminPage from "#components/admin/AdminPage.svelte";
  import ChallengeModal from "#components/challenges/ChallengeModal.svelte";
  import FilterMenu from "#components/challenges/FilterMenu.svelte";
  import { submitFlag } from "#components/challenges/FlagField.svelte";
  import EmptyState from "#components/ui/EmptyState.svelte";
  import SearchInput from "#components/ui/SearchInput.svelte";
  import SegmentedControl from "#components/ui/SegmentedControl.svelte";
  import * as api from "#library/api/api.js";
  import { challengeQuery } from "#library/challenges/filters.js";
  import type { ChallengeFilter } from "#library/challenges/filters.js";
  import type { AdminChallenge } from "#library/types.js";
  import { errorMessage } from "#library/utils.js";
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
  let rows = $state<AdminChallenge[] | null>(null);
  let error = $state("");
  let shown = $derived((rows ?? data.challenges).filter((c) => visibility === null || c.is_visible === visibility));
  let openChallenge = $derived(data.challenges.find((c) => c.id === openId));

  let requestId = 0;
  let lastSearch = "";

  $effect(() => {
    const search = query.trim();
    const qs = challengeQuery({ ...filter, q: search });
    const id = ++requestId;
    if (!qs) {
      rows = null;
      error = "";
      lastSearch = search;
      return;
    }
    const delay = search !== lastSearch ? 250 : 0;
    lastSearch = search;
    const timer = setTimeout(async () => {
      try {
        const result = await api.adminChallenges(qs);
        if (id !== requestId) return;
        rows = result;
        error = "";
      } catch (e) {
        if (id === requestId) error = errorMessage(e, "Could not load challenges");
      }
    }, delay);
    return () => clearTimeout(timer);
  });

  function showChallenge(id: string, tab: "overview" | "solves") {
    openTab = tab;
    openId = id;
  }

  function filterFromPopup(next: ChallengeFilter) {
    filter = next;
    openId = null;
  }

  function toggleCategory(category: string) {
    filter = { ...filter, cat: filter.cat === category ? null : category };
  }

  function filterByDifficulty(difficulty: string) {
    filter = { ...filter, diff: [difficulty] };
  }
</script>

<svelte:head><title>Admin | Challenges</title></svelte:head>

<AdminPage title="Challenges">
  <div class="flex flex-wrap items-center gap-2 text-xs">
    <span class="pill text-soft">{data.challenges.length} total</span>
    <span class="pill text-correct bg-correct/10 border-correct/25">{visibleCount} visible</span>
    <span class="pill text-subtle">{data.challenges.length - visibleCount} hidden</span>
    <span class="pill font-bold text-pts bg-pts/10 border-pts/25 tabular-nums">{totalPoints} pts</span>
    <span class="pill text-soft">{totalSolves} solves</span>
  </div>

  <section class="card p-4 flex flex-col gap-4">
    <div class="flex flex-wrap items-center gap-3">
      <FilterMenu
        challenges={data.challenges}
        {filter}
        shown={shown.length}
        keepCategory={false}
        onchange={(next) => (filter = next)}
      />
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
              <AdminChallengeRow
                {challenge}
                {filter}
                onopen={(tab) => showChallenge(challenge.id, tab)}
                oncategory={toggleCategory}
                ondifficulty={filterByDifficulty}
              />
            {/each}
          </tbody>
        </table>
      </div>
    {/if}

    {#if error}
      <div class="text-xs text-wrong">{error}</div>
    {/if}
  </section>
</AdminPage>

{#if openChallenge}
  {#key openChallenge.id}
    <ChallengeModal
      challenge={openChallenge}
      solved={solved.has(openChallenge.id)}
      onclose={() => (openId = null)}
      onfilter={filterFromPopup}
      onsubmit={(flag) => submitFlag(flag, openChallenge?.id)}
      initialTab={openTab}
      admin
    />
  {/key}
{/if}
