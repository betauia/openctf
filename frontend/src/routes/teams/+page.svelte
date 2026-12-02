<script lang="ts">
  import { afterNavigate, goto, invalidateAll } from "$app/navigation";
  import Activity from "#components/teams/Activity.svelte";
  import MemberDetail from "#components/teams/MemberDetail.svelte";
  import MemberTable from "#components/teams/MemberTable.svelte";
  import NoTeam from "#components/teams/NoTeam.svelte";
  import TeamHeader from "#components/teams/TeamHeader.svelte";
  import TeamProgress from "#components/teams/TeamProgress.svelte";
  import TeamStanding from "#components/teams/TeamStanding.svelte";
  import * as api from "#library/api.js";
  import { errorMessage } from "#library/utils.js";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  let error = $state("");

  let isCaptain = $derived(data.myTeam?.captain_id === data.user.id);

  afterNavigate(() => (error = ""));

  async function act(action: () => Promise<unknown>) {
    error = "";
    try {
      await action();
      await invalidateAll();
      return true;
    } catch (e) {
      error = errorMessage(e, "Failed");
      return false;
    }
  }
</script>

<svelte:head><title>Teams | OpenCTF</title></svelte:head>

<div class="flex flex-col min-h-page mt-nav bg-raised text-muted-text">
  {#if data.member.error}
    <div class="flex-1 flex flex-col">
      <div class="text-center py-20 text-body text-wrong/70">{data.member.error}</div>
      <button onclick={() => goto("/teams")} class="back-btn mx-auto"> Back </button>
    </div>
  {:else if data.member.value}
    <div class="flex-1">
      <div class="max-w-[75rem] mx-auto flex flex-col">
        <MemberDetail member={data.member.value} />
      </div>
    </div>
  {:else}
    <div class="flex-1 flex flex-col">
      {#if data.myTeam}
        <div class="w-full max-w-[75rem] mx-auto p-6 flex flex-col gap-4">
          <TeamHeader
            team={data.myTeam}
            {isCaptain}
            maxTeamSize={data.maxTeamSize}
            onrename={(name) => act(() => api.updateTeam({ name }))}
            onregenerate={() => act(() => api.updateTeam({ regenerate_invite: true }))}
            onleave={() => act(api.leaveTeam)}
          />

          {#if error}
            <div class="text-xs text-wrong bg-wrong/8 border border-wrong/20 rounded-md py-2 px-3.5">
              {error}
            </div>
          {/if}

          <div class="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_22.5rem] gap-4">
            <div class="grid min-w-0">
              <MemberTable
                members={data.myTeam.members}
                teamScore={data.myTeam.score}
                meId={data.user.id}
                captainId={data.myTeam.captain_id}
                maxTeamSize={data.maxTeamSize}
                onselect={(member) => goto(`/teams?member=${member.id}`)}
                onkick={isCaptain ? (member) => act(() => api.kickMember(member.id)) : undefined}
                oncaptain={isCaptain ? (member) => act(() => api.transferCaptain(member.id)) : undefined}
              />
            </div>

            {#if data.progress && data.progress.total > 0}
              <TeamProgress progress={data.progress} />
            {/if}

            <div class="grid min-w-0 h-96">
              <Activity entries={data.activity.value} players={data.players} error={data.activity.error} />
            </div>

            <div class="grid min-w-0 h-96">
              <TeamStanding teams={data.teams} myTeamId={data.myTeam.id} />
            </div>
          </div>
        </div>
      {:else}
        <NoTeam
          {error}
          teams={data.teams}
          maxTeamSize={data.maxTeamSize}
          oncreate={(name) => act(() => api.createTeam(name))}
          onjoin={(code) => act(() => api.joinTeam(code))}
        />
      {/if}
    </div>
  {/if}
</div>
