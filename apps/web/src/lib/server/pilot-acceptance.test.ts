import type { PGlite } from "@electric-sql/pglite";
import { PDFDocument } from "pdf-lib";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { processEacWork } from "./eac-worker";
import { localArtifacts, localOperations } from "./local-operations";
import {
  addFixtureIdentities,
  createLocalDatabase,
  withFixtureIdentity,
} from "./local-database";
import { localStudentWorkflow } from "./local-student-workflow";
import { documentResponse, operationResponse } from "./operations";
import {
  studentPortalResponse,
  uploadEvidenceResponse,
} from "./student-workflow";

describe("pilot acceptance across student, Admin Prodi, Dosen Wali and Deputy Dean", () => {
  let db: PGlite;
  let programme: string,
    otherProgramme: string,
    term: string,
    record: string,
    catalogue: string;
  const actors: Record<string, string> = {};

  beforeAll(async () => {
    db = await createLocalDatabase(true);
    await db.exec(`
      update public.cohorts set admission_year = 2021
        where programme_id = (select id from public.programmes where code = 'TI');
      insert into public.app_users (email, full_name) values ('admin-tk@example.test','Admin TK Uji');
      insert into public.role_assignments (user_id, role, programme_id)
        select u.id, 'programme_admin', p.id from public.app_users u cross join public.programmes p
        where u.email = 'admin-tk@example.test' and p.code = 'TK';
      update public.role_assignments set programme_id = (select id from public.programmes where code = 'TI')
        where role in ('deputy_dean', 'manager');
    `);
    await addFixtureIdentities(db);
    const { rows } = await db.query<{ id: string; email: string }>(
      "select id, email from public.app_users",
    );
    for (const { id, email } of rows) {
      actors[email.slice(11).split("@")[0]] = id;
      await withFixtureIdentity(db, id, (tx) =>
        tx.query("select public.claim_app_profile()"),
      );
    }
    const lookup = await db.query<{
      p: string;
      other: string;
      term: string;
      record: string;
      catalogue: string;
    }>(`
      select (select id from public.programmes where code = 'TI') as p,
        (select id from public.programmes where code = 'TK') as other,
        (select id from public.terms where code = 'TEST-TERM') as term,
        (select e.id from public.eac_records e join public.students s on s.id = e.student_id
            where s.npm = 'TEST-001') as record,
        (select id from public.catalogue_entries where source_table = 5 and source_row = 11) as catalogue
    `);
    ({
      p: programme,
      other: otherProgramme,
      term,
      record,
      catalogue,
    } = lookup.rows[0]);
  }, 25_000);

  afterAll(async () => db?.close());

  function gateway(actor: string) {
    return localOperations(db, actors[actor]);
  }
  function op(actor: string, data: object) {
    return operationResponse(
      gateway(actor),
      new Request("http://localhost/api/operations", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    );
  }

  it("rolls back a mixed import and creates one record per valid student", async () => {
    const rows = [
      {
        npm: "TEST-NEW",
        name: "Mahasiswa Fiktif Baru",
        email: "t3-fixture-new@unpar.ac.id",
        year: 2021,
      },
      {
        npm: "TEST-001",
        name: "Mahasiswa Fiktif Duplikat",
        email: "t3-fixture-duplicate@unpar.ac.id",
        year: 2021,
      },
    ];
    const importRows = (data: object[]) =>
      op("admin-ti", {
        action: "roster",
        programme,
        change: { type: "import", rows: data },
      });
    expect(await (await importRows(rows)).json()).toEqual({
      error: "roster_duplicate:2",
    });
    const snapshot = () =>
      db.query(
        "select e.id from public.eac_records e join public.students s on s.id = e.student_id where s.npm = 'TEST-NEW'",
      );
    expect((await snapshot()).rows).toHaveLength(0);
    expect(await (await importRows([rows[0]])).json()).toMatchObject({
      count: 1,
    });
    expect((await snapshot()).rows).toHaveLength(1);
    expect(
      (await op("admin-tk", { action: "workspace", programme, term })).status,
    ).toBe(404);
  });

  it("reviews, archives once after a failure, and produces only the advisor's own recap", async () => {
    const student = localStudentWorkflow(db, actors["student-ti"]);
    const admin = gateway("admin-ti");
    const draft = await student.command("save", null, {
      termId: term,
      title: "Kompetisi fiktif",
      description: "Kegiatan uji",
      activityDate: "2026-11-03",
      activityRole: "Juara",
      activityLevel: "Internasional",
      bucket: "competitive",
      catalogueEntryId: catalogue,
    });
    if (!draft) throw new Error("Draft must exist");
    const evidence = new FormData();
    evidence.set("kind", "certificate");
    evidence.set(
      "file",
      new File(["%PDF-test"], "test.pdf", { type: "application/pdf" }),
    );
    expect(
      (
        await uploadEvidenceResponse(
          student,
          draft,
          new Request("http://localhost", { method: "POST", body: evidence }),
        )
      ).status,
    ).toBe(201);
    await student.command("submit", draft, {});
    const approve = {
      action: "review",
      submission: draft,
      decision: "approved",
      reason: "Sertifikat sesuai.",
    };
    expect((await op("admin-tk", approve)).status).toBe(404);
    expect((await op("student-ti", approve)).status).toBe(404);
    expect((await op("admin-ti", approve)).status).toBe(200);
    expect(await (await studentPortalResponse(student)).json()).toMatchObject({
      progress: { approvedTotal: 35, status: "eligible" },
      submissions: [{ status: "approved" }],
    });
    const preview = await op("admin-ti", {
      action: "record",
      record,
      term,
      change: "preview",
    });
    expect(preview.headers.get("Content-Type")).toBe("application/pdf");
    expect(
      (await PDFDocument.load(await preview.arrayBuffer())).getPageCount(),
    ).toBeGreaterThan(0);
    expect(
      (await db.query("select id from eac_private.issued_documents")).rows,
    ).toHaveLength(0);
    expect(localArtifacts(db).deliveries.size).toBe(0);
    const batch = await op("admin-ti", {
      action: "batch",
      programme,
      term,
      records: [record, record],
    });
    expect(batch.status).toBe(200);
    const worker = admin.worker();
    await processEacWork(
      {
        ...worker,
        archive: async () => {
          throw new Error("fixture failure");
        },
      },
      programme,
      10,
    );
    expect(
      await (await op("admin-ti", { action: "batches", programme })).json(),
    ).toMatchObject([
      { items: [{ state: "failed", reason: "archive_failed" }] },
    ]);
    await admin.rpc("retry_eac_work", { p_programme: programme });
    await processEacWork(worker, programme, 10);
    await processEacWork(worker, programme, 10);
    const [issue] = await (
      await op("admin-ti", {
        action: "documents",
        programme,
        query: "TEST-001",
      })
    ).json();
    expect(issue.archived_at).toBeTruthy();
    expect(localArtifacts(db).documents.size).toBe(1);
    expect(
      [...localArtifacts(db).deliveries.keys()].filter(
        (key) => key === `mail:${issue.id}`,
      ),
    ).toHaveLength(1);
    expect(
      (await documentResponse(gateway("student-ti"), issue.id)).status,
    ).toBe(200);
    expect(
      (await documentResponse(gateway("student-tk"), issue.id)).status,
    ).toBe(404);
    expect(
      (
        await op("admin-ti", {
          action: "record",
          record,
          term,
          change: "reopen",
          reason: "Pembetulan fiktif.",
        })
      ).status,
    ).toBe(200);
    expect(
      (await documentResponse(gateway("student-ti"), issue.id)).status,
    ).toBe(200);
    const recap = await (
      await op("advisor-ti", { action: "recap", term })
    ).json();
    expect(
      await (await op("advisor-ti", { action: "recap", term })).json(),
    ).toEqual(recap);
    const {
      rows: [recapSnapshot],
    } = await db.query<{ snapshot: { students: unknown[] } }>(
      "select snapshot from eac_private.issued_documents where id = $1",
      [recap.id],
    );
    expect(recapSnapshot.snapshot.students).toMatchObject([
      { npm: "TEST-001", total: 35 },
    ]);
    await processEacWork(worker, programme, 10);
    expect(
      (await documentResponse(gateway("advisor-ti"), recap.id)).status,
    ).toBe(200);
    expect(
      (await documentResponse(gateway("advisor-tk"), recap.id)).status,
    ).toBe(404);
    expect(
      (
        await db.query(
          "select id from eac_private.audit_events where action = 'submission.review'",
        )
      ).rows,
    ).toHaveLength(1);
  }, 30_000);

  it("preserves the prepared report, scopes approval, and suppresses small aggregates", async () => {
    const prepare = { action: "report", programme, term, change: "prepare" };
    const prepared = await (await op("admin-ti", prepare)).json();
    expect(prepared.status).toBe("prepared");
    expect(
      (await op("admin-ti", { ...prepare, change: "approve", reason: "Uji" }))
        .status,
    ).toBe(404);
    expect(
      (
        await op("deputy-dean", {
          ...prepare,
          programme: otherProgramme,
          change: "read",
        })
      ).status,
    ).toBe(404);
    const approved = await (
      await op("deputy-dean", { ...prepare, change: "approve", reason: "Uji" })
    ).json();
    expect(approved).toMatchObject({
      status: "approved",
      snapshot: prepared.snapshot,
    });
    expect(await (await op("manager", { action: "insights" })).json()).toEqual(
      [],
    );
    const rows = Array.from({ length: 5 }, (_, index) => ({
      npm: `TEST-AGG-${index}`,
      name: `Mahasiswa fiktif ${index}`,
      email: `t3-fixture-agg-${index}@unpar.ac.id`,
      year: 2021,
    }));
    expect(
      (
        await op("admin-ti", {
          action: "roster",
          programme,
          change: { type: "import", rows },
        })
      ).status,
    ).toBe(200);
    const summary = await (await op("manager", { action: "insights" })).json();
    expect(summary).toEqual([
      {
        programme: "Teknik Industri",
        cohort: 2021,
        students: 7,
        finalized: null,
      },
    ]);
    expect(
      (await op("manager", { action: "workspace", programme, term })).status,
    ).toBe(404);
  }, 20_000);
});
