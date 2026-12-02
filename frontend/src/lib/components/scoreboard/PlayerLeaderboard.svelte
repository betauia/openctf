<script lang="ts">
  import Avatar from "#components/ui/Avatar.svelte";
  import Tag from "#components/ui/Tag.svelte";
  import type { Player } from "#library/types.js";

  let { players, meId }: { players: Player[]; meId: string | null } = $props();

  const TOP = 10;

  let expanded = $state(false);
  let shown = $derived.by(() => {
    if (expanded) return players;
    const top = players.slice(0, TOP);
    const me = players.slice(TOP).find((player) => player.id === meId);
    return me ? [...top, me] : top;
  });
</script>

<section class="card overflow-hidden">
  <div class="flex items-center justify-between px-5 pt-4 pb-3">
    <div class="card-title">Players</div>
    <div class="text-label text-dim">
      {players.length}
      {players.length === 1 ? "player" : "players"}
    </div>
  </div>
  {#each shown as player (player.id)}
    {@const me = player.id === meId}
    <a
      href="/teams?member={player.id}"
      class={[
        "flex items-center gap-4 px-5 py-3 border-t border-text/5 transition-colors",
        "hover:bg-text/3",
        me && "bg-accent/5",
      ]}
    >
      <span
        class={[
          "w-7 text-center text-xs font-bold tabular-nums",
          player.rank === 1 && "text-pts",
          player.rank !== 1 && player.rank <= 3 && "text-soft",
          player.rank > 3 && "text-faint",
        ]}
      >
        {player.rank}
      </span>
      <Avatar name={player.username} size="lg" />
      <div class="flex-1 min-w-0 flex items-center gap-2">
        <span class={["text-body font-medium truncate", me ? "text-accent" : "text-muted-text"]}>
          {player.username}
        </span>
        {#if me}
          <Tag label="you" />
        {/if}
      </div>
      <span class="w-16 text-right text-body font-bold text-pts tabular-nums">{player.score}</span>
    </a>
  {:else}
    <div class="px-5 py-8 border-t border-text/5 text-center text-xs text-dim">No players yet</div>
  {/each}
  {#if players.length > TOP}
    <button
      onclick={() => (expanded = !expanded)}
      class="w-full py-2.5 border-t border-text/5 text-label text-subtle transition-colors hover:bg-text/3
        hover:text-text"
    >
      {expanded ? "Show top 10" : `Show all ${players.length}`}
    </button>
  {/if}
</section>
