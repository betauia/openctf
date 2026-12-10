<script lang="ts">
  import betaLogo from "#assets/beta.svg?raw";
  import logo from "#assets/logo.png";
  import type { ThemeId } from "#library/types.js";

  let { theme, color, class: className = "h-5" }: { theme: ThemeId; color?: string; class?: string } = $props();
</script>

{#if theme === "betauia"}
  <span style:color class={["block [&>svg]:h-full [&>svg]:w-auto", className, !color && "text-accent"]}>
    {@html betaLogo}
  </span>
{:else}
  <img src={logo} alt="OpenCTF" width="242" height="56" class="{className} w-auto block opacity-90" />
{/if}
