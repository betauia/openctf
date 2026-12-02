<script lang="ts">
  import InviteCode from "#components/teams/InviteCode.svelte";
  import Avatar from "#components/ui/Avatar.svelte";
  import type { MyTeam } from "#library/types.js";
  import { LogOut, Pencil, Telescope, Trophy, Users } from "lucide-svelte";

  type Props = {
    team: MyTeam;
    isCaptain: boolean;
    maxTeamSize: number | null;
    onrename: (name: string) => void;
    onregenerate: () => Promise<boolean>;
    onleave: () => void;
  };
  let { team, isCaptain, maxTeamSize, onrename, onregenerate, onleave }: Props = $props();

  let renaming = $state(false);
  let renameTo = $state("");

  let openSlots = $derived(maxTeamSize ? Math.max(0, maxTeamSize - team.members.length) : null);

  function startRename() {
    renameTo = team.name;
    renaming = true;
  }

  function submitRename(e: SubmitEvent) {
    e.preventDefault();
    renaming = false;
    const name = renameTo.trim();
    if (name && name !== team.name) onrename(name);
  }

  function cancelOnEscape(e: KeyboardEvent) {
    if (e.key === "Escape") renaming = false;
  }

  function leave() {
    if (confirm(`Leave ${team.name}?`)) onleave();
  }
</script>

<section class="card p-6 flex flex-wrap items-center gap-6">
  <Avatar name={team.name} size="xl" />

  <div class="flex-1 min-w-60">
    {#if renaming}
      <form onsubmit={submitRename} class="flex items-center gap-2">
        <input
          bind:value={renameTo}
          autocomplete="off"
          maxlength="64"
          onkeydown={cancelOnEscape}
          class="field w-72 h-9 py-0 px-2.5 text-xl font-bold text-text"
        />
        <button type="submit" class="btn-primary"> Save </button>
        <button type="button" onclick={() => (renaming = false)} class="text-label text-dim hover:text-text">
          Cancel
        </button>
      </form>
    {:else}
      <div class="flex items-center gap-2">
        <h1 class="text-2xl font-bold text-text truncate">
          {team.name}
        </h1>
        {#if isCaptain}
          <button onclick={startRename} title="Rename team" aria-label="Rename team" class="icon-btn">
            <Pencil size="0.8125rem" />
          </button>
        {/if}
      </div>
    {/if}

    <div class="flex flex-wrap items-center gap-2 mt-2.5">
      <a
        href="/scoreboard"
        title="View scoreboard"
        class="pill text-soft transition-colors hover:text-text hover:border-text/20"
      >
        <Trophy size="0.6875rem" class="text-pts" />
        Rank #{team.rank}
      </a>
      <span class="pill font-bold text-pts bg-pts/10 border-pts/25 tabular-nums">
        {team.score} pts
      </span>
      <span class="pill text-soft">
        <Users size="0.6875rem" />
        {team.members.length}{maxTeamSize ? ` / ${maxTeamSize}` : ""} members
      </span>
      <a href="/teams/scout" class="pill text-soft transition-colors hover:text-text hover:border-text/20">
        <Telescope size="0.6875rem" />
        Scout teams
      </a>
    </div>
  </div>

  <div class="flex flex-col items-end gap-3">
    {#if team.invite_code}
      <InviteCode code={team.invite_code} {openSlots} {isCaptain} {onregenerate} />
    {/if}
    <button
      onclick={leave}
      class="inline-flex items-center gap-1.5 text-label text-dim transition-colors hover:text-wrong"
    >
      <LogOut size="0.6875rem" />
      Leave team
    </button>
  </div>
</section>
