<script lang="ts">
  import Avatar from "#components/ui/Avatar.svelte";
  import EmptyState from "#components/ui/EmptyState.svelte";
  import { challengesHref } from "#library/filters.js";
  import type { ActivityEntry, Player } from "#library/types.js";
  import { timeAgo } from "#library/utils.js";
  let {
    entries,
    players = [],
    error = null,
  }: { entries: ActivityEntry[]; players?: Player[]; error?: string | null } = $props();

  let playerIds = $derived(new Map(players.map((player) => [player.username, player.id])));
</script>

<div class="card flex flex-col">
  <div class="flex items-center justify-between px-5 pt-4 pb-3">
    <div class="card-title">Recent Activity</div>
    {#if entries.length > 0}
      <div class="text-label text-text/30">{entries.length} solves</div>
    {/if}
  </div>
  <div class="max-h-80 overflow-y-auto">
    {#if error}
      <div class="text-center py-10 text-xs text-wrong/70">{error}</div>
    {:else if entries.length === 0}
      <EmptyState>No solves yet</EmptyState>
    {:else}
      {#each entries as entry (entry.username + entry.challenge_id)}
        {@const playerId = playerIds.get(entry.username)}
        <div class="flex items-center gap-3 py-2.5 px-5 border-t border-text/5">
          <svelte:element
            this={playerId ? "a" : "span"}
            href={playerId ? `/teams?member=${playerId}` : undefined}
            title={playerId ? `View ${entry.username}` : undefined}
            class="group flex items-center gap-2 shrink-0 no-underline"
          >
            <Avatar name={entry.username} size="sm" />
            <span class={["text-xs font-semibold text-muted-text", playerId && "group-hover:text-accent"]}>
              {entry.username}
            </span>
          </svelte:element>
          <div class="flex items-center flex-wrap gap-1.5 text-xs flex-1 min-w-0">
            <span class="text-text/30">solved</span>
            <a
              href={challengesHref({ open: entry.challenge_id })}
              title="Open {entry.challenge}"
              class="text-label py-px px-1.75 no-underline cat-{entry.category} hover:underline underline-offset-2"
            >
              {entry.challenge}
            </a>
          </div>
          <span class="text-xs font-bold text-pts tabular-nums">
            +{entry.points}
          </span>
          <span class="text-label text-text/25 w-16 text-right shrink-0">
            {timeAgo(entry.solved_at)}
          </span>
        </div>
      {/each}
    {/if}
  </div>
</div>
