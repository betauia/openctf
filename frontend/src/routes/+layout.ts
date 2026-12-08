import * as api from "#library/api/api.js";
import type { LayoutLoad } from "./$types";

export const ssr = false;

let wasSignedIn = false;

export const load: LayoutLoad = async () => {
  const settings = api.settings().catch(() => null);
  try {
    const user = await api.me();
    wasSignedIn = true;
    return { user, signedOutBy: null, settings: await settings };
  } catch (error) {
    if (!(error instanceof api.ApiError) || (error.status !== 401 && error.status !== 403)) throw error;
    const signedOutBy = error.status === 403 || wasSignedIn ? String(error.status) : null;
    wasSignedIn = false;
    return { user: null, signedOutBy, settings: await settings };
  }
};
