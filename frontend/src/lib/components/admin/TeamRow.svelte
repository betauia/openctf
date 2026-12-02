<script lang="ts">
  import CopyButton from "#components/CopyButton.svelte";
  import Avatar from "#components/ui/Avatar.svelte";
  import Tag from "#components/ui/Tag.svelte";
  import type { AdminTeam } from "#library/types.js";
  import SwapIcon from "#components/ui/SwapIcon.svelte";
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
    class={["icon-btn disabled:cursor-wait", danger && "hover:not-disabled:text-wrong hover:not-disabled:bg-wrong/10"]}
  >
    <SwapIcon icon={Icon} size="0.8125rem" />
  </button>
{/snippet}

<div class="flex flex-wrap items-center gap-4 px-5 py-3 border-t border-text/5">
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
          class="field flex-1 min-w-0 max-w-56 h-6 px-2 py-0 text-body font-medium text-text"
        />
        <button type="submit" class="btn-primary h-6 px-2.5 text-label"> Save </button>
        <button type="button" onclick={() => (renaming = false)} class="shrink-0 text-label text-dim hover:text-text">
          Cancel
        </button>
      </form>
    {:else}
      <div class="flex items-center gap-2 h-6">
        <a href="/teams/scout?team={team.id}" class="text-body font-medium text-muted-text truncate hover:text-accent">
          {team.name}
        </a>
        {#if team.banned}
          <Tag label="banned" tone="wrong" />
        {/if}
        {#if team.hidden}
          <Tag label="hidden" tone="muted" />
        {/if}
      </div>
    {/if}
    <div class="text-label text-dim mt-0.5">
      {team.member_count}
      {team.member_count === 1 ? "member" : "members"}
    </div>
  </div>

  {#if team.invite_code}
    <div class="hidden md:flex items-center gap-1.5 shrink-0 text-dim">
      <span class="font-mono text-2xs select-all">{team.invite_code}</span>
      <CopyButton text={team.invite_code} size="0.75rem" title="Copy invite code" class="icon-btn" />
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
