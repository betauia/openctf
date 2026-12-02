<script lang="ts">
  import CategoryBadge from "#components/ui/CategoryBadge.svelte";
  import type { ChallengeFilter } from "#library/filters.js";
  import type { Challenge } from "#library/types.js";
  import { formatLabel, pad2 } from "#library/utils.js";

  type Props = {
    challenge: Challenge & { n: number };
    solved: boolean;
    onselect: () => void;
    onfilter: (filter: ChallengeFilter) => void;
    onsolves: () => void;
  };
  let { challenge, solved, onselect, onfilter, onsolves }: Props = $props();

  let difficulty = $derived(challenge.difficulty.toLowerCase());

  function filterFromCell(event: MouseEvent, filter: ChallengeFilter) {
    event.stopPropagation();
    onfilter(filter);
  }

  function showSolves(event: MouseEvent) {
    event.stopPropagation();
    onsolves();
  }
</script>

<tr
  onclick={onselect}
  class={[
    "cursor-pointer [&>td]:bg-elevated [&>td]:transition-colors",
    "hover:[&>td]:bg-[color-mix(in_srgb,var(--elevated-color)_85%,white)]",
    solved && "opacity-50",
  ]}
>
  <td
    class={["td text-label text-center w-9", !solved && "text-faint"]}
    style:color={solved ? "var(--diff-easy)" : undefined}
  >
    {pad2(challenge.n)}
  </td>
  <td class="td text-body text-muted-text font-medium">{challenge.title}</td>
  <td class="td text-center">
    <button
      onclick={(e) => filterFromCell(e, { cat: challenge.category })}
      title="Show all {formatLabel(challenge.category)} challenges"
      class="transition-opacity hover:opacity-75"
    >
      <CategoryBadge category={challenge.category} icon />
    </button>
  </td>
  <td class="td text-center">
    <button
      onclick={showSolves}
      title="See who solved {challenge.title}"
      class="px-1.5 py-0.5 rounded text-xs text-subtle tabular-nums transition-colors hover:text-text hover:bg-text/6"
    >
      {challenge.solves}
    </button>
  </td>
  <td class="td text-body font-bold text-pts text-center">
    {challenge.points}
  </td>
  <td class="td text-center">
    <button
      onclick={(e) => filterFromCell(e, { diff: [difficulty] })}
      title="Show all {formatLabel(challenge.difficulty)} challenges"
      class="inline-flex items-center gap-1 py-px px-1.5 text-2xs tracking-caps transition-opacity hover:opacity-75
        diff-{difficulty}"
    >
      {formatLabel(challenge.difficulty)}
    </button>
  </td>
</tr>
