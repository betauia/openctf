<script lang="ts">
  import type { SettingsDraft } from "#library/settings.js";

  let { draft = $bindable() }: { draft: SettingsDraft } = $props();
</script>

{#snippet label(text: string, id: string)}
  <label for={id} class="block mb-1.5 text-label text-subtle">{text}</label>
{/snippet}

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
      border-text/10 text-sm text-muted-text transition-colors hover:border-text/20"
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
