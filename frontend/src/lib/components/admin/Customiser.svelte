<script lang="ts">
  import { beforeNavigate, invalidateAll } from "$app/navigation";
  import { untrack } from "svelte";
  import ThemeOptions from "#components/admin/ThemeOptions.svelte";
  import HomeView from "#components/home/HomeView.svelte";
  import RulesView from "#components/RulesView.svelte";
  import SegmentedControl from "#components/ui/SegmentedControl.svelte";
  import * as api from "#library/api.js";
  import type { MyTeam, PublicSettings, Team, User } from "#library/types.js";
  import { errorMessage } from "#library/utils.js";
  import { Check, ChevronDown, Palette, ScrollText, SlidersHorizontal } from "lucide-svelte";

  type Draft = ReturnType<typeof fromSettings>;
  type Props = {
    settings: PublicSettings;
    user: User | null;
    teams: Team[];
    myTeam: MyTeam | null;
    solvedCount: number;
    challengeCount: number;
  };
  let { settings, user, teams, myTeam, solvedCount, challengeCount }: Props = $props();

  const PAGE_WIDTH = 1280;
  const PREVIEWS = [
    { label: "Home", value: "home" },
    { label: "Rules", value: "rules" },
  ];
  const SECTIONS = [
    {
      id: "general",
      name: "General",
      description: "Event name, dates, registration and team size",
      Icon: SlidersHorizontal,
      keys: ["ctf_name", "ctf_start", "ctf_end", "registration", "max_team_size"],
    },
    {
      id: "rules",
      name: "Rules",
      description: "What players see on the Rules page",
      Icon: ScrollText,
      keys: ["rules"],
    },
    { id: "appearance", name: "Appearance", description: "Theme, logo and colours", Icon: Palette, keys: ["theme"] },
  ] as const;

  let saved = $state(untrack(() => fromSettings(settings)));
  let draft = $state(untrack(() => fromSettings(settings)));
  let preview = $state("home");
  let saving = $state(false);
  let justSaved = $state(false);
  let previewWidth = $state(0);
  let pageHeight = $state(0);
  let error = $state("");

  let changedKeys = $derived((Object.keys(draft) as (keyof Draft)[]).filter((key) => draft[key] !== saved[key]));
  let problem = $derived(validate(draft));
  let scale = $derived(previewWidth ? Math.min(1, previewWidth / PAGE_WIDTH) : 1);
  let previewSettings = $derived({
    ...settings,
    ...draft,
    ctf_name: draft.ctf_name.trim() || settings.ctf_name,
    ctf_start: toIso(draft.ctf_start),
    ctf_end: toIso(draft.ctf_end),
  });

  beforeNavigate((navigation) => {
    if (changedKeys.length === 0) return;
    if (navigation.type === "leave" || !confirm("You have unsaved changes. Leave without saving?")) {
      navigation.cancel();
    }
  });

  function fromSettings(source: PublicSettings) {
    return {
      ctf_name: source.ctf_name,
      ctf_start: toLocalInput(source.ctf_start),
      ctf_end: toLocalInput(source.ctf_end),
      registration: source.registration,
      max_team_size: source.max_team_size,
      rules: source.rules,
      theme: source.theme,
    };
  }

  function toLocalInput(iso: string | null) {
    const date = new Date(iso ?? "");
    if (isNaN(date.getTime())) return "";
    return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
  }

  function toIso(local: string) {
    const date = new Date(local);
    return isNaN(date.getTime()) ? null : date.toISOString();
  }

  function validate(values: Draft) {
    const name = values.ctf_name.trim();
    if (!name || name.length > 64) return "The CTF name must be 1-64 characters.";
    if (!values.ctf_start || !values.ctf_end) return "Set both a start and an end time.";
    if (new Date(values.ctf_start) >= new Date(values.ctf_end)) return "The end must be after the start.";
    if (!Number.isInteger(values.max_team_size) || values.max_team_size < 1) return "Max team size must be at least 1.";
    return "";
  }

  function sectionChanged(keys: readonly (keyof Draft)[]) {
    return keys.some((key) => changedKeys.includes(key));
  }

  function discard() {
    draft = { ...saved };
    error = "";
  }

  async function save(event: SubmitEvent) {
    event.preventDefault();
    if (problem || changedKeys.length === 0 || saving) return;
    const submitted = { ...draft };
    const body = {
      ...submitted,
      ctf_name: submitted.ctf_name.trim(),
      ctf_start: toIso(submitted.ctf_start),
      ctf_end: toIso(submitted.ctf_end),
    };
    saving = true;
    error = "";
    try {
      await api.updateSettings(Object.fromEntries(changedKeys.map((key) => [key, body[key]])));
      saved = submitted;
      justSaved = true;
      setTimeout(() => (justSaved = false), 2000);
      await invalidateAll();
    } catch (e) {
      error = errorMessage(e, "Could not save the settings");
    }
    saving = false;
  }
</script>

