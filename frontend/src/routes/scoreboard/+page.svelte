<script lang="ts">
  import { page } from "$app/state";
  import FinalPill from "#components/scoreboard/FinalPill.svelte";
  import PlayerLeaderboard from "#components/scoreboard/PlayerLeaderboard.svelte";
  import ProjectorView from "#components/scoreboard/ProjectorView.svelte";
  import ScoreChart from "#components/scoreboard/ScoreChart.svelte";
  import LeaderboardTab from "#components/teams/LeaderboardTab.svelte";
  import { Monitor } from "lucide-svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  let now = $state(Date.now());
  let tv = $derived(page.url.searchParams.has("tv"));
  let endTime = $derived(data.settings?.ctf_end ? Date.parse(data.settings.ctf_end) || null : null);
  let ended = $derived(endTime !== null && now >= endTime);

  $effect(() => {
    if (endTime === null || ended) return;
    const timer = setTimeout(() => (now = Date.now()), Math.min(endTime - now, 2 ** 31 - 1));
    return () => clearTimeout(timer);
  });
</script>

<svelte:head><title>Scoreboard | OpenCTF</title></svelte:head>

{#snippet controls()}
  <div class="flex items-center gap-2 shrink-0">
    <a href="/scoreboard?tv" title="Projector view" aria-label="Projector view" class="icon-btn">
      <Monitor size="1rem" />
    </a>
    {#if ended}
      <FinalPill />
    {/if}
  </div>
{/snippet}

{#if tv}
  <ProjectorView
    settings={data.settings}
    teams={data.teams}
    players={data.players}
    series={data.series}
    solves={data.solves}
    start={data.start}
    end={data.end}
    {ended}
  />
{:else}
  <div class="min-h-page mt-nav bg-raised">
    <div class="w-full max-w-content mx-auto p-6 flex flex-col gap-3">
      <h1 class="sr-only">Scoreboard</h1>
      {#if data.teams.length === 0}
        <div class="flex-1 flex items-center justify-center text-body text-dim">No teams yet</div>
      {:else}
        {#if data.series.length > 0}
          <ScoreChart series={data.series} start={data.start} end={data.end}>
            {@render controls()}
          </ScoreChart>
        {:else}
          {@render controls()}
        {/if}
        <div class="grid grid-cols-2 gap-3">
          <LeaderboardTab teams={data.teams} myTeam={data.myTeam} rows={10} />
          <div class="relative min-h-80">
            <PlayerLeaderboard players={data.players} meId={data.user.id} />
          </div>
        </div>
      {/if}
    </div>
  </div>
{/if}
