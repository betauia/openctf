<script lang="ts">
  import Avatar from "#components/ui/Avatar.svelte";
  import type { Team } from "#library/types.js";
  import { scrollFade } from "#library/ui/scrollFade.js";

  let { teams, myTeamId }: { teams: Team[]; myTeamId: string } = $props();

  let list = $state<HTMLElement>();

  let myScore = $derived(teams.find((team) => team.id === myTeamId)?.score ?? 0);

  $effect(() => {
    const row = list?.querySelector<HTMLElement>("[aria-current]");
    if (list && row) list.scrollTop = row.offsetTop - list.offsetTop - (list.clientHeight - row.clientHeight) / 2;
  });
</script>

<section class="card flex flex-col min-h-0 overflow-hidden">
  <div class="card-header">
    <div class="card-title">Standing</div>
    <span class="text-label text-dim">{teams.length} teams · points vs you</span>
  </div>
  <div use:scrollFade bind:this={list} class="scroll-fade flex-1 min-h-0 overflow-y-auto snap-y">
    {#each teams as team (team.id)}
      {@const mine = team.id === myTeamId}
      {@const gap = team.score - myScore}
      <a
        href={mine ? "/scoreboard" : `/teams/scout?team=${team.id}`}
        aria-current={mine ? "true" : undefined}
        class={[
          "flex items-center gap-4 px-5 py-3 border-t border-text/5 transition-colors snap-start",
          mine ? "bg-accent/8" : "hover:bg-text/3",
        ]}
      >
        <span class="w-6 text-label font-bold text-dim tabular-nums">#{team.rank}</span>
        <Avatar name={team.name} size="lg" />
        <span class={["flex-1 min-w-0 truncate text-body", mine ? "text-accent font-medium" : "text-muted-text"]}>
          {team.name}
        </span>
        {#if !mine}
          <span class={["text-label tabular-nums", gap > 0 ? "text-wrong/80" : "text-correct/80"]}>
            {gap > 0 ? `+${gap}` : gap}
          </span>
        {/if}
        <span class="w-12 text-right text-body font-bold text-pts tabular-nums">{team.score}</span>
      </a>
    {:else}
      <div class="px-5 py-6 border-t border-text/5 text-center text-xs text-dim">Not ranked yet</div>
    {/each}
  </div>
</section>
