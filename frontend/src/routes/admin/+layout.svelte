<script lang="ts">
  import { page } from "$app/state";
  import { ChevronRight } from "lucide-svelte";

  let { children } = $props();

  const SECTIONS = [
    { name: "Config", href: "/admin/config" },
    { name: "Teams", href: "/admin/teams" },
    { name: "Challenges", href: "/admin/challenges" },
    { name: "Status", href: "/admin/status" },
  ];

  let crumbs = $derived.by(() => {
    const segments = page.url.pathname.split("/").filter(Boolean);
    return segments.map((segment, index) => {
      const href = "/" + segments.slice(0, index + 1).join("/");
      return { label: crumbLabel(segment, href, index, index === segments.length - 1), href };
    });
  });

  function crumbLabel(segment: string, href: string, index: number, isLast: boolean) {
    if (index === 0) return "Admin";
    const section = SECTIONS.find((item) => item.href === href);
    if (section) return section.name;
    if (isLast && page.data.crumb) return page.data.crumb;
    return segment.slice(0, 8);
  }
</script>

<div class="min-h-page mt-nav bg-raised text-text">
  <div
    class="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-6 py-2.5 bg-background/60 border-b border-text/6"
  >
    <nav aria-label="Breadcrumb" class="flex items-center gap-1.5 min-w-0 text-label">
      {#each crumbs as crumb, index (crumb.href)}
        {#if index > 0}<ChevronRight size="0.75rem" class="shrink-0 text-text/25" />{/if}
        {#if index === crumbs.length - 1}
          <span aria-current="page" class="truncate text-text/80">{crumb.label}</span>
        {:else}
          <a
            href={crumb.href}
            class="shrink-0 no-underline text-text/40 transition-colors duration-100 hover:text-text"
          >
            {crumb.label}
          </a>
        {/if}
      {/each}
    </nav>

    <div class="flex items-center gap-1">
      {#each SECTIONS as section (section.href)}
        <a
          href={section.href}
          class={[
            "px-2.5 py-1 rounded-md no-underline text-label transition-colors duration-100",
            page.url.pathname.startsWith(section.href)
              ? "text-text bg-accent/15"
              : "text-text/40 hover:text-text/70 hover:bg-text/4",
          ]}
        >
          {section.name}
        </a>
      {/each}
    </div>
  </div>

  {@render children()}
</div>
