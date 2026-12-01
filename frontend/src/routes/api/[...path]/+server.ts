import { error, json } from "@sveltejs/kit";
import type { RequestHandler } from "./$types";

const BACKEND_URL = process.env.BACKEND_URL ?? "http://backend:8000";

const FORWARD_TO_BACKEND = ["content-type", "accept"];
const FORWARD_TO_BROWSER = ["content-type", "content-disposition"];
const AUTH_COOKIES = ["session", "refresh"];

const proxy: RequestHandler = async ({ request, params, url, cookies }) => {
  const target = new URL(`${BACKEND_URL}/api/${params.path}${url.search}`);
  if (!target.pathname.startsWith("/api/")) error(404, "Not found");

  const backendHeaders = new Headers();
  for (const name of FORWARD_TO_BACKEND) {
    const value = request.headers.get(name);
    if (value) backendHeaders.set(name, value);
  }

  const authCookies = AUTH_COOKIES.flatMap((name) => {
    const value = cookies.get(name);
    return value ? [`${name}=${value}`] : [];
  });
  if (authCookies.length) backendHeaders.set("cookie", authCookies.join("; "));

  let response: Response;
  try {
    response = await fetch(target, {
      method: request.method,
      headers: backendHeaders,
      body: request.method === "GET" || request.method === "HEAD" ? undefined : await request.arrayBuffer(),
      redirect: "manual",
    });
  } catch {
    return json({ detail: `Cannot reach the backend at ${BACKEND_URL}` }, { status: 502 });
  }

  const browserHeaders = new Headers();
  for (const name of FORWARD_TO_BROWSER) {
    const value = response.headers.get(name);
    if (value) browserHeaders.set(name, value);
  }

  for (const cookie of response.headers.getSetCookie()) {
    const name = cookie.slice(0, cookie.indexOf("="));
    if (!AUTH_COOKIES.includes(name)) continue;
    browserHeaders.append("set-cookie", url.protocol === "https:" ? `${cookie}; Secure` : cookie);
  }

  return new Response(response.body, { status: response.status, headers: browserHeaders });
};

export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
