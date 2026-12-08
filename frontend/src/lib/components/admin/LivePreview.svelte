<script lang="ts">
  import HomeView from "#components/home/HomeView.svelte";
  import RulesView from "#components/rules/RulesView.svelte";
  import SegmentedControl from "#components/ui/SegmentedControl.svelte";
  import type { MyTeam, PublicSettings, Team, User } from "#library/types.js";

  type Props = {
    view: string;
    settings: PublicSettings;
    user: User | null;
    teams: Team[];
    myTeam: MyTeam | null;
    solvedCount: number;
    challengeCount: number;
  };
  let { view = $bindable(), settings, user, teams, myTeam, solvedCount, challengeCount }: Props = $props();

  const PAGE_WIDTH = 1280;
  const VIEWS = [
    { label: "Home", value: "home" },
    { label: "Rules", value: "rules" },
  ];

  let previewWidth = $state(0);
  let pageHeight = $state(0);

  let scale = $derived(previewWidth ? Math.min(1, previewWidth / PAGE_WIDTH) : 1);
</script>

<div class="flex flex-col gap-2 lg:sticky lg:top-[calc(var(--spacing-nav)+4.5rem)]">
  <div class="flex items-center justify-between">
    <span class="text-label text-subtle">Live preview</span>
    <SegmentedControl options={VIEWS} value={view} onchange={(value) => (view = value)} class="w-40" />
  </div>
  <div
    inert
    data-theme={settings.theme}
    bind:clientWidth={previewWidth}
    class="rounded-lg border border-text/10 bg-raised overflow-x-hidden overflow-y-auto
      lg:max-h-[calc(100dvh-var(--spacing-nav)-8rem)]"
  >
    <div class="relative overflow-hidden" style:height="{pageHeight * scale}px">
      <div
        bind:clientHeight={pageHeight}
        class="absolute top-0 left-0 origin-top-left bg-raised text-text"
        style:width="{PAGE_WIDTH}px"
        style:transform="scale({scale})"
      >
        {#if view === "home"}
          <HomeView {settings} {user} {teams} {myTeam} {solvedCount} {challengeCount} />
        {:else}
          <RulesView rules={settings.rules} />
        {/if}
      </div>
    </div>
  </div>
</div>
