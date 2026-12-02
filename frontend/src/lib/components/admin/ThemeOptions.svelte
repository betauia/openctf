<script lang="ts">
  import { scale } from "svelte/transition";
  import ThemeLogo from "#components/ThemeLogo.svelte";
  import { THEMES } from "#library/themes.js";
  import type { ThemeId } from "#library/types.js";
  import { Check } from "lucide-svelte";

  let { value, onchange }: { value: ThemeId; onchange: (theme: ThemeId) => void } = $props();
</script>

<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
  {#each THEMES as theme (theme.id)}
    {@const selected = theme.id === value}
    <button
      type="button"
      onclick={() => onchange(theme.id)}
      aria-label={theme.name}
      aria-pressed={selected}
      class={[
        "relative text-left rounded-md border p-4 transition-colors ",
        selected ? "border-accent bg-accent/8" : "border-text/10 bg-background/40 hover:border-text/25",
      ]}
    >
      <span class="h-6 flex items-center mb-3">
        <ThemeLogo theme={theme.id} color={theme.swatches[3]} class="h-full" />
      </span>
      <span class="flex items-center gap-1.5">
        {#each theme.swatches as color (color)}
          <span class="w-6 h-6 rounded border border-text/10" style:background={color}></span>
        {/each}
      </span>
      {#if selected}
        <span
          class="absolute top-3 right-3 flex items-center justify-center w-5 h-5 rounded-full bg-accent text-white"
          in:scale={{ start: 0.5, duration: 150 }}
        >
          <Check size="0.75rem" />
        </span>
      {/if}
    </button>
  {/each}
</div>
