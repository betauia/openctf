<script lang="ts">
  import { invalidateAll } from "$app/navigation";
  import { untrack } from "svelte";
  import * as api from "#library/api.js";
  import type { PublicSettings } from "#library/types.js";
  import { errorMessage } from "#library/utils.js";
  import { Check } from "lucide-svelte";

  type Form = ReturnType<typeof fromSettings>;

  let { settings }: { settings: PublicSettings } = $props();

  let savedValues = $state(untrack(() => fromSettings(settings)));
  let form = $state(untrack(() => fromSettings(settings)));
  let saving = $state(false);
  let saved = $state(false);
  let error = $state("");

  let changed = $derived((Object.keys(form) as (keyof Form)[]).some((key) => form[key] !== savedValues[key]));
  let problem = $derived(validate(form));

  function fromSettings(source: PublicSettings) {
    return {
      ctf_name: source.ctf_name,
      ctf_start: toLocalInput(source.ctf_start),
      ctf_end: toLocalInput(source.ctf_end),
      registration: source.registration,
      max_team_size: source.max_team_size,
      rules: source.rules,
    };
  }

  function toLocalInput(iso: string | null) {
    if (!iso) return "";
    const date = new Date(iso);
    return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
  }

  function validate(values: Form) {
    const name = values.ctf_name.trim();
    if (!name || name.length > 64) return "The CTF name must be 1-64 characters.";
    if (!values.ctf_start || !values.ctf_end) return "Set both a start and an end time.";
    if (new Date(values.ctf_start) >= new Date(values.ctf_end)) return "The end must be after the start.";
    if (!Number.isInteger(values.max_team_size) || values.max_team_size < 1) return "Max team size must be at least 1.";
    return "";
  }

  async function save(event: SubmitEvent) {
    event.preventDefault();
    if (problem || !changed) return;
    saving = true;
    error = "";
    try {
      await api.updateSettings({
        ctf_name: form.ctf_name.trim(),
        ctf_start: new Date(form.ctf_start).toISOString(),
        ctf_end: new Date(form.ctf_end).toISOString(),
        registration: form.registration,
        max_team_size: form.max_team_size,
        rules: form.rules,
      });
      savedValues = { ...form };
      saved = true;
      setTimeout(() => (saved = false), 2000);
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

<form onsubmit={save} class="card p-5 flex flex-col gap-5">
  <div class="card-title">Event</div>

  <div>
    {@render label("CTF name", "settings-name")}
    <input id="settings-name" type="text" maxlength="64" bind:value={form.ctf_name} class="field" />
  </div>

  <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
    <div>
      {@render label("Starts", "settings-start")}
      <input id="settings-start" type="datetime-local" bind:value={form.ctf_start} class="field [color-scheme:dark]" />
    </div>
    <div>
      {@render label("Ends", "settings-end")}
      <input id="settings-end" type="datetime-local" bind:value={form.ctf_end} class="field [color-scheme:dark]" />
    </div>
  </div>

  <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
    <div>
      {@render label("Max team size", "settings-team-size")}
      <input
        id="settings-team-size"
        type="number"
        min="1"
        bind:value={form.max_team_size}
        class="field [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none
          [&::-webkit-outer-spin-button]:appearance-none"
      />
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={form.registration}
      onclick={() => (form.registration = !form.registration)}
      class="flex items-center justify-between gap-3 h-[2.875rem] px-3 rounded-md bg-background border
        border-text/10 text-sm text-muted-text cursor-pointer transition-colors duration-100 hover:border-text/20"
    >
      Registration open
      <span
        class={[
          "relative w-9 h-5 shrink-0 rounded-full transition-colors duration-150",
          form.registration ? "bg-accent" : "bg-text/15",
        ]}
      >
        <span
          class={[
            "absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform duration-150",
            form.registration && "translate-x-4",
          ]}
        ></span>
      </span>
    </button>
  </div>

  <div>
    {@render label("Rules", "settings-rules")}
    <textarea id="settings-rules" rows="8" bind:value={form.rules} class="field resize-y leading-relaxed"></textarea>
    <p class="m-0 mt-1.5 text-label text-text/35">
      Shown on the Rules page as written. Rules and the theme are kept in memory by the backend and reset when it
      restarts.
    </p>
  </div>

  <div class="flex items-center justify-end gap-3 pt-4 border-t border-text/6">
    {#if error || (changed && problem)}
      <span class="mr-auto text-xs text-wrong">{error || problem}</span>
    {:else if saved}
      <span class="mr-auto inline-flex items-center gap-1.5 text-xs text-correct">
        <Check size="0.8125rem" />
        Saved
      </span>
    {/if}
    <button type="submit" disabled={!changed || !!problem || saving} class="btn-primary w-auto px-5">
      {saving ? "Saving..." : "Save changes"}
    </button>
  </div>
</form>
