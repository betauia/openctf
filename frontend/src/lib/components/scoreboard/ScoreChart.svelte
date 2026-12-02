<script lang="ts" module>
  export type Series = {
    id: string;
    name: string;
    color: string;
    points: [number, number][];
  };
</script>

<script lang="ts">
  import { pad2 } from "#library/utils.js";

  let {
    series,
    start,
    end,
    fixedHeight,
    class: className = "mx-6 mt-6",
  }: { series: Series[]; start: number | null; end: number; fixedHeight?: number; class?: string } = $props();

  let rem = $state(readRem());
  let containerWidth = $state(900);
  let hovered = $state<string | null>(null);
  let mouseX = $state<number | null>(null);

  let points = $derived(series.flatMap((s) => s.points));
  let xMin = $derived(Math.min(start ?? end, ...points.map((p) => p[0])));
  let xMax = $derived(Math.max(end, ...points.map((p) => p[0])));
  let yMax = $derived(Math.ceil(Math.max(0, ...points.map((p) => p[1])) * 1.1));

  let width = $derived(Math.max(280, containerWidth));
  let height = $derived(fixedHeight ?? (width < 37.5 * rem ? 15 : 20) * rem);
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
    const count = Math.max(2, Math.min(8, Math.floor(plotWidth / (7.5 * rem))));
    return Array.from({ length: count + 1 }, (_, i) => xMin + ((xMax - xMin) * i) / count);
  });

  let tooltip = $derived.by(() => {
    if (mouseX === null) return [];
    const time = xMin + ((mouseX - pad.left) / plotWidth) * (xMax - xMin);
    return series
      .map((team) => ({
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

  function formatTime(time: number) {
    const date = new Date(time);
    const clock = [date.getHours(), date.getMinutes(), ...(xMax - xMin < 600_000 ? [date.getSeconds()] : [])];
    return `${date.getMonth() + 1}/${date.getDate()} ${clock.map(pad2).join(":")}`;
  }

  function tickAnchor(index: number) {
    if (index === 0) return "start";
    if (index === xTicks.length - 1) return "end";
    return "middle";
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

<div class={["card p-6", className]}>
  <div class="flex items-center justify-end mb-6">
    <div class="flex flex-wrap justify-end gap-x-4 gap-y-1">
      {#each series as team (team.id)}
        <button
          class={[
            "flex items-center gap-1.5 text-label bg-transparent border-none cursor-pointer p-0",
            "transition-opacity duration-150",
            { "opacity-25": dim(team.id) },
          ]}
          style:color={team.color}
          onmouseenter={() => (hovered = team.id)}
          onmouseleave={() => (hovered = null)}
        >
          <span class="w-3 h-[0.125rem] inline-block rounded-full bg-current"></span>
          {team.name}
        </button>
      {/each}
    </div>
  </div>

  <div class="w-full relative" bind:clientWidth={containerWidth}>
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
        <text x={pad.left - 0.625 * rem} y={scaleY(tick) + 0.25 * rem} text-anchor="end" class="fill-text/30 text-2xs">
          {tick}
        </text>
      {/each}

      {#each xTicks as tick, index}
        <line x1={scaleX(tick)} y1={pad.top} x2={scaleX(tick)} y2={bottom} class="stroke-text/3" />
        <text x={scaleX(tick)} y={height - 0.5 * rem} text-anchor={tickAnchor(index)} class="fill-text/30 text-3xs">
          {formatTime(tick)}
        </text>
      {/each}

      {#each series as team (team.id)}
        {@const line = stepPath(team.points)}
        <g style:color={team.color} opacity={dim(team.id) ? 0.15 : 1} class="transition-opacity duration-150">
          <linearGradient id="grad-{team.id}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="currentColor" stop-opacity="0.15" />
            <stop offset="100%" stop-color="currentColor" stop-opacity="0" />
          </linearGradient>
          <path
            d="{line}V{bottom}Z"
            fill="url(#grad-{team.id})"
            opacity={dim(team.id) ? 0 : 1}
            class="transition-opacity duration-150"
          />
          <path d={line} fill="none" stroke="currentColor" stroke-width={0.125 * rem} />
          {#each team.points as [time, score]}
            <circle cx={scaleX(time)} cy={scaleY(score)} r={0.1875 * rem} fill="currentColor" />
          {/each}
        </g>
      {/each}

      {#if mouseX !== null}
        <line x1={mouseX} y1={pad.top} x2={mouseX} y2={bottom} class="stroke-text/20" stroke-dasharray="3,3" />
      {/if}
    </svg>

    {#if mouseX !== null && tooltip.length > 0}
      {@const left = (mouseX / width) * 100}
      {@const flip = left > 70}
      <div
        class="absolute top-2 pointer-events-none bg-background border border-text/10
          rounded-md px-3 py-2 text-label min-w-28 z-10"
        style:left="{flip ? left - 1 : left + 1}%"
        style:transform="translateX({flip ? '-100%' : '0'})"
      >
        {#each tooltip as entry}
          <div class="flex items-center justify-between gap-4 py-0.5">
            <div class="flex items-center gap-1.5" style:color={entry.color}>
              <span class="w-2 h-2 rounded-full inline-block bg-current"></span>
              <span>{entry.name}</span>
            </div>
            <span class="text-text font-bold">{entry.score}</span>
          </div>
        {/each}
      </div>
    {/if}
  </div>
</div>
