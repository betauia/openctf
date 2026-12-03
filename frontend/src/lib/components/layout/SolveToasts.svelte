<script lang="ts">
  import { fly } from "svelte/transition";
  import Avatar from "#components/ui/Avatar.svelte";
  import { challengesHref } from "#library/challenges/filters.js";
  import type { SolveEvent } from "#library/types.js";

  export type Toast = SolveEvent & { key: number };

  let { toasts, userId }: { toasts: Toast[]; userId: string | undefined } = $props();
</script>

<div class="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 w-[20rem] max-w-[calc(100vw-2rem)] pointer-events-none">
  {#each toasts as toast (toast.key)}
    {@const mine = toast.user_id === userId}
    <div
      transition:fly={{ x: 24, duration: 200 }}
      class={[
        "relative pointer-events-auto flex items-center gap-3 rounded-lg bg-elevated border py-2.5 px-3",
        mine ? "border-accent/50" : "border-text/10",
      ]}
    >
      <Avatar name={toast.username} size="md" />
      <div class="flex-1 min-w-0">
        <div class="text-xs text-muted-text truncate">
          <a href="/teams?member={toast.user_id}" class="relative z-10 font-semibold text-text hover:text-accent">
            {mine ? "You" : toast.username}
          </a>
          solved
          <a
            href={challengesHref({ open: toast.challenge_id })}
            class="cat-{toast.category} px-1 after:absolute after:inset-0"
          >
            {toast.challenge}
          </a>
        </div>
        {#if toast.team}
          <div class="text-label text-dim truncate">{toast.team}</div>
        {/if}
      </div>
      <span class="text-xs font-bold text-pts tabular-nums shrink-0">
        +{toast.points}
      </span>
    </div>
  {/each}
</div>
