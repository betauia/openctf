<script lang="ts">
  import { invalidate } from "$app/navigation";
  import TeamRow from "#components/admin/TeamRow.svelte";
  import EmptyState from "#components/ui/EmptyState.svelte";
  import SearchInput from "#components/ui/SearchInput.svelte";
  import SegmentedControl from "#components/ui/SegmentedControl.svelte";
  import * as api from "#library/api.js";
  import type { AdminTeam } from "#library/types.js";
  import { errorMessage } from "#library/utils.js";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  const FILTERS = [
    { label: "All", value: () => true },
    { label: "Visible", value: (team: AdminTeam) => !team.hidden && !team.banned },
    { label: "Hidden", value: (team: AdminTeam) => team.hidden },
    { label: "Banned", value: (team: AdminTeam) => team.banned },
  ];

  let query = $state("");
  let matches = $state(FILTERS[0].value);
  let busyId = $state<string | null>(null);
  let error = $state("");

  let shownTeams = $derived(
    data.teams.filter((team) => matches(team) && team.name.toLowerCase().includes(query.trim().toLowerCase())),
  );

  async function act(team: AdminTeam, call: Promise<unknown>, fallback: string) {
    busyId = team.id;
    error = "";
    try {
      await call;
      await invalidate("admin:teams");
    } catch (e) {
      error = errorMessage(e, fallback);
    }
    busyId = null;
  }
</script>

<svelte:head><title>Admin | Teams</title></svelte:head>

<div class="flex justify-center">
  <div class="w-full max-w-[64rem] pt-6 pb-10 px-6 flex flex-col gap-6">
    <h1 class="text-2xl font-bold text-text/92 m-0">Teams</h1>

    <div class="flex flex-wrap items-center gap-3">
      <SearchInput bind:value={query} placeholder="Search teams" class="flex-1 min-w-56" />
      <SegmentedControl options={FILTERS} value={matches} onchange={(value) => (matches = value)} />
    </div>

    <section class="card overflow-hidden">
      <div class="flex items-center justify-between px-5 pt-4 pb-3">
        <div class="card-title">All teams</div>
        <div class="text-label text-text/30 tabular-nums">
          {shownTeams.length} / {data.teams.length}
        </div>
      </div>

      {#each shownTeams as team (team.id)}
        <TeamRow
          {team}
          busy={busyId === team.id}
          onupdate={(body) => act(team, api.updateAdminTeam(team.id, body), "Could not update the team")}
          ondelete={() => act(team, api.deleteAdminTeam(team.id), "Could not delete the team")}
        />
      {:else}
        <EmptyState divided>
          {data.teams.length ? "No teams match" : "No teams yet"}
        </EmptyState>
      {/each}
    </section>

    {#if error}
      <div class="text-xs text-wrong">{error}</div>
    {/if}
  </div>
</div>
