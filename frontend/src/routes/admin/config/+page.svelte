<script lang="ts">
  import { invalidateAll } from "$app/navigation";
  import ThemeLogo from "#components/ThemeLogo.svelte";
  import SettingsForm from "#components/admin/SettingsForm.svelte";
  import * as api from "#library/api.js";
  import { THEMES } from "#library/themes.js";
  import type { ThemeId } from "#library/types.js";
  import { errorMessage } from "#library/utils.js";
  import { Check } from "lucide-svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  let saving = $state<ThemeId | null>(null);
  let error = $state("");
  let active = $derived(data.settings?.theme ?? "betauia");

  async function pick(theme: ThemeId) {
    if (theme === active || saving) return;
    saving = theme;
    error = "";
    try {
      await api.updateSettings({ theme });
      await invalidateAll();
    } catch (e) {
      error = errorMessage(e, "Could not save the theme");
    }
    saving = null;
  }
</script>

<svelte:head><title>Admin | Config</title></svelte:head>

<div class="flex justify-center">
  <div class="w-full max-w-[48rem] pt-6 pb-10 px-6 flex flex-col gap-6">
    <h1 class="text-2xl font-bold text-text/92 m-0">Config</h1>

    {#if data.settings}
      <SettingsForm settings={data.settings} />
    {/if}

    <section class="card p-5">
      <div class="card-title mb-4">Theme</div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {#each THEMES as theme (theme.id)}
          {@const selected = theme.id === active}
          <button
            onclick={() => pick(theme.id)}
            aria-label={theme.name}
            disabled={saving !== null}
            class={[
              "group relative text-left rounded-md border p-4 cursor-pointer transition-colors duration-100",
              "disabled:cursor-wait",
              selected ? "border-accent bg-accent/8" : "border-text/10 bg-background/40 hover:border-text/25",
            ]}
          >
            <span class="h-6 flex items-center mb-3">
              <ThemeLogo theme={theme.id} color={theme.swatches[3]} class="h-full" />
            </span>
            <span class="flex items-center gap-1.5">
              {#each theme.swatches as color (color)}
                <span class="w-6 h-6 rounded border border-text/10" style:background={color}></span>
              {/each}
            </span>
            {#if selected}
              <span
                class="absolute top-3 right-3 flex items-center justify-center w-5 h-5 rounded-full bg-accent
                  text-white"
              >
                <Check size="0.75rem" />
              </span>
            {:else if saving === theme.id}
              <span class="absolute top-3 right-3 text-label text-text/40"> Saving... </span>
            {/if}
          </button>
        {/each}
      </div>

      {#if error}
        <div class="mt-3 text-xs text-wrong">{error}</div>
      {/if}
    </section>
  </div>
</div>
