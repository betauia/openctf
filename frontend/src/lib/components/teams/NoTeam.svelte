<script lang="ts">
  import LeaderboardTab from "#components/teams/LeaderboardTab.svelte";
  import type { Team } from "#library/types.js";
  import { LogIn, Plus, Telescope, Users } from "lucide-svelte";

  type Props = {
    error: string;
    teams: Team[];
    maxTeamSize: number | null;
    oncreate: (name: string) => Promise<unknown>;
    onjoin: (inviteCode: string) => Promise<unknown>;
  };
  let { error, teams, maxTeamSize, oncreate, onjoin }: Props = $props();

  let newName = $state("");
  let inviteCode = $state("");
  let lastForm = $state<"create" | "join">("create");
  let busy = $state(false);

  async function submit(e: SubmitEvent, form: "create" | "join") {
    e.preventDefault();
    lastForm = form;
    busy = true;
    await (form === "create" ? oncreate(newName) : onjoin(inviteCode));
    busy = false;
  }
</script>

{#snippet formCard(title: string, description: string, Icon: typeof Plus, form: "create" | "join")}
  <section class="card px-5 pt-4 pb-5">
    <div class="flex items-center gap-2 card-title">
      <Icon size="0.875rem" class="text-accent" />
      {title}
    </div>
    <p class="mt-1 mb-4 text-label text-dim">{description}</p>
    <form onsubmit={(e) => submit(e, form)} class="flex gap-2">
      {#if form === "create"}
        <input type="text" placeholder="Team name" autocomplete="off" bind:value={newName} class="field h-9 py-0" />
      {:else}
        <input
          type="text"
          placeholder="Invite code"
          autocomplete="off"
          bind:value={inviteCode}
          class="field h-9 py-0 font-mono"
        />
      {/if}
      <button type="submit" disabled={busy} class="btn-primary shrink-0">
        {busy && lastForm === form ? "Working..." : form === "create" ? "Create" : "Join"}
      </button>
    </form>
    {#if error && lastForm === form}
      <p class="mt-2 text-label text-wrong">{error}</p>
    {/if}
  </section>
{/snippet}

<div class="w-full max-w-[75rem] mx-auto p-6 flex flex-col gap-4">
  <section class="card p-6 flex flex-wrap items-center gap-6">
    <div class="flex items-center justify-center w-16 h-16 rounded-lg border border-dashed border-text/20 text-dim">
      <Users size="1.5rem" />
    </div>
    <div class="flex-1 min-w-60">
      <h1 class="text-2xl font-bold text-text">You're not in a team yet</h1>
      <div class="flex flex-wrap items-center gap-2 mt-2.5">
        {#if maxTeamSize}
          <span class="pill text-soft"><Users size="0.6875rem" /> Teams of up to {maxTeamSize}</span>
        {/if}
        <a href="/teams/scout" class="pill text-soft transition-colors hover:text-text hover:border-text/20">
          <Telescope size="0.6875rem" />
          Scout teams
        </a>
      </div>
    </div>
  </section>

  <div class="grid grid-cols-2 gap-4">
    {@render formCard("Create a team", "Start a new team and invite others.", Plus, "create")}
    {@render formCard("Join a team", "Paste an invite code from a teammate.", LogIn, "join")}
  </div>

  <LeaderboardTab {teams} myTeam={null} limit={5} />
</div>
