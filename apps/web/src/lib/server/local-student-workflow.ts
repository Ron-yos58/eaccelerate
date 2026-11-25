import type { PGlite } from "@electric-sql/pglite";
import { localAccess, withFixtureIdentity } from "./local-database";
import type { StudentWorkflow } from "./student-workflow";

// Shared by dev route bundles. Files are cleared with the in-memory database.
const runtime = globalThis as typeof globalThis & {
  eacEvidenceFiles?: WeakMap<PGlite, Map<string, Blob>>;
};

export function localStudentWorkflow(
  db: PGlite,
  authId: string,
): StudentWorkflow {
  const databases = (runtime.eacEvidenceFiles ??= new WeakMap());
  let store = databases.get(db);
  if (!store) {
    store = new Map<string, Blob>();
    databases.set(db, store);
  }
  const files = store;

  const read = <T>(sql: string, parameters: unknown[] = []) =>
    withFixtureIdentity(db, authId, async (tx) => {
      const { rows } = await tx.query<{ result: T }>(sql, parameters);
      return rows[0].result;
    });

  return {
    access: localAccess(db, authId),
    portal: () => read("select public.student_portal() as result"),
    command: (action, id, data) =>
      read("select public.student_submission_command($1, $2, $3) as result", [
        action,
        id,
        JSON.stringify(data),
      ]),
    evidence: (id, evidenceId) =>
      read("select public.student_evidence_location($1, $2) as result", [
        id,
        evidenceId,
      ]),
    files: {
      async upload(key, file) {
        await db.query(
          "insert into storage.objects (bucket_id, name, metadata) values ('evidence', $1, $2)",
          [key, JSON.stringify({ mimetype: file.type, size: file.size })],
        );
        files.set(key, file);
      },
      async download(key) {
        return files.get(key) ?? null;
      },
      async discard(key) {
        await db.query(
          "delete from storage.objects where bucket_id = 'evidence' and name = $1",
          [key],
        );
        files.delete(key);
      },
    },
  };
}
