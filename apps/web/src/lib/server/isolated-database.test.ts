import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { createLocalDatabase } from "./local-database";

const supabaseDirectory = new URL("../../../../../supabase/", import.meta.url);

describe("local database migrations", () => {
  it("builds the foundation schema on independent fresh databases", async () => {
    for (let run = 0; run < 2; run += 1) {
      const db = await createLocalDatabase();
      try {
        const result = await db.query(
          "select schema_name from information_schema.schemata where schema_name = 'eac_private'",
        );
        expect(result.rows).toEqual([{ schema_name: "eac_private" }]);
      } finally {
        await db.close();
      }
    }
  }, 15_000);

  it("enrolls a unique NPM only in a cohort of the student's programme", async () => {
    const db = await createLocalDatabase();
    try {
      await db.exec(`
        insert into public.programmes (id, code, name) values
          ('10000000-0000-4000-8000-000000000001', 'TI', 'Teknik Industri'),
          ('10000000-0000-4000-8000-000000000002', 'TK', 'Teknik Kimia');
        insert into public.cohorts (id, programme_id, admission_year) values
          ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 2025);
      `);
      const insertStudent = `
        insert into public.students (npm, full_name, email, programme_id, cohort_id)
        values ($1, 'Mahasiswa Uji', $2, $3, '20000000-0000-4000-8000-000000000001')
        returning npm
      `;
      const industrialEngineering = "10000000-0000-4000-8000-000000000001";
      const chemicalEngineering = "10000000-0000-4000-8000-000000000002";
      await expect(
        db.query(insertStudent, [
          "TEST-001",
          "student01@example.test",
          industrialEngineering,
        ]),
      ).resolves.toMatchObject({ rows: [{ npm: "TEST-001" }] });
      await expect(
        db.query(insertStudent, [
          "TEST-001",
          "student02@example.test",
          industrialEngineering,
        ]),
      ).rejects.toMatchObject({ code: "23505" });
      await expect(
        db.query(insertStudent, [
          "TEST-002",
          "student02@example.test",
          chemicalEngineering,
        ]),
      ).rejects.toMatchObject({ code: "23503" });
    } finally {
      await db.close();
    }
  }, 15_000);

  it("retains who did what and refuses to rewrite the audit history", async () => {
    const db = await createLocalDatabase();
    try {
      const {
        rows: [actor],
      } = await db.query<{ id: string }>(`
        insert into public.app_users (email, full_name)
        values ('admin@example.test', 'Admin Uji') returning id
      `);
      const {
        rows: [programme],
      } = await db.query<{ id: string }>(`
        insert into public.programmes (code, name)
        values ('TI', 'Teknik Industri') returning id
      `);
      await db.query(
        `
        insert into eac_private.audit_events
          (actor_user_id, programme_id, action, outcome, resource_type, rationale)
        values ($1, $2, 'roster.import', 'rejected', 'student', 'NPM already exists')
      `,
        [actor.id, programme.id],
      );

      const readHistory = () =>
        db.query(`
        select actor_user_id, programme_id, action, outcome, rationale,
          occurred_at is not null as has_timestamp
        from eac_private.audit_events
      `);
      const expected = {
        rows: [
          {
            actor_user_id: actor.id,
            programme_id: programme.id,
            action: "roster.import",
            outcome: "rejected",
            rationale: "NPM already exists",
            has_timestamp: true,
          },
        ],
      };

      await expect(readHistory()).resolves.toMatchObject(expected);
      for (const mutation of [
        "update eac_private.audit_events set outcome = 'succeeded'",
        "delete from eac_private.audit_events",
        "truncate eac_private.audit_events",
      ]) {
        await expect(db.exec(mutation)).rejects.toMatchObject({
          code: "55000",
        });
      }
      await expect(readHistory()).resolves.toMatchObject(expected);
    } finally {
      await db.close();
    }
  }, 15_000);

  it("loads fictional rosters with one EAC record and one advisor per term", async () => {
    const db = await createLocalDatabase();
    try {
      await db.exec(
        await readFile(new URL("seed.sql", supabaseDirectory), "utf8"),
      );
      const { rows } = await db.query<{ student_id: string }>(`
        select s.id as student_id, p.code as programme, e.status,
          a.email as advisor, t.code as term
        from public.students s
        join public.programmes p on p.id = s.programme_id
        join public.eac_records e on e.student_id = s.id
        join public.advisor_assignments aa on aa.student_id = s.id
        join public.app_users a on a.id = aa.advisor_user_id
        join public.terms t on t.id = aa.term_id
        where s.npm = 'TEST-001'
      `);
      expect(rows).toEqual([
        {
          student_id: expect.any(String),
          programme: "TI",
          status: "active",
          advisor: "advisor-ti@example.test",
          term: "TEST-TERM",
        },
      ]);

      await expect(
        db.query("insert into public.eac_records (student_id) values ($1)", [
          rows[0].student_id,
        ]),
      ).rejects.toMatchObject({ code: "23505" });
      await expect(
        db.query(
          `
        insert into public.advisor_assignments (student_id, term_id, advisor_user_id)
        select $1, t.id, u.id from public.terms t cross join public.app_users u
        where t.code = 'TEST-TERM' and u.email = 'advisor-tk@example.test'
      `,
          [rows[0].student_id],
        ),
      ).rejects.toMatchObject({ code: "23505" });
    } finally {
      await db.close();
    }
  }, 15_000);

  it("keeps student data closed to client roles until access policies exist", async () => {
    const db = await createLocalDatabase();
    try {
      await db.exec(
        await readFile(new URL("seed.sql", supabaseDirectory), "utf8"),
      );
      await expect(
        db.query("select npm from public.students"),
      ).resolves.toMatchObject({
        rows: expect.arrayContaining([{ npm: "TEST-001" }]),
      });

      // A table grant alone cannot bypass RLS in an older Supabase project.
      await db.exec(`
        create role test_client;
        grant usage on schema public to test_client;
        grant select on public.students to test_client;
        set role test_client;
      `);
      await expect(
        db.query("select npm from public.students"),
      ).resolves.toMatchObject({
        rows: [],
      });
    } finally {
      await db.close();
    }
  }, 15_000);
});
