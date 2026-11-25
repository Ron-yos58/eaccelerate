import { usesLocalAuth } from "./auth-config";
import type { StudentWorkflow } from "./student-workflow";

export async function resolveStudentWorkflow(
  request: Request,
): Promise<StudentWorkflow | null> {
  if (usesLocalAuth(request)) {
    const { resolveLocalIdentity } = await import("./local-auth");
    const identity = await resolveLocalIdentity();
    if (!identity) return null;
    const { localStudentWorkflow } = await import("./local-student-workflow");
    return localStudentWorkflow(identity.database, identity.authId);
  }
  const { createSupabaseRouteClient } = await import("./supabase-access");
  const client = await createSupabaseRouteClient();
  if (!client) return null;
  const { supabaseStudentWorkflow } =
    await import("./supabase-student-workflow");
  return supabaseStudentWorkflow(client);
}
