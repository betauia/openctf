<script lang="ts">
  import { CATEGORY_ICONS } from "#library/categories.js";
  import type { ChallengeFilter } from "#library/filters.js";
  import type { Challenge } from "#library/types.js";
  import { formatLabel } from "#library/utils.js";
  import { Check, User, Users, X } from "lucide-svelte";

  let {
    challenge,
    solved,
    tab = $bindable(),
    onclose,
    onfilter,
  }: {
    challenge: Challenge;
    solved: boolean;
    tab: "overview" | "solves";
    onclose: () => void;
    onfilter: (filter: ChallengeFilter) => void;
  } = $props();

  const TABS = [
    { id: "overview", label: "Overview" },
    { id: "solves", label: "Solves" },
  ] as const;

  let catColor = $derived(`var(--cat-${challenge.category}, var(--muted-text))`);
  let diffColor = $derived(`var(--diff-${challenge.difficulty.toLowerCase()}, var(--muted-text))`);
  let CatIcon = $derived(CATEGORY_ICONS[challenge.category]);
</script>

<div class="shrink-0 px-6 pt-5 pb-4 bg-elevated border-b border-text/6">
  <div class="flex items-start gap-2">
    <h2 class="flex-1 min-w-0 m-0 text-xl font-bold leading-tight text-text">
      {challenge.title}
    </h2>
    {#if solved}
      <span class="pill gap-1 shrink-0 font-medium text-correct bg-correct/10 border-correct/25">
        <Check size="0.75rem" />
        Solved
      </span>
    {/if}
    <button
      onclick={onclose}
      aria-label="Close"
      class="shrink-0 flex items-center justify-center w-7 h-7 -mt-0.5 -mr-1.5 rounded-md border-none bg-transparent
        text-text/30 cursor-pointer transition-colors duration-100 hover:text-text hover:bg-text/6"
    >
      <X size="1rem" />
    </button>
  </div>

  <div class="flex flex-wrap items-center gap-2 mt-3">
    <button
      onclick={() => onfilter({ cat: challenge.category })}
      title="Show all {formatLabel(challenge.category)} challenges"
      class="pill font-medium cursor-pointer transition-opacity duration-100 hover:opacity-75"
      style="color:{catColor};
        background:color-mix(in srgb, {catColor} 12%, transparent);
        border-color:color-mix(in srgb, {catColor} 28%, transparent)"
    >
      {#if CatIcon}<CatIcon size="0.75rem" />{/if}
      {formatLabel(challenge.category)}
    </button>
    <span class="pill font-bold text-pts bg-pts/8 border-pts/20 tabular-nums">
      {challenge.points} pts
    </span>
    <button
      onclick={() => onfilter({ diff: [challenge.difficulty.toLowerCase()] })}
      title="Show all {formatLabel(challenge.difficulty)} challenges"
      class="pill font-medium cursor-pointer transition-opacity duration-100 hover:opacity-75"
      style="color:{diffColor};
        background:color-mix(in srgb, {diffColor} 10%, transparent);
        border-color:color-mix(in srgb, {diffColor} 25%, transparent)"
    >
      {formatLabel(challenge.difficulty)}
    </button>
    {#if challenge.author}
      <button
        onclick={() => onfilter({ author: challenge.author })}
        title="Show challenges by {challenge.author}"
        class="pill text-text/60 cursor-pointer transition-colors duration-100 hover:text-text hover:border-text/20"
      >
        <User size="0.6875rem" />
        {challenge.author}
      </button>
    {/if}
    <button
      onclick={() => (tab = "solves")}
      class="pill text-text/60 cursor-pointer transition-colors duration-100 hover:text-text hover:border-text/20"
    >
      <Users size="0.6875rem" />
      {challenge.solves}
      {challenge.solves === 1 ? "solve" : "solves"}
    </button>
  </div>

  <div class="flex items-center gap-1 mt-4">
    {#each TABS as { id, label } (id)}
      <button
        onclick={() => (tab = id)}
        class="flex items-center px-3 py-1 rounded-full border-none text-label tracking-[0.08em]
          cursor-pointer transition-colors duration-100
          {tab === id ? 'text-text bg-accent/15' : 'text-text/40 bg-transparent hover:text-text/70'}"
      >
        {label}
      </button>
    {/each}
  </div>
</div>
