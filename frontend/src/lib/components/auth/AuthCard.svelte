<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    title: string;
    notice?: string;
    error: string;
    busy: boolean;
    submitLabel: string;
    switchText: string;
    switchLabel: string;
    switchHref: string;
    onsubmit: (event: SubmitEvent) => void;
    children: Snippet;
  };
  let { title, notice, error, busy, submitLabel, switchText, switchLabel, switchHref, onsubmit, children }: Props =
    $props();
</script>

<div class="bg-raised text-text pt-nav min-h-dvh flex items-center justify-center">
  <div class="card rounded-xl py-8 px-8 w-[clamp(18.75rem,28vw,26.25rem)]">
    <h1 class={["text-2xl font-bold text-strong text-center m-0", notice ? "mb-2" : "mb-4"]}>{title}</h1>

    {#if notice}
      <p class="text-xs leading-[1.6] text-wrong/80 text-center mt-0 mb-4">{notice}</p>
    {/if}

    <form {onsubmit}>
      {@render children()}

      {#if error}
        <div class="text-label text-wrong mb-3">{error}</div>
      {/if}

      <button type="submit" disabled={busy} class="btn-primary w-full">
        {busy ? "..." : submitLabel}
      </button>
    </form>

    <p class="text-xs text-dim mt-5 mx-0 mb-0 text-center">
      {switchText} <a href={switchHref} class="text-accent">{switchLabel}</a>
    </p>
  </div>
</div>
