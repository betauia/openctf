<script lang="ts">
  import CategoryBadge from "#components/ui/CategoryBadge.svelte";
  import Tag from "#components/ui/Tag.svelte";
  import type { PaletteResult } from "#library/palette/palette.js";
  import { highlight } from "#library/challenges/search.js";
  import { ChevronRight } from "lucide-svelte";

  type Props = {
    result: PaletteResult;
    selected: boolean;
    onpick: () => void;
    onhover: () => void;
    onopen: (event: MouseEvent) => void;
  };
  let { result, selected, onpick, onhover, onopen }: Props = $props();

  function hover(event: PointerEvent) {
    if (event.movementX || event.movementY) onhover();
  }
</script>

<div
  id="palette-{result.index}"
  role="option"
  tabindex="-1"
  aria-selected={selected}
  onclick={onpick}
  onkeydown={() => {}}
  onpointermove={hover}
  class={[
    "flex items-center gap-3 px-3 py-2 rounded-md cursor-pointer text-body",
    selected && "bg-accent/15",
    result.danger ? "text-wrong" : selected ? "text-text" : "text-muted-text",
    result.solved && "opacity-50",
  ]}
>
  <span class="flex-1 min-w-0 truncate">
    {#each highlight(result.label, result.hits) as part, i (i)}
      {#if part.hit}<span class="text-accent font-semibold">{part.text}</span>{:else}{part.text}{/if}
    {/each}
  </span>
  {#if result.count !== undefined}
    <span class="shrink-0 text-label text-dim tabular-nums">
      {result.count}
      {result.count === 1 ? "challenge" : "challenges"}
    </span>
  {/if}
  {#each result.tags ?? [] as tag (tag)}
    <Tag label={tag} tone={tag === "banned" ? "wrong" : "muted"} />
  {/each}
  {#if result.rank}
    <span class="shrink-0 text-label text-dim tabular-nums">#{result.rank}</span>
  {/if}
  {#if result.category}
    <CategoryBadge category={result.category} />
  {/if}
  {#if result.points !== undefined}
    <span class="shrink-0 w-10 text-right text-body font-bold text-pts tabular-nums">{result.points}</span>
  {/if}
  {#if result.items || result.prompt}
    <button
      type="button"
      tabindex="-1"
      aria-label="Actions for {result.label}"
      onclick={onopen}
      class="icon-btn w-6 h-6 -mr-1.5"
    >
      <ChevronRight size="0.875rem" />
    </button>
  {/if}
</div>
