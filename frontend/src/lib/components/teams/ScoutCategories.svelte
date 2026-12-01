<script lang="ts">
  import { CATEGORY_ICONS } from "#library/categories.js";
  import { challengesHref } from "#library/filters.js";
  import type { Comparison } from "#library/types.js";
  import { formatLabel } from "#library/utils.js";
  import { ArrowRight } from "lucide-svelte";

  let { categories, comparing }: { categories: Comparison["categories"]; comparing: boolean } = $props();

  let active = $derived(categories.filter((c) => c.them > 0 || c.us > 0));
  let untouched = $derived(categories.filter((c) => !c.them && !c.us));
  let untouchedNames = $derived(untouched.map((c) => formatLabel(c.category)).join(", "));
</script>

<section class="card px-5 pt-4 pb-5">
  <div class="flex items-center justify-between mb-1">
    <div class="card-title">By category</div>
    {#if comparing}
      <div class="flex items-center gap-3 text-2xs text-text/40">
        <span class="inline-flex items-center gap-1.5">
          <span class="w-2.5 h-1 rounded-full bg-accent"></span>them
        </span>
        <span class="inline-flex items-center gap-1.5">
          <span class="w-2.5 h-1 rounded-full bg-text/40"></span>you
        </span>
      </div>
    {/if}
  </div>
  <div class="flex flex-col gap-0.5 mt-2 -mx-2">
    {#each active as { category, total, them, us } (category)}
      {@const Icon = CATEGORY_ICONS[category]}
      <a
        href={challengesHref({ cat: category })}
        title="Open {formatLabel(category)} challenges"
        class="group block no-underline rounded-md px-2 py-1.5 border border-transparent
          transition-colors duration-100 hover:bg-text/4 hover:border-text/10"
      >
        <div class="flex items-center gap-1.5 text-label mb-1">
          <span style="color: var(--cat-{category}, var(--muted-text))" class="flex">
            {#if Icon}<Icon size="0.6875rem" />{/if}
          </span>
          <span class="flex-1 group-hover:text-text {them > 0 ? 'text-text/75' : 'text-text/40'}">
            {formatLabel(category)}
          </span>
          <span class="text-2xs text-text/40 tabular-nums">
            {them}{comparing ? ` vs ${us}` : ""} / {total}
          </span>
          <ArrowRight size="0.6875rem" class="text-text/0 group-hover:text-text/60 transition-colors duration-100" />
        </div>
        <div class="h-1 rounded-full bg-background overflow-hidden">
          <div class="h-full rounded-full bg-accent" style="width: {(them / total) * 100}%"></div>
        </div>
        {#if comparing}
          <div class="h-0.5 rounded-full bg-background overflow-hidden mt-0.5">
            <div class="h-full rounded-full bg-text/40" style="width: {(us / total) * 100}%"></div>
          </div>
        {/if}
      </a>
    {:else}
      <div class="text-xs text-text/25 py-4 text-center">No solves in any category yet</div>
    {/each}
  </div>
  {#if untouched.length > 0}
    <div class="mt-4 pt-3 border-t border-text/5 text-label text-text/30" title={untouchedNames}>
      {untouched.length} untouched {untouched.length === 1 ? "category" : "categories"}: {untouchedNames}
    </div>
  {/if}
</section>
