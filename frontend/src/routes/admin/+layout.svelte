<script lang="ts">
  import { page } from "$app/state";
  import { ShieldCheck } from "lucide-svelte";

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
    <nav aria-label="Breadcrumb" class="flex items-center min-w-0 text-label">
      {#each crumbs as crumb, index (crumb.href)}
        {@const current = index === crumbs.length - 1}
        <svelte:element
          this={current ? "span" : "a"}
          href={current ? undefined : crumb.href}
          aria-current={current ? "page" : undefined}
          class={[
            "flex items-center gap-1.5 h-7 pr-5 min-w-0 no-underline transition-colors duration-100",
            index === 0
              ? "pl-3 [clip-path:polygon(0_0,100%_0,calc(100%_-_0.5rem)_100%,0_100%)]"
              : "pl-5 -ml-1 [clip-path:polygon(0.5rem_0,100%_0,calc(100%_-_0.5rem)_100%,0_100%)]",
            current ? "bg-accent/20 font-medium text-text" : "bg-text/3 text-text/50 hover:bg-text/8 hover:text-text",
          ]}
        >
          {#if index === 0}<ShieldCheck size="0.75rem" class="shrink-0" />{/if}
          <span class="truncate">{crumb.label}</span>
        </svelte:element>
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
