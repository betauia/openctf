<script lang="ts">
  import { invalidateAll } from "$app/navigation";
  import { page } from "$app/state";
  import CommandPalette from "#components/palette/CommandPalette.svelte";
  import Nav from "#components/layout/Nav.svelte";
  import SolveToasts from "#components/layout/SolveToasts.svelte";
  import type { Toast } from "#components/layout/SolveToasts.svelte";
  import * as api from "#library/api/api.js";
  import { applyTheme } from "#library/config/themes.js";
  import type { SolveEvent } from "#library/types.js";
  import "#styles/global.css";

  let { children, data } = $props();

  let toasts = $state<Toast[]>([]);
  let nextToast = 0;
  let refreshTimer: ReturnType<typeof setTimeout> | undefined;
  let staleWhileHidden = false;

  let userId = $derived(data.user?.id);
  let theme = $derived(data.settings?.theme ?? "betauia");
  let tv = $derived(page.url.pathname === "/scoreboard" && page.url.searchParams.has("tv"));

  $effect(() => applyTheme(theme));

  $effect(() => {
    if (!userId) return;
    const controller = new AbortController();
    api.listen((event, payload) => {
      if (event !== "solve") return;
      showToast(payload as SolveEvent);
      refresh();
    }, controller.signal);
    return () => controller.abort();
  });

  function refresh() {
    if (document.hidden) {
      staleWhileHidden = true;
      return;
    }
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(invalidateAll, 300);
  }

  function refreshIfStale() {
    if (document.hidden || !staleWhileHidden) return;
    staleWhileHidden = false;
    invalidateAll();
  }

  function showToast(solve: SolveEvent) {
    const key = nextToast++;
    toasts = [...toasts.slice(-3), { ...solve, key }];
    setTimeout(() => (toasts = toasts.filter((toast) => toast.key !== key)), 6000);
  }
</script>

<svelte:document onvisibilitychange={refreshIfStale} />

{#if !tv}
  <Nav user={data.user} {theme} />
{/if}

{#if userId}
  <CommandPalette isAdmin={data.user?.role === "admin"} />
{/if}

{@render children()}

{#if !tv}
  <SolveToasts {toasts} {userId} />
{/if}
