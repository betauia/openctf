<script lang="ts">
  import { navigating } from "$app/state";
  import Activity from "#components/teams/Activity.svelte";
  import ScoutCategories from "#components/teams/ScoutCategories.svelte";
  import ScoutSidebar from "#components/teams/ScoutSidebar.svelte";
  import Avatar from "#components/ui/Avatar.svelte";
  import CategoryIcon from "#components/ui/CategoryIcon.svelte";
  import EmptyState from "#components/ui/EmptyState.svelte";
  import ArrowLink from "#components/ui/ArrowLink.svelte";
  import { challengesHref } from "#library/filters.js";
  import { ArrowRight, Trophy, Users } from "lucide-svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  let selected = $derived(data.selected);
  let highlighted = $derived(navigating.to?.url.searchParams.get("team") ?? selected?.id);
  let comparing = $derived(!!data.myTeam && selected?.id !== data.myTeam.id);
  let scoreDiff = $derived((selected?.score ?? 0) - (data.myTeam?.score ?? 0));
</script>

<svelte:head><title>Scout | OpenCTF</title></svelte:head>

<div class="flex flex-col md:flex-row min-h-page md:h-page mt-nav bg-raised text-muted-text">
  <ScoutSidebar teams={data.teams} myTeam={data.myTeam} {highlighted} />

  <main class="flex-1 min-w-0 md:overflow-y-auto">
    {#if !selected}
      <div class="h-full flex items-center justify-center text-body text-text/30">
        Pick a team on the left to scout it.
      </div>
    {:else}
      <div class="max-w-[60rem] mx-auto p-4 sm:p-6 flex flex-col gap-4">
        <section class="card p-6 flex flex-wrap items-center gap-5">
          <Avatar name={selected.name} size="xl" />
          <div class="flex-1 min-w-60">
            <h2 class="m-0 text-2xl font-bold text-text truncate">
              {selected.name}
            </h2>
            <div class="flex flex-wrap items-center gap-2 mt-2.5">
              <span class="pill text-text/70">
                <Trophy size="0.6875rem" class="text-pts" />
                Rank #{selected.rank}
              </span>
              <span class="pill font-bold text-pts bg-pts/8 border-pts/20 tabular-nums">
                {selected.score} pts
              </span>
              <span class="pill text-text/60">
                <Users size="0.6875rem" />
                {selected.member_count}
                {selected.member_count === 1 ? "member" : "members"}
              </span>
            </div>
          </div>
          {#if comparing}
            <div class="text-right">
              <div class="text-2xs tracking-[0.14em] text-text/35">VS YOUR TEAM</div>
              <div
                class={[
                  "text-2xl font-bold tabular-nums mt-1",
                  scoreDiff > 0 && "text-wrong",
                  scoreDiff < 0 && "text-correct",
                  scoreDiff === 0 && "text-text",
                ]}
              >
                {Math.abs(scoreDiff)}
              </div>
              <div class="text-label text-text/35">
                {#if scoreDiff > 0}
                  points ahead of you
                {:else if scoreDiff < 0}
                  points behind you
                {:else}
                  dead even
                {/if}
              </div>
            </div>
          {/if}
        </section>

        {#await data.scouted}
          <div class="card py-12 text-center text-xs text-text/30">Loading solves...</div>
        {:then loaded}
          {@const categories = loaded?.comparison?.categories ?? []}
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
            <div class={["min-w-0", !comparing && "lg:col-span-2"]}>
              <ScoutCategories {categories} entries={loaded?.entries ?? []} {comparing} />
            </div>

            {#if comparing}
              <section class="card overflow-hidden">
                <div class="flex items-center justify-between px-5 pt-4 pb-3">
                  <div class="card-title">Solved by them</div>
                  <ArrowLink href="/challenges" label="Challenges" />
                </div>
                {#each loaded?.comparison?.missing ?? [] as challenge (challenge.id)}
                  <a
                    href={challengesHref({ open: challenge.id })}
                    title="Open {challenge.title}"
                    class="group flex items-center gap-3 px-5 py-2.5 border-t border-text/5 no-underline
                      transition-colors duration-100 hover:bg-text/4"
                  >
                    <CategoryIcon category={challenge.category} size="sm" />
                    <span class="flex-1 min-w-0 text-body text-muted-text truncate group-hover:text-text">
                      {challenge.title}
                    </span>
                    <span class="text-xs font-bold text-pts tabular-nums">
                      {challenge.points}
                    </span>
                    <ArrowRight
                      size="0.8125rem"
                      class="text-text/20 transition-all duration-100 group-hover:text-accent group-hover:translate-x-0.5"
                    />
                  </a>
                {:else}
                  <EmptyState divided>
                    {categories.some((c) => c.them > 0)
                      ? "You've solved everything they have"
                      : "They haven't solved anything yet"}
                  </EmptyState>
                {/each}
              </section>
            {/if}
          </div>

          <Activity entries={loaded?.entries ?? []} players={data.players} error={loaded?.error ?? null} />
        {/await}
      </div>
    {/if}
  </main>
</div>
