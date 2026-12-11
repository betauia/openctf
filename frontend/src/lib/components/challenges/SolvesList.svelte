<script lang="ts">
  import Avatar from "#components/ui/Avatar.svelte";
  import type { Solve } from "#library/types.js";
  import { exactTime, timeAgo } from "#library/utils.js";
  import { Users } from "lucide-svelte";

  let { solves, error }: { solves: Solve[] | null; error: string } = $props();
</script>

{#snippet notice(text: string)}
  <div class="text-center py-12 text-body text-faint">{text}</div>
{/snippet}

<div class="flex-1 flex flex-col overflow-y-auto p-6">
  {#if error}
    {@render notice(error)}
  {:else if !solves}
    {@render notice("Loading...")}
  {:else if !solves.length}
    {@render notice("No solves yet. Be the first.")}
  {:else}
    <div class="card shrink-0 overflow-hidden">
      {#each solves as solve, i (solve.uid)}
        <div class="flex items-center gap-4 py-4 px-4 border-t border-text/5 first:border-t-0">
          <span class="w-5 text-label tabular-nums {i === 0 ? 'text-pts font-bold' : 'text-faint'}">
            {i + 1}
          </span>
          <Avatar name={solve.username} size="sm" />
          <div class="flex-1 min-w-0 flex items-center gap-2">
            <a
              href="/teams?member={solve.uid}"
              class="text-body text-muted-text font-medium truncate hover:text-accent"
            >
              {solve.username}
            </a>
            {#if solve.team && solve.team_id}
              <a
                href="/teams/scout?team={solve.team_id}"
                title="Inspect {solve.team}"
                class="pill text-dim transition-colors hover:text-text hover:bg-text/10"
              >
                <Users size="0.625rem" />
                {solve.team}
              </a>
            {/if}
          </div>
          <span title={exactTime(solve.solved_at)} class="text-label text-dim shrink-0">
            {timeAgo(solve.solved_at)}
          </span>
        </div>
      {/each}
    </div>
  {/if}
</div>
