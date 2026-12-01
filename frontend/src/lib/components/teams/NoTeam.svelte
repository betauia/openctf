<script lang="ts">
  import { ArrowRight, Telescope } from "lucide-svelte";

  let {
    error,
    oncreate,
    onjoin,
  }: { error: string; oncreate: (name: string) => void; onjoin: (inviteCode: string) => void } = $props();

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

<div class="flex-1 flex flex-col items-center justify-center gap-6 px-6">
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

  <a
    href="/teams/scout"
    class="inline-flex items-center gap-1.5 text-xs text-text/40 no-underline transition-colors
      duration-100 hover:text-text"
  >
    <Telescope size="0.8125rem" />
    Scout other teams first
    <ArrowRight size="0.75rem" />
  </a>
</div>
