<script lang="ts">
  import Avatar from "#components/ui/Avatar.svelte";
  import CategoryBadge from "#components/ui/CategoryBadge.svelte";
  import type { SolveEvent } from "#library/types.js";
  import { fly } from "svelte/transition";

  let { solves }: { solves: SolveEvent[] } = $props();
</script>

<section class="card h-full flex flex-col overflow-hidden">
  <div class="px-6 pt-4 pb-3 text-lg font-medium text-text/80">Recent solves</div>
  {#each solves as solve (solve.user_id + solve.challenge_id)}
    <div in:fly={{ y: -12, duration: 250 }} class="flex items-center gap-3 px-6 py-2.5 border-t border-text/5">
      <Avatar name={solve.username} size="md" />
      <div class="flex-1 min-w-0 flex items-center gap-2 text-body text-muted-text">
        <span class="truncate font-medium text-text">{solve.username}</span>
        <span class="text-text/35">solved</span>
        <CategoryBadge category={solve.category} />
        <span class="truncate">{solve.challenge}</span>
        {#if solve.team}
          <span class="truncate text-text/40">· {solve.team}</span>
        {/if}
      </div>
      <span class="shrink-0 text-body font-bold text-pts tabular-nums">+{solve.points}</span>
    </div>
  {:else}
    <div class="flex-1 flex items-center justify-center text-body text-text/30">Waiting for the first solve</div>
  {/each}
</section>
