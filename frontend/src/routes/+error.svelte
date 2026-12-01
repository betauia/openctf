<script lang="ts">
  import { page } from "$app/state";
  import { ArrowLeft, House } from "lucide-svelte";

  const JOKES = [
    "You've wandered off the map. Points for exploring, minus points for everything else.",
    "404: flag not found. Also page not found. Also your sense of direction, apparently.",
    "This page is like your teammate's \"I'll look at the pwn challenge\": it never showed up.",
    "We checked robots.txt, the source, the cookies and the EXIF data. It's just gone.",
    "Congratulations, you found the only challenge with no flag and no challenge.",
    "Fuzzing the URL bar? Bold. Wrong, but bold.",
    "This page has been base64-decoded into nothing. Twice.",
    "Even with admin privileges this page wouldn't exist. We asked the backend team, they blamed the frontend.",
    "The page you're looking for is in another castle. The castle is also a 404.",
    "Have you tried turning the URL off and on again?",
    "sudo find / -name {page} 2>/dev/null returned nothing. Not even sudo can help you.",
    'Error 404: hint unlocked. The hint is "go back".',
    "This page got first blood on not existing.",
    "Our SOC has been notified that you are lost. They're laughing.",
    "Plot twist: the real flag was the 404s we hit along the way.",
  ];

  let notFound = $derived(page.status === 404);
  let joke = $derived.by(() => {
    const name = page.url.pathname.split("/").filter(Boolean).at(-1) ?? "/";
    return JOKES[Math.floor(Math.random() * JOKES.length)].replace("{page}", readable(name));
  });

  function readable(segment: string) {
    try {
      return decodeURIComponent(segment);
    } catch {
      return segment;
    }
  }
</script>

<svelte:head><title>{page.status} | OpenCTF</title></svelte:head>

<div class="min-h-page mt-nav bg-raised text-text flex items-center justify-center px-6">
  <div class="w-full max-w-[28rem] card rounded-xl p-8 text-center">
    <div class="text-5xl font-bold text-accent tabular-nums">{page.status}</div>
    <h1 class="m-0 mt-3 text-lg font-bold text-text">
      {notFound ? "Page not found" : "Something went wrong"}
    </h1>
    <p class="m-0 mt-2 text-body leading-[1.7] text-text/45">
      {notFound ? joke : (page.error?.message ?? "An unexpected error occurred.")}
    </p>
    <div class="flex items-center justify-center gap-2 mt-6">
      <button
        onclick={() => history.back()}
        class="inline-flex items-center gap-1.5 rounded-md border border-text/10 bg-transparent py-2 px-3.5
          text-xs text-text/60 cursor-pointer transition-colors duration-100 hover:text-text
          hover:border-text/25"
      >
        <ArrowLeft size="0.8125rem" />
        Back
      </button>
      <a
        href="/challenges"
        class="inline-flex items-center gap-1.5 rounded-md bg-accent py-2 px-3.5 text-xs font-semibold
          text-white no-underline transition-colors duration-100 hover:bg-accent-dark"
      >
        <House size="0.8125rem" />
        Challenges
      </a>
    </div>
  </div>
</div>
