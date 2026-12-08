<script lang="ts">
  import Avatar from "#components/ui/Avatar.svelte";
  import EmptyState from "#components/ui/EmptyState.svelte";
  import { challengesHref } from "#library/challenges/filters.js";
  import type { ActivityEntry, Player } from "#library/types.js";
  import { exactTime, timeAgo } from "#library/utils.js";
  import { scrollFade } from "#library/ui/scrollFade.js";

  let { entries, players, error }: { entries: ActivityEntry[]; players: Player[]; error: string | null } = $props();

  let playerIds = $derived(new Map(players.map((player) => [player.username, player.id])));
</script>

<div class="card flex flex-col min-h-0">
  <div class="card-header">
    <div class="card-title">Recent Activity</div>
    {#if entries.length > 0}
      <div class="text-label text-dim">{entries.length} solves</div>
    {/if}
  </div>
  <div use:scrollFade class="scroll-fade flex-1 min-h-0 overflow-y-auto">
    {#if error}
      <div class="text-center py-10 text-xs text-wrong/70">{error}</div>
    {:else if entries.length === 0}
      <EmptyState>No solves yet</EmptyState>
    {:else}
      {#each entries as entry (entry.username + entry.challenge_id)}
        {@const playerId = playerIds.get(entry.username)}
        <div class="flex items-center gap-3 py-3 px-5 border-t border-text/5">
          <div class="flex items-center flex-wrap gap-2 text-xs flex-1 min-w-0">
            <svelte:element
              this={playerId ? "a" : "span"}
              href={playerId ? `/teams?member=${playerId}` : undefined}
              title={playerId ? `View ${entry.username}` : undefined}
              class="group flex items-center gap-2 shrink-0"
            >
              <Avatar name={entry.username} size="sm" />
              <span class={["text-xs font-semibold text-muted-text", playerId && "group-hover:text-accent"]}>
                {entry.username}
              </span>
            </svelte:element>
            <span class="text-dim">solved</span>
            <a
              href={challengesHref({ open: entry.challenge_id })}
              title="Open {entry.challenge}"
              class="text-label py-px px-2 cat-{entry.category} hover:underline underline-offset-2"
            >
              {entry.challenge}
            </a>
          </div>
          <span class="text-xs font-bold text-pts tabular-nums">
            +{entry.points}
          </span>
          <span title={exactTime(entry.solved_at)} class="text-label text-faint w-16 text-right shrink-0">
            {timeAgo(entry.solved_at)}
          </span>
        </div>
      {/each}
    {/if}
  </div>
</div>
