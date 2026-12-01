<script lang="ts">
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import LeaderboardTab from "#components/teams/LeaderboardTab.svelte";
  import ScoreChart from "#components/scoreboard/ScoreChart.svelte";
  import ThemeLogo from "#components/ThemeLogo.svelte";
  import TimeCard from "#components/TimeCard.svelte";
  import { Monitor, Trophy } from "lucide-svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  let now = $state(Date.now());
  let tv = $derived(page.url.searchParams.has("tv"));
  let endTime = $derived(data.settings?.ctf_end ? Date.parse(data.settings.ctf_end) : null);
  let ended = $derived(endTime !== null && now >= endTime);

  $effect(() => {
    if (endTime === null || ended) return;
    const timer = setTimeout(() => (now = Date.now()), Math.min(endTime - now, 2 ** 31 - 1));
    return () => clearTimeout(timer);
  });

  function exitProjectorView(e: KeyboardEvent) {
    if (tv && e.key === "Escape") goto("/scoreboard");
  }
</script>

<svelte:head><title>Scoreboard | OpenCTF</title></svelte:head>

<svelte:window onkeydown={exitProjectorView} />

{#snippet finalPill()}
  <span class="pill font-medium text-accent bg-accent/10 border-accent/25">
    <Trophy size="0.75rem" />
    Final
  </span>
{/snippet}

{#if tv}
  <div class="flex flex-col h-screen bg-raised overflow-hidden">
    <header class="grid grid-cols-[1fr_auto_1fr] items-center gap-6 px-6 pt-6">
      <ThemeLogo theme={data.settings?.theme ?? "betauia"} class="h-8" />
      <div class="flex flex-col items-center gap-1.5">
        <h1 class="m-0 text-3xl font-bold text-text text-center">{data.settings?.ctf_name ?? "Scoreboard"}</h1>
        {#if ended}
          {@render finalPill()}
        {/if}
      </div>
      <div class="w-[16rem] justify-self-end">
        <TimeCard settings={data.settings} />
      </div>
    </header>
    <div class="flex-1 min-h-0 grid grid-cols-[3fr_2fr]">
      <div class="min-w-0">
        {#if data.series.length > 0}
          <ScoreChart series={data.series} start={data.start} end={data.end} />
        {:else}
          <div class="h-full flex items-center justify-center text-xl text-text/25">No solves yet</div>
        {/if}
      </div>
      <div class="min-h-0 overflow-hidden">
        <LeaderboardTab teams={data.teams} myTeam={null} />
      </div>
    </div>
  </div>
{:else}
  <div class="flex flex-col h-page mt-nav bg-raised overflow-y-auto">
    <div class="w-full max-w-[75rem] mx-auto">
      <header class="flex items-center justify-between gap-4 px-6 pt-6">
        <div class="flex items-center gap-2.5">
          <h1 class="m-0 text-xl font-bold text-text">Scoreboard</h1>
          {#if ended}
            {@render finalPill()}
          {/if}
        </div>
        <a
          href="/scoreboard?tv"
          class="inline-flex items-center gap-1.5 h-8 px-3 rounded-md border border-text/10 bg-elevated no-underline
            text-xs text-text/60 transition-colors duration-100 hover:text-text hover:border-text/20"
        >
          <Monitor size="0.8125rem" />
          Projector view
        </a>
      </header>
      {#if data.teams.length === 0}
        <div class="flex-1 flex items-center justify-center text-body text-text/30">No teams yet</div>
      {:else}
        {#if data.series.length > 0}
          <ScoreChart series={data.series} start={data.start} end={data.end} />
        {/if}
        <LeaderboardTab teams={data.teams} myTeam={data.myTeam} />
      {/if}
    </div>
  </div>
{/if}
