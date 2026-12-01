<script lang="ts">
  import ProgressBar from "#components/ui/ProgressBar.svelte";
  import ArrowLink from "#components/ui/ArrowLink.svelte";
  import { CATEGORY_ICONS } from "#library/categories.js";
  import { challengesHref } from "#library/filters.js";
  import type { Progress } from "#library/types.js";
  import { formatLabel } from "#library/utils.js";
  import { ArrowRight } from "lucide-svelte";

  let { progress }: { progress: Progress } = $props();

  let progressPct = $derived(progress.total ? Math.round((progress.solved / progress.total) * 100) : 0);
</script>

<section class="card px-5 pt-4 pb-5">
  <div class="flex items-center justify-between mb-3">
    <div class="card-title">Progress</div>
    <ArrowLink href="/challenges" label="Challenges" />
  </div>

  <div class="flex items-baseline gap-1.5 mb-2">
    <span class="text-2xl font-bold text-text tabular-nums">
      {progress.solved}
    </span>
    <span class="text-xs text-text/35">
      / {progress.total} solved
    </span>
    <span class="ml-auto text-label text-text/35 tabular-nums">
      {progressPct}%
    </span>
  </div>
  <ProgressBar percent={progressPct} class="h-1.5 mb-4" />

  <div class="grid grid-cols-2 gap-x-1 gap-y-0.5 -mx-2">
    {#each progress.categories as { category, total, solved } (category)}
      {@const Icon = CATEGORY_ICONS[category]}
      <a
        href={challengesHref({ cat: category })}
        title="Open {formatLabel(category)} challenges"
        style="color: var(--cat-{category}, var(--muted-text))"
        class="group min-w-0 block no-underline rounded-md px-2 py-1.5 border border-transparent
          transition-colors duration-100 hover:bg-current/8 hover:border-current/25"
      >
        <div class="flex items-center gap-1.5 text-label mb-1">
          {#if Icon}<Icon size="0.6875rem" />{/if}
          <span class="flex-1 truncate group-hover:text-text {solved > 0 ? 'text-text/70' : 'text-text/40'}">
            {formatLabel(category)}
          </span>
          <span class="text-2xs text-text/35 tabular-nums group-hover:hidden">
            {solved}/{total}
          </span>
          <ArrowRight size="0.6875rem" class="hidden group-hover:block" />
        </div>
        <div class="h-0.75 rounded-full bg-background overflow-hidden">
          <div class="h-full rounded-full bg-current" style="width: {(solved / total) * 100}%"></div>
        </div>
      </a>
    {/each}
  </div>
</section>
