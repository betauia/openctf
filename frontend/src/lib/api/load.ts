import { error, redirect } from "@sveltejs/kit";
import { ApiError } from "#library/api/api.js";
import { afterLogin, loginFor } from "#library/api/redirect.js";
import { errorMessage } from "#library/utils.js";
import type { User } from "#library/types.js";

export async function requireUser<T extends { user: User | null; signedOutBy: string | null }>({
  parent,
  url,
}: {
  parent: () => Promise<T>;
  url: URL;
}): Promise<T & { user: User }> {
  const data = await parent();
  if (!data.user) redirect(302, loginFor(url.pathname + url.search, data.signedOutBy ?? undefined));
  return data as T & { user: User };
}

export async function requireGuest<T extends { user: User | null }>({
  parent,
  url,
}: {
  parent: () => Promise<T>;
  url: URL;
}): Promise<T> {
  const data = await parent();
  if (data.user) redirect(302, afterLogin(url));
  return data;
}

function rethrow(cause: unknown): never {
  if (cause instanceof ApiError) error(cause.status, cause.message);
  throw cause;
}

export async function required<T>(call: Promise<T>): Promise<T> {
  try {
    return await call;
  } catch (cause) {
    rethrow(cause);
  }
}

export async function optional<T>(call: Promise<T>): Promise<T | null> {
  try {
    return await call;
  } catch (cause) {
    if (cause instanceof ApiError && cause.status === 404) return null;
    rethrow(cause);
  }
}

export async function tolerated<T>(call: Promise<T>, fallback: T): Promise<{ value: T; error: string | null }> {
  try {
    return { value: await call, error: null };
  } catch (cause) {
    return { value: fallback, error: errorMessage(cause, String(cause)) };
  }
}
