<script lang="ts">
  import type { Check } from "lucide-svelte";
  import { blur, scale } from "svelte/transition";

  type Props = { icon: typeof Check; size: string; class?: string };
  let { icon: Icon, size, class: className = "" }: Props = $props();
</script>

<span class={["inline-grid", className]}>
  {#key Icon}
    <span
      class="col-start-1 row-start-1 inline-flex"
      in:scale={{ start: 0.5, duration: 150 }}
      out:blur={{ amount: 4, duration: 150 }}
    >
      <Icon {size} />
    </span>
  {/key}
</span>
