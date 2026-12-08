<script lang="ts">
  import { CATEGORY_ICONS } from "#library/challenges/categories.js";
  import { formatLabel } from "#library/utils.js";

  let { category, icon = false }: { category: string; icon?: boolean } = $props();

  let Icon = $derived(icon ? CATEGORY_ICONS[category] : undefined);
</script>

<span class="inline-flex shrink-0 items-center align-middle gap-1 py-px px-2 text-2xs tracking-caps cat-{category}">
  {#if Icon}<Icon size="0.6875rem" />{/if}
  {formatLabel(category)}
</span>
