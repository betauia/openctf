<script lang="ts">
  import Avatar from "#components/ui/Avatar.svelte";
  import Tag from "#components/ui/Tag.svelte";
  import type { Team } from "#library/types.js";
  import { Users } from "lucide-svelte";

  let { teams, myTeam, limit, rows }: { teams: Team[]; myTeam: Team | null; limit?: number; rows?: number } = $props();
</script>

<section class="card overflow-hidden">
  <div class="flex items-center justify-between px-5 pt-4 pb-3">
    <div class="card-title">Teams</div>
    <div class="text-label text-dim">
      {teams.length}
      {teams.length === 1 ? "team" : "teams"}
    </div>
  </div>
  <div class="overflow-y-auto" style:max-height={rows ? `calc(${rows} * (3.75rem + 1px))` : undefined}>
    {#each teams.slice(0, limit) as team (team.id)}
      {@const mine = team.id === myTeam?.id}
      <a
        href={mine ? "/teams" : `/teams/scout?team=${team.id}`}
        class="flex items-center gap-4 px-5 py-3 border-t border-text/5 transition-colors
           hover:bg-text/3 {mine ? 'bg-accent/5' : ''}"
      >
        <span
          class={[
            "w-7 text-center text-xs font-bold tabular-nums",
            team.rank === 1 && "text-pts",
            team.rank !== 1 && team.rank <= 3 && "text-soft",
            team.rank > 3 && "text-faint",
          ]}
        >
          {team.rank}
        </span>
        <Avatar name={team.name} size="lg" />
        <div class="flex-1 min-w-0 flex items-center gap-2">
          <span class="text-body font-medium truncate {mine ? 'text-accent' : 'text-muted-text'}">
            {team.name}
          </span>
          {#if mine}
            <Tag label="your team" />
          {/if}
          {#if team.banned}
            <Tag label="banned" tone="wrong" />
          {/if}
        </div>
        <span class="inline-flex items-center gap-1.5 text-label text-dim w-24">
          <Users size="0.6875rem" />
          {team.member_count}
          {team.member_count === 1 ? "member" : "members"}
        </span>
        <span class="w-16 text-right text-body font-bold text-pts tabular-nums">
          {team.score}
        </span>
      </a>
    {/each}
  </div>
</section>
