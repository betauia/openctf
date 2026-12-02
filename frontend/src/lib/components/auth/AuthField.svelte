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

<div class="flex flex-col gap-1.5 mb-4">
  <label for={id} class="text-label text-subtle tracking-caps">{label}</label>
  <input {id} {type} {autocomplete} {minlength} {maxlength} required bind:value class="field" />
  {#if hint}
    <span class="text-label text-dim">{hint}</span>
  {/if}
</div>
