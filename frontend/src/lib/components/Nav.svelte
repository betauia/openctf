<script lang="ts">
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import ThemeLogo from "#components/ThemeLogo.svelte";
  import Avatar from "#components/ui/Avatar.svelte";
  import * as api from "#library/api.js";
  import type { ThemeId, User } from "#library/types.js";
  import { LogIn, LogOut } from "lucide-svelte";

  let { user, theme }: { user: User | null; theme: ThemeId } = $props();

  const MAIN_LINKS = [
    { name: "Challenges", href: "/challenges" },
    { name: "Teams", href: "/teams" },
    { name: "Scoreboard", href: "/scoreboard" },
    { name: "Rules", href: "/rules" },
  ];

  let isAdmin = $derived(user?.role === "admin");

  let logoutFailed = $state(false);

  async function logout() {
    try {
      await api.logout();
      await goto("/", { refreshAll: true });
    } catch {
      logoutFailed = true;
    }
  }
</script>

{#snippet navLink(link: { name: string; href: string })}
  <a
    href={link.href}
    class={[
      "flex items-center shrink-0 px-3 py-1 rounded-full text-label tracking-caps",
      "transition-colors",
      page.url.pathname.startsWith(link.href) ? "text-text bg-accent/15" : "text-dim hover:text-soft",
    ]}
  >
    {link.name}
  </a>
{/snippet}

<nav class="fixed top-0 left-0 w-full h-nav bg-background border-b border-text/7 z-50">
  <div class="h-full flex items-stretch">
    <a href="/" class="flex items-center pl-5 pr-6 shrink-0">
      <ThemeLogo {theme} />
    </a>

    <div class="flex items-center gap-1 flex-1 min-w-0 overflow-x-auto [scrollbar-width:none]">
      {#each MAIN_LINKS as link (link.href)}
        {@render navLink(link)}
      {/each}
      {#if isAdmin}
        <div class="w-px h-4 shrink-0 bg-text/10 mx-1.5"></div>
        {@render navLink({ name: "Admin", href: "/admin" })}
      {/if}
    </div>

    <div class="flex items-center gap-3 pl-2 pr-5 shrink-0">
      {#if user}
        <div class="flex items-center h-8 border border-text/8 rounded-md bg-text/3">
          <a
            href="/account"
            title="Account"
            class={[
              "flex items-center gap-2 h-full pl-1 pr-3 rounded-l-md transition-colors",
              page.url.pathname.startsWith("/account")
                ? "text-text bg-accent/15"
                : "text-muted-text hover:text-text hover:bg-text/4",
            ]}
          >
            <Avatar name={user.username} size="xs" />
            <span class="text-xs">{user.username}</span>
          </a>
          <button
            onclick={logout}
            title={logoutFailed ? "Logout failed, try again" : "Logout"}
            aria-label={logoutFailed ? "Logout failed, try again" : "Logout"}
            class={[
              "flex items-center justify-center h-full px-2.5 border-l border-text/8",
              "rounded-r-md transition-colors hover:text-accent hover:bg-accent/10",
              logoutFailed ? "text-wrong" : "text-dim",
            ]}
          >
            <LogOut size="0.8125rem" />
          </button>
        </div>
      {:else}
        <a href="/login" class="group flex items-center h-8 border border-text/8 rounded-md bg-text/3">
          <span class="px-3 text-xs text-muted-text">Login</span>
          <span
            class="flex items-center justify-center h-full px-2.5 border-l border-text/8 text-dim rounded-r-md
              transition-colors group-hover:text-accent group-hover:bg-accent/10"
          >
            <LogIn size="0.8125rem" />
          </span>
        </a>
      {/if}
    </div>
  </div>
</nav>
