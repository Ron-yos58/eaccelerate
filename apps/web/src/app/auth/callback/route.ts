import { redirectToApp } from "@/lib/server/auth-config";
import { createSupabaseRouteClient } from "@/lib/server/supabase-access";

export async function GET(request: Request) {
  const code = new URL(request.url).searchParams.get("code");
  const client = await createSupabaseRouteClient();
  if (!client || !code) return redirectToApp("/?auth=failed");

  const { error: exchangeError } =
    await client.auth.exchangeCodeForSession(code);
  if (exchangeError) return redirectToApp("/?auth=failed");

  const { data: profileId, error } = await client.rpc("claim_app_profile");
  if (error || !profileId) {
    await client.auth.signOut({ scope: "local" });
    return redirectToApp(error ? "/?auth=failed" : "/?auth=denied");
  }
  return redirectToApp("/");
}
