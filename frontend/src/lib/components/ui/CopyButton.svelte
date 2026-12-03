<script lang="ts">
  import SwapIcon from "#components/ui/SwapIcon.svelte";
  import { Check, Copy } from "lucide-svelte";

  type Props = { text: string; size?: string; title?: string; class?: string };
  let { text, size = "0.875rem", title = "Copy", class: className = "" }: Props = $props();

  let copied = $state(false);
  let timer: ReturnType<typeof setTimeout>;

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      return;
    }
    copied = true;
    clearTimeout(timer);
    timer = setTimeout(() => (copied = false), 1500);
  }
</script>

<button {title} onclick={copy} class={className}>
  <SwapIcon icon={copied ? Check : Copy} {size} class={copied ? "text-correct" : ""} />
</button>
