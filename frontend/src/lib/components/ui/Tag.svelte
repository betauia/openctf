<script lang="ts">
  let { label, tone = "accent" }: { label: string; tone?: "accent" | "wrong" | "muted" } = $props();
</script>

<span
  class={[
    "shrink-0 text-3xs tracking-[0.1em] border py-px px-1.5",
    tone === "accent" && "text-accent bg-accent/12 border-accent/28",
    tone === "wrong" && "text-wrong bg-wrong/10 border-wrong/30",
    tone === "muted" && "text-text/50 bg-text/5 border-text/15",
  ]}
>
  {label}
</span>
