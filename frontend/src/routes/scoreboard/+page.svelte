<script lang="ts">
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import LeaderboardTab from "#components/teams/LeaderboardTab.svelte";
  import PlayerLeaderboard from "#components/scoreboard/PlayerLeaderboard.svelte";
  import PlayerPodium from "#components/scoreboard/PlayerPodium.svelte";
  import RecentSolves from "#components/scoreboard/RecentSolves.svelte";
  import ScoreChart from "#components/scoreboard/ScoreChart.svelte";
  import TvLeaderboard from "#components/scoreboard/TvLeaderboard.svelte";
  import ThemeLogo from "#components/ThemeLogo.svelte";
  import TimeCard from "#components/TimeCard.svelte";
  import ResizeHandle from "#components/ui/ResizeHandle.svelte";
  import * as api from "#library/api.js";
  import type { SolveEvent } from "#library/types.js";
  import { Monitor, Trophy } from "lucide-svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  const RECENT_SOLVES = 12;
  const LAYOUT_KEY = "openctf-tv-layout";
  const SOLVES_KEY = "openctf-tv-solves";
  const DEFAULT_LAYOUT = { leftShare: 0.6, chartHeight: 320 };
  const LEFT_SHARE_RANGE = [0.35, 0.75] as const;
  const CHART_HEIGHT_RANGE = [180, 700] as const;

  let now = $state(Date.now());
  let recentSolves = $state(loadSolves());
  let layout = $state(loadLayout());
  let columns = $state<HTMLElement>();
  let tv = $derived(page.url.searchParams.has("tv"));
  let endTime = $derived(data.settings?.ctf_end ? Date.parse(data.settings.ctf_end) || null : null);
  let ended = $derived(endTime !== null && now >= endTime);
  let teamColors = $derived(new Map(data.series.map((series) => [series.id, series.color])));

  $effect(() => {
    if (endTime === null || ended) return;
    const timer = setTimeout(() => (now = Date.now()), Math.min(endTime - now, 2 ** 31 - 1));
    return () => clearTimeout(timer);
  });

  $effect(() => {
    if (!tv) return;
    const controller = new AbortController();
    api.listen((event, payload) => {
      if (event === "solve" && isSolve(payload)) recentSolves = latestUnique([payload, ...recentSolves]);
    }, controller.signal);
    return () => controller.abort();
  });

  $effect(() => store(LAYOUT_KEY, layout));
  $effect(() => store(SOLVES_KEY, recentSolves));

  function loadStored(key: string): unknown {
    try {
      return JSON.parse(localStorage.getItem(key) ?? "null");
    } catch {
      return null;
    }
  }

  function store(key: string, value: unknown) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {}
  }

  function isSolve(value: unknown): value is SolveEvent {
    const solve = value as Partial<SolveEvent> | null;
    return [solve?.user_id, solve?.challenge_id, solve?.username, solve?.category].every(
      (field) => typeof field === "string",
    );
  }

  function latestUnique(solves: SolveEvent[]) {
    return solves
      .filter(
        (solve, index) =>
          solves.findIndex((other) => other.user_id === solve.user_id && other.challenge_id === solve.challenge_id) ===
          index,
      )
      .slice(0, RECENT_SOLVES);
  }

  function loadSolves() {
    const stored = loadStored(SOLVES_KEY);
    return Array.isArray(stored) ? latestUnique(stored.filter(isSolve)) : [];
  }

  function loadLayout() {
    const stored = loadStored(LAYOUT_KEY) as Partial<typeof DEFAULT_LAYOUT> | null;
    return {
      leftShare: clamp(stored?.leftShare, LEFT_SHARE_RANGE, DEFAULT_LAYOUT.leftShare),
      chartHeight: clamp(stored?.chartHeight, CHART_HEIGHT_RANGE, DEFAULT_LAYOUT.chartHeight),
    };
  }

  function clamp(value: unknown, [min, max]: readonly [number, number], fallback: number) {
    return typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
  }

  function resizeColumns(delta: number) {
    const width = columns?.clientWidth || 1;
    layout.leftShare = clamp(layout.leftShare + delta / width, LEFT_SHARE_RANGE, layout.leftShare);
  }

  function resizeChart(delta: number) {
    layout.chartHeight = clamp(layout.chartHeight + delta, CHART_HEIGHT_RANGE, layout.chartHeight);
  }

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
    <div
      bind:this={columns}
      class="flex-1 min-h-0 grid p-6"
      style:grid-template-columns="minmax(0, {layout.leftShare}fr) auto minmax(0, {1 - layout.leftShare}fr)"
    >
      <div class="min-h-0 flex flex-col gap-4">
        <TvLeaderboard teams={data.teams} colors={teamColors} />
        <div class="flex-1 min-h-0">
          <RecentSolves solves={recentSolves} />
        </div>
      </div>
      <ResizeHandle
        axis="x"
        label="Resize columns"
        onresize={resizeColumns}
        onreset={() => (layout.leftShare = DEFAULT_LAYOUT.leftShare)}
      />
      <div class="min-h-0 flex flex-col">
        {#if data.series.length > 0}
          <ScoreChart
            series={data.series}
            start={data.start}
            end={data.end}
            fixedHeight={layout.chartHeight}
            class=""
          />
        {:else}
          <div
            class="card p-5 flex items-center justify-center text-body text-text/30"
            style:height="{layout.chartHeight}px"
          >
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
          <PlayerPodium players={data.players} />
        </div>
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
        <div class="p-6 grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <LeaderboardTab teams={data.teams} myTeam={data.myTeam} />
          <PlayerLeaderboard players={data.players} meId={data.user.id} />
        </div>
      {/if}
    </div>
  </div>
{/if}