{#snippet label(text: string, id: string)}
  <label for={id} class="block mb-1.5 text-label text-text/50">{text}</label>
{/snippet}

{#snippet generalFields()}
  <div>
    {@render label("CTF name", "settings-name")}
    <input id="settings-name" type="text" maxlength="64" bind:value={draft.ctf_name} class="field" />
  </div>
  <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
    <div>
      {@render label("Starts", "settings-start")}
      <input id="settings-start" type="datetime-local" bind:value={draft.ctf_start} class="field [color-scheme:dark]" />
    </div>
    <div>
      {@render label("Ends", "settings-end")}
      <input id="settings-end" type="datetime-local" bind:value={draft.ctf_end} class="field [color-scheme:dark]" />
    </div>
  </div>
  <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
    <div>
      {@render label("Max team size", "settings-team-size")}
      <input
        id="settings-team-size"
        type="number"
        min="1"
        bind:value={draft.max_team_size}
        class="field [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none
          [&::-webkit-outer-spin-button]:appearance-none"
      />
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={draft.registration}
      onclick={() => (draft.registration = !draft.registration)}
      class="flex items-center justify-between gap-3 h-[2.875rem] px-3 rounded-md bg-background border
        border-text/10 text-sm text-muted-text cursor-pointer transition-colors duration-100 hover:border-text/20"
    >
      Registration open
      <span
        class={[
          "relative w-9 h-5 shrink-0 rounded-full transition-colors duration-150",
          draft.registration ? "bg-accent" : "bg-text/15",
        ]}
      >
        <span
          class={[
            "absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform duration-150",
            draft.registration && "translate-x-4",
          ]}
        ></span>
      </span>
    </button>
  </div>
{/snippet}

{#snippet rulesFields()}
  <textarea
    id="settings-rules"
    aria-label="Rules"
    rows="12"
    bind:value={draft.rules}
    onfocus={() => (preview = "rules")}
    class="field resize-y leading-relaxed"></textarea>
  <p class="m-0 text-label text-text/35">Kept in the backend's memory, so it resets when the backend restarts.</p>
{/snippet}

{#snippet appearanceFields()}
  <ThemeOptions value={draft.theme} onchange={(theme) => (draft.theme = theme)} />
  <p class="m-0 text-label text-text/35">Kept in the backend's memory, so it resets when the backend restarts.</p>
{/snippet}

<div class="grid grid-cols-1 lg:grid-cols-[26rem_minmax(0,1fr)] gap-6 items-start">
  <form onsubmit={save} class="card overflow-hidden">
    {#each SECTIONS as section, index (section.id)}
      <details open={index === 0} class={["group", index > 0 && "border-t border-text/6"]}>
        <summary
          class="flex items-center gap-3 px-4 py-3.5 cursor-pointer list-none select-none transition-colors
            duration-100 hover:bg-text/3 [&::-webkit-details-marker]:hidden"
        >
          <section.Icon size="0.9375rem" class="shrink-0 text-text/40 group-open:text-accent" />
          <span class="flex flex-col flex-1 min-w-0">
            <span class="flex items-center gap-2 text-body font-medium text-text/85">
              {section.name}
              {#if sectionChanged(section.keys)}
                <span title="Unsaved changes" class="w-1.5 h-1.5 rounded-full bg-accent"></span>
              {/if}
            </span>
            <span class="text-label text-text/40">{section.description}</span>
          </span>
          <ChevronDown
            size="0.875rem"
            class="shrink-0 text-text/35 transition-transform duration-150 group-open:rotate-180"
          />
        </summary>
        <div class="flex flex-col gap-4 px-4 pb-5 pt-1">
          {#if section.id === "general"}
            {@render generalFields()}
          {:else if section.id === "rules"}
            {@render rulesFields()}
          {:else}
            {@render appearanceFields()}
          {/if}
        </div>
      </details>
    {/each}

    <div class="flex items-center justify-end gap-2 px-4 py-3 border-t border-text/6 bg-background/40">
      {#if error || (changedKeys.length > 0 && problem)}
        <span class="mr-auto text-xs text-wrong">{error || problem}</span>
      {:else if justSaved}
        <span class="mr-auto inline-flex items-center gap-1.5 text-xs text-correct">
          <Check size="0.8125rem" />
          Saved
        </span>
      {:else if changedKeys.length > 0}
        <span class="mr-auto text-xs text-text/45">Unsaved changes</span>
      {/if}
      <button
        type="button"
        onclick={discard}
        disabled={changedKeys.length === 0 || saving}
        class="h-9 px-3.5 rounded-md bg-transparent border border-text/10 text-body text-text/60 cursor-pointer
          transition-colors duration-100 hover:enabled:text-text hover:enabled:border-text/20
          disabled:opacity-40 disabled:cursor-default"
      >
        Discard
      </button>
      <button type="submit" disabled={changedKeys.length === 0 || !!problem || saving} class="btn-primary w-auto px-5">
        {saving ? "Saving..." : "Save changes"}
      </button>
    </div>
  </form>

  <div class="flex flex-col gap-2 lg:sticky lg:top-[calc(var(--spacing-nav)+4.5rem)]">
    <div class="flex items-center justify-between">
      <span class="text-label text-text/45">Live preview</span>
      <SegmentedControl options={PREVIEWS} value={preview} onchange={(value) => (preview = value)} class="w-40" />
    </div>
    <div
      inert
      data-theme={draft.theme}
      bind:clientWidth={previewWidth}
      class="rounded-lg border border-text/10 bg-raised overflow-x-hidden overflow-y-auto
        lg:max-h-[calc(100vh-var(--spacing-nav)-8rem)]"
    >
      <div class="relative overflow-hidden" style:height="{pageHeight * scale}px">
        <div
          bind:clientHeight={pageHeight}
          class="absolute top-0 left-0 origin-top-left bg-raised text-text"
          style:width="{PAGE_WIDTH}px"
          style:transform="scale({scale})"
        >
          {#if preview === "home"}
            <HomeView settings={previewSettings} {user} {teams} {myTeam} {solvedCount} {challengeCount} />
          {:else}
            <RulesView rules={draft.rules} />
          {/if}
        </div>
      </div>
    </div>
  </div>
</div>
