<script lang="ts">
  import TimeCard from "#components/TimeCard.svelte";
  import ProgressBar from "#components/ui/ProgressBar.svelte";
  import type { MyTeam, Player, PublicSettings, Team, User as UserType } from "#library/types.js";
  import { ArrowDown, ChevronRight, ArrowUp, Target, User, Users } from "lucide-svelte";

  type Props = {
    user: UserType;
    myTeam: MyTeam | null;
    teams: Team[];
    players: Player[];
    settings: PublicSettings | null;
    solvedCount: number;
    total: number;
  };

  let { user, myTeam, teams, players, settings, solvedCount, total }: Props = $props();

  let progressPct = $derived(total ? Math.round((solvedCount / total) * 100) : 0);
  let userGap = $derived(pointsGap(players, user.id));
  let teamGap = $derived(pointsGap(teams, myTeam?.id));

  function pointsGap(list: { id: string; score: number }[], id: string | undefined): number | null {
    const index = list.findIndex((entry) => entry.id === id);
    const neighbour = index === -1 ? undefined : list[index === 0 ? 1 : index - 1];
    return neighbour ? list[index].score - neighbour.score : null;
  }
</script>

{#snippet gapPill(gap: number | null)}
  {#if gap !== null}
    <span
      class={[
        "pill shrink-0 font-medium tabular-nums",
        gap > 0 && "text-correct bg-correct/10 border-correct/25",
        gap < 0 && "text-wrong bg-wrong/10 border-wrong/25",
        gap === 0 && "text-subtle",
      ]}
    >
      {#if gap > 0}
        <ArrowUp size="0.6875rem" class="shrink-0" />
        {gap} points ahead
      {:else if gap < 0}
        <ArrowDown size="0.6875rem" class="shrink-0" />
        {-gap} points behind
      {:else}
        Tied
      {/if}
    </span>
  {/if}
{/snippet}

<div class="grid grid-cols-2 lg:grid-cols-4 gap-3 px-4 pt-4 shrink-0">
  <TimeCard {settings} />

  <div class="min-w-0 card px-4 py-3">
    <div class="flex items-center gap-1.5 text-label text-subtle">
      <Target size="0.75rem" />
      Progress
    </div>
    <div class="mt-1 flex items-baseline gap-1.5">
      <span class="text-xl font-bold text-text tabular-nums">
        {solvedCount}
      </span>
      <span class="text-xs text-dim">/ {total} solved</span>
      <span class="ml-auto text-label text-dim tabular-nums">
        {progressPct}%
      </span>
    </div>
    <ProgressBar percent={progressPct} class="mt-2 h-1" />
  </div>

  <div class="min-w-0 card px-4 py-3">
    <div class="flex items-center gap-1.5 text-label text-subtle">
      <User size="0.75rem" />
      You
      <span class="ml-auto flex items-center">
        {@render gapPill(userGap)}
      </span>
    </div>
    <div class="mt-1 text-xl font-bold text-text tabular-nums truncate">
      Rank #{user.rank}
    </div>
    <div class="mt-0.5 text-label text-muted-text/60 tabular-nums truncate">
      of all players · <span class="text-pts">{user.score} pts</span>
    </div>
  </div>

  {#if myTeam}
    <a
      href="/teams"
      class="group min-w-0 card px-4 py-3
        transition-colors hover:border-text/15"
    >
      <div class="flex items-center gap-1.5 text-label text-subtle">
        <Users size="0.75rem" />
        Team
        <span class="ml-auto flex items-center">
          {#if teamGap !== null}
            {@render gapPill(teamGap)}
          {:else}
            <ChevronRight size="0.75rem" class="text-faint transition-colors group-hover:text-accent" />
          {/if}
        </span>
      </div>
      <div class="mt-1 text-xl font-bold text-text tabular-nums truncate">
        Rank #{myTeam.rank}
      </div>
      <div class="mt-0.5 text-label text-muted-text/60 tabular-nums truncate">
        {myTeam.name} · <span class="text-pts">{myTeam.score} pts</span>
      </div>
    </a>
  {:else}
    <a
      href="/teams"
      class="group min-w-0 rounded-lg border border-dashed border-text/12 px-4 py-3
        transition-colors hover:border-text/25"
    >
      <div class="flex items-center gap-1.5 text-label text-subtle">
        <Users size="0.75rem" />
        Team
      </div>
      <div class="mt-1 text-sm font-medium text-soft group-hover:text-text">No team yet</div>
      <div class="mt-0.5 inline-flex items-center gap-1 text-label text-accent">
        Create or join a team
        <ChevronRight size="0.6875rem" />
      </div>
    </a>
  {/if}
</div>
