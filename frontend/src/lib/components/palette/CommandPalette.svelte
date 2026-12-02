<script lang="ts">
  import { goto, invalidateAll } from "$app/navigation";
  import { tick } from "svelte";
  import PaletteFooter from "#components/palette/PaletteFooter.svelte";
  import PaletteRow from "#components/palette/PaletteRow.svelte";
  import * as api from "#library/api.js";
  import { groupResults, paletteSources } from "#library/palette.js";
  import type { PaletteItem as Item, PaletteMenu } from "#library/palette.js";
  import type { Challenge, Team } from "#library/types.js";
  import { errorMessage } from "#library/utils.js";
  import { ChevronRight, Search } from "lucide-svelte";

  let { isAdmin = false }: { isAdmin?: boolean } = $props();

  let dialog: HTMLDialogElement;
  let input: HTMLInputElement;
  let list = $state<HTMLElement>();
  let stack = $state<PaletteMenu[]>([]);
  let running = $state(false);
  let error = $state("");
  let query = $state("");
  let selected = $state(0);
  let challenges = $state<Challenge[]>([]);
  let teams = $state<Team[]>([]);
  let solvedIds = $state(new Set<string>());

  let menu = $derived(stack.at(-1));

  let groups = $derived(groupResults(paletteSources({ menu, query, challenges, teams, solvedIds, isAdmin }), query));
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
      (isAdmin ? api.adminTeams() : api.listTeams()).catch(() => []),
      api.mySolves().catch(() => []),
    ]);
    challenges = challengeList;
    teams = teamList;
    solvedIds = new Set(solves);
  }

  function showLevel(levels: typeof stack, initialQuery = "") {
    stack = levels;
    query = initialQuery;
    selected = 0;
    error = "";
  }

  function openMenu(item: Item) {
    if (item.items || item.prompt) {
      showLevel([...stack, { title: item.label, items: item.items ?? [], prompt: item.prompt }], item.prompt?.initial);
      if (item.prompt) tick().then(() => input.select());
    }
  }

  function openMenuFromClick(event: MouseEvent, item: Item) {
    event.stopPropagation();
    openMenu(item);
    input.focus();
  }

  async function runAction(action: () => Promise<unknown>) {
    if (running) return;
    running = true;
    try {
      await action();
      dialog.close();
      await invalidateAll();
    } catch (e) {
      error = errorMessage(e, "That action failed");
    }
    running = false;
  }

  function pick(item: Item) {
    if (item.back) showLevel(stack.slice(0, -1));
    else if (item.run) runAction(item.run);
    else if (item.href) {
      dialog.close();
      goto(item.href);
    } else openMenu(item);
  }

  function goBack(event: Event) {
    if (stack.length === 0) return;
    event.preventDefault();
    showLevel(stack.slice(0, -1));
  }

  function togglePalette(event: KeyboardEvent) {
    if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "k") return;
    event.preventDefault();
    if (dialog.open) dialog.close();
    else openPalette();
  }

  function moveSelection(event: KeyboardEvent) {
    const current = results[selected];
    if (event.key === "ArrowDown") {
      event.preventDefault();
      selected = Math.max(0, Math.min(selected + 1, results.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      selected = Math.max(selected - 1, 0);
    } else if (event.key === "Enter" && current) {
      event.preventDefault();
      pick(current);
    } else if ((event.key === "Tab" || event.key === "ArrowRight") && (current?.items || current?.prompt)) {
      if (event.key === "ArrowRight" && input.selectionStart !== query.length) return;
      event.preventDefault();
      openMenu(current);
    } else if (event.key === "Backspace" && query === "") {
      goBack(event);
    }
  }

  function closeOnBackdrop(event: MouseEvent) {
    if (event.target === dialog) dialog.close();
  }
</script>

<svelte:window onkeydown={togglePalette} />

<dialog
  bind:this={dialog}
  onclick={closeOnBackdrop}
  oncancel={goBack}
  onclose={() => showLevel([])}
  class="mx-auto mt-[15vh] w-[38rem] max-w-[calc(100vw-2rem)] overflow-hidden rounded-lg bg-elevated border
    border-text/10 text-muted-text shadow-2xl shadow-black/50 backdrop:bg-black/60"
>
  <label class="flex items-center gap-2.5 px-4 h-12 bg-background border-b border-text/10 cursor-text">
    <Search size="0.875rem" class="shrink-0 text-dim" />
    {#each stack as level (level.title)}
      <span class="shrink-0 max-w-40 truncate text-body text-soft">{level.title}</span>
      <ChevronRight size="0.75rem" class="shrink-0 text-faint" />
    {/each}
    <input
      bind:this={input}
      type="text"
      placeholder={menu?.prompt?.placeholder ?? (menu ? "Search actions..." : "Search challenges, teams and pages...")}
      role="combobox"
      aria-expanded="true"
      aria-controls="palette-list"
      aria-activedescendant="palette-{selected}"
      autocomplete="off"
      bind:value={query}
      oninput={() => (selected = 0)}
      onkeydown={moveSelection}
      class="flex-1 min-w-0 outline-none text-body text-text"
    />
  </label>

  {#if error}
    <div class="px-4 py-2 border-b border-text/10 text-label text-wrong">{error}</div>
  {/if}

  <div bind:this={list} id="palette-list" role="listbox" class="max-h-[55vh] overflow-y-auto p-1.5">
    {#each groups as group (group.name)}
      <div role="group" aria-label={group.name}>
        <div class="px-3 pt-3 pb-1.5 text-2xs tracking-caps uppercase text-dim">{group.name}</div>
        {#each group.results as result (result.index)}
          <PaletteRow
            {result}
            selected={result.index === selected}
            onpick={() => pick(result)}
            onhover={() => (selected = result.index)}
            onopen={(e) => openMenuFromClick(e, result)}
          />
        {/each}
      </div>
    {:else}
      <div class="px-3 py-8 text-center text-body text-dim">
        {menu?.prompt ? "Type a new name" : `No matches for "${query}"`}
      </div>
    {/each}
  </div>

  <PaletteFooter inMenu={!!menu} />
</dialog>
