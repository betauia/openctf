<script lang="ts">
  import Avatar from "#components/ui/Avatar.svelte";
  import type { Player } from "#library/types.js";

  let { players }: { players: Player[] } = $props();

  let podium = $derived(
    [
      { player: players[1], place: 2 },
      { player: players[0], place: 1 },
      { player: players[2], place: 3 },
    ].filter((spot) => spot.player),
  );
</script>

<section class="card h-full flex flex-col overflow-hidden">
  <div class="px-5 pt-4 pb-3 card-title">Top players</div>
  {#if podium.length === 0}
    <div class="flex-1 flex items-center justify-center text-body text-dim">No players yet</div>
  {:else}
    <div class="flex-1 min-h-0 grid grid-cols-3 items-end gap-3 px-5 pb-5">
      {#each podium as { player, place } (player.id)}
        <div class="flex flex-col items-center gap-2 min-w-0">
          <Avatar name={player.username} size={place === 1 ? "xl" : "lg"} />
          <a
            href="/teams?member={player.id}"
            class="max-w-full truncate text-body font-medium text-strong hover:text-accent"
          >
            {player.username}
          </a>
          <span class="text-body font-bold text-pts tabular-nums">{player.score}</span>
          <div
            class={[
              "w-full flex items-start justify-center pt-2 rounded-t-md border border-b-0 border-text/8 bg-text/4",
              place === 1 && "h-24",
              place === 2 && "h-16",
              place === 3 && "h-10",
            ]}
          >
            <span
              class={[
                "text-2xl font-bold tabular-nums",
                place === 1 && "text-pts",
                place === 2 && "text-soft",
                place === 3 && "text-warning",
              ]}
            >
              {place}
            </span>
          </div>
        </div>
      {/each}
    </div>
  {/if}
</section>
