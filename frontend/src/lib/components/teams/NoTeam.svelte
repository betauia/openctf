<script lang="ts">
  import Avatar from "#components/ui/Avatar.svelte";
  import type { Team } from "#library/types.js";
  import { ArrowRight, Telescope, Users } from "lucide-svelte";

  type Props = {
    error: string;
    teams: Team[];
    oncreate: (name: string) => void;
    onjoin: (inviteCode: string) => void;
  };
  let { error, teams, oncreate, onjoin }: Props = $props();

  let topTeams = $derived(teams.slice(0, 5));

  let newName = $state("");
  let inviteCode = $state("");

  function create(e: SubmitEvent) {
    e.preventDefault();
    oncreate(newName);
  }

  function join(e: SubmitEvent) {
    e.preventDefault();
    onjoin(inviteCode);
  }
</script>

<div class="flex-1 overflow-y-auto flex flex-col items-center justify-center gap-6 px-6 py-8">
  <div class="flex gap-6">
    <div class="w-72 p-7 card">
      <div class="text-2xs tracking-[0.14em] text-text/30 mb-1">CREATE</div>
      <div class="text-body text-text/60 mb-5">Start a new team and invite others.</div>
      <form onsubmit={create} class="flex flex-col gap-2.5">
        <input type="text" placeholder="Team name" autocomplete="off" bind:value={newName} class="field" />
        <button type="submit" class="btn-primary">Create</button>
        <div class="text-label text-wrong min-h-4">{error}</div>
      </form>
    </div>

    <div class="flex flex-col items-center justify-center gap-2">
      <div class="w-px h-12 bg-text/8"></div>
      <span class="text-2xs text-text/20 tracking-[0.1em]">OR</span>
      <div class="w-px h-12 bg-text/8"></div>
    </div>

    <div class="w-72 p-7 card">
      <div class="text-2xs tracking-[0.14em] text-text/30 mb-1">JOIN</div>
      <div class="text-body text-text/60 mb-5">Enter an invite code from a teammate.</div>
      <form onsubmit={join} class="flex flex-col gap-2.5">
        <input type="text" placeholder="Invite code" autocomplete="off" bind:value={inviteCode} class="field" />
        <button type="submit" class="btn-primary">Join</button>
      </form>
    </div>
  </div>

  <section class="card w-full max-w-[38.5rem] overflow-hidden">
    <div class="flex items-center justify-between px-5 pt-4 pb-3">
      <div class="card-title">Top teams</div>
      <a
        href="/teams/scout"
        class="inline-flex items-center gap-1.5 text-label text-text/40 no-underline transition-colors duration-100
          hover:text-accent"
      >
        <Telescope size="0.75rem" />
        Scout teams
        <ArrowRight size="0.6875rem" />
      </a>
    </div>
    {#each topTeams as team (team.id)}
      <a
        href="/teams/scout?team={team.id}"
        class="flex items-center gap-3 px-5 py-2.5 border-t border-text/5 no-underline transition-colors
          duration-100 hover:bg-text/3"
      >
        <span class="w-6 text-label font-bold text-text/35 tabular-nums">#{team.rank}</span>
        <Avatar name={team.name} size="sm" />
        <span class="flex-1 min-w-0 truncate text-body text-muted-text">{team.name}</span>
        <span class="inline-flex items-center gap-1 text-label text-text/35">
          <Users size="0.6875rem" />
          {team.member_count}
        </span>
        <span class="w-12 text-right text-body font-bold text-pts tabular-nums">{team.score}</span>
      </a>
    {:else}
      <div class="px-5 py-6 border-t border-text/5 text-center text-xs text-text/30">No teams yet. Be the first.</div>
    {/each}
  </section>
</div>
