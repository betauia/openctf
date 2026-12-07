<script lang="ts">
  import { version } from "$app/env";
  import { beforeNavigate, invalidateAll } from "$app/navigation";
  import { navigating, page } from "$app/state";
  import CommandPalette from "#components/palette/CommandPalette.svelte";
  import Nav from "#components/layout/Nav.svelte";
  import PageSkeleton from "#components/layout/PageSkeleton.svelte";
  import SolveToasts from "#components/layout/SolveToasts.svelte";
  import type { Toast } from "#components/layout/SolveToasts.svelte";
  import * as api from "#library/api/api.js";
  import { applyTheme } from "#library/config/themes.js";
  import type { SolveEvent } from "#library/types.js";
  import { captureSnapshot, loadSnapshot, saveSnapshot } from "#library/ui/skeletonSnapshot.js";
  import "#styles/global.css";

  let { children, data } = $props();

  let toasts = $state<Toast[]>([]);
  let nextToast = 0;
  let refreshTimer: ReturnType<typeof setTimeout> | undefined;
  let staleWhileHidden = false;

  let userId = $derived(data.user?.id);
  let theme = $derived(data.settings?.theme ?? "betauia");
  let tv = $derived(page.url.pathname === "/scoreboard" && page.url.searchParams.has("tv"));
  const SLOW_NAVIGATION_MS = 100;

  let slow = $state(false);
  let movingPage = $derived(navigating.to !== null && navigating.to.url.pathname !== navigating.from?.url.pathname);
  let region = $state<HTMLElement>();

  beforeNavigate(({ from, to }) => {
    const routeId = from?.route.id;
    if (!region || !routeId || !to || from.url.pathname === to.url.pathname) return;
    const html = captureSnapshot(region);
    if (html) saveSnapshot(version, routeId, html);
  });

  $effect(() => applyTheme(theme));

  $effect(() => {
    if (!movingPage) {
      slow = false;
      return;
    }
    const timer = setTimeout(() => (slow = true), SLOW_NAVIGATION_MS);
    return () => clearTimeout(timer);
  });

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

{#if slow && !tv}
  <PageSkeleton snapshot={loadSnapshot(version, navigating.to?.route.id)} />
{:else}
  <div bind:this={region} style="display: contents">
    {@render children()}
  </div>
{/if}

{#if !tv}
  <SolveToasts {toasts} {userId} />
{/if}
