import * as api from "#library/api/api.js";
import { required } from "#library/api/load.js";
import type { PageLoad } from "./$types";

export const load: PageLoad = async ({ depends }) => {
  depends("admin:teams");
  return { teams: await required(api.adminTeams()) };
};
