<script lang="ts">
  import { goto } from "$app/navigation";
  import type { Snippet } from "svelte";
  import FinalPill from "#components/scoreboard/FinalPill.svelte";
  import PlayerPodium from "#components/scoreboard/PlayerPodium.svelte";
  import RecentSolves from "#components/scoreboard/RecentSolves.svelte";
  import ScoreChart from "#components/scoreboard/ScoreChart.svelte";
  import type { Series } from "#components/scoreboard/ScoreChart.svelte";
  import TvLeaderboard from "#components/scoreboard/TvLeaderboard.svelte";
  import ThemeLogo from "#components/layout/ThemeLogo.svelte";
  import TimeCard from "#components/ui/TimeCard.svelte";
  import * as api from "#library/api/api.js";
  import {
    CARD_MIN_REM,
    CARDS,
    DEFAULT_LAYOUT,
    fits,
    freeSpot,
    GRID,
    isSolve,
    loadLayout,
    RECENT_SOLVES,
    rectsExcept,
    saveLayout,
  } from "#library/scoreboard/projector.js";
  import type { CardId, Rect } from "#library/scoreboard/projector.js";
  import type { Player, PublicSettings, SolveEvent, Team } from "#library/types.js";
  import { Check, GripVertical, LayoutDashboard, Plus, RotateCcw, X } from "lucide-svelte";

  type Props = {
    settings: PublicSettings | null;
    teams: Team[];
    players: Player[];
    series: Series[];
    solves: SolveEvent[];
    start: number | null;
    end: number;
    ended: boolean;
  };
  let { settings, teams, players, series, solves, start, end, ended }: Props = $props();

  const IDS = Object.keys(CARDS) as CardId[];
  const CARD_VIEWS: Record<CardId, Snippet> = {
    leaderboard: leaderboardCard,
    solves: solvesCard,
    chart: chartCard,
    podium: podiumCard,
  };

  let recentSolves = $derived(solves);
  let layout = $state(loadLayout());
  let canvas = $state({ width: 0, height: 0 });
  let editing = $state(false);
  let active = $state<CardId | null>(null);
  let ghost = $state<{ left: number; top: number; width: number; height: number } | null>(null);
  let notice = $state("");

  let hidden = $derived(IDS.filter((id) => !layout[id]));

  $effect(() => {
    const controller = new AbortController();
    api.listen((event, payload) => {
      if (event === "solve" && isSolve(payload)) {
        const others = recentSolves.filter(
          (s) => s.user_id !== payload.user_id || s.challenge_id !== payload.challenge_id,
        );
        recentSolves = [payload, ...others].slice(0, RECENT_SOLVES);
      }
    }, controller.signal);
    return () => controller.abort();
  });

  $effect(() => {
    if (!active) saveLayout(layout);
  });

  function cellSize() {
    const gap = parseFloat(getComputedStyle(document.documentElement).fontSize);
    return { x: (canvas.width + gap) / GRID, y: (canvas.height + gap) / GRID, gap };
  }

  function minCells(id: CardId) {
    const cell = cellSize();
    const min = CARD_MIN_REM[id];
    return {
      w: Math.ceil((min.w * cell.gap + cell.gap) / cell.x),
      h: Math.ceil((min.h * cell.gap + cell.gap) / cell.y),
    };
  }

  function drag(e: PointerEvent, id: CardId, mode: "move" | "resize") {
    if (e.button !== 0 || !layout[id]) return;
    e.preventDefault();
    const origin = { ...layout[id] };
    const cell = cellSize();
    const min = minCells(id);
    const controller = new AbortController();
    const start = {
      left: origin.x * cell.x,
      top: origin.y * cell.y,
      width: origin.w * cell.x - cell.gap,
      height: origin.h * cell.y - cell.gap,
    };
    active = id;
    ghost = start;
    window.addEventListener(
      "pointermove",
      (event) => {
        const px = event.clientX - e.clientX;
        const py = event.clientY - e.clientY;
        const width = mode === "move" ? start.width : Math.max(min.w * cell.x - cell.gap, start.width + px);
        const height = mode === "move" ? start.height : Math.max(min.h * cell.y - cell.gap, start.height + py);
        ghost = {
          left: mode === "move" ? Math.min(canvas.width - width, Math.max(0, start.left + px)) : start.left,
          top: mode === "move" ? Math.min(canvas.height - height, Math.max(0, start.top + py)) : start.top,
          width: Math.min(canvas.width - start.left, width),
          height: Math.min(canvas.height - start.top, height),
        };
        const dx = Math.round(px / cell.x);
        const dy = Math.round(py / cell.y);
        const next: Rect =
          mode === "move"
            ? { ...origin, x: origin.x + dx, y: origin.y + dy }
            : { ...origin, w: Math.max(min.w, origin.w + dx), h: Math.max(min.h, origin.h + dy) };
        if (fits(next, rectsExcept(layout, id))) layout[id] = next;
      },
      { signal: controller.signal },
    );
    window.addEventListener(
      "pointerup",
      () => {
        controller.abort();
        active = null;
        ghost = null;
      },
      { signal: controller.signal },
    );
  }

  function add(id: CardId) {
    const others = rectsExcept(layout, id);
    const spot = fits(DEFAULT_LAYOUT[id], others) ? DEFAULT_LAYOUT[id] : freeSpot(minCells(id), others);
    notice = spot ? "" : `No free space for ${CARDS[id]}. Shrink or remove a card first.`;
    if (spot) layout[id] = { ...spot };
  }

  function reset() {
    layout = structuredClone(DEFAULT_LAYOUT);
    notice = "";
  }

  function exitOnEscape(e: KeyboardEvent) {
    if (e.key !== "Escape" || (e.target instanceof Element && e.target.closest("dialog"))) return;
    if (editing) editing = false;
    else goto("/scoreboard");
  }
