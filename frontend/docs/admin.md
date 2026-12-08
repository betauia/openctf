# Admin

## Players

Players change their password on `/account`. The link is their name in the nav.

## The home page

The home page at `/` is built from the event settings. It shows the name and
logo, the countdown, a register or sign-in button, the top teams and a preview
of the rules.

## The admin pages

Admins get an **Admin** link in the nav. Other users get a 404.

Every admin page has the section tabs at the top. Detail pages, such as one
container, also show a breadcrumb back to their section.

- `/admin/config` holds the event settings, rules and theme. A live preview
  shows the home and rules pages.
- `/admin/teams` lists every team, including hidden and banned ones. You can
  rename, hide, ban or delete them.
- `/admin/challenges` lists every challenge, including hidden ones. It is read
  only for now.
- `/admin/status` lists container instances. It is waiting on the backend.

To add an admin page, see [Adding a page](adding-a-page.md#an-admin-page). It
takes the page itself and one line in two lists.

## Not in the backend yet

- Creating, editing or deleting challenges, and showing flags to admins.
- Container instances. The endpoint is `/api/instances`.
- Listing another team's members. Because of this, admins cannot kick members or
  change captains.
- Saving the theme and rules. The backend keeps them in memory, so they reset
  when it restarts.
- The admin users page. The endpoints arrive with backend PR #34.
