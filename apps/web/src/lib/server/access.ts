import { z } from "zod";

export type RoleAssignment = {
  role: "student" | "programme_admin" | "advisor" | "deputy_dean" | "manager";
  programme_id: string | null;
};

export type AppSession = {
  id: string;
  full_name: string;
  roles: RoleAssignment[];
};

export type ScopedStudent = {
  id: string;
  npm: string;
  full_name: string;
  programme_id: string;
  cohort_id: string;
};

export interface SessionAccess {
  readSession(): Promise<AppSession | null>;
  readStudent(id: string): Promise<ScopedStudent | null>;
}

function privateJson(value: unknown, status = 200) {
  return Response.json(value, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

export async function sessionResponse(access: SessionAccess | null) {
  const session = await access?.readSession();
  return session
    ? privateJson(session)
    : privateJson({ error: "authentication_required" }, 401);
}

export async function studentResponse(
  access: SessionAccess | null,
  id: string,
) {
  if (!access || !(await access.readSession())) {
    return privateJson({ error: "authentication_required" }, 401);
  }
  const student = z.uuid().safeParse(id).success
    ? await access.readStudent(id)
    : null;
  return student
    ? privateJson(student)
    : privateJson({ error: "not_found" }, 404);
}
