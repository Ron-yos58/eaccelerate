import {
  redirectToApp,
  sameAppOrigin,
  usesLocalAuth,
} from "@/lib/server/auth-config";

export async function POST(request: Request) {
  if (!sameAppOrigin(request)) return new Response(null, { status: 403 });
  if (usesLocalAuth(request)) {
    const { endLocalSession } = await import("@/lib/server/local-auth");
    await endLocalSession();
  } else {
    const { createSupabaseRouteClient } =
      await import("@/lib/server/supabase-access");
    const client = await createSupabaseRouteClient();
    const result = await client?.auth.signOut({ scope: "local" });
    if (result?.error) return redirectToApp("/?auth=logout-failed");
  }
  return redirectToApp("/");
}
