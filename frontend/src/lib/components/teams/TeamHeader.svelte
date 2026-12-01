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
    if (renameTo.trim() && renameTo !== team.name) onrename(renameTo.trim());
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
          class="bg-background border border-text/10 text-text text-xl font-bold py-1 px-2.5 outline-none
            rounded focus:border-accent/50 w-72"
        />
        <button
          type="submit"
          class="border-none bg-accent text-white text-label font-bold tracking-[0.08em] py-2 px-3.5
            rounded cursor-pointer hover:bg-accent-dark"
        >
          Save
        </button>
        <button
          type="button"
          onclick={() => (renaming = false)}
          class="bg-transparent border-none text-label text-text/40 cursor-pointer hover:text-text"
        >
          Cancel
        </button>
      </form>
    {:else}
      <div class="flex items-center gap-2">
        <h1 class="m-0 text-2xl font-bold text-text truncate">
          {team.name}
        </h1>
        {#if isCaptain}
          <button
            onclick={startRename}
            title="Rename team"
            aria-label="Rename team"
            class="flex items-center justify-center w-7 h-7 rounded bg-transparent border-none text-text/30
              cursor-pointer transition-colors duration-100 hover:text-text hover:bg-text/5"
          >
            <Pencil size="0.8125rem" />
          </button>
        {/if}
      </div>
    {/if}

    <div class="flex flex-wrap items-center gap-2 mt-2.5">
      <a
        href="/scoreboard"
        title="View scoreboard"
        class="pill text-text/70 no-underline transition-colors duration-100 hover:text-text hover:border-text/20"
      >
        <Trophy size="0.6875rem" class="text-pts" />
        Rank #{team.rank}
      </a>
      <span class="pill font-bold text-pts bg-pts/8 border-pts/20 tabular-nums">
        {team.score} pts
      </span>
      <span class="pill text-text/60">
        <Users size="0.6875rem" />
        {team.members.length}{maxTeamSize ? ` / ${maxTeamSize}` : ""} members
      </span>
      <a
        href="/teams/scout"
        class="pill text-text/70 no-underline transition-colors duration-100 hover:text-text hover:border-text/20"
      >
        <Telescope size="0.6875rem" />
        Scout teams
      </a>
      <button
        onclick={leave}
        class="pill text-wrong bg-wrong/5 border-wrong/35 cursor-pointer transition-colors duration-100
          hover:bg-wrong/10 hover:border-wrong/60"
      >
        <LogOut size="0.6875rem" />
        Leave team
      </button>
    </div>
  </div>

  {#if team.invite_code}
    <InviteCode code={team.invite_code} {openSlots} {isCaptain} {onregenerate} />
  {/if}
</section>
