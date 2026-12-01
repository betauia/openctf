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

<div class={["grid grid-flow-col auto-cols-fr gap-1 p-0.5 rounded-md bg-background border border-text/8", className]}>
  {#each options as option (option.label)}
    {@const selected = value === option.value}
    <button
      onclick={() => onchange(option.value)}
      aria-pressed={selected}
      class={[
        "py-1 px-3 rounded text-xs border-none cursor-pointer transition-colors duration-100",
        selected ? "bg-accent/15 text-text" : "bg-transparent text-text/45 hover:text-text/75",
      ]}
    >
      {option.label}
    </button>
  {/each}
</div>
