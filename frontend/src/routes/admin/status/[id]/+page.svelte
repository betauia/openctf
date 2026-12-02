<script lang="ts">
  import AdminPage from "#components/admin/AdminPage.svelte";
  import { formatDateTime } from "#library/utils.js";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  let rows = $derived.by(() => {
    const instance = data.instance;
    if (!instance) return [];
    const host = instance.host_ip && instance.host_port ? `${instance.host_ip}:${instance.host_port}` : "—";
    return [
      { label: "Image", value: instance.image },
      { label: "Status", value: instance.status },
      { label: "Provider", value: instance.provider },
      { label: "Created", value: formatDateTime(instance.created_at) },
      { label: "Host", value: host },
    ];
  });
</script>

<svelte:head>
  <title>Container | {data.instance?.name ?? "unknown"}</title>
</svelte:head>

<AdminPage>
  <section class="card overflow-hidden">
    {#if data.instance}
      <div class="px-5 pt-4 pb-3">
        <div class="card-title">
          {data.instance.name}
        </div>
        <div class="font-mono text-label text-dim mt-0.5">
          {data.instance.id}
        </div>
      </div>
      {#each rows as row (row.label)}
        <div class="flex items-center gap-4 px-5 py-2.5 border-t border-text/5">
          <span class="w-24 shrink-0 text-label tracking-caps text-dim">
            {row.label}
          </span>
          <span class="font-mono text-body text-muted-text break-all">
            {row.value}
          </span>
        </div>
      {/each}
    {:else}
      <div class="py-14 px-6 text-center">
        <div class="text-body text-soft">No such container</div>
        <div class="text-label text-dim mt-1">
          {data.error ? "The backend has no instance API right now." : "It may have been stopped."}
        </div>
      </div>
    {/if}
  </section>
</AdminPage>
