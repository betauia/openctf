<script lang="ts">
  import HomeView from "#components/home/HomeView.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<svelte:head><title>{data.settings?.ctf_name ?? "OpenCTF"}</title></svelte:head>

<div class="min-h-page mt-nav bg-raised text-text">
  <HomeView
    settings={data.settings}
    user={data.user}
    teams={data.teams}
    myTeam={data.myTeam}
    solvedCount={data.solvedCount}
    challengeCount={data.challengeCount}
    editable={data.user?.role === "admin"}
  />
</div>
