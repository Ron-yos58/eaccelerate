import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import type { Transaction } from "@electric-sql/pglite";
import type {
  AppSession,
  RoleAssignment,
  ScopedStudent,
  SessionAccess,
} from "./access";

// The standalone test database models only the Supabase Auth interfaces that
// the migrations consume. It does not validate or issue real OAuth tokens.
export async function createLocalDatabase(seed = false) {
  const db = await PGlite.create();
  try {
    await db.exec(`
      create schema auth;
      create schema storage;
      create table storage.buckets (
        id text primary key, name text not null, public boolean not null,
        file_size_limit bigint, allowed_mime_types text[]
      );
      create table storage.objects (
        bucket_id text not null references storage.buckets (id), name text not null,
        metadata jsonb, primary key (bucket_id, name)
      );
      create role anon;
      create role authenticated;
      create role service_role;
      create table auth.users (id uuid primary key, email text, email_confirmed_at timestamptz);
      create table auth.identities (user_id uuid not null, provider text not null, identity_data jsonb);
      create function auth.jwt() returns jsonb language sql stable as
        $$ select nullif(current_setting('request.jwt.claims', true), '')::jsonb $$;
      create function auth.uid() returns uuid language sql stable as
        $$ select (auth.jwt()->>'sub')::uuid $$;
    `);
    const root = path.resolve(process.cwd(), "../../supabase");
    const directory = path.join(root, "migrations");
    const files = (await readdir(directory)).filter((name) =>
      name.endsWith(".sql"),
    );
    for (const file of files.sort()) {
      await db.exec(await readFile(path.join(directory, file), "utf8"));
    }
    if (seed) {
      await db.exec(await readFile(path.join(root, "seed.sql"), "utf8"));
    }
    return db;
  } catch (error) {
    await db.close();
    throw error;
  }
}

export async function withFixtureIdentity<T>(
  db: PGlite,
  authId: string,
  run: (tx: Transaction) => Promise<T>,
) {
  return db.transaction(async (tx) => {
    await tx.exec("set local role authenticated");
    await tx.query("select set_config('request.jwt.claims', $1, true)", [
      JSON.stringify({ sub: authId, amr: [{ method: "oauth" }] }),
    ]);
    return run(tx);
  });
}

export async function addFixtureIdentities(db: PGlite) {
  // The reserved seed addresses stay in SQL fixtures. These simulated identity
  // claims exist only in the isolated database, so the real domain rule runs.
  await db.exec(`
    update public.app_users set email = 't3-fixture-' || split_part(email, '@', 1) || '@unpar.ac.id';
    insert into auth.users (id, email, email_confirmed_at)
      select id, email, now() from public.app_users;
    insert into auth.identities (user_id, provider, identity_data)
      select id, 'google', jsonb_build_object('email', email, 'email_verified', true)
      from auth.users;
  `);
}

export function localAccess(db: PGlite, authId: string): SessionAccess {
  return {
    readSession: () =>
      withFixtureIdentity(db, authId, async (tx) => {
        const {
          rows: [profile],
        } = await tx.query<Omit<AppSession, "roles">>(
          "select id, full_name from public.app_users",
        );
        if (!profile) return null;
        const { rows: roles } = await tx.query<RoleAssignment>(
          "select role, programme_id from public.role_assignments",
        );
        return { ...profile, roles };
      }),
    readStudent: (id) =>
      withFixtureIdentity(db, authId, async (tx) => {
        const { rows } = await tx.query<ScopedStudent>(
          "select id, npm, full_name, programme_id, cohort_id from public.students where id = $1",
          [id],
        );
        return rows[0] ?? null;
      }),
  };
}
