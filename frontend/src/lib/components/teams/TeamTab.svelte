<script lang="ts">
  import Activity from "#components/teams/Activity.svelte";
  import MemberTable from "#components/teams/MemberTable.svelte";
  import NoTeam from "#components/teams/NoTeam.svelte";
  import TeamHeader from "#components/teams/TeamHeader.svelte";
  import TeamProgress from "#components/teams/TeamProgress.svelte";
  import type { ActivityEntry, Member, MyTeam, Progress, User } from "#library/types.js";

  type Props = {
    myTeam: MyTeam | null;
    me: User;
    activity: ActivityEntry[];
    activityError: string | null;
    error: string;
    maxTeamSize: number | null;
    progress: Progress | null;
    oncreate: (name: string) => void;
    onjoin: (inviteCode: string) => void;
    onmember: (member: Member) => void;
    onkick: (member: Member) => void;
    oncaptain: (member: Member) => void;
    onrename: (name: string) => void;
    onregenerate: () => Promise<boolean>;
    onleave: () => void;
  };
  let {
    myTeam,
    me,
    activity,
    activityError,
    error,
    maxTeamSize,
    progress,
    oncreate,
    onjoin,
    onmember,
    onkick,
    oncaptain,
    onrename,
    onregenerate,
    onleave,
  }: Props = $props();

  let isCaptain = $derived(myTeam?.captain_id === me.id);
</script>

<div class="flex-1 overflow-y-auto flex flex-col">
  {#if myTeam}
    <div class="w-full max-w-[75rem] mx-auto p-6 flex flex-col gap-4">
      <TeamHeader team={myTeam} {isCaptain} {maxTeamSize} {onrename} {onregenerate} {onleave} />

      {#if error}
        <div class="text-xs text-wrong bg-wrong/8 border border-wrong/20 rounded-md py-2 px-3.5">
          {error}
        </div>
      {/if}

      <div class="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_22.5rem] gap-4">
        <div class="grid min-w-0">
          <MemberTable
            members={myTeam.members}
            teamScore={myTeam.score}
            meId={me.id}
            captainId={myTeam.captain_id}
            {maxTeamSize}
            onselect={onmember}
            onkick={isCaptain ? onkick : undefined}
            oncaptain={isCaptain ? oncaptain : undefined}
          />
        </div>

        {#if progress && progress.total > 0}
          <div class="grid">
            <TeamProgress {progress} />
          </div>
        {/if}

        <div class="min-w-0 lg:col-start-1">
          <Activity entries={activity} error={activityError} />
        </div>
      </div>
    </div>
  {:else}
    <NoTeam {error} {oncreate} {onjoin} />
  {/if}
</div>
