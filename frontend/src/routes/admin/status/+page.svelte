<script lang="ts">
  import AdminPage from "#components/admin/AdminPage.svelte";
  import SearchInput from "#components/ui/SearchInput.svelte";
  import { formatDateTime } from "#library/utils.js";
  import { Box } from "lucide-svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  const COLUMNS = ["ID", "Name", "Image", "Status", "Created"];

  let filter = $state("");

  let shown = $derived.by(() => {
    const search = filter.trim().toLowerCase();
    return data.instances.value.filter((instance) =>
      [instance.id, instance.name, instance.image, instance.status].join(" ").toLowerCase().includes(search),
    );
  });
</script>

<svelte:head><title>Admin | Status</title></svelte:head>

<AdminPage>
  <section class="card overflow-hidden">
    <div class="flex flex-wrap items-center justify-between gap-3 px-5 pt-4 pb-3">
      <div>
        <div class="card-title">Challenge containers</div>
        <div class="text-label text-dim mt-0.5">
          {data.instances.value.length} running
        </div>
      </div>
      {#if data.instances.value.length > 0}
        <SearchInput bind:value={filter} placeholder="Filter containers..." class="w-64" />
      {/if}
    </div>

    {#if data.instances.error}
      <div class="flex flex-col items-center gap-2 py-14 px-6 border-t border-text/5 text-center">
        <Box size="1.5rem" class="text-faint" />
        <div class="text-body text-soft">Container instances aren't available yet</div>
        <div class="text-label text-dim max-w-[28rem]">
          The backend has no instance API right now, so there's nothing to list.
        </div>
      </div>
    {:else if shown.length === 0}
      <div class="py-14 text-center text-xs text-dim border-t border-text/5">
        {data.instances.value.length === 0 ? "No containers are running." : `Nothing matches "${filter}".`}
      </div>
    {:else}
      <div class="overflow-x-auto">
        <table class="w-full min-w-[40rem] border-collapse text-left">
          <thead>
            <tr>
              {#each COLUMNS as column (column)}
                <th class="th border-t border-text/5">{column}</th>
              {/each}
            </tr>
          </thead>
          <tbody>
            {#each shown as instance (instance.id)}
              <tr class="border-t border-text/5 transition-colors hover:bg-text/3">
                <td class="td font-mono text-xs">
                  <a href="/admin/status/{instance.id}" class="text-accent hover:underline">
                    {instance.id.slice(0, 12)}
                  </a>
                </td>
                <td class="td text-body text-muted-text">{instance.name}</td>
                <td class="td font-mono text-xs text-soft">
                  {instance.image}
                </td>
                <td class="td text-xs text-soft">{instance.status}</td>
                <td class="td text-xs text-dim">
                  {formatDateTime(instance.created_at)}
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </section>
</AdminPage>
