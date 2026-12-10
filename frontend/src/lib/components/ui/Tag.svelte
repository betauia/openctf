<script lang="ts">
  import type { Crown } from "lucide-svelte";

  type Props = { label: string; tone?: "accent" | "correct" | "wrong" | "pts" | "muted"; Icon?: typeof Crown };
  let { label, tone = "accent", Icon }: Props = $props();
</script>

<span
  class={[
    "inline-flex items-center align-middle gap-1 shrink-0 py-px px-2 text-2xs tracking-caps",
    tone === "accent" && "text-accent bg-accent/10",
    tone === "correct" && "text-correct bg-correct/10",
    tone === "wrong" && "text-wrong bg-wrong/10",
    tone === "pts" && "text-pts bg-pts/10",
    tone === "muted" && "text-subtle bg-text/5",
  ]}
>
  {#if Icon}<Icon size="0.625rem" />{/if}
  {label}
</span>
