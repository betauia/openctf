<script lang="ts">
  import type { Snippet } from "svelte";

  let { children, divided = false }: { children: Snippet; divided?: boolean } = $props();
</script>

<div class={["text-center py-10 text-xs text-text/25", divided && "border-t border-text/5"]}>
  {@render children()}
</div>
