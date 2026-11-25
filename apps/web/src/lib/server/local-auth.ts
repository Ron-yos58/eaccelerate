import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import {
  addFixtureIdentities,
  createLocalDatabase,
  localAccess,
  withFixtureIdentity,
} from "./local-database";

const cookieName = "eac-local-session";
const lifetimeSeconds = 30 * 60;
export const demoAccounts = [
  { id: "student-ti", label: "Mahasiswa Teknik Industri" },
  { id: "student-tk", label: "Mahasiswa Teknik Kimia" },
  { id: "admin-ti", label: "Admin Prodi Teknik Industri" },
  { id: "advisor-ti", label: "Dosen Wali Teknik Industri" },
  { id: "advisor-tk", label: "Dosen Wali Teknik Kimia" },
  { id: "deputy-dean", label: "Deputi Dekan" },
  { id: "manager", label: "Pengelola Fakultas" },
] as const;

const runtime = globalThis as typeof globalThis & {
  eacLocalAuth?: {
    database: ReturnType<typeof createLocalDatabase>;
    sessions: Map<string, { authId: string; expiresAt: number }>;
  };
};

function state() {
  return (runtime.eacLocalAuth ??= {
    database: createLocalDatabase(true).then(async (db) => {
      // Only the interactive demo uses a cohort that can be finalized.
      await db.exec(`
        update public.cohorts set admission_year = 2021
          where programme_id = (select id from public.programmes where code = 'TI');
        with roster as (
          insert into public.students(npm, full_name, email, programme_id, cohort_id)
          select 'DEMO-' || n, 'Mahasiswa demo ' || n, 'demo-' || n || '@example.test', c.programme_id, c.id
          from public.cohorts c cross join generate_series(1, 4) n where c.admission_year = 2021
          returning id
        ) insert into public.eac_records(student_id) select id from roster;
      `);
      await addFixtureIdentities(db);
      return db;
    }),
    sessions: new Map(),
  });
}

export async function startLocalSession(accountId: FormDataEntryValue | null) {
  const account = demoAccounts.find(({ id }) => id === accountId);
  if (!account) return false;
  const current = state();
  const db = await current.database;
  const {
    rows: [profile],
  } = await db.query<{ id: string }>(
    "select id from public.app_users where email = $1",
    [`t3-fixture-${account.id}@unpar.ac.id`],
  );
  const id = await withFixtureIdentity(db, profile.id, async (tx) => {
    const { rows } = await tx.query<{ id: string | null }>(
      "select public.claim_app_profile() as id",
    );
    return rows[0].id;
  });
  if (!id) return false;

  const cookieStore = await cookies();
  const previous = cookieStore.get(cookieName)?.value;
  if (previous) current.sessions.delete(previous);
  const now = Date.now();
  for (const [token, session] of current.sessions) {
    if (session.expiresAt <= now) current.sessions.delete(token);
  }
  const token = randomUUID();
  current.sessions.set(token, {
    authId: profile.id,
    expiresAt: now + lifetimeSeconds * 1000,
  });
  cookieStore.set(cookieName, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: lifetimeSeconds,
  });
  return true;
}

export async function resolveLocalIdentity() {
  const token = (await cookies()).get(cookieName)?.value;
  const current = runtime.eacLocalAuth;
  const session = token && current?.sessions.get(token);
  if (!current || !session || session.expiresAt <= Date.now()) return null;
  return { database: await current.database, authId: session.authId };
}

export async function resolveLocalAccess() {
  const identity = await resolveLocalIdentity();
  return identity ? localAccess(identity.database, identity.authId) : null;
}

export async function endLocalSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(cookieName)?.value;
  if (token) runtime.eacLocalAuth?.sessions.delete(token);
  cookieStore.delete(cookieName);
}
