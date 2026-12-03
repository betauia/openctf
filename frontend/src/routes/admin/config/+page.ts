import * as api from "#library/api/api.js";
import { loadHome } from "#library/api/home.js";
import { required } from "#library/api/load.js";
import type { PageLoad } from "./$types";

export const load: PageLoad = async ({ parent }) => {
  const { user } = await parent();
  const [home, settings] = await Promise.all([loadHome(user), required(api.adminSettings())]);
  return { ...home, settings };
};
