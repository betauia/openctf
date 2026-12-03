<script lang="ts">
  import FilterPanel from "#components/challenges/FilterPanel.svelte";
  import type { ChallengeFilter } from "#library/challenges/filters.js";
  import type { Challenge } from "#library/types.js";
  import { SlidersHorizontal } from "lucide-svelte";

  type Props = {
    challenges: Challenge[];
    filter: ChallengeFilter;
    shown: number;
    keepCategory?: boolean;
    onchange: (filter: ChallengeFilter) => void;
  };
  let { challenges, filter, shown, keepCategory = true, onchange }: Props = $props();

  let open = $state(false);
  let root: HTMLElement;

  let activeCount = $derived(
    [
      filter.author,
      filter.diff?.length,
      filter.status,
      filter.min != null || filter.max != null,
      filter.fresh,
      filter.remote,
      filter.files,
      !keepCategory && filter.cat,
    ].filter(Boolean).length,
  );

  function closeOnOutsideClick(event: MouseEvent) {
    if (open && !event.composedPath().includes(root)) open = false;
  }

  function closeOnEscape(event: KeyboardEvent) {
    if (open && event.key === "Escape") open = false;
  }
</script>

<svelte:window onclick={closeOnOutsideClick} onkeydown={closeOnEscape} />

<div bind:this={root} class="relative">
  <button
    onclick={() => (open = !open)}
    aria-label="Filters"
    aria-expanded={open}
    class="relative flex items-center justify-center w-[2.125rem] h-[2.125rem] rounded-md bg-background border
      transition-colors
      {open || activeCount ? 'border-accent/60 text-accent' : 'border-text/10 text-dim hover:text-soft'}"
  >
    <SlidersHorizontal size="0.875rem" />
    {#if activeCount}
      <span
        class="absolute -top-1.5 -right-1.5 min-w-4 h-4 px-1 rounded-full bg-accent text-white text-4xs font-bold
          flex items-center justify-center tabular-nums"
      >
        {activeCount}
      </span>
    {/if}
  </button>

  {#if open}
    <FilterPanel {challenges} {filter} {shown} {activeCount} {keepCategory} {onchange} />
  {/if}
</div>
