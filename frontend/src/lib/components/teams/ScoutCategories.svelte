<script lang="ts">
  import { CATEGORY_ICONS } from "#library/challenges/categories.js";
  import { challengesHref } from "#library/challenges/filters.js";
  import type { ActivityEntry, Comparison } from "#library/types.js";
  import { formatLabel, timeAgo } from "#library/utils.js";
  import { scrollFade } from "#library/ui/scrollFade.js";

  type Props = {
    categories: Comparison["categories"];
    entries: ActivityEntry[];
    comparing: boolean;
  };
  let { categories, entries, comparing }: Props = $props();

  let solvesByCategory = $derived(Map.groupBy(entries, (entry) => entry.category));
  let active = $derived(
    categories.filter((c) => c.them > 0 || c.us > 0).toSorted((a, b) => b.them - a.them || b.us - a.us),
  );
  let untouched = $derived(categories.filter((c) => !c.them && !c.us));
  let untouchedNames = $derived(untouched.map((c) => formatLabel(c.category)).join(", "));
</script>

<section class="@container card flex flex-col min-h-0 px-5 pt-4 pb-5">
  <div class="flex items-center justify-between mb-4">
    <div class="card-title">By category</div>
    {#if comparing}
      <div class="flex items-center gap-4 text-2xs text-dim">
        <span class="inline-flex items-center gap-2">
          <span class="w-2.5 h-1 rounded-full bg-accent"></span>them
        </span>
        <span class="inline-flex items-center gap-2">
          <span class="w-2.5 h-1 rounded-full bg-text/40"></span>you
        </span>
      </div>
    {:else}
      <span class="text-label text-dim">{entries.length} solved</span>
    {/if}
  </div>

  <div
    use:scrollFade
    class="scroll-fade flex-1 min-h-0 overflow-y-auto snap-y pr-4 grid grid-cols-1 @xl:grid-cols-2 @4xl:grid-cols-3 gap-x-6
      gap-y-5"
  >
    {#each active as { category, total, them, us } (category)}
      {@const Icon = CATEGORY_ICONS[category]}
      {@const solves = (solvesByCategory.get(category) ?? []).toSorted((a, b) => a.points - b.points)}
      <div class="min-w-0 snap-start">
        <a
          href={challengesHref({ cat: category })}
          title="Open {formatLabel(category)} challenges"
          class="group flex items-center gap-2 mb-2 text-label"
        >
          <span class="flex" style:color="var(--cat-{category}, var(--muted-text))">
            {#if Icon}<Icon size="0.6875rem" />{/if}
          </span>
          <span class={["flex-1 truncate group-hover:text-text", them > 0 ? "text-soft" : "text-dim"]}>
            {formatLabel(category)}
          </span>
          <span class="text-2xs text-dim tabular-nums">
            {them}{comparing ? ` vs ${us}` : ""}/{total}
          </span>
        </a>
        <div class="h-0.75 rounded-full bg-background overflow-hidden">
          <div
            class="h-full rounded-full"
            style:width="{(them / total) * 100}%"
            style:background={comparing ? "var(--accent-color)" : `var(--cat-${category}, var(--accent-color))`}
          ></div>
        </div>
        {#if comparing}
          <div class="h-0.5 rounded-full bg-background overflow-hidden mt-1">
            <div class="h-full rounded-full bg-text/40" style:width="{(us / total) * 100}%"></div>
          </div>
        {/if}
        {#if solves.length > 0}
          <div class="flex flex-wrap gap-2 mt-2">
            {#each solves as solve (solve.challenge_id)}
              <a
                href={challengesHref({ open: solve.challenge_id })}
                title="Solved by {solve.username} {timeAgo(solve.solved_at)}"
                class="pill max-w-full text-soft transition-colors hover:text-text
                  hover:bg-text/10"
              >
                <span class="truncate">{solve.challenge}</span>
                <span class="shrink-0 font-bold text-pts tabular-nums">{solve.points}</span>
              </a>
            {/each}
          </div>
        {/if}
      </div>
    {:else}
      <div class="py-4 text-center text-body text-faint @xl:col-span-2 @4xl:col-span-3">
        No solves in any category yet
      </div>
    {/each}
  </div>

  {#if untouched.length > 0}
    <div class="mt-5 pt-4 border-t border-text/5 text-label text-dim" title={untouchedNames}>
      {untouched.length} untouched {untouched.length === 1 ? "category" : "categories"}: {untouchedNames}
    </div>
  {/if}
</section>
