<script lang="ts">
  import Avatar from "#components/ui/Avatar.svelte";
  import type { Team } from "#library/types.js";

  let { teams, myTeamId }: { teams: Team[]; myTeamId: string } = $props();

  let index = $derived(teams.findIndex((team) => team.id === myTeamId));
  let nearby = $derived(index === -1 ? [] : teams.slice(Math.max(0, index - 2), index + 3));
  let myScore = $derived(teams[index]?.score ?? 0);
</script>

<section class="card overflow-hidden flex-1">
  <div class="flex items-center justify-between px-5 pt-4 pb-3">
    <div class="card-title">Standing</div>
    <span class="text-label text-text/30">of {teams.length} teams</span>
  </div>
  {#each nearby as team (team.id)}
    {@const mine = team.id === myTeamId}
    {@const gap = team.score - myScore}
    <a
      href={mine ? "/scoreboard" : `/teams/scout?team=${team.id}`}
      class={[
        "flex items-center gap-3 px-5 py-2.5 border-t border-text/5 no-underline transition-colors duration-100",
        mine ? "bg-accent/8" : "hover:bg-text/3",
      ]}
    >
      <span class="w-6 text-label font-bold text-text/35 tabular-nums">#{team.rank}</span>
      <Avatar name={team.name} size="sm" />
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
    <div class="px-5 py-6 border-t border-text/5 text-center text-xs text-text/30">Not ranked yet</div>
  {/each}
</section>
