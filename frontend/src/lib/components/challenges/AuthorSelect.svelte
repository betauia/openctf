<script lang="ts">
  import { scale } from "svelte/transition";
  import { Check, ChevronDown } from "lucide-svelte";

  let {
    authors,
    selected,
    onselect,
  }: {
    authors: string[];
    selected: string | null;
    onselect: (author: string | null) => void;
  } = $props();

  let open = $state(false);
  let highlighted = $state(0);
  let box = $state<HTMLElement>();

  let options = $derived([null, ...authors]);

  function openMenu() {
    highlighted = Math.max(0, options.indexOf(selected));
    open = true;
  }

  function toggleMenu() {
    if (open) open = false;
    else openMenu();
  }

  function pick(author: string | null) {
    onselect(author);
    open = false;
  }

  function handleKey(event: KeyboardEvent) {
    if (event.key === "Escape" && open) {
      event.stopPropagation();
      open = false;
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) return openMenu();
      const step = event.key === "ArrowDown" ? 1 : -1;
      highlighted = Math.min(Math.max(highlighted + step, 0), options.length - 1);
    } else if ((event.key === "Enter" || event.key === " ") && open) {
      event.preventDefault();
      pick(options[highlighted]);
    }
  }

  function closeOnOutsideClick(event: MouseEvent) {
    if (open && box && !event.composedPath().includes(box)) open = false;
  }
</script>

<svelte:window onclick={closeOnOutsideClick} />

<div id="filter-author-label" class="mb-2 text-label text-dim">Author</div>
<div bind:this={box} class="relative">
  <button
    onclick={toggleMenu}
    onkeydown={handleKey}
    aria-haspopup="listbox"
    aria-expanded={open}
    aria-labelledby="filter-author-label"
    class="flex items-center justify-between gap-2 w-full h-8 pl-2 pr-2.5 rounded-md bg-background border
      text-xs text-left transition-colors
      {open ? 'border-accent/60' : 'border-text/10 hover:border-text/20'}
      {selected ? 'text-text' : 'text-subtle'}"
  >
    <span class="truncate">{selected ?? "Any author"}</span>
    <ChevronDown
      size="0.75rem"
      class="shrink-0 text-dim transition-transform duration-150 {open ? 'rotate-180' : ''}"
    />
  </button>
  {#if open}
    <ul
      role="listbox"
      aria-labelledby="filter-author-label"
      class="absolute left-0 right-0 top-full z-10 mt-1 mb-0 mx-0 p-1 list-none max-h-48 overflow-y-auto
        rounded-md bg-elevated border border-text/10 shadow-lg shadow-black/30"
    >
      {#each options as author, i (author ?? "")}
        {@const chosen = selected === author}
        <li
          role="option"
          aria-selected={chosen}
          onclick={() => pick(author)}
          onkeydown={() => {}}
          onpointermove={() => (highlighted = i)}
          class="flex items-center justify-between gap-2 px-2 py-1.5 rounded text-xs cursor-pointer
            {i === highlighted ? 'bg-accent/15 text-text' : 'text-soft'}"
        >
          <span class="truncate">{author ?? "Any author"}</span>
          {#if chosen}<span class="inline-flex shrink-0 text-accent" in:scale={{ start: 0.5, duration: 150 }}>
              <Check size="0.75rem" />
            </span>{/if}
        </li>
      {/each}
    </ul>
  {/if}
</div>
