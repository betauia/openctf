import * as api from "#library/api.js";
import { loadHome } from "#library/home.js";
import { required } from "#library/load.js";
import type { PageLoad } from "./$types";

export const load: PageLoad = async ({ parent }) => {
  const { user } = await parent();
  const [home, settings] = await Promise.all([loadHome(user), required(api.adminSettings())]);
  return { ...home, settings };
};
