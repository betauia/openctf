<script lang="ts">
  import { goto } from "$app/navigation";
  import FinalPill from "#components/scoreboard/FinalPill.svelte";
  import PlayerPodium from "#components/scoreboard/PlayerPodium.svelte";
  import RecentSolves from "#components/scoreboard/RecentSolves.svelte";
  import ScoreChart from "#components/scoreboard/ScoreChart.svelte";
  import type { Series } from "#components/scoreboard/ScoreChart.svelte";
  import TvLeaderboard from "#components/scoreboard/TvLeaderboard.svelte";
  import ThemeLogo from "#components/ThemeLogo.svelte";
  import TimeCard from "#components/TimeCard.svelte";
  import ResizeHandle from "#components/ui/ResizeHandle.svelte";
  import * as api from "#library/api.js";
  import {
    CHART_HEIGHT_RANGE,
    clamp,
    DEFAULT_LAYOUT,
    isSolve,
    latestUnique,
    LEFT_SHARE_RANGE,
    loadLayout,
    loadSolves,
    saveLayout,
    saveSolves,
  } from "#library/projector.js";
  import type { Player, PublicSettings, Team } from "#library/types.js";

  type Props = {
    settings: PublicSettings | null;
    teams: Team[];
    players: Player[];
    series: Series[];
    start: number | null;
    end: number;
    ended: boolean;
  };
  let { settings, teams, players, series, start, end, ended }: Props = $props();

  let recentSolves = $state(loadSolves());
  let layout = $state(loadLayout());
  let leftWidth = $state(0);
  let rightWidth = $state(0);
  let rightHeight = $state(0);
  let chartHeight = $derived(Math.min(layout.chartHeight, rightHeight * 0.6));

  let teamColors = $derived(new Map(series.map((team) => [team.id, team.color])));

  $effect(() => {
    const controller = new AbortController();
    api.listen((event, payload) => {
      if (event === "solve" && isSolve(payload)) recentSolves = latestUnique([payload, ...recentSolves]);
    }, controller.signal);
    return () => controller.abort();
  });

  $effect(() => saveLayout(layout));
  $effect(() => saveSolves(recentSolves));

  function resizeColumns(delta: number) {
    const width = leftWidth + rightWidth || 1;
    layout.leftShare = clamp(layout.leftShare + delta / width, LEFT_SHARE_RANGE, layout.leftShare);
  }

  function resizeChart(delta: number) {
    layout.chartHeight = clamp(layout.chartHeight + delta, CHART_HEIGHT_RANGE, layout.chartHeight);
  }

  function exitOnEscape(e: KeyboardEvent) {
    if (e.key === "Escape" && !(e.target instanceof Element && e.target.closest("dialog"))) goto("/scoreboard");
  }
</script>

<svelte:window onkeydown={exitOnEscape} />

<div class="flex flex-col h-screen bg-raised overflow-hidden">
  <header class="grid grid-cols-[1fr_auto_1fr] items-center gap-6 px-6 pt-6">
    <ThemeLogo theme={settings?.theme ?? "betauia"} class="h-8" />
    <div class="flex flex-col items-center gap-1.5">
      <h1 class="text-3xl font-bold text-text text-center">{settings?.ctf_name ?? "Scoreboard"}</h1>
      {#if ended}
        <FinalPill />
      {/if}
    </div>
    <div class="w-[16rem] justify-self-end">
      <TimeCard {settings} />
    </div>
  </header>
  <div
    class="flex-1 min-h-0 grid p-6"
    style:grid-template-columns="minmax(0, {layout.leftShare}fr) auto minmax(0, {1 - layout.leftShare}fr)"
  >
    <div bind:clientWidth={leftWidth} class="min-h-0 flex flex-col gap-4">
      <div class="min-h-0 grid">
        <TvLeaderboard {teams} colors={teamColors} />
      </div>
      <div class="flex-1 min-h-[40%]">
        <RecentSolves solves={recentSolves} />
      </div>
    </div>
    <ResizeHandle
      axis="x"
      label="Resize columns"
      onresize={resizeColumns}
      onreset={() => (layout.leftShare = DEFAULT_LAYOUT.leftShare)}
    />
    <div bind:clientWidth={rightWidth} bind:clientHeight={rightHeight} class="min-h-0 flex flex-col">
      {#if series.length > 0}
        <ScoreChart {series} {start} {end} fixedHeight={chartHeight} class="" />
      {:else}
        <div class="card p-5 flex items-center justify-center text-body text-dim" style:height="{chartHeight}px">
          No solves yet
        </div>
      {/if}
      <ResizeHandle
        axis="y"
        label="Resize chart"
        onresize={resizeChart}
        onreset={() => (layout.chartHeight = DEFAULT_LAYOUT.chartHeight)}
      />
      <div class="flex-1 min-h-0">
        <PlayerPodium {players} />
      </div>
    </div>
  </div>
</div>
