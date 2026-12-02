<script lang="ts">
  import Avatar from "#components/ui/Avatar.svelte";
  import Tag from "#components/ui/Tag.svelte";
  import type { Player } from "#library/types.js";

  let { players, meId }: { players: Player[]; meId: string | null } = $props();

  let topPlayers = $derived(players.slice(0, 10));
</script>

<section class="card overflow-hidden">
  <div class="flex items-center justify-between px-5 pt-4 pb-3">
    <div class="card-title">Players</div>
    <div class="text-label text-text/30">
      {players.length}
      {players.length === 1 ? "player" : "players"}
    </div>
  </div>
  {#each topPlayers as player (player.id)}
    {@const me = player.id === meId}
    <a
      href="/teams?member={player.id}"
      class={[
        "flex items-center gap-4 px-5 py-3 border-t border-text/5 no-underline transition-colors duration-100",
        "hover:bg-text/3",
        me && "bg-accent/5",
      ]}
    >
      <span
        class={[
          "w-7 text-center text-xs font-bold tabular-nums",
          player.rank === 1 && "text-pts",
          player.rank !== 1 && player.rank <= 3 && "text-text/60",
          player.rank > 3 && "text-text/25",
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
    <div class="px-5 py-8 border-t border-text/5 text-center text-xs text-text/30">No players yet</div>
  {/each}
</section>
