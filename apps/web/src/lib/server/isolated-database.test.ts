import { readdir, readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { describe, expect, it } from "vitest";

describe("local database migrations", () => {
  it("builds the foundation schema on independent fresh databases", async () => {
    const directory = new URL(
      "../../../../../supabase/migrations/",
      import.meta.url,
    );
    const files = (await readdir(directory)).filter((name) =>
      name.endsWith(".sql"),
    );
    const migrations = await Promise.all(
      files.sort().map((name) => readFile(new URL(name, directory), "utf8")),
    );

    for (let run = 0; run < 2; run += 1) {
      const db = await PGlite.create();
      try {
        for (const sql of migrations) {
          await db.exec(sql);
        }

        const result = await db.query(
          "select schema_name from information_schema.schemata where schema_name = 'eac_private'",
        );
        expect(result.rows).toEqual([{ schema_name: "eac_private" }]);
      } finally {
        await db.close();
      }
    }
  });
});
