<script lang="ts">
  import { invalidate } from "$app/navigation";
  import AdminPage from "#components/admin/AdminPage.svelte";
  import TeamRow from "#components/admin/TeamRow.svelte";
  import EmptyState from "#components/ui/EmptyState.svelte";
  import SearchInput from "#components/ui/SearchInput.svelte";
  import SegmentedControl from "#components/ui/SegmentedControl.svelte";
  import * as api from "#library/api/api.js";
  import type { AdminTeam } from "#library/types.js";
  import { errorMessage } from "#library/utils.js";
  import { SvelteSet } from "svelte/reactivity";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  const FILTERS = [
    { label: "All", value: "all" },
    { label: "Visible", value: "visible" },
    { label: "Hidden", value: "hidden" },
    { label: "Banned", value: "banned" },
  ];

  let query = $state("");
  let status = $state("all");
  let busyIds = new SvelteSet<string>();
  let error = $state("");

  let rows = $state<AdminTeam[] | null>(null);
  let shownTeams = $derived(rows ?? data.teams);
  let requestId = 0;
  let lastSearch = "";

  $effect(() => {
    const search = query.trim();
    const teams = data.teams;
    const id = ++requestId;
    const params = new URLSearchParams();
    if (search) params.set("q", search);
    if (status !== "all") params.set("status", status);
    const qs = params.toString();
    if (!qs) {
      rows = null;
      lastSearch = search;
      return;
    }
    const delay = search !== lastSearch ? 250 : 0;
    lastSearch = search;
    const timer = setTimeout(async () => {
      try {
        const result = await api.adminTeams(`&${qs}`);
        if (id !== requestId) return;
        rows = result;
        error = "";
      } catch (e) {
        if (id === requestId) error = errorMessage(e, "Could not load teams");
      }
    }, delay);
    return () => clearTimeout(timer);
  });

  async function act(team: AdminTeam, request: () => Promise<unknown>, fallback: string) {
    if (busyIds.has(team.id)) return;
    busyIds.add(team.id);
    error = "";
    try {
      await request();
      await invalidate("admin:teams");
    } catch (e) {
      error = errorMessage(e, fallback);
    }
    busyIds.delete(team.id);
  }
</script>

<svelte:head><title>Admin | Teams</title></svelte:head>

<AdminPage title="Teams">
  <div class="flex flex-wrap items-center gap-3">
    <SearchInput bind:value={query} placeholder="Search teams" class="flex-1 min-w-56" />
    <SegmentedControl options={FILTERS} value={status} onchange={(value) => (status = value)} />
  </div>

  <section class="card overflow-hidden">
    <div class="flex items-center justify-between px-5 pt-4 pb-3">
      <div class="card-title">All teams</div>
      <div class="text-label text-dim tabular-nums">
        {shownTeams.length} / {data.teams.length}
      </div>
    </div>

    {#each shownTeams as team (team.id)}
      <TeamRow
        {team}
        busy={busyIds.has(team.id)}
        onupdate={(body) => act(team, () => api.updateAdminTeam(team.id, body), "Could not update the team")}
        ondelete={() => act(team, () => api.deleteAdminTeam(team.id), "Could not delete the team")}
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
</AdminPage>
