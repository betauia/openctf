<script lang="ts">
  import { goto } from "$app/navigation";
  import Avatar from "#components/ui/Avatar.svelte";
  import EmptyState from "#components/ui/EmptyState.svelte";
  import SearchInput from "#components/ui/SearchInput.svelte";
  import Tag from "#components/ui/Tag.svelte";
  import type { Team } from "#library/types.js";
  import { ChevronLeft } from "lucide-svelte";

  let { teams, myTeam, highlighted }: { teams: Team[]; myTeam: Team | null; highlighted?: string } = $props();

  let search = $state("");

  let myScore = $derived(myTeam?.score ?? 0);
  let shown = $derived(teams.filter((t) => t.name.toLowerCase().includes(search.trim().toLowerCase())));

  function standing(diff: number) {
    if (diff === 0) return "tied";
    return diff > 0 ? `+${diff} ahead` : `${-diff} behind`;
  }

  function pick(id: string) {
    goto(`/teams/scout?team=${id}`, { reset: false });
  }
</script>

<aside class="w-[21.25rem] shrink-0 flex flex-col bg-elevated border-r border-text/6">
  <div class="px-5 pt-5 pb-3">
    {#if myTeam}
      <a
        href="/teams"
        class="inline-flex items-center gap-1.5 mb-3 text-label text-dim transition-colors hover:text-text"
      >
        <ChevronLeft size="0.75rem" />
        My team
      </a>
    {/if}
    <h1 class="m-0 text-lg font-bold text-text">Scout teams</h1>
  </div>

  <div class="px-4 pb-3">
    <SearchInput bind:value={search} placeholder="Search teams..." />
  </div>

  <div class="flex-1 overflow-y-auto border-t border-text/5">
    {#each shown as team (team.id)}
      {@const own = team.id === myTeam?.id}
      {@const diff = team.score - myScore}
      <button
        onclick={() => pick(team.id)}
        class={[
          "w-full flex items-center gap-3 px-4 py-2.5 border-0 border-l-2 border-solid text-left transition-colors",
          team.id === highlighted
            ? "bg-accent/8 border-l-accent"
            : "bg-transparent border-l-transparent hover:bg-text/3",
        ]}
      >
        <span class="w-6 text-center text-label font-bold tabular-nums text-dim">
          {team.rank}
        </span>
        <Avatar name={team.name} size="md" />
        <span class="block flex-1 min-w-0">
          <span class="flex items-center gap-2 min-w-0">
            <span class="text-body truncate {own ? 'text-accent' : 'text-muted-text'}">{team.name}</span>
            {#if team.banned}<Tag label="banned" tone="wrong" />{/if}
          </span>
          {#if myTeam}
            <span
              class={[
                "block text-label",
                own ? "text-dim" : { "text-dim": diff === 0, "text-wrong/80": diff > 0, "text-correct/80": diff < 0 },
              ]}
            >
              {own ? "your team" : standing(diff)}
            </span>
          {/if}
        </span>
        <span class="text-xs font-bold text-pts tabular-nums">
          {team.score}
        </span>
      </button>
    {:else}
      <EmptyState>{search.trim() ? `No teams match "${search.trim()}"` : "No teams yet"}</EmptyState>
    {/each}
  </div>
</aside>
