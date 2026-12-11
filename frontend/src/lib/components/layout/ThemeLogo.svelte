<script lang="ts">
  import betaLogo from "#assets/beta.svg?raw";
  import openctfLogo from "#assets/openctf.svg?raw";
  import type { ThemeId } from "#library/types.js";

  const LOGOS: Record<ThemeId, string> = { betauia: betaLogo, openctf: openctfLogo };

  let { theme, color, class: className = "h-5" }: { theme: ThemeId; color?: string; class?: string } = $props();
</script>

<span style:color class={["block [&>svg]:h-full [&>svg]:w-auto", className, !color && "text-accent"]}>
  {@html LOGOS[theme]}
</span>
