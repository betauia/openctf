# Adding a page, button or admin page

The examples below add a page called `/about`.

## A page

A page needs two files.

`src/routes/about/+page.svelte` holds the markup:

```svelte
<script lang="ts">
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<svelte:head><title>About | OpenCTF</title></svelte:head>

<div class="min-h-page mt-nav bg-raised text-text">
  <div class="card p-6">Hello {data.user.username}</div>
</div>
```

`src/routes/about/+page.ts` holds the load function:

```ts
import { requireUser } from "#library/api/load.js";
import type { PageLoad } from "./$types";

export const load: PageLoad = async (event) => {
  const { user } = await requireUser(event);
  return { user };
};
```

`requireUser` sends signed-out visitors to the login page. Login and register
use `requireGuest(event)` instead, which sends signed-in visitors away. Both
come from `lib/api/load.ts`.

Wrap the content in `min-h-page mt-nav`, like the other pages, and put each
block in `.card`. Keep the width the same as the other pages with
`w-full max-w-content mx-auto`. The rule is in
[Code style and styling](styling.md#page-width).

Then add the page to the tests. Put its path in `PAGES` in
`tests/layout.spec.ts`:

```ts
const PAGES = ["/challenges", "/teams", "/about"];
```

Add one flow to `tests/pages.spec.ts`:

```ts
test("the about page greets the player", async ({ page }) => {
  await openPage(page, "/about");
  await expect(page.getByText("Hello")).toBeVisible();
});
```

If people should find the page, also add it to the nav in
`lib/components/layout/Nav.svelte`:

```ts
const MAIN_LINKS = [
  { name: "Challenges", href: "/challenges" },
  { name: "About", href: "/about" },
];
```

And to the Ctrl+K pages in `lib/palette/palette.ts`, next to the other page
items.

## An API call

Add one line to `lib/api/api.ts` and the shape it returns to `lib/types.ts`:

```ts
export const myTeam = () => get<MyTeam>("/teams/mine");
```

Then call it from the load function:

```ts
const team = await api.myTeam();
return { user, team };
```

## A button

Use `btn-primary` or `btn-secondary`. Use `icon-btn` for an icon on its own.

```svelte
<button class="btn-primary">Create</button>
<button class="btn-secondary">Cancel</button>
<button class="icon-btn" aria-label="Rename team">
  <Pencil size="0.875rem" />
</button>
```

Do not set side padding or a height. The shared class already sets both.

Icons come from `lucide-svelte`.

## An admin page

Create the page under `src/routes/admin/`, for example
`src/routes/admin/users/+page.svelte`.

Then add one line to `SECTIONS` in `src/routes/admin/+layout.svelte`:

```ts
const SECTIONS = [
  { name: "Config", href: "/admin/config" },
  { name: "Users", href: "/admin/users" },
];
```

And one to `ADMIN_PAGES` in `src/lib/palette/palette.ts`:

```ts
const ADMIN_PAGES: PaletteItem[] = [
  { label: "Config", href: "/admin/config" },
  { label: "Users admin", href: "/admin/users" },
];
```

## Spacing, corners and colours

The rules are in [Code style and styling](styling.md). Use `gap-tight`, `p-base`
and `mt-section` for spacing, and `rounded-inset` for tight nested corners.

Before finishing, run the type check and the layout tests. The commands are in
[Getting started](getting-started.md#checks).
