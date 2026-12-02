<script lang="ts">
  import type { Snippet } from "svelte";

  let { title, children }: { title?: string; children: Snippet } = $props();
</script>

<div class="flex justify-center">
  <div class="w-full max-w-[75rem] pt-6 pb-10 px-6 flex flex-col gap-4">
    {#if title}
      <h1 class="sr-only">{title}</h1>
    {/if}

    {@render children()}
  </div>
</div>
