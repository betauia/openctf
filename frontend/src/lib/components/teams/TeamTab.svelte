<script lang="ts">
  import Activity from "#components/teams/Activity.svelte";
  import MemberTable from "#components/teams/MemberTable.svelte";
  import NoTeam from "#components/teams/NoTeam.svelte";
  import TeamHeader from "#components/teams/TeamHeader.svelte";
  import TeamProgress from "#components/teams/TeamProgress.svelte";
  import TeamStanding from "#components/teams/TeamStanding.svelte";
  import type { ActivityEntry, Member, MyTeam, Player, Progress, Team, User } from "#library/types.js";

  type Props = {
    myTeam: MyTeam | null;
    me: User;
    activity: ActivityEntry[];
    activityError: string | null;
    error: string;
    maxTeamSize: number | null;
    progress: Progress | null;
    teams: Team[];
    players: Player[];
    oncreate: (name: string) => Promise<unknown>;
    onjoin: (inviteCode: string) => Promise<unknown>;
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
    teams,
    players,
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

<div class="flex-1 flex flex-col">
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
          <TeamProgress {progress} />
        {/if}

        <div class="grid min-w-0 h-96">
          <Activity entries={activity} {players} error={activityError} />
        </div>

        <div class="grid min-w-0 h-96">
          <TeamStanding {teams} myTeamId={myTeam.id} />
        </div>
      </div>
    </div>
  {:else}
    <NoTeam {error} {teams} {maxTeamSize} {oncreate} {onjoin} />
  {/if}
</div>
