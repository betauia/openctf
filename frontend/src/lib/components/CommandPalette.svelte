<script lang="ts">
  import { goto } from "$app/navigation";
  import CategoryBadge from "#components/ui/CategoryBadge.svelte";
  import * as api from "#library/api.js";
  import { challengesHref, matchesFilter } from "#library/filters.js";
  import { describeFilter, fuzzyMatch, highlight, parseFilter } from "#library/search.js";
  import type { Match } from "#library/search.js";
  import type { Challenge, Team } from "#library/types.js";
  import { ArrowDown, ArrowUp, CornerDownLeft, Search } from "lucide-svelte";

  type Item = {
    label: string;
    href: string;
    category?: string;
    points?: number;
    rank?: number;
    solved?: boolean;
    count?: number;
  };
  type Result = Item & Match & { index: number };

  let { isAdmin = false }: { isAdmin?: boolean } = $props();

  const PAGES: Item[] = [
    { label: "Challenges", href: "/challenges" },
    { label: "Teams", href: "/teams" },
    { label: "Scoreboard", href: "/scoreboard" },
    { label: "Projector view", href: "/scoreboard?tv" },
    { label: "Rules", href: "/rules" },
  ];
  const ADMIN_PAGES: Item[] = [
    { label: "Config", href: "/admin/config" },
    { label: "Teams admin", href: "/admin/teams" },
    { label: "Challenges admin", href: "/admin/challenges" },
    { label: "Status", href: "/admin/status" },
  ];

  const UNMATCHED: Match = { score: Infinity, hits: new Set() };

  let dialog: HTMLDialogElement;
  let list = $state<HTMLElement>();
  let query = $state("");
  let selected = $state(0);
  let challenges = $state<Challenge[]>([]);
  let teams = $state<Team[]>([]);
  let solvedIds = $state(new Set<string>());

  let search = $derived(query.trim().toLowerCase());

  let suggestion = $derived.by((): Item[] => {
    const categories = [...new Set(challenges.map((c) => c.category))];
    const authors = [...new Set(challenges.flatMap((c) => (c.author ? [c.author] : [])))];
    const filter = parseFilter(query, categories, authors);
    if (!filter) return [];
    const count = challenges.filter((c) => matchesFilter(c, filter, solvedIds.has(c.id))).length;
    return [{ label: `Show ${describeFilter(filter)}`, href: challengesHref(filter), count }];
  });

  let sources: { name: string; items: Item[]; always?: boolean }[] = $derived([
    { name: "Filter", items: suggestion, always: true },
    { name: "Pages", items: PAGES },
    { name: "Challenges", items: challenges.map(challengeItem) },
    { name: "Teams", items: teams.map(teamItem) },
    { name: "Admin", items: isAdmin ? ADMIN_PAGES : [] },
  ]);

  let groups = $derived.by(() => {
    let index = 0;
    return sources
      .map(({ name, items, always }) => {
        const wholeGroup = search.length >= 2 && name.toLowerCase().startsWith(search);
        const results: Result[] = items
          .flatMap((item) => {
            const match = always ? UNMATCHED : (fuzzyMatch(item.label, query) ?? (wholeGroup ? UNMATCHED : null));
            return match ? [{ ...item, ...match }] : [];
          })
          .sort((a, b) => a.score - b.score)
          .map((result) => ({ ...result, index: index++ }));
        return { name, results };
      })
      .filter((group) => group.results.length > 0);
  });

  let results = $derived(groups.flatMap((group) => group.results));

  $effect(() => {
    list?.querySelector(`#palette-${selected}`)?.scrollIntoView({ block: "nearest" });
  });

  async function openPalette() {
    query = "";
    selected = 0;
    dialog.showModal();
    const [challengeList, teamList, solves] = await Promise.all([
      api.listChallenges().catch(() => []),
      api.listTeams().catch(() => []),
      api.mySolves().catch(() => []),
    ]);
    challenges = challengeList;
    teams = teamList;
    solvedIds = new Set(solves);
  }

  function challengeItem(challenge: Challenge): Item {
    return {
      label: challenge.title,
      category: challenge.category,
      points: challenge.points,
      href: challengesHref({ open: challenge.id }),
      solved: solvedIds.has(challenge.id),
    };
  }

  function teamItem(team: Team): Item {
    return { label: team.name, rank: team.rank, points: team.score, href: `/teams/scout?team=${team.id}` };
  }

  function pick(item: Item) {
    dialog.close();
    goto(item.href);
  }

  function togglePalette(event: KeyboardEvent) {
    if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "k") return;
    event.preventDefault();
    if (dialog.open) dialog.close();
    else openPalette();
  }

  function moveSelection(event: KeyboardEvent) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      selected = Math.max(0, Math.min(selected + 1, results.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      selected = Math.max(selected - 1, 0);
    } else if (event.key === "Enter" && results[selected]) {
      event.preventDefault();
      pick(results[selected]);
    }
  }

  function closeOnBackdrop(event: MouseEvent) {
    if (event.target === dialog) dialog.close();
  }

  function hover(event: PointerEvent, index: number) {
    if (event.movementX || event.movementY) selected = index;
  }
