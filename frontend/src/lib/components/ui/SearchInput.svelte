<script lang="ts">
  import { Search } from "lucide-svelte";

  let {
    value = $bindable(""),
    placeholder,
    class: className = "",
  }: { value?: string; placeholder: string; class?: string } = $props();
</script>

<label
  class={[
    "flex items-center gap-2 h-9 px-3 rounded-md bg-background cursor-text",
    "transition-colors focus-within:ring-1 focus-within:ring-accent/60",
    className,
  ]}
>
  <Search size="0.8125rem" class="shrink-0 text-dim" />
  <input type="text" {placeholder} bind:value class="flex-1 min-w-0 outline-none text-xs text-muted-text" />
</label>
