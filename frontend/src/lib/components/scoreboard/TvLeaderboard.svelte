<script lang="ts">
  import Avatar from "#components/ui/Avatar.svelte";
  import Tag from "#components/ui/Tag.svelte";
  import type { Team } from "#library/types.js";
  import { podiumRankClass } from "#library/ui/rank.js";

  let { teams }: { teams: Team[] } = $props();

  let topTeams = $derived(teams.slice(0, 7));
  let leaderScore = $derived(Math.max(1, topTeams[0]?.score ?? 0));
</script>

<section class="card h-full flex flex-col overflow-hidden">
  <div class="flex items-center justify-between px-6 pt-5 pb-3">
    <div class="text-lg font-medium text-strong">Leaderboard</div>
    <span class="text-body text-dim">
      {teams.length}
      {teams.length === 1 ? "team" : "teams"}
    </span>
  </div>
  <div class="flex-1 min-h-0 flex flex-col flex-wrap content-start overflow-hidden">
    {#each topTeams as team (team.id)}
      <div class="h-15 w-full shrink-0 flex items-center gap-4 px-6 border-t border-text/5">
        <span class={["w-8 text-center text-xl font-bold tabular-nums", podiumRankClass(team.rank)]}>
          {team.rank}
        </span>
        <Avatar name={team.name} size="md" />
        <div class="flex-1 min-w-0 flex flex-col gap-2">
          <div class="flex items-center gap-2 min-w-0">
            <span class="truncate text-lg font-medium text-strong">{team.name}</span>
            {#if team.banned}
              <Tag label="banned" tone="wrong" />
            {/if}
          </div>
          <div class="h-1 rounded-full bg-background overflow-hidden">
            <div
              class="h-full rounded-full bg-accent transition-[width] duration-500"
              style:width="{(team.score / leaderScore) * 100}%"
            ></div>
          </div>
        </div>
        <span class="w-20 text-right text-xl font-bold text-pts tabular-nums">{team.score}</span>
      </div>
    {:else}
      <div class="w-full flex-1 flex items-center justify-center text-body text-dim">No teams yet</div>
    {/each}
  </div>
</section>
