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
    "flex items-center gap-2 h-[2.125rem] px-3 rounded-md bg-background border border-text/10 cursor-text",
    "transition-colors duration-100 focus-within:border-accent/60",
    className,
  ]}
>
  <Search size="0.8125rem" class="shrink-0 text-text/30" />
  <input
    type="text"
    {placeholder}
    bind:value
    class="flex-1 min-w-0 bg-transparent border-none outline-none p-0 text-xs text-muted-text"
  />
</label>
