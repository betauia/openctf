<script lang="ts">
  import { page } from "$app/state";
  import { ChevronLeft, House } from "lucide-svelte";

  const JOKES = [
    "We would blame the intern, but this page was deployed on a Friday.",
    "There's no place like 127.0.0.1, and this page isn't there either.",
    "Our code is so clean, this page got garbage collected.",
    "404: flag not found. Also page not found. Also your sense of direction, apparently.",
    "Plot twist: the real flag was the 404s we hit along the way.",
    "This page was deleted in a force push. Nobody will admit to it.",
    "The cloud is just someone else's computer, and they lost this page too.",
    "I blame the backend team, they broke the API endpoint.",
    "It works on my machine.",
    "EY! I haven't made this page yet.",
    "You're lost, nothing here.",
    "Heard of 100% uptime? Backend hasn't.",
    "This page is in a better place now.",
    "You found a dead end. Sadly it's the intended one.",
    "Finding the page isn't a challenge.",
    "This page is in a better place now. Frontend killed it.",
    "Congratulations, you found the only page without bugs.",
    "This page is on the todo list, I think.",
    "What are you looking for a flag?",
    "We looked everywhere. Even in ... light mode.",
  ];

  let notFound = $derived(page.status === 404);
  const joke = JOKES[Math.floor(Math.random() * JOKES.length)];
</script>

<svelte:head><title>{page.status} | OpenCTF</title></svelte:head>

<div class="min-h-page mt-nav bg-raised text-text flex items-center justify-center px-6">
  <div class="w-full max-w-xs card p-section text-center">
    <div class="text-5xl font-bold text-accent tabular-nums">{page.status}</div>
    <h1 class="m-0 mt-3 text-lg font-bold text-text">
      {notFound ? "Page not found" : "Something went wrong"}
    </h1>
    <p class="m-0 mt-2 grid min-h-[3lh] content-center text-balance text-body leading-[1.7] text-subtle">
      {notFound ? joke : (page.error?.message ?? "An unexpected error occurred.")}
    </p>
    <div class="flex items-center justify-center gap-2 mt-6">
      <button onclick={() => history.back()} class="btn-secondary btn-sm">
        <ChevronLeft size="0.8125rem" />
        Back
      </button>
      <a href="/challenges" class="btn-primary btn-sm">
        <House size="0.8125rem" />
        Challenges
      </a>
    </div>
  </div>
</div>
