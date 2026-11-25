import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  addFixtureIdentities,
  createLocalDatabase,
  withFixtureIdentity,
} from "./local-database";
import { localStudentWorkflow } from "./local-student-workflow";
import {
  downloadEvidenceResponse,
  studentPortalResponse,
  submissionCommandResponse,
  uploadEvidenceResponse,
} from "./student-workflow";

describe("student submission workflow", () => {
  let db: PGlite;
  let student: string;
  let otherStudent: string;
  let term: string;

  beforeAll(async () => {
    db = await createLocalDatabase(true);
    await addFixtureIdentities(db);
    const { rows } = await db.query<{ id: string }>(
      "select user_id as id from public.students order by npm",
    );
    [student, otherStudent] = rows.map(({ id }) => id);
    await db.exec(
      "update public.terms set is_active = true where code = 'TEST-TERM'",
    );
    term = (await db.query<{ id: string }>("select id from public.terms"))
      .rows[0].id;
    for (const id of [student, otherStudent]) {
      await withFixtureIdentity(db, id, (tx) =>
        tx.query("select public.claim_app_profile()"),
      );
    }
  }, 15_000);

  afterAll(async () => db?.close());

  async function command(
    actor: string,
    action: string,
    id: string | null,
    data = {},
  ) {
    return withFixtureIdentity(db, actor, async (tx) => {
      const { rows } = await tx.query<{ id: string | null }>(
        "select public.student_submission_command($1, $2, $3) as id",
        [action, id, JSON.stringify(data)],
      );
      return rows[0].id;
    });
  }

  it("saves a draft but refuses a submit without evidence", async () => {
    const id = await command(student, "save", null, {
      termId: term,
      title: "Pelatihan Uji",
      description: "Lokakarya fiktif",
      activityDate: "2026-09-09",
      activityRole: "Peserta",
      activityLevel: "Lokal",
      bucket: "intellectual",
      outsideCatalogue: true,
      courseRelated: false,
      mbkmRelated: false,
      multiPillar: false,
      externalOrganiser: false,
    });
    expect(id).toEqual(expect.any(String));
    await expect(command(otherStudent, "submit", id)).resolves.toBeNull();
    await expect(command(student, "submit", id)).rejects.toMatchObject({
      message: "evidence_required",
    });
  });

  it("uploads private evidence and resubmits a returned activity without replacing its history", async () => {
    const owner = localStudentWorkflow(db, student);
    const other = localStudentWorkflow(db, otherStudent);
    const draft = {
      termId: term,
      title: "Kegiatan sosial",
      description: "Deskripsi pertama",
      activityDate: "2026-09-09",
      activityRole: "Relawan",
      activityLevel: "Lokal",
      bucket: "social",
      outsideCatalogue: true,
      externalOrganiser: true,
    };
    const request = (data: unknown) =>
      new Request("http://localhost/api/student/submissions", {
        method: "POST",
        body: JSON.stringify(data),
        headers: { "Content-Type": "application/json" },
      });
    const save = (id: string | null, data: object) =>
      submissionCommandResponse(
        owner,
        request({ action: "save", id, draft: data }),
      );
    const created = await save(null, draft);
    expect(created.status).toBe(201);
    const { id } = await created.json();
    const send = () =>
      submissionCommandResponse(owner, request({ action: "submit", id }));
    const upload = (kind: string, name: string, content = "%PDF-example") => {
      const form = new FormData();
      form.set("kind", kind);
      form.set("file", new File([content], name, { type: "application/pdf" }));
      return uploadEvidenceResponse(
        owner,
        id,
        new Request("http://localhost/upload", {
          method: "POST",
          body: form,
        }),
      );
    };

    expect(
      (await upload("certificate", "invalid.pdf", "not a PDF")).status,
    ).toBe(422);
    expect((await upload("certificate", "certificate.pdf")).status).toBe(201);
    const incompleteEvidence = await send();
    await expect(incompleteEvidence.json()).resolves.toEqual({
      error: "external_evidence_required",
    });
    const support = await upload("supporting", "support.pdf");
    expect(support.status).toBe(201);
    const { id: evidenceId } = await support.json();
    expect((await downloadEvidenceResponse(other, id, evidenceId)).status).toBe(
      404,
    );
    const download = await downloadEvidenceResponse(owner, id, evidenceId);
    expect(download.status).toBe(200);
    expect(download.headers.get("Content-Disposition")).toMatch(/^attachment/);
    await expect(download.text()).resolves.toBe("%PDF-example");
    expect((await send()).status).toBe(200);
    expect((await save(id, draft)).status).toBe(409);

    // Fixture stands in for the Admin review action implemented in T6.
    await db.query(
      "update public.submissions set status = 'revision_requested' where id = $1",
      [id],
    );
    await db.query(
      `
      insert into public.submission_history (submission_id, actor_id, status, note)
      select $1, id, 'revision_requested', 'Perbarui dokumentasi.'
      from public.app_users where email = 't3-fixture-admin-ti@unpar.ac.id'
    `,
      [id],
    );
    expect(
      (await save(id, { ...draft, description: "Deskripsi revisi" })).status,
    ).toBe(200);
    expect(
      (
        await submissionCommandResponse(
          owner,
          request({ action: "remove", id, evidenceId }),
        )
      ).status,
    ).toBe(200);
    expect((await upload("supporting", "revision.pdf")).status).toBe(201);
    expect((await send()).status).toBe(200);

    const snapshot = await db.query(
      `
      select snapshot->'activity'->>'description' as description,
        snapshot->'evidence'->1->>'filename' as supporting
      from public.submission_history
      where submission_id = $1 and status = 'submitted' order by id
    `,
      [id],
    );
    expect(snapshot.rows).toEqual([
      { description: "Deskripsi pertama", supporting: "support.pdf" },
      { description: "Deskripsi revisi", supporting: "revision.pdf" },
    ]);

    const dashboard = await studentPortalResponse(owner);
    expect(dashboard.headers.get("Cache-Control")).toBe("private, no-store");
    await expect(dashboard.json()).resolves.toMatchObject({
      profile: { npm: "TEST-001" },
      progress: { approvedTotal: 0, status: "pending_policy" },
      submissions: expect.arrayContaining([
        expect.objectContaining({
          id,
          status: "submitted",
          history: expect.arrayContaining([
            expect.objectContaining({ note: "Perbarui dokumentasi." }),
          ]),
        }),
      ]),
    });
    await expect(
      (await studentPortalResponse(other)).json(),
    ).resolves.toMatchObject({
      profile: { npm: "TEST-002" },
      submissions: [],
    });
    expect((await studentPortalResponse(null)).status).toBe(401);
  });
});
