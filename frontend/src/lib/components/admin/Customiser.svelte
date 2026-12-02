<script lang="ts">
  import { beforeNavigate, invalidateAll } from "$app/navigation";
  import { untrack } from "svelte";
  import GeneralFields from "#components/admin/GeneralFields.svelte";
  import LivePreview from "#components/admin/LivePreview.svelte";
  import ThemeOptions from "#components/admin/ThemeOptions.svelte";
  import * as api from "#library/api.js";
  import { fromSettings, toIso, validateDraft } from "#library/settings.js";
  import type { SettingsDraft as Draft } from "#library/settings.js";
  import type { MyTeam, PublicSettings, Team, User } from "#library/types.js";
  import { errorMessage } from "#library/utils.js";
  import { Check, ChevronDown, Palette, ScrollText, SlidersHorizontal } from "lucide-svelte";

  type Props = {
    settings: PublicSettings;
    user: User | null;
    teams: Team[];
    myTeam: MyTeam | null;
    solvedCount: number;
    challengeCount: number;
  };
  let { settings, user, teams, myTeam, solvedCount, challengeCount }: Props = $props();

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
  let error = $state("");

  let changedKeys = $derived((Object.keys(draft) as (keyof Draft)[]).filter((key) => draft[key] !== saved[key]));
  let problem = $derived(validateDraft(draft));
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

{#snippet rulesFields()}
  <textarea
    id="settings-rules"
    aria-label="Rules"
    rows="12"
    bind:value={draft.rules}
    onfocus={() => (preview = "rules")}
    class="field resize-y leading-relaxed"></textarea>
  <p class="text-label text-dim">Kept in the backend's memory, so it resets when the backend restarts.</p>
{/snippet}

{#snippet appearanceFields()}
  <ThemeOptions value={draft.theme} onchange={(theme) => (draft.theme = theme)} />
  <p class="text-label text-dim">Kept in the backend's memory, so it resets when the backend restarts.</p>
{/snippet}

<div class="grid grid-cols-1 lg:grid-cols-[26rem_minmax(0,1fr)] gap-4 items-start">
  <form onsubmit={save} class="card overflow-hidden">
    {#each SECTIONS as section, index (section.id)}
      <details open={index === 0} class={["group", index > 0 && "border-t border-text/6"]}>
        <summary
          class="flex items-center gap-3 px-4 py-3.5 cursor-pointer list-none select-none transition-colors
             hover:bg-text/3 [&::-webkit-details-marker]:hidden"
        >
          <section.Icon size="0.9375rem" class="shrink-0 text-dim group-open:text-accent" />
          <span class="flex flex-col flex-1 min-w-0">
            <span class="flex items-center gap-2 text-body font-medium text-strong">
              {section.name}
              {#if sectionChanged(section.keys)}
                <span title="Unsaved changes" class="w-1.5 h-1.5 rounded-full bg-accent"></span>
              {/if}
            </span>
            <span class="text-label text-dim">{section.description}</span>
          </span>
          <ChevronDown
            size="0.875rem"
            class="shrink-0 text-dim transition-transform duration-150 group-open:rotate-180"
          />
        </summary>
        <div class="flex flex-col gap-4 px-4 pb-5 pt-1">
          {#if section.id === "general"}
            <GeneralFields bind:draft />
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
        <span class="mr-auto text-xs text-subtle">Unsaved changes</span>
      {/if}
      <button type="button" onclick={discard} disabled={changedKeys.length === 0 || saving} class="btn-secondary">
        Discard
      </button>
      <button type="submit" disabled={changedKeys.length === 0 || !!problem || saving} class="btn-primary">
        {saving ? "Saving..." : "Save changes"}
      </button>
    </div>
  </form>

  <LivePreview bind:view={preview} settings={previewSettings} {user} {teams} {myTeam} {solvedCount} {challengeCount} />
</div>
