<script lang="ts">
  import { initial } from "#library/utils.js";

  let { name, size = "md" }: { name: string; size?: "xs" | "sm" | "md" | "lg" | "xl" } = $props();
</script>

<div
  class={[
    "flex items-center justify-center shrink-0 bg-accent/15 border border-accent/30 font-bold text-accent",
    size === "xs" && "w-6 h-6 text-2xs rounded",
    size === "sm" && "w-7 h-7 text-label rounded",
    size === "md" && "w-8 h-8 text-xs rounded-md",
    size === "lg" && "w-9 h-9 text-body rounded-md",
    size === "xl" && "w-16 h-16 text-2xl rounded-lg",
  ]}
>
  {initial(name)}
</div>
