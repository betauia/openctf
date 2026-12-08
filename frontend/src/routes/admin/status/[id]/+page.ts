import * as api from "#library/api/api.js";
import { tolerated } from "#library/api/load.js";
import type { PageLoad } from "./$types";

export const load: PageLoad = async ({ params }) => {
  const instances = await tolerated(api.listInstances(), []);
  const instance = instances.value.find((i) => i.id === params.id) ?? null;
  return { instance, error: instances.error, crumb: instance?.name };
};
