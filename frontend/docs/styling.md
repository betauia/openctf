# Code style and styling

Prettier handles formatting. These are the rules it cannot check.

## General

Write no code comments. Names and structure should carry the meaning.

Names are descriptive, like `challenge` and `team`. Single letters are only for
one-line callbacks.

Show errors with `errorMessage` from `lib/utils.ts`. It takes the error and a
fallback message:

```ts
try {
  await api.login({ username: username.trim(), password });
} catch (e) {
  error = errorMessage(e, "Login failed");
}
```

## Svelte components

A script block runs in this order: imports, props, constants in `UPPER_CASE`,
`$state`, `$derived`, `$effect`, then functions.

```svelte
<script lang="ts">
  import Avatar from "#components/ui/Avatar.svelte";
  import type { Team } from "#library/types.js";

  let { teams }: { teams: Team[] } = $props();

  const LIMIT = 7;

  let search = $state("");
  let topTeams = $derived(teams.slice(0, LIMIT));

  function clear() {
    search = "";
  }
</script>
```

Callback props are named `on<verb>`, like `onselect` and `onclose`. The parent
passes a function and the child calls it:

```svelte
<MemberTable
  members={team.members}
  onselect={(member) => goto(`/teams?member=${member.id}`)}
/>
```

With more than about six props, declare a `type Props`.

A handler with more than one statement becomes a named function, so the markup
holds no logic.

Not this:

```svelte
<button
  onclick={() => {
    error = "";
    busy = true;
    submit();
  }}
>
```

This:

```svelte
<button onclick={start}>
```

Markup repeated in one file becomes a `{#snippet}`. `NoTeam.svelte` draws the
create and join cards from one snippet:

```svelte
{#snippet formCard(title, description, Icon, form)}
  <section class="card px-5 pt-4 pb-5">...</section>
{/snippet}

{@render formCard("Create a team", "Start a new team.", Plus, "create")}
{@render formCard("Join a team", "Paste an invite code.", LogIn, "join")}
```

Markup repeated across files becomes a component. Split a component when it
passes about 250 lines.

Icons come from `lucide-svelte`, never text characters or hand-drawn SVG:

```svelte
<script lang="ts">
  import { Plus } from "lucide-svelte";
</script>

<Plus size="0.875rem" />
```

## Tailwind

Classes go inline on the element. There are no `<style>` blocks, no new `@apply`
and no class strings in `<script>`.

```svelte
<section class="card p-6 flex flex-wrap items-center gap-6">...</section>
```

Long class lists wrap at the same indent as the other attributes:

```svelte
<button
  class="group flex items-center justify-between rounded py-2 px-3
    text-xs transition-colors hover:text-text"
>
```

Conditional classes use the array form. Each item adds a class when it is true:

```svelte
<div class={["base", active && "text-accent", { "opacity-50": solved }]}>
```

## Shared classes

`global.css` has the shared classes: `page`, `card`, `card-header`,
`card-title`, `list-row`, `pill`, `field`, `btn-primary`, `btn-secondary` and
`icon-btn`. Use them instead of rebuilding them.

```svelte
<div class="card p-6">
  <div class="card-title">Change password</div>
  <input class="field" />
  <button class="btn-primary">Save</button>
  <button class="btn-secondary">Cancel</button>
</div>
```

Small labels use the `Tag` component, with a tone:

```svelte
<Tag label="banned" tone="wrong" />
```

## Borders

Surfaces do not have outline borders. A card is `bg-elevated` with a soft
`shadow-sm shadow-black/15`, and the page behind it is a different colour.
Inputs, pills, tags, popups and the navbar are the same: a fill, no border.

- Focus, open and error states use a 1px ring, `focus:ring-1 ring-accent/60`, or
  `ring-wrong/60` for an error. Without it the state has nothing to show.
- Dividers stay. Rows in a list or table use `border-t`, and headers use
  `border-b`.
- Dashed borders stay on empty placeholders. They are the whole point of those.
- A card inside a card is the same colour as its parent and disappears. Give it
  an inset fill instead, `rounded-md bg-background/70`. `TimeCard` has an
  `inset` prop for this.
- The navbar and the challenge sidebar are both `bg-background`, so they read as
  one block. Do not add a shadow or a border between them.

## Colours

Colours come from theme tokens, like `text-text/60` and `bg-accent`, never raw
values.

Not this: `text-[#9aa0a6]`. This: `text-soft`.

Greys have four steps, from the faintest to the strongest: `text-faint`,
`text-dim`, `text-soft` and `text-strong`.

A wash of the accent colour has three strengths:

| Class          | Use                                                            |
| -------------- | -------------------------------------------------------------- |
| `bg-accent/5`  | a row that is yours in a list                                  |
| `bg-accent/10` | chips, tags, avatars, and a selected row or card               |
| `bg-accent/20` | the selected pill: active nav link, tab, option or palette row |

Do not add other strengths like `/8` or `/12`.

Neutral washes, from the text colour, have four strengths:

| Class              | Use                                                      |
| ------------------ | -------------------------------------------------------- |
| `hover:bg-text/4`  | a list or table row on hover                             |
| `bg-text/6`        | a resting fill: pill, tag, icon button, disabled control |
| `hover:bg-text/10` | a control on hover; also a secondary button at rest      |
| `hover:bg-text/15` | a secondary button on hover; the switch when it is off   |

`bg-text/40` is for the bars that draw data, like the "you" line. Do not add
other strengths like `/3`, `/5` or `/8`.

Borders and dividers have three strengths:

