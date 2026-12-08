<script lang="ts">
  import RulesView from "#components/rules/RulesView.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<svelte:head><title>Rules | {data.settings.ctf_name}</title></svelte:head>

<div class="min-h-page mt-nav bg-raised text-text">
  <RulesView rules={data.settings.rules} />
</div>
