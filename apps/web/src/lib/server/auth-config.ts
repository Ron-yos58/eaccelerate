import { getServerEnv } from "./env";

function isLoopback(url: URL) {
  return ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
}

export function authConfig() {
  const env = getServerEnv();
  const url = new URL(env.NEXT_PUBLIC_APP_URL ?? "http://127.0.0.1:3000");
  const local =
    process.env.NODE_ENV === "development" &&
    env.EAC_LOCAL_AUTH === "1" &&
    isLoopback(url);
  const google = Boolean(
    env.NEXT_PUBLIC_APP_URL &&
    env.NEXT_PUBLIC_SUPABASE_URL &&
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    (url.protocol === "https:" ||
      (url.protocol === "http:" && isLoopback(url))),
  );
  return { url, local, google };
}

export function usesLocalAuth(request: Request) {
  const { local, url } = authConfig();
  return local && request.headers.get("Host") === url.host;
}

export function sameAppOrigin(request: Request) {
  return request.headers.get("Origin") === authConfig().url.origin;
}

export function redirectToApp(path: string) {
  return new Response(null, {
    status: 303,
    headers: {
      Location: new URL(path, authConfig().url).toString(),
      "Cache-Control": "private, no-store",
    },
  });
}
