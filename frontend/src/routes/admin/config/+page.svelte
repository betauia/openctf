<script lang="ts">
  import AdminPage from "#components/admin/AdminPage.svelte";
  import Customiser from "#components/admin/Customiser.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<svelte:head><title>Admin | Config</title></svelte:head>

<AdminPage title="Config">
  {#if data.settings}
    <Customiser
      settings={data.settings}
      user={data.user}
      teams={data.teams}
      myTeam={data.myTeam}
      solvedCount={data.solvedCount}
      challengeCount={data.challengeCount}
    />
  {/if}
</AdminPage>
