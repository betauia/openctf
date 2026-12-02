<script lang="ts">
  import { ChevronDown, ChevronRight, ChevronUp, CornerDownLeft } from "lucide-svelte";

  let { inMenu }: { inMenu: boolean } = $props();
</script>

{#snippet key(label: string, Icon?: typeof ChevronUp)}
  <kbd
    title={label}
    class="inline-flex items-center justify-center min-w-5 h-5 px-1 rounded-md border border-text/10 border-b-2
      bg-elevated font-sans text-2xs text-subtle"
  >
    {#if Icon}<Icon size="0.6875rem" strokeWidth={2.5} />{:else}{label}{/if}
  </kbd>
{/snippet}

<div class="flex items-center gap-4 px-4 py-2.5 bg-background border-t border-text/10 text-label text-dim">
  <span class="flex items-center gap-1.5">
    {@render key("Up", ChevronUp)}{@render key("Down", ChevronDown)} navigate
  </span>
  <span class="flex items-center gap-1.5">{@render key("Enter", CornerDownLeft)} open</span>
  {#if !inMenu}
    <span class="flex items-center gap-1.5">{@render key("Right", ChevronRight)} actions</span>
  {/if}
  <span class="flex items-center gap-1.5">{@render key("Esc")} {inMenu ? "back" : "close"}</span>
</div>
