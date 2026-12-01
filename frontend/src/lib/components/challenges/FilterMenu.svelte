<script lang="ts">
  import AuthorSelect from "#components/challenges/AuthorSelect.svelte";
  import { DIFFICULTIES } from "#library/filters.js";
  import type { ChallengeFilter } from "#library/filters.js";
  import type { Challenge } from "#library/types.js";
  import { formatLabel } from "#library/utils.js";
  import { Check, SlidersHorizontal } from "lucide-svelte";

  let {
    challenges,
    filter,
    shown,
    onchange,
  }: {
    challenges: Challenge[];
    filter: ChallengeFilter;
    shown: number;
    onchange: (filter: ChallengeFilter) => void;
  } = $props();

  const STATUSES = [
    { value: null, label: "All" },
    { value: "unsolved", label: "Unsolved" },
    { value: "solved", label: "Solved" },
  ];

  let open = $state(false);
  let root: HTMLElement;

  let difficulties = $derived(
    [...new Set(challenges.map((c) => c.difficulty.toLowerCase()))].sort(
      (a, b) => DIFFICULTIES.indexOf(a) - DIFFICULTIES.indexOf(b),
    ),
  );
  let authors = $derived([...new Set(challenges.flatMap((c) => (c.author ? [c.author] : [])))].sort());
  let activeCount = $derived(
    [
      filter.author,
      filter.diff?.length,
      filter.status,
      filter.min != null || filter.max != null,
      filter.fresh,
      filter.remote,
      filter.files,
    ].filter(Boolean).length,
  );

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

  function closeOnOutsideClick(event: MouseEvent) {
    if (open && !root.contains(event.target as Node)) open = false;
  }

  function closeOnEscape(event: KeyboardEvent) {
    if (open && event.key === "Escape") open = false;
  }
</script>

<svelte:window onclick={closeOnOutsideClick} onkeydown={closeOnEscape} />

{#snippet toggle(label: string, checked: boolean | undefined, patch: (on: boolean) => ChallengeFilter)}
  <button
    onclick={() => patchFilter(patch(!checked))}
    role="checkbox"
    aria-checked={!!checked}
    class="flex items-center gap-2.5 w-full py-1.5 px-2 -mx-2 rounded-md bg-transparent border-none text-left
      text-xs cursor-pointer transition-colors duration-100 hover:bg-text/4
      {checked ? 'text-text' : 'text-text/55 hover:text-text/80'}"
  >
    <span
      class="flex items-center justify-center w-3.5 h-3.5 shrink-0 rounded-[0.25rem] border transition-colors
        duration-100 {checked ? 'bg-accent border-accent text-white' : 'bg-background border-text/15'}"
    >
      {#if checked}<Check size="0.625rem" strokeWidth={3} />{/if}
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

<div bind:this={root} class="relative">
  <button
    onclick={() => (open = !open)}
    aria-label="Filters"
    aria-expanded={open}
    class="relative flex items-center justify-center w-[2.125rem] h-[2.125rem] rounded-md bg-background border
      cursor-pointer transition-colors duration-100
      {open || activeCount ? 'border-accent/60 text-accent' : 'border-text/10 text-text/40 hover:text-text/70'}"
  >
    <SlidersHorizontal size="0.875rem" />
    {#if activeCount}
      <span
        class="absolute -top-1.5 -right-1.5 min-w-4 h-4 px-1 rounded-full bg-accent text-white text-4xs font-bold
          flex items-center justify-center tabular-nums"
      >
        {activeCount}
      </span>
    {/if}
  </button>

  {#if open}
    <div
      class="absolute left-0 top-full mt-2 z-40 w-[19rem] rounded-lg bg-elevated border border-text/10
        shadow-lg shadow-black/30 text-muted-text"
    >
      <div class="flex flex-col gap-4 p-4">
        <section>
          <div class="mb-2 text-label text-text/40">Status</div>
          <div class="grid grid-cols-3 gap-1 p-0.5 rounded-md bg-background border border-text/8">
            {#each STATUSES as status (status.label)}
              {@const selected = (filter.status ?? null) === status.value}
              <button
                onclick={() => patchFilter({ status: status.value })}
                aria-pressed={selected}
                class="py-1 rounded text-xs border-none cursor-pointer transition-colors duration-100
                  {selected ? 'bg-accent/15 text-text' : 'bg-transparent text-text/45 hover:text-text/75'}"
              >
                {status.label}
              </button>
            {/each}
          </div>
        </section>

        <section>
          <div class="mb-2 text-label text-text/40">Difficulty</div>
          <div class="flex flex-wrap gap-1.5">
            {#each difficulties as difficulty (difficulty)}
              {@const on = filter.diff?.includes(difficulty)}
              <button
                onclick={() => toggleDiff(difficulty)}
                aria-pressed={on}
                class="py-0.5 px-2 text-2xs tracking-[0.07em] cursor-pointer diff-{difficulty} transition-opacity
                  duration-100 {on ? 'opacity-100 outline-1 outline-current' : 'opacity-45 hover:opacity-80'}"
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
          <div class="mb-2 text-label text-text/40">Points</div>
          <div class="flex items-center gap-2">
            {@render pointsInput("min", "Min", "Minimum points")}
            <span class="text-text/30">–</span>
            {@render pointsInput("max", "Max", "Maximum points")}
          </div>
        </section>

        <section class="flex flex-col">
          <div class="mb-1 text-label text-text/40">Other</div>
          {@render toggle("Nobody has solved it yet", filter.fresh, (on) => ({ fresh: on }))}
          {@render toggle("Needs a connection", filter.remote, (on) => ({ remote: on }))}
          {@render toggle("Has files to download", filter.files, (on) => ({ files: on }))}
        </section>
      </div>

      <div class="flex items-center justify-between px-4 py-2.5 border-t border-text/8">
        <span class="text-label text-text/40 tabular-nums">{shown} of {challenges.length} challenges</span>
        <button
          onclick={() => onchange({ cat: filter.cat })}
          disabled={!activeCount}
          class="bg-transparent border-none p-0 text-label text-accent cursor-pointer disabled:text-text/20
            disabled:cursor-default"
        >
          Clear filters
        </button>
      </div>
    </div>
  {/if}
</div>
