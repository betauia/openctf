<script lang="ts">
  type Props = {
    id: string;
    label: string;
    type: "text" | "email" | "password";
    autocomplete: AutoFill;
    value: string;
    minlength?: number;
    maxlength?: number;
    placeholder?: string;
  };
  let { id, label, type, autocomplete, value = $bindable(), minlength, maxlength, placeholder }: Props = $props();
</script>

<div class="mb-base">
  <label for={id} class="mb-tight block text-label text-dim tracking-caps">{label}</label>
  <input {id} {type} {autocomplete} {minlength} {maxlength} {placeholder} required bind:value class="field" />
</div>
