import * as api from "#library/api/api.js";
import { tolerated } from "#library/api/load.js";
import type { PageLoad } from "./$types";

export const load: PageLoad = async () => ({
  instances: await tolerated(api.listInstances(), []),
});
