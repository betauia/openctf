<script lang="ts">
  let { snapshot }: { snapshot: string | null } = $props();
</script>

{#snippet generic()}
  <div class="min-h-page mt-nav bg-raised">
    <div class="w-full max-w-content mx-auto p-6 flex flex-col gap-3">
      <div class="card p-6 flex items-center gap-6">
        <div class="w-16 h-16"></div>
        <div class="h-6 w-1/3"></div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        {#each [0, 1] as card (card)}
          <div class="card p-6 flex flex-col gap-3">
            {#each [0, 1, 2, 3, 4] as row (row)}
              <div class="h-9"></div>
            {/each}
          </div>
        {/each}
      </div>
    </div>
  </div>
{/snippet}

<div class="skeleton" role="status" aria-busy="true" data-skeleton>
  <span class="sr-only">Loading</span>
  <div class="skeleton-pulse" aria-hidden="true" inert>
    {#if snapshot}
      {@html snapshot}
    {:else}
      {@render generic()}
    {/if}
  </div>
</div>
