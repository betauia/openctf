<script lang="ts" generics="T">
  let {
    options,
    value,
    onchange,
    class: className = "",
  }: {
    options: { label: string; value: T }[];
    value: T;
    onchange: (value: T) => void;
    class?: string;
  } = $props();
</script>

<div class={["grid grid-flow-col auto-cols-fr gap-1 h-9 p-1 rounded-md bg-background", className]}>
  {#each options as option (option.label)}
    {@const selected = value === option.value}
    <button
      type="button"
      onclick={() => onchange(option.value)}
      aria-pressed={selected}
      class={[
        "py-1 px-4 rounded-inset text-xs transition-colors",
        selected ? "bg-accent/20 text-text" : "bg-transparent text-dim hover:text-soft",
      ]}
    >
      {option.label}
    </button>
  {/each}
</div>