</script>

{#snippet leaderboardCard()}
  <TvLeaderboard {teams} />
{/snippet}

{#snippet solvesCard()}
  <RecentSolves solves={recentSolves} />
{/snippet}

{#snippet podiumCard()}
  <PlayerPodium {players} />
{/snippet}

{#snippet chartCard()}
  {#if series.length > 0}
    <ScoreChart {series} {start} {end} fill />
  {:else}
    <div class="card h-full p-5 flex items-center justify-center text-body text-dim">No solves yet</div>
  {/if}
{/snippet}

<svelte:window onkeydown={exitOnEscape} />

<div class="flex flex-col h-dvh bg-raised overflow-hidden">
  <header class="grid grid-cols-[1fr_auto_1fr] items-center gap-6 px-6 pt-6">
    <ThemeLogo theme={settings?.theme ?? "betauia"} class="h-8" />
    <div class="flex flex-col items-center gap-2">
      <h1 class="text-3xl font-bold text-text text-center">{settings?.ctf_name ?? "Scoreboard"}</h1>
      {#if ended}
        <FinalPill />
      {/if}
    </div>
    <div class="flex items-center gap-3 justify-self-end">
      <button
        onclick={() => (editing = !editing)}
        title="Customise layout"
        aria-label="Customise layout"
        aria-pressed={editing}
        class={["icon-btn", editing && "text-accent bg-accent/15"]}
      >
        <LayoutDashboard size="1rem" />
      </button>
      <div class="w-[16rem]">
        <TimeCard {settings} />
      </div>
    </div>
  </header>
  {#if editing}
    <div class="flex flex-wrap items-center gap-2 mx-6 mt-4 px-4 py-3 card">
      <LayoutDashboard size="0.875rem" class="text-accent" />
      <span class="mr-2 text-body text-strong">Drag a card by its name, resize it from the corner</span>
      {#each hidden as id (id)}
        <button onclick={() => add(id)} class="pill text-soft transition-colors hover:text-text hover:border-text/20">
          <Plus size="0.6875rem" />
          {CARDS[id]}
        </button>
      {/each}
      {#if notice}
        <span class="text-label text-wrong">{notice}</span>
      {/if}
      <button onclick={reset} class="btn-secondary h-8 px-3 ml-auto text-xs">
        <RotateCcw size="0.75rem" />
        Reset
      </button>
      <button onclick={() => (editing = false)} class="btn-primary h-8 px-3 text-xs">
        <Check size="0.75rem" />
        Done
      </button>
    </div>
  {/if}
  <div
    bind:clientWidth={canvas.width}
    bind:clientHeight={canvas.height}
    class="relative flex-1 min-h-0 m-6 grid grid-cols-12 grid-rows-12 gap-3"
  >
    {#if editing}
      {#each { length: GRID * GRID } as _, cell (cell)}
        <div
          style:grid-column={(cell % GRID) + 1}
          style:grid-row={Math.floor(cell / GRID) + 1}
          class="rounded-md border border-dashed border-text/8 pointer-events-none"
        ></div>
      {/each}
    {/if}
    {#if ghost}
      <div
        style:left="{ghost.left}px"
        style:top="{ghost.top}px"
        style:width="{ghost.width}px"
        style:height="{ghost.height}px"
        class="absolute z-10 rounded-lg border-2 border-accent bg-accent/5 pointer-events-none"
      ></div>
    {/if}
    {#each IDS as id (id)}
      {@const rect = layout[id]}
      {#if rect}
        <div
          style:grid-column="{rect.x + 1} / span {rect.w}"
          style:grid-row="{rect.y + 1} / span {rect.h}"
          class="relative min-w-0 min-h-0 grid grid-rows-[minmax(0,1fr)]"
        >
          {@render CARD_VIEWS[id]()}
          {#if editing}
            <div
              class={[
                "absolute inset-0 flex items-start justify-between p-3 rounded-lg border-2 border-dashed",
                "transition-colors",
                active === id ? "border-accent bg-accent/10" : "border-accent/40 bg-raised/40",
              ]}
            >
              <button
                onpointerdown={(e) => drag(e, id, "move")}
                aria-label="Move {CARDS[id]}"
                class="pill text-soft bg-elevated cursor-grab touch-none select-none active:cursor-grabbing"
              >
                <GripVertical size="0.75rem" />
                {CARDS[id]}
              </button>
              <button
                onclick={() => delete layout[id]}
                title="Remove {CARDS[id]}"
                aria-label="Remove {CARDS[id]}"
                class="icon-btn bg-elevated border border-text/10 hover:not-disabled:text-wrong"
              >
                <X size="0.875rem" />
              </button>
              <button
                onpointerdown={(e) => drag(e, id, "resize")}
                aria-label="Resize {CARDS[id]}"
                class="absolute right-0 bottom-0 flex items-end justify-end w-7 h-7 p-2 cursor-nwse-resize touch-none"
              >
                <span class="w-2.5 h-2.5 border-r-2 border-b-2 border-accent rounded-br-sm"></span>
              </button>
            </div>
          {/if}
        </div>
      {/if}
    {/each}
  </div>
</div>
