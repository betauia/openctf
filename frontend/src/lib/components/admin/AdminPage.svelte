<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    title?: string;
    description?: string;
    children: Snippet;
  };
  let { title, description, children }: Props = $props();
</script>

<div class="flex justify-center">
  <div class="w-full max-w-[75rem] pt-6 pb-10 px-6 flex flex-col gap-4">
    {#if title}
      <h1 class="sr-only">{title}</h1>
    {/if}
    {#if description}
      <p class="text-xs text-subtle">{description}</p>
    {/if}

    {@render children()}
  </div>
</div>
