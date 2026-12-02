<script lang="ts">
  import Avatar from "#components/ui/Avatar.svelte";
  import Tag from "#components/ui/Tag.svelte";
  import type { Member } from "#library/types.js";
  import { Crown, UserPlus, X } from "lucide-svelte";

  type Props = {
    members: Member[];
    teamScore: number;
    meId: string;
    captainId: string | null;
    maxTeamSize?: number | null;
    onselect: (member: Member) => void;
    onkick?: (member: Member) => void;
    oncaptain?: (member: Member) => void;
  };
  let { members, teamScore, meId, captainId, maxTeamSize = null, onselect, onkick, oncaptain }: Props = $props();

  let openSlots = $derived(maxTeamSize ? Math.max(0, maxTeamSize - members.length) : 0);

  function selectOnEnter(e: KeyboardEvent, member: Member) {
    if (e.key === "Enter" && e.target === e.currentTarget) onselect(member);
  }

  function makeCaptain(e: MouseEvent, member: Member) {
    e.stopPropagation();
    if (confirm(`Make ${member.username} captain? You will lose captain rights.`)) oncaptain?.(member);
  }

  function kick(e: MouseEvent, member: Member) {
    e.stopPropagation();
    if (confirm(`Remove ${member.username} from the team?`)) onkick?.(member);
  }
</script>

<section class="card overflow-hidden">
  <div class="flex items-center justify-between px-5 pt-4 pb-3">
    <div class="card-title">Members</div>
    <div class="text-label text-dim tabular-nums">
      {members.length}{maxTeamSize ? ` / ${maxTeamSize}` : ""}
    </div>
  </div>

  {#each members as member (member.id)}
    {@const share = teamScore ? Math.round((member.score / teamScore) * 100) : 0}
    {@const isMe = member.id === meId}
    <div
      role="button"
      tabindex="0"
      onclick={() => onselect(member)}
      onkeydown={(e) => selectOnEnter(e, member)}
      class="group flex items-center gap-4 px-5 py-3 border-t border-text/5
        transition-colors hover:bg-text/3"
    >
      <Avatar name={member.username} size="lg" />

      <div class="flex-1 min-w-0">
        <div class="flex items-center gap-2">
          <span class="text-body font-medium text-muted-text truncate">
            {member.username}
          </span>
          {#if member.id === captainId}
            <Tag label="captain" tone="pts" Icon={Crown} />
          {/if}
          {#if isMe}
            <Tag label="you" />
          {/if}
        </div>
        <div class="text-label text-dim mt-0.5">
          {member.solves}
          {member.solves === 1 ? "solve" : "solves"}
        </div>
      </div>

      <div class="hidden sm:flex items-center gap-2.5 w-40">
        <div class="flex-1 h-1 rounded-full bg-background overflow-hidden">
          <div class="h-full rounded-full bg-accent" style="width: {share}%"></div>
        </div>
        <span class="text-2xs text-dim w-8 text-right tabular-nums">
          {share}%
        </span>
      </div>

      <div class="w-14 text-right text-body font-bold text-pts tabular-nums">
        {member.score}
      </div>

      {#if (onkick || oncaptain) && members.length > 1}
        <div class="flex items-center gap-1 w-24 justify-end">
          {#if !isMe}
            {#if oncaptain}
              <button
                onclick={(e) => makeCaptain(e, member)}
                title="Make captain"
                aria-label="Make {member.username} captain"
                class="icon-btn transition-all opacity-0 group-hover:opacity-100 focus:opacity-100 hover:not-disabled:text-pts
                  hover:not-disabled:bg-pts/10"
              >
                <Crown size="0.8125rem" />
              </button>
            {/if}
            {#if onkick}
              <button
                onclick={(e) => kick(e, member)}
                title="Remove from team"
                aria-label="Remove {member.username}"
                class="icon-btn transition-all opacity-0 group-hover:opacity-100 focus:opacity-100 hover:not-disabled:text-wrong
                  hover:not-disabled:bg-wrong/10"
              >
                <X size="0.875rem" />
              </button>
            {/if}
          {/if}
        </div>
      {/if}
    </div>
  {/each}

  {#each { length: openSlots } as _, i (i)}
    <div class="flex items-center gap-4 px-5 py-3 border-t border-text/5">
      <div
        class="w-9 h-9 rounded-md border border-dashed border-text/15 flex items-center justify-center
          text-faint shrink-0"
      >
        <UserPlus size="0.875rem" />
      </div>
      <span class="text-body text-faint">Open slot</span>
    </div>
  {/each}
</section>
