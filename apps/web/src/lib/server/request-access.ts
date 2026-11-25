import { usesLocalAuth } from "./auth-config";

export async function resolveRequestAccess(request: Request) {
  if (usesLocalAuth(request)) {
    const { resolveLocalAccess } = await import("./local-auth");
    return resolveLocalAccess();
  }
  const { createSupabaseRouteClient, supabaseAccess } =
    await import("./supabase-access");
  const client = await createSupabaseRouteClient();
  return client ? supabaseAccess(client) : null;
}
