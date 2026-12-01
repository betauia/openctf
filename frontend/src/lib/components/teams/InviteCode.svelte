<script lang="ts">
  import { fly } from "svelte/transition";
  import CopyButton from "#components/CopyButton.svelte";
  import { Check, RefreshCw } from "lucide-svelte";

  let {
    code,
    openSlots,
    isCaptain,
    onregenerate,
  }: {
    code: string;
    openSlots: number | null;
    isCaptain: boolean;
    onregenerate: () => Promise<boolean>;
  } = $props();

  let regenerating = $state(false);
  let regenerated = $state(false);

  async function regenerate() {
    if (!confirm("Generate a new code? The old one stops working.")) return;
    regenerating = true;
    regenerated = await onregenerate();
    regenerating = false;
    setTimeout(() => (regenerated = false), 1200);
  }
</script>

<div class="w-80 max-w-full rounded-md bg-background/70 border border-text/8 p-3.5">
  <div class="flex items-center justify-between mb-2">
    <span class="text-2xs tracking-[0.14em] text-text/40"> INVITE CODE </span>
    {#if openSlots !== null}
      <span class="text-2xs {openSlots === 0 ? 'text-wrong/80' : 'text-text/35'}">
        {#if openSlots === 0}
          Team is full
        {:else}
          {openSlots} {openSlots === 1 ? "slot" : "slots"} left
        {/if}
      </span>
    {/if}
  </div>
  <div class="flex items-center gap-2">
    <span class="relative flex-1 min-w-0 h-5 overflow-hidden">
      {#key code}
        <span
          in:fly={{ y: 14, duration: 260, delay: 60 }}
          out:fly={{ y: -14, duration: 200 }}
          class="absolute inset-0 font-mono text-body leading-5 tracking-[0.04em] truncate select-all
            {regenerated ? 'text-correct' : 'text-text'} transition-colors duration-700"
        >
          {code}
        </span>
      {/key}
    </span>
    <CopyButton
      text={code}
      title="Copy invite code"
      size="0.8125rem"
      class="flex items-center justify-center w-7 h-7 rounded bg-text/5 border-none text-text/50
        cursor-pointer shrink-0 transition-colors duration-100 hover:text-text hover:bg-text/10"
    />
    {#if isCaptain}
      <button
        onclick={regenerate}
        disabled={regenerating}
        title="Generate a new invite code"
        aria-label="Generate a new invite code"
        class="flex items-center justify-center w-7 h-7 rounded bg-text/5 border-none text-text/50
          cursor-pointer shrink-0 transition-colors duration-100 hover:text-text hover:bg-text/10
          disabled:cursor-default"
      >
        {#if regenerated}
          <Check size="0.8125rem" class="text-correct animate-[icon-pop_0.15s_ease-out]" />
        {:else}
          <RefreshCw size="0.8125rem" class={regenerating ? "animate-spin" : ""} />
        {/if}
      </button>
    {/if}
  </div>
  <div class="text-label text-text/30 mt-2">Share it with teammates so they can join.</div>
</div>
