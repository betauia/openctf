<script lang="ts">
  import Avatar from "#components/ui/Avatar.svelte";
  import CategoryBadge from "#components/ui/CategoryBadge.svelte";
  import type { SolveEvent } from "#library/types.js";
  import { scrollFade } from "#library/ui/scrollFade.js";
  import { fly } from "svelte/transition";

  let { solves }: { solves: SolveEvent[] } = $props();
</script>

<section class="card h-full flex flex-col overflow-hidden">
  <div class="px-6 pt-4 pb-4 text-lg font-medium text-strong">Recent solves</div>
  <div use:scrollFade class="scroll-fade flex-1 min-h-0 flex flex-col overflow-y-auto">
    {#each solves as solve (solve.user_id + solve.challenge_id)}
      <div
        in:fly={{ y: -12, duration: 250 }}
        class="w-full shrink-0 flex items-center gap-4 px-6 py-4 border-t border-text/5"
      >
        <Avatar name={solve.username} size="md" />
        <div class="flex-1 min-w-0 flex items-center gap-2 text-body text-muted-text">
          <a href="/teams?member={solve.user_id}" class="truncate font-medium text-text hover:text-accent">
            {solve.username}
          </a>
          <span class="text-dim">solved</span>
          <CategoryBadge category={solve.category} />
          <span class="truncate">{solve.challenge}</span>
          {#if solve.team}
            <span class="truncate text-dim">· {solve.team}</span>
          {/if}
        </div>
        <span class="shrink-0 text-body font-bold text-pts tabular-nums">+{solve.points}</span>
      </div>
    {:else}
      <div class="w-full flex-1 flex items-center justify-center text-body text-dim">Waiting for the first solve</div>
    {/each}
  </div>
</section>
