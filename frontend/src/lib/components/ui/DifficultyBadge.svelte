<script lang="ts">
  import { formatLabel } from "#library/utils.js";

  type Props = { difficulty: string; title: string; pressed?: boolean; onclick: (event: MouseEvent) => void };
  let { difficulty, title, pressed, onclick }: Props = $props();
</script>

<button
  {onclick}
  {title}
  aria-pressed={pressed}
  class="inline-flex items-center align-middle gap-1 py-px px-2 text-2xs tracking-caps transition-opacity
    hover:opacity-75 diff-{difficulty.toLowerCase()}"
>
  {formatLabel(difficulty)}
</button>
