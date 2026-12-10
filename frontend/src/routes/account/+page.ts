import { requireUser } from "#library/api/load.js";
import type { PageLoad } from "./$types";

export const load: PageLoad = async (event) => ({ user: (await requireUser(event)).user });
