import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { studentResponse } from "./access";
import {
  addFixtureIdentities,
  createLocalDatabase,
  localAccess,
  withFixtureIdentity,
} from "./local-database";

describe("institutional profile binding", () => {
  let db: PGlite;
  const authId = "20000000-0000-4000-8000-000000000003";

  beforeAll(async () => {
    db = await createLocalDatabase();
    await db.exec(`
      insert into public.app_users (email, full_name) values
        ('fixture-advisor@unpar.ac.id', 'Dosen Wali Uji');
      insert into public.role_assignments (user_id, role)
        select id, 'advisor' from public.app_users;
      insert into auth.users (id, email, email_confirmed_at) values
        ('${authId}', 'fixture-advisor@unpar.ac.id', now());
      insert into auth.identities (user_id, provider, identity_data) values
        ('${authId}', 'google', '{"email":"fixture-advisor@unpar.ac.id","email_verified":true}');
    `);
  }, 15_000);

  afterAll(async () => db?.close());

  async function claim(method: string, sub = authId) {
    return db.transaction(async (tx) => {
      await tx.exec("set local role authenticated");
      await tx.query("select set_config('request.jwt.claims', $1, true)", [
        JSON.stringify({ sub, amr: [{ method }] }),
      ]);
      const { rows } = await tx.query<{ id: string | null }>(
        "select public.claim_app_profile() as id",
      );
      return rows[0].id;
    });
  }

  it("binds an assigned account only after verified Google OAuth", async () => {
    await expect(claim("password")).resolves.toBeNull();
    const id = await claim("oauth");
    expect(id).toEqual(expect.any(String));
    await expect(claim("oauth")).resolves.toBe(id);
  });

  it("denies OAuth when the domain, identity verification, or assignment is missing", async () => {
    const personal = "20000000-0000-4000-8000-000000000004";
    const unverified = "20000000-0000-4000-8000-000000000005";
    const unassigned = "20000000-0000-4000-8000-000000000006";
    await db.exec(`
      insert into public.app_users (email, full_name) values
        ('fixture-personal@example.test', 'Personal'),
        ('fixture-unverified@unpar.ac.id', 'Unverified'),
        ('fixture-unassigned@unpar.ac.id', 'Unassigned');
      insert into public.role_assignments (user_id, role)
        select id, 'advisor' from public.app_users
        where email in ('fixture-personal@example.test', 'fixture-unverified@unpar.ac.id');
      insert into auth.users (id, email, email_confirmed_at) values
        ('${personal}', 'fixture-personal@example.test', now()),
        ('${unverified}', 'fixture-unverified@unpar.ac.id', now()),
        ('${unassigned}', 'fixture-unassigned@unpar.ac.id', now());
      insert into auth.identities (user_id, provider, identity_data)
        select id, 'google', jsonb_build_object('email', email, 'email_verified', id <> '${unverified}')
        from auth.users where id in ('${personal}', '${unverified}', '${unassigned}');
    `);
    for (const id of [personal, unverified, unassigned]) {
      await expect(claim("oauth", id)).resolves.toBeNull();
    }
  });
});

describe("student detail server response", () => {
  let db: PGlite;
  let studentTi: string;
  let studentTk: string;

  beforeAll(async () => {
    db = await createLocalDatabase(true);
    await addFixtureIdentities(db);
    const { rows } = await db.query<{ id: string }>(
      "select id from public.students order by npm",
    );
    [studentTi, studentTk] = rows.map(({ id }) => id);
  }, 15_000);

  afterAll(async () => db?.close());

  async function asAccount(account: string) {
    const {
      rows: [profile],
    } = await db.query<{ id: string }>(
      "select id from public.app_users where email = $1",
      [`t3-fixture-${account}@unpar.ac.id`],
    );
    await withFixtureIdentity(db, profile.id, (tx) =>
      tx.query("select public.claim_app_profile()"),
    );
    return localAccess(db, profile.id);
  }

  it("requires an application session", async () => {
    expect((await studentResponse(null, studentTi)).status).toBe(401);
  });

  it.each(["student-ti", "admin-ti", "advisor-ti"] as const)(
    "shows allowed records and hides other students from %s",
    async (account) => {
      const access = await asAccount(account);
      const allowed = await studentResponse(access, studentTi);
      expect(allowed.status).toBe(200);
      await expect(allowed.json()).resolves.toMatchObject({ npm: "TEST-001" });
      expect((await studentResponse(access, studentTk)).status).toBe(404);
    },
  );

  it("revokes advisor access when the assignment's term is no longer active", async () => {
    const access = await asAccount("advisor-ti");
    await db.exec(
      "update public.terms set is_active = false where code = 'TEST-TERM'",
    );
    try {
      expect((await studentResponse(access, studentTi)).status).toBe(404);
    } finally {
      await db.exec(
        "update public.terms set is_active = true where code = 'TEST-TERM'",
      );
    }
  });
});
