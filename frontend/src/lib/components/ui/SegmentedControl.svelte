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

<div
  class={[
    "grid grid-flow-col auto-cols-fr gap-1 h-[2.125rem] p-0.5 rounded-md bg-background border border-text/8",
    className,
  ]}
>
  {#each options as option (option.label)}
    {@const selected = value === option.value}
    <button
      type="button"
      onclick={() => onchange(option.value)}
      aria-pressed={selected}
      class={[
        "py-1 px-3 rounded text-xs transition-colors ",
        selected ? "bg-accent/15 text-text" : "bg-transparent text-subtle hover:text-soft",
      ]}
    >
      {option.label}
    </button>
  {/each}
</div>
