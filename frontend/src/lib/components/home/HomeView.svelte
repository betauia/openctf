<script lang="ts">
  import ThemeLogo from "#components/ThemeLogo.svelte";
  import TimeCard from "#components/TimeCard.svelte";
  import ChevronLink from "#components/ui/ChevronLink.svelte";
  import Avatar from "#components/ui/Avatar.svelte";
  import ProgressBar from "#components/ui/ProgressBar.svelte";
  import type { MyTeam, PublicSettings, Team, User } from "#library/types.js";
  import { formatDateTime } from "#library/utils.js";
  import { Pencil, Users } from "lucide-svelte";

  type Props = {
    settings: PublicSettings | null;
    user: User | null;
    teams: Team[];
    myTeam: MyTeam | null;
    solvedCount: number;
    challengeCount: number;
    editable?: boolean;
  };
  let { settings, user, teams, myTeam, solvedCount, challengeCount, editable = false }: Props = $props();

  const RULES_PREVIEW_LINES = 6;

  let now = $state(Date.now());

  let topTeams = $derived(teams.filter((team) => !team.hidden).slice(0, 5));
  let rulesPreview = $derived(settings?.rules?.split("\n").slice(0, RULES_PREVIEW_LINES).join("\n") ?? "");
  let rulesCut = $derived((settings?.rules?.split("\n").length ?? 0) > RULES_PREVIEW_LINES);
  let solvedPercent = $derived(challengeCount ? Math.round((solvedCount / challengeCount) * 100) : 0);

  let status = $derived.by(() => {
    const start = settings?.ctf_start ? Date.parse(settings.ctf_start) : null;
    const end = settings?.ctf_end ? Date.parse(settings.ctf_end) : null;
    if (start !== null && now < start) return `Starts ${formatDateTime(start)}`;
    if (end !== null && now < end) return `Live now · ends ${formatDateTime(end)}`;
    if (end !== null) return `Finished ${formatDateTime(end)}`;
    return "";
  });

  $effect(() => {
    const timer = setInterval(() => (now = Date.now()), 1000);
    return () => clearInterval(timer);
  });
</script>

{#snippet editLink(href: string, label: string)}
  {#if editable}
    <a {href} title={label} aria-label={label} class="icon-btn">
      <Pencil size="0.75rem" />
    </a>
  {/if}
{/snippet}

{#snippet button(href: string, label: string, primary: boolean)}
  <a {href} class={primary ? "btn-primary" : "btn-secondary"}>
    {label}
  </a>
{/snippet}

<div class="@container w-full max-w-[64rem] mx-auto p-6 flex flex-col gap-4">
  <section class="card p-8 flex flex-wrap items-center justify-between gap-8">
    <div class="flex flex-col items-start gap-4 min-w-0">
      <ThemeLogo theme={settings?.theme ?? "betauia"} class="h-10" />
      <div>
        <div class="flex items-center gap-2">
          <h1 class="text-4xl font-bold text-text">{settings?.ctf_name ?? "OpenCTF"}</h1>
          {@render editLink("/admin/config", "Edit name and dates")}
        </div>
        {#if status}
          <p class="m-0 mt-2 text-body text-subtle">{status}</p>
        {/if}
      </div>
      <div class="flex flex-wrap gap-2">
        {#if user}
          {@render button("/challenges", "Go to challenges", true)}
          {@render button("/scoreboard", "Scoreboard", false)}
        {:else if settings?.registration}
          {@render button("/register", "Register", true)}
          {@render button("/login", "Sign in", false)}
        {:else}
          {@render button("/login", "Sign in", true)}
        {/if}
      </div>
      <div class="flex flex-wrap items-center gap-2 text-xs">
        {#if settings?.max_team_size}
          <span class="pill text-soft">
            <Users size="0.75rem" />
            Teams of up to {settings.max_team_size}
          </span>
        {/if}
      </div>
    </div>
    <div class="w-[16rem]">
      <TimeCard {settings} />
    </div>
  </section>

  <div class="grid grid-cols-1 @2xl:grid-cols-2 gap-4 items-start">
    <section class="card overflow-hidden">
      <div class="flex items-center justify-between px-5 pt-4 pb-3">
        <div class="card-title">Top teams</div>
        <span class="text-label text-dim">{teams.length} registered</span>
      </div>
      {#each topTeams as team (team.id)}
        <div class="flex items-center gap-3 px-5 py-2.5 border-t border-text/5">
          <span class="w-5 text-label font-bold text-dim tabular-nums">{team.rank}</span>
          <Avatar name={team.name} size="sm" />
          <span class="flex-1 min-w-0 truncate text-body text-muted-text">{team.name}</span>
          <span class="text-body font-bold text-pts tabular-nums">{team.score}</span>
        </div>
      {:else}
        <div class="px-5 py-6 border-t border-text/5 text-center text-xs text-dim">No teams yet</div>
      {/each}
    </section>

    <div class="flex flex-col gap-4">
      {#if user}
        <section class="card px-5 pt-4 pb-5">
          <div class="flex items-center justify-between mb-3">
            <div class="card-title">{myTeam ? myTeam.name : "Your team"}</div>
            <ChevronLink href="/teams" label={myTeam ? "Team" : "Create or join"} />
          </div>
          {#if myTeam}
            <div class="flex items-baseline gap-4 mb-3">
              <span class="text-xl font-bold text-text tabular-nums">#{myTeam.rank}</span>
              <span class="text-body font-bold text-pts tabular-nums">{myTeam.score} pts</span>
              <span class="ml-auto text-label text-dim tabular-nums">{solvedCount} / {challengeCount} solved</span>
            </div>
            <ProgressBar percent={solvedPercent} class="h-1.5" />
          {:else}
            <p class="text-xs text-subtle">Join a team to start submitting flags.</p>
          {/if}
        </section>
      {/if}

      {#if rulesPreview}
        <section class="card px-5 pt-4 pb-5">
          <div class="flex items-center justify-between mb-3">
            <div class="flex items-center gap-1">
              <div class="card-title">Rules</div>
              {@render editLink("/admin/config", "Edit rules")}
            </div>
            <ChevronLink href="/rules" label="Read the rules" />
          </div>
          <div class="whitespace-pre-wrap text-xs leading-[1.7] text-soft">
            {rulesPreview}{rulesCut ? "\n…" : ""}
          </div>
        </section>
      {/if}
    </div>
  </div>
</div>
