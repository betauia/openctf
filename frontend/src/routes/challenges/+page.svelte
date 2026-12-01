<script lang="ts">
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import { untrack } from "svelte";
  import ChallengeModal from "#components/challenges/ChallengeModal.svelte";
  import ChallengeTable from "#components/challenges/ChallengeTable.svelte";
  import FilterMenu from "#components/challenges/FilterMenu.svelte";
  import FlagField from "#components/challenges/FlagField.svelte";
  import type { FlagResult } from "#components/challenges/FlagField.svelte";
  import Sidebar from "#components/challenges/Sidebar.svelte";
  import StatCards from "#components/challenges/StatCards.svelte";
  import SearchInput from "#components/ui/SearchInput.svelte";
  import * as api from "#library/api.js";
  import { challengesHref, matchesFilter, readFilter } from "#library/filters.js";
  import type { ChallengeFilter } from "#library/filters.js";
  import { errorMessage } from "#library/utils.js";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  let search = $state("");
  let openTab = $state<"overview" | "solves">(
    untrack(() => (page.url.searchParams.get("tab") === "solves" ? "solves" : "overview")),
  );
  let url = $derived(page.shallow?.url ?? page.url);
  let filter = $derived(readFilter(url.searchParams));
  let activeCat = $derived(filter.cat ?? "all");
  let openId = $derived(url.searchParams.get("open"));
  let solved = $derived(new Set(data.solvedIds));
  let solvedCount = $derived(data.challenges.filter((c) => solved.has(c.id)).length);
  let openChallenge = $derived(data.challenges.find((c) => c.id === openId));

  let matching = $derived(
    data.challenges
      .map((c, i) => ({ ...c, n: i + 1 }))
      .filter(
        (c) => matchesFilter(c, filter, solved.has(c.id)) && c.title.toLowerCase().includes(search.toLowerCase()),
      ),
  );

  function navigate(next: ChallengeFilter, open: string | null = openId) {
    if (!open) openTab = "overview";
    goto(challengesHref({ ...next, open }), { shallow: true, replace: true });
  }

  function showChallenge(id: string, tab: "overview" | "solves") {
    openTab = tab;
    navigate(filter, id);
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

<svelte:head><title>Challenges - OpenCTF</title></svelte:head>

<div class="flex flex-col md:flex-row h-page mt-nav text-muted-text">
  <Sidebar challenges={data.challenges} {solved} {activeCat} onselect={(cat) => navigate({ ...filter, cat })} />

  <main class="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden bg-raised">
    <StatCards
      user={data.user}
      myTeam={data.myTeam}
      teams={data.teams}
      players={data.players}
      settings={data.settings}
      {solvedCount}
      total={data.challenges.length}
    />

    <div class="flex flex-wrap items-center gap-3 px-4 pt-3 pb-1 shrink-0">
      <FilterMenu challenges={data.challenges} {filter} shown={matching.length} onchange={navigate} />

      <SearchInput bind:value={search} placeholder="Search challenges..." class="w-full sm:w-55" />
      <FlagField label="Flag" placeholder="CTF&lbrace;submit_flag_here&rbrace;" onsubmit={submitFlag} />
    </div>

    <ChallengeTable
      rows={matching}
      {solved}
      onselect={(c) => showChallenge(c.id, "overview")}
      onfilter={(next) => navigate(next, null)}
      onsolves={(c) => showChallenge(c.id, "solves")}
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
