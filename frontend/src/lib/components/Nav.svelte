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

  let adminLinks = $derived.by(() => {
    if (user?.role !== "admin") return [];
    if (!page.url.pathname.startsWith("/admin")) return [{ name: "Admin", href: "/admin/status" }];
    return [
      { name: "Status", href: "/admin/status" },
      { name: "Config", href: "/admin/config" },
    ];
  });

  async function logout() {
    await api.logout();
    await goto("/", { refreshAll: true });
  }
</script>

{#snippet navLink(link: { name: string; href: string })}
  <a
    href={link.href}
    class="flex items-center shrink-0 px-3 py-1 rounded-full no-underline text-label tracking-[0.1em]
      transition-colors duration-100
      {page.url.pathname.startsWith(link.href) ? 'text-text bg-accent/15' : 'text-text/35 hover:text-text/60'}"
  >
    {link.name}
  </a>
{/snippet}

<nav class="fixed top-0 left-0 w-full h-nav bg-background border-b border-text/7 z-50">
  <div class="h-full flex items-stretch">
    <a href="/" class="flex items-center pl-4 pr-3 sm:pl-5 sm:pr-6 shrink-0">
      <ThemeLogo {theme} />
    </a>

    <div class="flex items-center gap-1 flex-1 min-w-0 overflow-x-auto [scrollbar-width:none]">
      {#each MAIN_LINKS as link (link.href)}
        {@render navLink(link)}
      {/each}
      {#if adminLinks.length > 0}
        <div class="w-px h-4 shrink-0 bg-text/10 mx-1.5"></div>
        {#each adminLinks as link (link.href)}
          {@render navLink(link)}
        {/each}
      {/if}
    </div>

    <div class="flex items-center gap-3 pl-2 pr-3 sm:pr-5 shrink-0">
      {#if user}
        <div class="flex items-center h-8 border border-text/8 rounded-md bg-text/3">
          <div class="flex items-center gap-2 pl-1 pr-1 sm:pr-3">
            <Avatar name={user.username} size="xs" />
            <span class="hidden sm:inline text-xs text-muted-text">
              {user.username}
            </span>
          </div>
          <button
            onclick={logout}
            title="Logout"
            aria-label="Logout"
            class="flex items-center justify-center h-full px-2.5 border-l border-text/8 bg-transparent
              text-text/35 cursor-pointer rounded-r-md transition-colors duration-100
              hover:text-accent hover:bg-accent/10"
          >
            <LogOut size="0.8125rem" />
          </button>
        </div>
      {:else}
        <a href="/login" class="group flex items-center h-8 border border-text/8 rounded-md bg-text/3 no-underline">
          <span class="px-3 text-xs text-muted-text">Login</span>
          <span
            class="flex items-center justify-center h-full px-2.5 border-l border-text/8 text-text/35 rounded-r-md
              transition-colors duration-100 group-hover:text-accent group-hover:bg-accent/10"
          >
            <LogIn size="0.8125rem" />
          </span>
        </a>
      {/if}
    </div>
  </div>
</nav>
