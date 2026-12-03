<script lang="ts">
  import { scale } from "svelte/transition";
  import AuthorSelect from "#components/challenges/AuthorSelect.svelte";
  import SegmentedControl from "#components/ui/SegmentedControl.svelte";
  import { DIFFICULTIES } from "#library/challenges/filters.js";
  import type { ChallengeFilter } from "#library/challenges/filters.js";
  import type { Challenge } from "#library/types.js";
  import { formatLabel } from "#library/utils.js";
  import { Check } from "lucide-svelte";

  type Props = {
    challenges: Challenge[];
    filter: ChallengeFilter;
    shown: number;
    activeCount: number;
    keepCategory: boolean;
    onchange: (filter: ChallengeFilter) => void;
  };
  let { challenges, filter, shown, activeCount, keepCategory, onchange }: Props = $props();

  const STATUSES = [
    { value: null, label: "All" },
    { value: "unsolved", label: "Unsolved" },
    { value: "solved", label: "Solved" },
  ];

  let difficulties = $derived(
    [...new Set(challenges.map((c) => c.difficulty.toLowerCase()))].sort(
      (a, b) => DIFFICULTIES.indexOf(a) - DIFFICULTIES.indexOf(b),
    ),
  );
  let authors = $derived([...new Set(challenges.flatMap((c) => (c.author ? [c.author] : [])))].sort());

  function patchFilter(patch: ChallengeFilter) {
    onchange({ ...filter, ...patch });
  }

  function parsePoints(value: string) {
    return value === "" ? null : Number(value);
  }

  function toggleDiff(difficulty: string) {
    const current = filter.diff ?? [];
    patchFilter({
      diff: current.includes(difficulty) ? current.filter((d) => d !== difficulty) : [...current, difficulty],
    });
  }
</script>

{#snippet toggle(label: string, checked: boolean | undefined, patch: (on: boolean) => ChallengeFilter)}
  <button
    onclick={() => patchFilter(patch(!checked))}
    role="checkbox"
    aria-checked={!!checked}
    class="flex items-center gap-2.5 w-full py-1.5 px-2 -mx-2 rounded-md text-left
      text-xs transition-colors hover:bg-text/4
      {checked ? 'text-text' : 'text-subtle hover:text-strong'}"
  >
    <span
      class="flex items-center justify-center w-3.5 h-3.5 shrink-0 rounded-[0.25rem] border transition-colors
         {checked ? 'bg-accent border-accent text-white' : 'bg-background border-text/15'}"
    >
      {#if checked}<span class="inline-flex" in:scale={{ start: 0.5, duration: 150 }}>
          <Check size="0.625rem" strokeWidth={3} />
        </span>{/if}
    </span>
    {label}
  </button>
{/snippet}

{#snippet pointsInput(bound: "min" | "max", placeholder: string, label: string)}
  <input
    type="number"
    min="0"
    {placeholder}
    aria-label={label}
    value={filter[bound] ?? ""}
    oninput={(e) => patchFilter({ [bound]: parsePoints(e.currentTarget.value) })}
    class="w-full min-w-0 h-8 px-2 rounded-md bg-background border border-text/10 text-xs text-muted-text
      outline-none focus:border-accent/60 [appearance:textfield]
      [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
  />
{/snippet}

<div
  role="dialog"
  aria-label="Filter options"
  class="absolute left-0 top-full mt-2 z-40 w-[19rem] rounded-lg bg-elevated border border-text/10
    shadow-lg shadow-black/30 text-muted-text"
>
  <div class="flex flex-col gap-4 p-4">
    <section>
      <div class="mb-2 text-label text-dim">Status</div>
      <SegmentedControl
        options={STATUSES}
        value={filter.status ?? null}
        onchange={(status) => patchFilter({ status })}
      />
    </section>

    <section>
      <div class="mb-2 text-label text-dim">Difficulty</div>
      <div class="flex flex-wrap gap-1.5">
        {#each difficulties as difficulty (difficulty)}
          {@const on = filter.diff?.includes(difficulty)}
          <button
            onclick={() => toggleDiff(difficulty)}
            aria-pressed={on}
            class="py-0.5 px-2 text-2xs tracking-caps diff-{difficulty} transition-opacity
               {on ? 'opacity-100 outline-1 outline-current' : 'opacity-45 hover:opacity-80'}"
          >
            {formatLabel(difficulty)}
          </button>
        {/each}
      </div>
    </section>

    <section>
      <AuthorSelect {authors} selected={filter.author ?? null} onselect={(author) => patchFilter({ author })} />
    </section>

    <section>
      <div class="mb-2 text-label text-dim">Points</div>
      <div class="flex items-center gap-2">
        {@render pointsInput("min", "Min", "Minimum points")}
        <span class="text-dim">–</span>
        {@render pointsInput("max", "Max", "Maximum points")}
      </div>
    </section>

    <section class="flex flex-col">
      <div class="mb-1 text-label text-dim">Other</div>
      {@render toggle("Nobody has solved it yet", filter.fresh, (on) => ({ fresh: on }))}
      {@render toggle("Needs a connection", filter.remote, (on) => ({ remote: on }))}
      {@render toggle("Has files to download", filter.files, (on) => ({ files: on }))}
    </section>
  </div>

  <div class="flex items-center justify-between px-4 py-2.5 border-t border-text/8">
    <span class="text-label text-dim tabular-nums">{shown} of {challenges.length} challenges</span>
    <button
      onclick={() => onchange(keepCategory ? { cat: filter.cat } : {})}
      disabled={!activeCount}
      class="text-label text-accent disabled:text-faint
        disabled:cursor-default"
    >
      Clear filters
    </button>
  </div>
</div>
