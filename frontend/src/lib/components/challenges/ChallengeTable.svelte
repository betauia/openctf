<script lang="ts">
  import CategoryBadge from "#components/ui/CategoryBadge.svelte";
  import { DIFFICULTIES } from "#library/filters.js";
  import type { ChallengeFilter } from "#library/filters.js";
  import type { Challenge } from "#library/types.js";
  import { formatLabel, pad2 } from "#library/utils.js";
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

  function filterFromCell(event: MouseEvent, filter: ChallengeFilter) {
    event.stopPropagation();
    onfilter(filter);
  }

  function showSolves(event: MouseEvent, challenge: Challenge) {
    event.stopPropagation();
    onsolves(challenge);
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

<div class="flex-1 min-h-0 overflow-auto p-2 sm:p-4">
  {#if rows.length === 0}
    <div class="empty">No challenges available</div>
  {:else}
    <table class="w-full min-w-[40rem] border-separate border-spacing-x-0 border-spacing-y-0.5">
      <thead>
        <tr class="border-b border-border-subtle">
          {#each COLUMNS as { key, label }, i (key)}
            {@const active = sort.key === key && !(key === "n" && !sort.desc)}
            {@const Icon = !active ? ArrowUpDown : sort.desc ? ArrowDown : ArrowUp}
            <th
              class={["th", i === 1 ? "text-left w-[40%]" : "text-center"]}
              aria-sort={sort.key === key ? (sort.desc ? "descending" : "ascending") : "none"}
            >
              <button onclick={() => sortBy(key)} class="group relative inline-flex items-center cursor-pointer p-0">
                {label}
                <Icon
                  size="0.6875rem"
                  class="absolute left-full ml-1 transition-opacity duration-100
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
        {#snippet row(challenge: Row, isSolved: boolean)}
          <tr
            onclick={() => onselect(challenge)}
            class={[
              "cursor-pointer [&>td]:bg-elevated [&>td]:transition-colors [&>td]:duration-100",
              "hover:[&>td]:bg-[color-mix(in_srgb,var(--elevated-color)_85%,white)]",
              isSolved && "opacity-50",
            ]}
          >
            <td
              class={["td text-label text-center w-9", !isSolved && "text-text/18"]}
              style:color={isSolved ? "var(--diff-easy)" : undefined}
            >
              {pad2(challenge.n)}
            </td>
            <td class="td text-body text-muted-text font-medium">{challenge.title}</td>
            <td class="td text-center">
              <button
                onclick={(e) => filterFromCell(e, { cat: challenge.category })}
                title="Show all {formatLabel(challenge.category)} challenges"
                class="p-0 bg-transparent border-none cursor-pointer transition-opacity duration-100 hover:opacity-75"
              >
                <CategoryBadge category={challenge.category} icon />
              </button>
            </td>
            <td class="td text-center">
              <button
                onclick={(e) => showSolves(e, challenge)}
                title="See who solved {challenge.title}"
                class="px-1.5 py-0.5 rounded bg-transparent border-none text-xs text-text/45 tabular-nums cursor-pointer
                  transition-colors duration-100 hover:text-text hover:bg-text/6"
              >
                {challenge.solves}
              </button>
            </td>
            <td class="td text-body font-bold text-pts text-center">
              {challenge.points}
            </td>
            <td class="td text-center">
              <button
                onclick={(e) => filterFromCell(e, { diff: [challenge.difficulty.toLowerCase()] })}
                title="Show all {formatLabel(challenge.difficulty)} challenges"
                class="inline-flex items-center gap-1 py-0.5 px-1.75 border-none text-2xs tracking-[0.07em]
                  cursor-pointer transition-opacity duration-100 hover:opacity-75
                  diff-{challenge.difficulty.toLowerCase()}"
              >
                {formatLabel(challenge.difficulty)}
              </button>
            </td>
          </tr>
        {/snippet}

        {#each unsolvedRows as challenge (challenge.id)}
          {@render row(challenge, false)}
        {/each}

        {#if solvedRows.length > 0}
          <tr>
            <td colspan="6" class="p-0 border-t border-b border-correct/18 bg-correct/6">
              <button
                onclick={toggleCollapsed}
                class="flex items-center gap-1.5 bg-transparent border-none cursor-pointer
                  text-2xs tracking-[0.1em] py-1.5 px-3 w-full"
                style:color="var(--diff-easy)"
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
            {#each solvedRows as challenge (challenge.id)}
              {@render row(challenge, true)}
            {/each}
          {/if}
        {/if}
      </tbody>
    </table>
  {/if}
</div>
