<script lang="ts">
  import CopyButton from "#components/CopyButton.svelte";
  import Avatar from "#components/ui/Avatar.svelte";
  import type { AdminTeam } from "#library/types.js";
  import { Ban, Eye, EyeOff, Pencil, ShieldCheck, Trash2 } from "lucide-svelte";

  type Props = {
    team: AdminTeam;
    busy: boolean;
    onupdate: (body: { name?: string; banned?: boolean; hidden?: boolean }) => void;
    ondelete: () => void;
  };
  let { team, busy, onupdate, ondelete }: Props = $props();

  let renaming = $state(false);
  let renameTo = $state("");

  function startRename() {
    renameTo = team.name;
    renaming = true;
  }

  function submitRename(e: SubmitEvent) {
    e.preventDefault();
    renaming = false;
    const name = renameTo.trim();
    if (name && name !== team.name) onupdate({ name });
  }

  function cancelOnEscape(e: KeyboardEvent) {
    if (e.key === "Escape") renaming = false;
  }

  function toggleHidden() {
    onupdate({ hidden: !team.hidden });
  }

  function toggleBanned() {
    onupdate({ banned: !team.banned });
  }

  function remove() {
    if (confirm(`Permanently delete ${team.name}? Its members will be left without a team.`)) ondelete();
  }
</script>

{#snippet action(title: string, Icon: typeof Pencil, onclick: () => void, danger = false)}
  <button
    {onclick}
    disabled={busy}
    {title}
    aria-label="{title} {team.name}"
    class={[
      "flex items-center justify-center w-7 h-7 rounded bg-transparent border-none text-text/40",
      "cursor-pointer transition-colors duration-100 disabled:cursor-wait",
      danger ? "hover:text-wrong hover:bg-wrong/10" : "hover:text-text hover:bg-text/5",
    ]}
  >
    <Icon size="0.8125rem" />
  </button>
{/snippet}

<div class={["flex flex-wrap items-center gap-4 px-5 py-3 border-t border-text/5", busy && "opacity-50"]}>
  <Avatar name={team.name} size="lg" />

  <div class="flex-1 min-w-48">
    {#if renaming}
      <form onsubmit={submitRename} class="flex items-center gap-2 h-6">
        <input
          bind:value={renameTo}
          autocomplete="off"
          maxlength="32"
          aria-label="New name for {team.name}"
          onkeydown={cancelOnEscape}
          class="flex-1 min-w-0 max-w-56 h-6 px-2 py-0 rounded bg-background border border-text/10 outline-none
            text-body font-medium text-text focus:border-accent/50"
        />
        <button
          type="submit"
          class="shrink-0 h-6 px-2.5 py-0 rounded border-none bg-accent text-label font-bold tracking-[0.08em]
            text-white cursor-pointer hover:bg-accent-dark"
        >
          Save
        </button>
        <button
          type="button"
          onclick={() => (renaming = false)}
          class="shrink-0 bg-transparent border-none text-label text-text/40 cursor-pointer hover:text-text"
        >
          Cancel
        </button>
      </form>
    {:else}
      <div class="flex items-center gap-2 h-6">
        <a
          href="/teams/scout?team={team.id}"
          class="text-body font-medium text-muted-text truncate no-underline hover:text-accent"
        >
          {team.name}
        </a>
        {#if team.banned}
          <span class="text-3xs tracking-[0.1em] text-wrong bg-wrong/10 border border-wrong/30 py-px px-1.5">
            banned
          </span>
        {/if}
        {#if team.hidden}
          <span class="text-3xs tracking-[0.1em] text-text/50 bg-text/5 border border-text/15 py-px px-1.5">
            hidden
          </span>
        {/if}
      </div>
    {/if}
    <div class="text-label text-text/30 mt-0.5">
      {team.member_count}
      {team.member_count === 1 ? "member" : "members"}
    </div>
  </div>

  {#if team.invite_code}
    <div class="hidden md:flex items-center gap-1.5 shrink-0 text-text/40">
      <span class="font-mono text-2xs select-all">{team.invite_code}</span>
      <CopyButton
        text={team.invite_code}
        size="0.75rem"
        title="Copy invite code"
        class="flex items-center justify-center shrink-0 w-6 h-6 rounded bg-transparent border-none text-text/40
          cursor-pointer hover:text-text hover:bg-text/5"
      />
    </div>
  {/if}

  <div class="w-16 text-right text-body font-bold text-pts tabular-nums">
    {team.score}
  </div>

  <div class="flex items-center gap-1">
    {@render action("Rename", Pencil, startRename)}
    {@render action(team.hidden ? "Unhide" : "Hide", team.hidden ? Eye : EyeOff, toggleHidden)}
    {@render action(team.banned ? "Unban" : "Ban", team.banned ? ShieldCheck : Ban, toggleBanned, true)}
    {@render action("Delete", Trash2, remove, true)}
  </div>
</div>
