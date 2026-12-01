<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    title?: string;
    description?: string;
    width?: "md" | "lg" | "xl";
    children: Snippet;
  };
  let { title, description, width = "lg", children }: Props = $props();
</script>

<div class="flex justify-center">
  <div
    class={[
      "w-full pt-6 pb-10 px-6 flex flex-col gap-6",
      width === "md" && "max-w-[48rem]",
      width === "lg" && "max-w-[64rem]",
      width === "xl" && "max-w-[75rem]",
    ]}
  >
    {#if title}
      <div class="flex flex-col gap-1">
        <h1 class="text-2xl font-bold text-text/92 m-0">{title}</h1>
        {#if description}
          <p class="m-0 text-xs text-text/45">{description}</p>
        {/if}
      </div>
    {/if}

    {@render children()}
  </div>
</div>
