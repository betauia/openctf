<script lang="ts">
  import { ChevronRight } from "lucide-svelte";

  let { href, label }: { href: string; label: string } = $props();
</script>

<a
  {href}
  class="inline-flex items-center gap-1 text-label text-dim transition-colors
    hover:text-accent"
>
  {label}
  <ChevronRight size="0.6875rem" />
</a>
