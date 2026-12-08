<script lang="ts">
  type Props = {
    id: string;
    label: string;
    type: "text" | "email" | "password";
    autocomplete: AutoFill;
    value: string;
    minlength?: number;
    maxlength?: number;
    hint?: string;
  };
  let { id, label, type, autocomplete, value = $bindable(), minlength, maxlength, hint }: Props = $props();
</script>

<div class="mb-base">
  <div class="mb-tight flex items-baseline gap-2">
    <label for={id} class="text-label text-subtle tracking-caps">{label}</label>
    {#if hint}
      <span class="text-label text-dim">{hint}</span>
    {/if}
  </div>
  <input {id} {type} {autocomplete} {minlength} {maxlength} required bind:value class="field" />
</div>
