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
  <div class="w-full max-w-[75rem] pt-6 pb-10 px-6 flex flex-col gap-6">
    {#if title}
      <h1 class="sr-only">{title}</h1>
    {/if}
    {#if description}
      <p class="m-0 text-xs text-text/45">{description}</p>
    {/if}

    {@render children()}
  </div>
</div>