| Class                  | Use                                                           |
| ---------------------- | ------------------------------------------------------------- |
| `border-text/5`        | a divider between rows, and a light section divider           |
| `border-text/10`       | a stronger divider, like a panel's footer, and small outlines |
| `border-text/15`       | a dashed placeholder, and an unchecked checkbox               |
| `hover:border-text/25` | a dashed placeholder on hover                                 |

Do not add other strengths like `/6`, `/8` or `/12`.

Spaced capitals use `tracking-caps`. Transitions default to 100ms.

A class containing `cat-` or `diff-` turns an element into a category or
difficulty badge:

```svelte
<span class="cat-{category}">Crypto</span>
<span class="diff-{difficulty}">Easy</span>
```

For any other use of those colours, use `style:color`:

```svelte
<div style:color={team.color}>{team.name}</div>
```

## Spacing

Spacing sits on the 4px grid. Half steps are not used, so there is no `gap-1.5`,
`py-2.5` or `px-3.5`.

Three named steps cover most layouts. They are set in `@theme` in
`styles/global.css`.

| Step      | Size | Use                        |
| --------- | ---- | -------------------------- |
| `tight`   | 8px  | Items that belong together |
| `base`    | 16px | The default gap            |
| `section` | 32px | Between groups             |

The sizes are in rem, so they grow with the interface scale. Use them as
`gap-tight`, `p-base` and `mt-section`.

Related items sit close and groups sit apart. Here a label sits 8px from its
field, and the two groups sit 32px apart:

```svelte
<section class="flex flex-col gap-section">
  <div class="flex flex-col gap-tight">
    <label for="check-in">Check in</label>
    <input id="check-in" class="field" />
  </div>
  <div class="flex flex-col gap-tight">
    <label for="check-out">Check out</label>
    <input id="check-out" class="field" />
  </div>
</section>
```

Cards on a page sit 16px apart, which is `gap-4`. That keeps them close without
touching. Do not use 12px (`p-3`, `gap-3`): it is off the scale, so use 8 or 16.

A screen uses about three values, and bigger type gets more space around it.

Existing screens use plain numbers for the same sizes: `gap-2` is tight, `gap-4`
is base and `gap-8` is section. New code uses the named steps.

## Page width

A page does not change width when you move between pages, as long as it follows
one of three shapes.

- **Content pages** use the `page` class. It sets
  `w-full max-w-content mx-auto p-6 flex flex-col gap-4`. The `max-w-content`
  token is 75rem and is set in `@theme`. This is home, teams, scoreboard,
  account and the no-team page.
- **Reading pages** use `w-full max-w-3xl mx-auto`. The rules page is one.
- **Full-width pages** fill the screen with no maximum. The challenges page is
  one.

The sign-in, register and error cards are centred on the screen and use
`w-full max-w-xs`.

```svelte
<div class="page">...</div>
```

Always write `w-full` next to `mx-auto`, as `page` does. In a flex parent,
`mx-auto` alone makes the box shrink to its content, so its width follows what
is inside.

Scrollbars are hidden everywhere in `global.css`, so they never take space and
the page does not shift sideways.

A list that scrolls inside a card gets `scroll-fade` and `use:scrollFade`. While
there is more above or below, that edge fades out, so the last row looks cut off
and invites a scroll. Page-level scroll areas do not get it.

```svelte
<div use:scrollFade class="scroll-fade overflow-y-auto">...</div>
```

## Nested corners

The inner radius is the outer radius minus the border minus the padding. A 12px
card with a 1px border and 4px padding gives 12 - 1 - 4 = 7px.

Once the gap passes half the outer radius, the subtraction stops and the inner
radius holds at half the outer radius. At twice the outer radius it returns to
the radius of the element itself.

For a 12px outer radius, the gap is the border plus the padding:

| Gap  | Inner radius | Why                                 |
| ---- | ------------ | ----------------------------------- |
| 2px  | 10px         | 12 - 2                              |
| 5px  | 7px          | 12 - 5                              |
| 6px  | 6px          | 12 - 6, half the outer radius       |
| 10px | 6px          | holds at half the outer radius      |
| 24px | 12px         | twice the outer radius, its own one |

A `rounded-md` box is 6px. With `p-1` and a border the gap is 5px, which is past
half of 6. The inner radius holds at 3px, which is `rounded-inset`:

```svelte
<div class="p-1 rounded-md border bg-background">
  <button class="rounded-inset">Easy</button>
</div>
```

## Buttons

Side padding equals the visible gap above and below the text. Measure it from
the cap height, not the line box.

A button is 36px high with 13px text. The capital letters are about 9px tall, so
the visible gap above and below is about 13px. That is why the side padding is
13px and not a round 16px.

`btn-primary` and `btn-secondary` already do this. The height is a variable and
the side padding follows from it:

```css
--btn-height: 2.25rem;
padding-inline: calc((var(--btn-height) - 1cap) / 2);
```

So a new button needs no padding or height of its own. For a smaller one, add
`btn-sm` (2rem) or `btn-xs` (1.5rem). They change the variable, and the padding
follows:

```svelte
<button class="btn-primary">Create</button>
<button class="btn-secondary btn-sm">Reset</button>
```

Do not write `h-8 px-4` on a button. That bypasses the cap-height padding.

Icons beside the text use a rem size that matches it, like `0.875rem`. The CSS
unit `1lh` also works. It sizes the icon from the line height, so the gap holds
when the text scales.

## TypeScript

`api.ts` has one line per endpoint. `types.ts` has the shapes the backend
returns:

```ts
export const myTeam = () => get<MyTeam>("/teams/mine");
```

Shape page data in load functions. Aggregation belongs in the backend, not the
browser.
