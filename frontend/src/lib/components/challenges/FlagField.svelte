<script lang="ts" module>
  import * as api from "#library/api.js";
  import { errorMessage } from "#library/utils.js";

  export type FlagResult = { ok: boolean; message: string };

  export async function submitFlag(flag: string, challengeId?: string): Promise<FlagResult> {
    try {
      const result = await api.submitFlag(flag, challengeId);
      if (!result.correct) return { ok: false, message: "Incorrect flag, try again." };
      return { ok: true, message: result.points ? `Correct! +${result.points} points` : "Already solved" };
    } catch (e) {
      return { ok: false, message: errorMessage(e, "Submission failed.") };
    }
  }
</script>

<script lang="ts">
  import { confetti } from "#library/confetti.js";
  import SwapIcon from "#components/ui/SwapIcon.svelte";
  import { CornerDownLeft, Check, Flag } from "lucide-svelte";

  let {
    label,
    placeholder,
    large = false,
    onsubmit,
  }: {
    label: string;
    placeholder: string;
    large?: boolean;
    onsubmit: (flag: string) => Promise<FlagResult>;
  } = $props();

  let value = $state("");
  let result = $state<FlagResult | null>(null);
  let button: HTMLButtonElement;
  let submitting = false;

  let flag = $derived(value.trim());
  let iconSize = $derived(large ? "0.875rem" : "0.8125rem");

  $effect(() => {
    if (!result) return;
    const timer = setTimeout(() => (result = null), 3000);
    return () => clearTimeout(timer);
  });

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    if (!flag || submitting) return;
    result = null;
    const origin = button.getBoundingClientRect();
    submitting = true;
    result = await onsubmit(flag);
    submitting = false;
    if (result.ok) {
      value = "";
      confetti(origin);
    }
  }
</script>

<div class="relative {large ? 'w-full' : 'flex-none w-80'}">
  <form
    onsubmit={submit}
    data-form-type="other"
    class="flex items-center gap-2 rounded-md bg-background border transition-colors
      {result && !result.ok ? 'border-wrong/60' : 'border-text/10 focus-within:border-accent/60'} {large
      ? 'h-[2.5rem] pl-3.5 pr-1.5'
      : 'h-[2.125rem] pl-3 pr-1'}"
  >
    <Flag size={iconSize} class="shrink-0 text-dim" />
    <input
      type="text"
      {placeholder}
      aria-label={label}
      autocomplete="off"
      data-lpignore="true"
      bind:value
      oninput={() => (result = null)}
      class="flex-1 min-w-0 outline-none font-mono text-muted-text
        {large ? 'text-body' : 'text-xs'}"
    />
    <button
      bind:this={button}
      type="submit"
      aria-label="Submit flag"
      disabled={!flag}
      class={[
        "flex items-center justify-center shrink-0 rounded transition-colors",
        "duration-150 disabled:cursor-default",
        result?.ok && "bg-correct-dark text-white",
        result && !result.ok && "bg-wrong-dark text-white",
        !result && flag && "bg-accent text-white hover:bg-accent-dark",
        !result && !flag && "bg-text/6 text-dim",
        large ? "w-[1.875rem] h-[1.875rem]" : "w-[1.625rem] h-[1.625rem]",
      ]}
    >
      <SwapIcon icon={result?.ok ? Check : CornerDownLeft} size={iconSize} />
    </button>
  </form>
  {#if result?.message}
    <div
      class={[
        "text-label",
        large ? "mt-1.5" : "absolute top-full left-0 mt-1",
        result.ok ? "text-correct" : "text-wrong",
      ]}
    >
      {result.message}
    </div>
  {/if}
</div>
