<script lang="ts">
  type Entry = { id: string; name: string; color: string; score: number };

  let { entries, left }: { entries: Entry[]; left: number } = $props();

  let flip = $derived(left > 70);
</script>

<div
  class="absolute top-2 pointer-events-none bg-background shadow-md shadow-black/30 rounded-md px-3 py-2 text-label
    w-max z-10"
  style:left="{flip ? left - 1 : left + 1}%"
  style:transform="translateX({flip ? '-100%' : '0'})"
>
  {#each entries as entry (entry.id)}
    <div class="flex items-center justify-between gap-4 py-1">
      <div class="flex items-center gap-2 min-w-0" style:color={entry.color}>
        <span class="w-3 h-[0.125rem] shrink-0 rounded-full bg-current"></span>
        <span class="max-w-40 truncate">{entry.name}</span>
      </div>
      <span class="text-text font-bold">{entry.score}</span>
    </div>
  {/each}
</div>
