<script lang="ts">
  import type { Series } from "#components/scoreboard/ScoreChart.svelte";

  let { series, hovered = $bindable() }: { series: Series[]; hovered: string | null } = $props();
</script>

<div class="flex items-center justify-end mb-6">
  <div class="flex flex-wrap justify-end gap-x-4 gap-y-1">
    {#each series as team (team.id)}
      <button
        class={[
          "flex items-center gap-1.5 text-label transition-opacity",
          hovered !== null && hovered !== team.id && "opacity-25",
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
