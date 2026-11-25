import { usesLocalAuth } from "./auth-config";
import type { OperationsGateway } from "./operations";

export async function resolveOperations(
  request: Request,
): Promise<OperationsGateway | null> {
  if (usesLocalAuth(request)) {
    const { resolveLocalIdentity } = await import("./local-auth");
    const identity = await resolveLocalIdentity();
    if (!identity) return null;
    const { localOperations } = await import("./local-operations");
    return localOperations(identity.database, identity.authId);
  }
  const { createSupabaseRouteClient } = await import("./supabase-access");
  const client = await createSupabaseRouteClient();
  if (!client) return null;
  const { supabaseOperations } = await import("./supabase-operations");
  return supabaseOperations(client);
}
