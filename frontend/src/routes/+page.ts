import { loadHome } from "#library/home.js";
import type { PageLoad } from "./$types";

export const load: PageLoad = async ({ parent }) => loadHome((await parent()).user);
