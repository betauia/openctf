<script lang="ts">
  import Avatar from "#components/ui/Avatar.svelte";
  import type { Solve } from "#library/types.js";
  import { timeAgo } from "#library/utils.js";
  import { Users } from "lucide-svelte";

  let { solves, error }: { solves: Solve[] | null; error: string } = $props();
</script>

{#snippet notice(text: string)}
  <div class="text-center py-12 text-body text-text/25">{text}</div>
{/snippet}

<div class="flex-1 flex flex-col overflow-y-auto p-6">
  {#if error}
    {@render notice(error)}
  {:else if !solves}
    {@render notice("Loading...")}
  {:else if !solves.length}
    {@render notice("No solves yet. Be the first.")}
  {:else}
    <div class="card overflow-hidden">
      {#each solves as solve, i (solve.uid)}
        <div class="flex items-center gap-3 py-2.5 px-4 border-t border-text/5 first:border-t-0">
          <span class="w-5 text-label tabular-nums {i === 0 ? 'text-pts font-bold' : 'text-text/25'}">
            {i + 1}
          </span>
          <Avatar name={solve.username} size="sm" />
          <div class="flex-1 min-w-0 flex items-center gap-2">
            <a
              href="/teams?member={solve.uid}"
              class="text-body text-muted-text font-medium no-underline truncate hover:text-accent"
            >
              {solve.username}
            </a>
            {#if solve.team && solve.team_id}
              <a
                href="/teams/scout?team={solve.team_id}"
                title="Inspect {solve.team}"
                class="inline-flex items-center gap-1 text-label text-text/45 no-underline rounded-full
                  border border-text/10 bg-text/4 py-px px-2 transition-colors duration-100
                  hover:text-text hover:border-text/25"
              >
                <Users size="0.625rem" />
                {solve.team}
              </a>
            {/if}
          </div>
          <span class="text-label text-text/30 shrink-0">
            {timeAgo(solve.solved_at)}
          </span>
        </div>
      {/each}
    </div>
  {/if}
</div>
