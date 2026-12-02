<script lang="ts">
  import CategoryBadge from "#components/ui/CategoryBadge.svelte";
  import Tag from "#components/ui/Tag.svelte";
  import type { ChallengeFilter } from "#library/filters.js";
  import type { AdminChallenge } from "#library/types.js";
  import { formatDateTime, formatLabel } from "#library/utils.js";
  import { Pencil } from "lucide-svelte";

  type Props = {
    challenge: AdminChallenge;
    filter: ChallengeFilter;
    onopen: (tab: "overview" | "solves") => void;
    oncategory: (category: string) => void;
    ondifficulty: (difficulty: string) => void;
  };
  let { challenge, filter, onopen, oncategory, ondifficulty }: Props = $props();

  let difficulty = $derived(challenge.difficulty.toLowerCase());
  let remote = $derived(
    challenge.connection_info ||
      (challenge.docker_image ? `docker: ${challenge.docker_image}:${challenge.docker_port}` : null),
  );
</script>

<tr class={["[&>td]:bg-elevated", !challenge.is_visible && "opacity-60"]}>
  <td class="td">
    <div class="flex items-center gap-1">
      <button
        onclick={() => onopen("overview")}
        class="text-left text-body text-muted-text font-medium hover:text-text"
      >
        {challenge.title}
      </button>
      <button type="button" disabled aria-label="Edit {challenge.title}" class="icon-btn disabled:cursor-not-allowed">
        <Pencil size="0.75rem" />
      </button>
    </div>
    {#if challenge.author}
      <div class="text-2xs text-dim">{challenge.author}</div>
    {/if}
  </td>
  <td class="td text-center">
    <button
      onclick={() => oncategory(challenge.category)}
      title="Only show {formatLabel(challenge.category)}"
      aria-pressed={filter.cat === challenge.category}
      class="transition-opacity hover:opacity-75"
    >
      <CategoryBadge category={challenge.category} icon />
    </button>
  </td>
  <td class="td text-center">
    <button
      onclick={() => ondifficulty(difficulty)}
      title="Only show {formatLabel(challenge.difficulty)}"
      aria-pressed={filter.diff?.includes(difficulty) ?? false}
      class="inline-flex items-center gap-1 py-px px-1.5 text-2xs tracking-caps transition-opacity hover:opacity-75
        diff-{difficulty}"
    >
      {formatLabel(challenge.difficulty)}
    </button>
  </td>
  <td class="td text-body font-bold text-pts text-center">{challenge.points}</td>
  <td class="td text-xs text-subtle text-center">
    <button
      onclick={() => onopen("solves")}
      title="See who solved {challenge.title}"
      class="px-1.5 py-0.5 rounded text-subtle tabular-nums transition-colors hover:text-text hover:bg-text/6"
    >
      {challenge.solves}
    </button>
  </td>
  <td class="td text-center">
    {#if challenge.is_visible}
      <Tag label="Visible" tone="correct" />
    {:else}
      <Tag label="Hidden" tone="muted" />
    {/if}
  </td>
  <td class="td max-w-[14rem] truncate font-mono text-2xs text-subtle" title={remote ?? undefined}>
    {remote ?? "—"}
  </td>
  <td class="td text-xs text-subtle text-center">{challenge.files?.length ?? 0}</td>
  <td class="td text-2xs text-subtle whitespace-nowrap">{formatDateTime(challenge.updated_at)}</td>
</tr>
