<script lang="ts">
  import { afterNavigate, goto } from "$app/navigation";
  import Avatar from "#components/ui/Avatar.svelte";
  import CategoryIcon from "#components/ui/CategoryIcon.svelte";
  import EmptyState from "#components/ui/EmptyState.svelte";
  import { challengesHref } from "#library/filters.js";
  import type { MemberDetail } from "#library/types.js";
  import { formatLabel, exactTime, timeAgo } from "#library/utils.js";
  import { ChevronLeft, ChevronRight, Users } from "lucide-svelte";

  let { member }: { member: MemberDetail } = $props();

  let cameFromSite = $state(false);

  afterNavigate(({ from }) => (cameFromSite = from !== null));

  function back() {
    if (cameFromSite) history.back();
    else goto("/teams");
  }
</script>

<div class="w-full p-6 flex flex-col gap-4">
  <button onclick={back} class="back-btn self-start">
    <ChevronLeft size="0.875rem" />
    Back
  </button>

  <section class="card p-6 flex items-center gap-5">
    <Avatar name={member.username} size="xl" />
    <div class="flex-1 min-w-0">
      <h1 class="text-2xl font-bold text-text truncate">
        {member.username}
      </h1>
      <div class="flex flex-wrap items-center gap-2 mt-2.5">
        <span class="pill font-bold text-pts bg-pts/10 border-pts/25 tabular-nums">
          {member.score} pts
        </span>
        <span class="pill text-soft">
          {member.solves.length}
          {member.solves.length === 1 ? "solve" : "solves"}
        </span>
        {#if member.team && member.team_id}
          <a
            href="/teams/scout?team={member.team_id}"
            title="Inspect {member.team}"
            class="group pill text-soft transition-colors hover:text-text hover:border-text/20"
          >
            <Users size="0.6875rem" />
            {member.team}
            <ChevronRight size="0.6875rem" class="text-dim transition-colors group-hover:text-accent" />
          </a>
        {:else}
          <span class="pill text-dim bg-transparent border-dashed border-text/10">
            <Users size="0.6875rem" />
            No team
          </span>
        {/if}
      </div>
    </div>
  </section>

  <section class="card overflow-hidden">
    <div class="px-5 pt-4 pb-3 card-title">Solves</div>
    {#if member.solves.length === 0}
      <EmptyState divided>No solves yet</EmptyState>
    {:else}
      {#each member.solves as solve (solve.challenge_id)}
        <a
          href={challengesHref({ open: solve.challenge_id })}
          title="Open {solve.challenge}"
          class="group flex items-center gap-4 px-5 py-3 border-t border-text/5
            transition-colors hover:bg-text/4"
        >
          <CategoryIcon category={solve.category} />
          <div class="flex-1 min-w-0">
            <div class="text-body font-medium text-muted-text truncate group-hover:text-text">
              {solve.challenge}
            </div>
            <div class="text-label text-dim mt-0.5">
              {formatLabel(solve.category)}
            </div>
          </div>
          <span class="text-body font-bold text-pts tabular-nums">
            +{solve.points}
          </span>
          <span title={exactTime(solve.solved_at)} class="w-16 text-right text-label text-dim shrink-0">
            {timeAgo(solve.solved_at)}
          </span>
          <ChevronRight size="0.8125rem" class="text-faint shrink-0 transition-colors group-hover:text-accent" />
        </a>
      {/each}
    {/if}
  </section>
</div>
