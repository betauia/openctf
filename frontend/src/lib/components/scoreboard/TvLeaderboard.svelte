<script lang="ts">
  import Avatar from "#components/ui/Avatar.svelte";
  import Tag from "#components/ui/Tag.svelte";
  import type { Team } from "#library/types.js";

  let { teams, colors }: { teams: Team[]; colors: Map<string, string> } = $props();

  let topTeams = $derived(teams.slice(0, 7));
  let leaderScore = $derived(Math.max(1, topTeams[0]?.score ?? 0));
</script>

<section class="card flex flex-col overflow-hidden">
  <div class="flex items-center justify-between px-6 pt-5 pb-3">
    <div class="text-lg font-medium text-strong">Leaderboard</div>
    <span class="text-body text-dim">
      {teams.length}
      {teams.length === 1 ? "team" : "teams"}
    </span>
  </div>
  {#each topTeams as team (team.id)}
    <div class="h-15 flex items-center gap-4 px-6 border-t border-text/5">
      <span
        class={[
          "w-8 text-center text-xl font-bold tabular-nums",
          team.rank === 1 && "text-pts",
          team.rank === 2 && "text-soft",
          team.rank === 3 && "text-warning",
          team.rank > 3 && "text-dim",
        ]}
      >
        {team.rank}
      </span>
      <Avatar name={team.name} size="md" />
      <div class="flex-1 min-w-0 flex flex-col gap-1.5">
        <div class="flex items-center gap-2 min-w-0">
          <span class="truncate text-lg font-medium text-strong">{team.name}</span>
          {#if team.banned}
            <Tag label="banned" tone="wrong" />
          {/if}
        </div>
        <div class="h-1 rounded-full bg-background overflow-hidden">
          <div
            class="h-full rounded-full transition-[width] duration-500"
            style:width="{(team.score / leaderScore) * 100}%"
            style:background={colors.get(team.id) ?? "color-mix(in srgb, var(--text-color) 25%, transparent)"}
          ></div>
        </div>
      </div>
      <span class="w-20 text-right text-xl font-bold text-pts tabular-nums">{team.score}</span>
    </div>
  {:else}
    <div class="py-10 text-center text-xl text-faint">No teams yet</div>
  {/each}
</section>
