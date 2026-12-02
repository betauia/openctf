<script lang="ts" module>
  export type Series = {
    id: string;
    name: string;
    color: string;
    points: [number, number][];
  };
</script>

<script lang="ts">
  import ChartLegend from "#components/scoreboard/ChartLegend.svelte";
  import ChartTooltip from "#components/scoreboard/ChartTooltip.svelte";
  import { pad2 } from "#library/utils.js";
  import type { Snippet } from "svelte";

  let {
    series,
    start,
    end,
    fill = false,
    class: className = "mx-6 mt-4",
    children,
  }: {
    series: Series[];
    start: number | null;
    end: number;
    fill?: boolean;
    class?: string;
    children?: Snippet;
  } = $props();

  const TICK_STEPS = [1, 5, 15, 30, 60, 120, 180, 360, 720, 1440, 2880, 10080];

  let rem = $state(readRem());
  let containerWidth = $state(900);
  let containerHeight = $state(0);
  let hovered = $state<string | null>(null);
  let mouseX = $state<number | null>(null);

  let points = $derived(series.flatMap((s) => s.points));
  let xMin = $derived(Math.min(start ?? end, ...points.map((p) => p[0])));
  let xMax = $derived(Math.max(end, ...points.map((p) => p[0])));
  let yMax = $derived(Math.ceil(Math.max(0, ...points.map((p) => p[1])) * 1.1));

  let width = $derived(Math.max(280, containerWidth));
  let height = $derived(fill ? Math.max(containerHeight, 8 * rem) : (width < 37.5 * rem ? 15 : 20) * rem);
  let pad = $derived({
    top: 2 * rem,
    right: 1.5 * rem,
    bottom: 2.5 * rem,
    left: 3.25 * rem,
  });
  let plotWidth = $derived(width - pad.left - pad.right);
  let plotHeight = $derived(height - pad.top - pad.bottom);
  let bottom = $derived(height - pad.bottom);

  let yTicks = $derived.by(() => {
    if (yMax === 0) return [0];
    const raw = yMax / 5;
    const magnitude = 10 ** Math.floor(Math.log10(raw));
    const step = Math.max(1, Math.ceil(raw / magnitude) * magnitude);
    return Array.from({ length: Math.floor(yMax / step) + 1 }, (_, i) => i * step);
  });

  let xTicks = $derived.by(() => {
    if (xMax === xMin) return [xMin];
    const fit = Math.max(2, Math.floor(plotWidth / (5 * rem)));
    const step = (TICK_STEPS.find((minutes) => (xMax - xMin) / (minutes * 60_000) <= fit) ?? 10080) * 60_000;
    const offset = new Date(xMin).getTimezoneOffset() * 60_000;
    const ticks = [];
    for (let tick = Math.ceil((xMin - offset) / step) * step + offset; tick <= xMax; tick += step) ticks.push(tick);
    return ticks;
  });

  let tooltip = $derived.by(() => {
    if (mouseX === null) return [];
    const time = xMin + ((mouseX - pad.left) / plotWidth) * (xMax - xMin);
    return series
      .map((team) => ({
        id: team.id,
        name: team.name,
        color: team.color,
        score: team.points.findLast((p) => p[0] <= time)?.[1] ?? 0,
      }))
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score);
  });

  function readRem() {
    return parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  }

  function scaleX(time: number) {
    return pad.left + (xMax === xMin ? 0.5 : (time - xMin) / (xMax - xMin)) * plotWidth;
  }

  function scaleY(score: number) {
    return bottom - (yMax === 0 ? 0 : score / yMax) * plotHeight;
  }

  function stepPath(teamPoints: [number, number][]) {
    const steps = teamPoints.map(([time, score]) => `H${scaleX(time)}V${scaleY(score)}`).join("");
    return `M${scaleX(xMin)},${bottom}${steps}H${scaleX(xMax)}`;
  }

  function isMidnight(time: number) {
    const date = new Date(time);
    return date.getHours() === 0 && date.getMinutes() === 0;
  }

  function formatTick(time: number) {
    const date = new Date(time);
    if (isMidnight(time)) return date.toLocaleDateString([], { day: "numeric", month: "short" });
    return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
  }

  function dim(id: string) {
    return hovered !== null && hovered !== id;
  }

  function trackMouse(e: MouseEvent & { currentTarget: SVGSVGElement }) {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * width;
    mouseX = x < pad.left || x > width - pad.right ? null : x;
  }
</script>

<svelte:window onresize={() => (rem = readRem())} />

<div class={["card p-6", fill && "h-full flex flex-col", className]}>
  <div class="flex items-start gap-4">
    {@render children?.()}
    <div class="flex-1 min-w-0">
      <ChartLegend {series} bind:hovered />
    </div>
  </div>

  <div
    class={["w-full relative", fill && "flex-1 min-h-0"]}
    bind:clientWidth={containerWidth}
    bind:clientHeight={containerHeight}
  >
    <svg
      role="img"
      aria-label="Team scores over time"
      {width}
      {height}
      viewBox="0 0 {width} {height}"
      class="w-full block"
      onmousemove={trackMouse}
      onmouseleave={() => (mouseX = null)}
    >
      {#each yTicks as tick}
        <line x1={pad.left} y1={scaleY(tick)} x2={width - pad.right} y2={scaleY(tick)} class="stroke-text/5" />
        <text x={pad.left - 0.625 * rem} y={scaleY(tick) + 0.25 * rem} text-anchor="end" class="fill-dim text-2xs">
          {tick}
        </text>
      {/each}

      {#each xTicks as tick}
        <text
          x={scaleX(tick)}
          y={height - 0.5 * rem}
          text-anchor="middle"
          class={["text-2xs", isMidnight(tick) ? "fill-soft font-bold" : "fill-dim"]}
        >
          {formatTick(tick)}
        </text>
      {/each}

      {#each series as team (team.id)}
        {@const line = stepPath(team.points)}
        <g style:color={team.color} opacity={dim(team.id) ? 0.15 : 1} class="transition-opacity">
          <linearGradient id="grad-{team.id}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="currentColor" stop-opacity="0.15" />
            <stop offset="100%" stop-color="currentColor" stop-opacity="0" />
          </linearGradient>
          <path
            d="{line}V{bottom}Z"
            fill="url(#grad-{team.id})"
            opacity={hovered === team.id ? 1 : 0}
            class="transition-opacity"
          />
          <path d={line} fill="none" stroke="currentColor" stroke-width={0.125 * rem} stroke-linejoin="round" />
        </g>
      {/each}

      {#if mouseX !== null}
        <line x1={mouseX} y1={pad.top} x2={mouseX} y2={bottom} class="stroke-text/20" />
        {#each tooltip as entry (entry.id)}
          <circle
            cx={mouseX}
            cy={scaleY(entry.score)}
            r={0.25 * rem}
            fill={entry.color}
            stroke-width={0.125 * rem}
            opacity={dim(entry.id) ? 0.15 : 1}
            class="stroke-elevated pointer-events-none"
          />
        {/each}
      {/if}
    </svg>

    {#if mouseX !== null && tooltip.length > 0}
      <ChartTooltip entries={tooltip} left={(mouseX / width) * 100} />
    {/if}
  </div>
</div>
