<script lang="ts">
  import { CATEGORY_ICONS } from "#library/challenges/categories.js";
  import { formatLabel } from "#library/utils.js";

  let { category, size = "md" }: { category: string; size?: "sm" | "md" } = $props();

  let Icon = $derived(CATEGORY_ICONS[category]);
</script>

<span
  title={formatLabel(category)}
  class={[
    `flex items-center justify-center shrink-0 rounded-md cat-${category}`,
    size === "sm" ? "w-7 h-7" : "w-8 h-8",
  ]}
>
  {#if Icon}<Icon size={size === "sm" ? "0.8125rem" : "0.875rem"} />{/if}
</span>
