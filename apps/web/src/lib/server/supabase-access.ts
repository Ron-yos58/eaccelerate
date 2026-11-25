import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type {
  AppSession,
  RoleAssignment,
  ScopedStudent,
  SessionAccess,
} from "./access";
import { authConfig } from "./auth-config";
import { getServerEnv } from "./env";

export async function createSupabaseRouteClient() {
  const { google, url } = authConfig();
  const {
    NEXT_PUBLIC_SUPABASE_URL: apiUrl,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: key,
  } = getServerEnv();
  if (!google || !apiUrl || !key) return null;
  const cookieStore = await cookies();
  return createServerClient(apiUrl, key, {
    cookieOptions: {
      httpOnly: true,
      sameSite: "lax",
      secure: url.protocol === "https:",
    },
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (changes) => {
        for (const { name, value, options } of changes) {
          cookieStore.set(name, value, options);
        }
      },
    },
  });
}

export type RouteClient = NonNullable<
  Awaited<ReturnType<typeof createSupabaseRouteClient>>
>;

export function supabaseAccess(client: RouteClient): SessionAccess {
  return {
    async readSession() {
      const { data: auth, error: authError } = await client.auth.getUser();
      if (authError || !auth.user) return null;

      const { data: profile, error } = await client
        .from("app_users")
        .select("id, full_name")
        .maybeSingle<Omit<AppSession, "roles">>();
      if (error) throw error;
      if (!profile) return null;

      const { data: roles, error: roleError } = await client
        .from("role_assignments")
        .select("role, programme_id")
        .returns<RoleAssignment[]>();
      if (roleError) throw roleError;
      return roles?.length ? { ...profile, roles } : null;
    },
    async readStudent(id) {
      const { data, error } = await client
        .from("students")
        .select("id, npm, full_name, programme_id, cohort_id")
        .eq("id", id)
        .maybeSingle<ScopedStudent>();
      if (error) throw error;
      return data;
    },
  };
}
