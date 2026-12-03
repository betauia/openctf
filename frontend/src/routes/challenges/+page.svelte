<script lang="ts">
  import { untrack } from "svelte";
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import ChallengeModal from "#components/challenges/ChallengeModal.svelte";
  import ChallengeTable from "#components/challenges/ChallengeTable.svelte";
  import FilterMenu from "#components/challenges/FilterMenu.svelte";
  import FlagField, { submitFlag } from "#components/challenges/FlagField.svelte";
  import Sidebar from "#components/challenges/Sidebar.svelte";
  import StatCards from "#components/challenges/StatCards.svelte";
  import * as api from "#library/api/api.js";
  import SearchInput from "#components/ui/SearchInput.svelte";
  import { challengeQuery, challengesHref, readFilter } from "#library/challenges/filters.js";
  import type { ChallengeFilter } from "#library/challenges/filters.js";
  import { errorMessage } from "#library/utils.js";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  let search = $state("");
  let url = $derived(page.shallow?.url ?? page.url);
  let filter = $derived(readFilter(url.searchParams));
  let activeCat = $derived(filter.cat ?? "all");
  let openId = $derived(url.searchParams.get("open"));
  let openTab = $derived<"overview" | "solves">(url.searchParams.get("tab") === "solves" ? "solves" : "overview");
  let solved = $derived(new Set(data.solvedIds));
  let solvedCount = $derived(data.challenges.filter((c) => solved.has(c.id)).length);
  let openChallenge = $derived(data.challenges.find((c) => c.id === openId));

  let debouncedSearch = $state("");
  let sort = $state({ key: "n", desc: false });
  let list = $state.raw(untrack(() => data.rows));
  let error = $state("");
  let query = $derived(challengeQuery({ ...filter, q: debouncedSearch, sort: sort.key, desc: sort.desc }));
  let numbers = $derived(new Map(data.challenges.map((c, i) => [c.id, i + 1])));
  let matching = $derived(list.map((c) => ({ ...c, n: numbers.get(c.id) ?? 0 })));

  $effect(() => {
    const value = search;
    const timer = setTimeout(() => (debouncedSearch = value), 250);
    return () => clearTimeout(timer);
  });

  $effect(() => {
    if (query === data.rowsQuery) {
      list = data.rows;
      error = "";
      return;
    }
    let stale = false;
    api
      .listChallenges(query)
      .then((rows) => {
        if (stale) return;
        list = rows;
        error = "";
      })
      .catch((e) => {
        if (!stale) error = errorMessage(e, "Failed to load challenges");
      });
    return () => (stale = true);
  });

  function navigate(next: ChallengeFilter, open: string | null = openId, tab?: "solves") {
    goto(challengesHref({ ...next, open, tab }), { shallow: true, replace: true });
  }
</script>

<svelte:head><title>Challenges | OpenCTF</title></svelte:head>

<div class="flex h-page mt-nav text-muted-text">
  <Sidebar challenges={data.challenges} {solved} {activeCat} onselect={(cat) => navigate({ ...filter, cat })} />

  <main class="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden bg-raised">
    <StatCards
      user={data.user}
      myTeam={data.myTeam}
      settings={data.settings}
      {solvedCount}
      total={data.challenges.length}
    />

    <div class="flex flex-wrap items-center gap-3 px-4 pt-3 pb-1 shrink-0">
      <FilterMenu challenges={data.challenges} {filter} shown={matching.length} onchange={navigate} />

      <SearchInput bind:value={search} placeholder="Search challenges..." class="w-55" />
      <FlagField label="Flag" placeholder="CTF&lbrace;submit_flag_here&rbrace;" onsubmit={submitFlag} />
    </div>

    <ChallengeTable
      rows={matching}
      bind:sort
      {error}
      {solved}
      onselect={(c) => navigate(filter, c.id)}
      onfilter={(next) => navigate(next, null)}
      onsolves={(c) => navigate(filter, c.id, "solves")}
    />
  </main>
</div>

{#if openChallenge}
  {#key openChallenge.id}
    <ChallengeModal
      challenge={openChallenge}
      solved={solved.has(openChallenge.id)}
      onclose={() => navigate(filter, null)}
      onfilter={(next) => navigate(next, null)}
      onsubmit={(flag) => submitFlag(flag, openChallenge?.id)}
      initialTab={openTab}
    />
  {/key}
{/if}
