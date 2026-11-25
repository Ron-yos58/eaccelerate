import {
  authConfig,
  redirectToApp,
  sameAppOrigin,
} from "@/lib/server/auth-config";
import { createSupabaseRouteClient } from "@/lib/server/supabase-access";

export async function POST(request: Request) {
  if (!sameAppOrigin(request)) return new Response(null, { status: 403 });
  const client = await createSupabaseRouteClient();
  if (!client) return redirectToApp("/?auth=unavailable");

  const { data, error } = await client.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: new URL("/auth/callback", authConfig().url).toString(),
      queryParams: { hd: "unpar.ac.id" },
    },
  });
  if (error || !data.url) return redirectToApp("/?auth=unavailable");
  return new Response(null, {
    status: 303,
    headers: { Location: data.url, "Cache-Control": "private, no-store" },
  });
}