</script>

<svelte:window onkeydown={togglePalette} />

{#snippet key(label: string)}
  <kbd
    class="inline-flex items-center justify-center min-w-5 h-5 px-1.5 font-sans text-2xs text-text/50 bg-elevated
      border border-text/12 border-b-2 rounded"
  >
    {label}
  </kbd>
{/snippet}

{#snippet iconKey(Icon: typeof ArrowUp)}
  <kbd
    class="inline-flex items-center justify-center w-5 h-5 text-text/50 bg-elevated border border-text/12 border-b-2
      rounded"
  >
    <Icon size="0.6875rem" strokeWidth={2.5} />
  </kbd>
{/snippet}

<dialog
  bind:this={dialog}
  onclick={closeOnBackdrop}
  class="mx-auto mt-[15vh] w-[38rem] max-w-[calc(100vw-2rem)] p-0 overflow-hidden rounded-lg bg-elevated border
    border-text/10 text-muted-text shadow-2xl shadow-black/50 backdrop:bg-black/60"
>
  <label class="flex items-center gap-2.5 px-4 h-13 bg-background border-b border-text/10 cursor-text">
    <Search size="0.875rem" class="shrink-0 text-accent/70" />
    <input
      type="text"
      placeholder="Search challenges, teams and pages..."
      role="combobox"
      aria-expanded="true"
      aria-controls="palette-list"
      aria-activedescendant="palette-{selected}"
      autocomplete="off"
      bind:value={query}
      oninput={() => (selected = 0)}
      onkeydown={moveSelection}
      class="flex-1 min-w-0 bg-transparent border-none outline-none p-0 text-body text-text"
    />
  </label>

  <div bind:this={list} id="palette-list" role="listbox" class="max-h-[55vh] overflow-y-auto p-1.5">
    {#each groups as group (group.name)}
      <div role="group" aria-label={group.name}>
        <div class="px-3 pt-3 pb-1 text-label text-text/40">{group.name}</div>
        {#each group.results as result (result.href)}
          <div
            id="palette-{result.index}"
            role="option"
            tabindex="-1"
            aria-selected={result.index === selected}
            onclick={() => pick(result)}
            onkeydown={() => {}}
            onpointermove={(e) => hover(e, result.index)}
            class={[
              "flex items-center gap-3 px-3 py-2 rounded-md cursor-pointer text-body",
              result.index === selected ? "bg-accent/15 text-text" : "text-muted-text",
              result.solved && "opacity-50",
            ]}
          >
            <span class="flex-1 min-w-0 truncate">
              {#each highlight(result.label, result.hits) as part, i (i)}
                {#if part.hit}<span class="text-accent font-semibold">{part.text}</span>{:else}{part.text}{/if}
              {/each}
            </span>
            {#if result.count !== undefined}
              <span class="shrink-0 text-label text-text/35 tabular-nums">
                {result.count}
                {result.count === 1 ? "challenge" : "challenges"}
              </span>
            {/if}
            {#if result.rank}
              <span class="shrink-0 text-label text-text/35 tabular-nums">#{result.rank}</span>
            {/if}
            {#if result.category}
              <CategoryBadge category={result.category} />
            {/if}
            {#if result.points !== undefined}
              <span class="shrink-0 w-10 text-right text-body font-bold text-pts tabular-nums">{result.points}</span>
            {/if}
          </div>
        {/each}
      </div>
    {:else}
      <div class="px-3 py-8 text-center text-body text-text/30">No matches for "{query}"</div>
    {/each}
  </div>

  <div class="flex items-center gap-4 px-4 py-2.5 bg-background border-t border-text/10 text-label text-text/35">
    <span class="flex items-center gap-1.5">{@render iconKey(ArrowUp)}{@render iconKey(ArrowDown)} navigate</span>
    <span class="flex items-center gap-1.5">{@render iconKey(CornerDownLeft)} open</span>
    <span class="flex items-center gap-1.5">{@render key("Esc")} close</span>
  </div>
</dialog>
