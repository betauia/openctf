<script lang="ts">
  import type { Check } from "lucide-svelte";
  import { scale } from "svelte/transition";

  type Props = { icon: typeof Check; size: string; strokeWidth?: number; class?: string };
  let { icon: Icon, size, strokeWidth, class: className = "" }: Props = $props();
</script>

{#key Icon}
  <span class={["inline-flex", className]} in:scale={{ start: 0.5, duration: 150 }}>
    <Icon {size} {strokeWidth} />
  </span>
{/key}
