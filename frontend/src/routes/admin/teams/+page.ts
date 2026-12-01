import * as api from "#library/api.js";
import { required } from "#library/load.js";
import type { PageLoad } from "./$types";

export const load: PageLoad = async ({ depends }) => {
  depends("admin:teams");
  return { teams: await required(api.adminTeams()) };
};
