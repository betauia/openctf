<script lang="ts">
  import ChallengeRow from "#components/challenges/ChallengeRow.svelte";
  import SwapIcon from "#components/ui/SwapIcon.svelte";
  import { DIFFICULTIES } from "#library/challenges/filters.js";
  import type { ChallengeFilter } from "#library/challenges/filters.js";
  import type { Challenge } from "#library/types.js";
  import { ArrowDown, ArrowUp, ArrowUpDown, ChevronDown } from "lucide-svelte";

  type Row = Challenge & { n: number };

  let {
    rows,
    solved,
    onselect,
    onfilter,
    onsolves,
  }: {
    rows: Row[];
    solved: Set<string>;
    onselect: (challenge: Challenge) => void;
    onfilter: (filter: ChallengeFilter) => void;
    onsolves: (challenge: Challenge) => void;
  } = $props();

  const COLLAPSE_KEY = "openctf_solved_collapsed";
  const COLUMNS = [
    { key: "n", label: "#" },
    { key: "title", label: "Challenges" },
    { key: "category", label: "Category" },
    { key: "solves", label: "Solves" },
    { key: "points", label: "Points" },
    { key: "difficulty", label: "Difficulty" },
  ] as const;

  type SortKey = (typeof COLUMNS)[number]["key"];

  let collapsed = $state(loadCollapsed());
  let sort = $state<{ key: SortKey; desc: boolean }>({ key: "n", desc: false });

  let sorted = $derived(rows.toSorted(compareRows));
  let unsolvedRows = $derived(sorted.filter((c) => !solved.has(c.id)));
  let solvedRows = $derived(sorted.filter((c) => solved.has(c.id)));

  function sortValue(challenge: Row, key: SortKey) {
    return key === "difficulty" ? DIFFICULTIES.indexOf(challenge.difficulty.toLowerCase()) : challenge[key];
  }

  function compareRows(first: Row, second: Row) {
    const firstValue = sortValue(first, sort.key);
    const secondValue = sortValue(second, sort.key);
    const order =
      typeof firstValue === "string"
        ? firstValue.localeCompare(secondValue as string)
        : firstValue - (secondValue as number);
    return sort.desc ? -order : order;
  }

  function sortBy(key: SortKey) {
    sort = { key, desc: sort.key === key && !sort.desc };
  }

  function loadCollapsed() {
    try {
      return localStorage.getItem(COLLAPSE_KEY) === "true";
    } catch {
      return false;
    }
  }

  function toggleCollapsed() {
    collapsed = !collapsed;
    try {
      localStorage.setItem(COLLAPSE_KEY, String(collapsed));
    } catch {}
  }
</script>

<div class="flex-1 min-h-0 overflow-auto px-4 pt-1 pb-4">
  {#if rows.length === 0}
    <div class="text-center py-20 text-body text-faint">No challenges available</div>
  {:else}
    <table class="w-full min-w-[40rem] border-separate border-spacing-x-0 border-spacing-y-0.5">
      <thead class="sticky top-0 z-10 [&_th]:bg-raised">
        <tr class="border-b border-border-subtle">
          {#each COLUMNS as { key, label }, i (key)}
            {@const active = sort.key === key && !(key === "n" && !sort.desc)}
            {@const Icon = !active ? ArrowUpDown : sort.desc ? ArrowDown : ArrowUp}
            <th
              class={["th", i === 1 ? "text-left w-[40%]" : "text-center"]}
              aria-sort={sort.key === key ? (sort.desc ? "descending" : "ascending") : "none"}
            >
              <button onclick={() => sortBy(key)} class="group relative inline-flex items-center">
                {label}
                <SwapIcon
                  icon={Icon}
                  size="0.6875rem"
                  class="absolute left-full ml-1 transition-opacity
                    {active ? 'opacity-70' : 'opacity-0 group-hover:opacity-70'}"
                />
              </button>
            </th>
          {/each}
        </tr>
      </thead>

      <tbody
        class="[&>tr:first-child>td:first-child]:rounded-tl-lg [&>tr:first-child>td:last-child]:rounded-tr-lg
          [&>tr:last-child>td:first-child]:rounded-bl-lg [&>tr:last-child>td:last-child]:rounded-br-lg"
      >
        {#snippet row(challenge: Row, isSolved: boolean, number: number)}
          <ChallengeRow
            {challenge}
            {number}
            solved={isSolved}
            onselect={() => onselect(challenge)}
            {onfilter}
            onsolves={() => onsolves(challenge)}
          />
        {/snippet}

        {#each unsolvedRows as challenge, i (challenge.id)}
          {@render row(challenge, false, i + 1)}
        {/each}

        {#if solvedRows.length > 0}
          <tr>
            <td colspan="6" class="border-t border-b border-correct/18 bg-correct/6">
              <button
                onclick={toggleCollapsed}
                class="flex items-center gap-1.5 text-2xs tracking-caps py-1.5 px-3 w-full text-[var(--diff-easy)]"
              >
                <ChevronDown
                  size="0.6875rem"
                  strokeWidth={2.5}
                  class="transition-transform duration-150 {collapsed ? '-rotate-90' : ''}"
                />
                Solved
                <span class="text-correct/50">({solvedRows.length})</span>
              </button>
            </td>
          </tr>

          {#if !collapsed}
            {#each solvedRows as challenge, i (challenge.id)}
              {@render row(challenge, true, unsolvedRows.length + i + 1)}
            {/each}
          {/if}
        {/if}
      </tbody>
    </table>
  {/if}
</div>
