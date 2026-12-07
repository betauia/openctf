import { requireGuest } from "#library/api/load.js";
import type { PageLoad } from "./$types";

export const load: PageLoad = async (event) => {
  await requireGuest(event);
};
