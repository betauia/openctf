<script lang="ts">
  import { ArrowRight } from "lucide-svelte";

  let { href, label }: { href: string; label: string } = $props();
</script>

<a
  {href}
  class="inline-flex items-center gap-1 text-label text-text/35 no-underline transition-colors duration-100
    hover:text-accent"
>
  {label}
  <ArrowRight size="0.6875rem" />
</a>
