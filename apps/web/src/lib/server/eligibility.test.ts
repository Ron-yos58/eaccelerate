import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import {
  addFixtureIdentities,
  createLocalDatabase,
  withFixtureIdentity,
} from "./local-database";
import { evaluateEligibility, type EffectivePolicy } from "../eac/eligibility";

describe("handbook policy selection", () => {
  let db: PGlite;

  beforeAll(async () => {
    db = await createLocalDatabase(true);
    await addFixtureIdentities(db);
  }, 15_000);

  afterAll(async () => db?.close());

  async function readPolicy(year: number, date = "2025-11-01") {
    const { rows } = await db.query<{ policy: EffectivePolicy | null }>(
      "select public.read_eac_policy($1, $2) as policy",
      [year, date],
    );
    return rows[0].policy;
  }

  it("selects the handbook on its effective date and preserves all cohort limits", async () => {
    await expect(readPolicy(2021, "2025-10-31")).resolves.toBeNull();
    for (const [year, total] of [
      [2021, 23],
      [2022, 23],
      [2023, 35],
      [2024, 52],
    ]) {
      await expect(readPolicy(year)).resolves.toMatchObject({
        version: "ENGAGE-2025-v1.0",
        rule: { requiredTotal: total, minimums: {}, reviewNote: null },
      });
    }
    await expect(readPolicy(2025)).resolves.toMatchObject({
      rule: {
        requiredTotal: 70,
        minimums: {
          intellectual: 10,
          leadership: 10,
          social: 15,
          competitive: 15,
        },
        reviewNote: expect.stringContaining("SIAP"),
      },
    });
    await expect(readPolicy(2026)).resolves.toMatchObject({ rule: null });
  });

  it("does not carry a rule forward when a newer effective version omits it", async () => {
    await db.exec(`
      insert into public.policy_versions
        (version, effective_from, source_decree, evidence_guidance, review_guidance)
      values ('fixture-future', '2099-01-01', 'fixture', 'fixture', 'fixture');
    `);
    await expect(readPolicy(2024, "2098-12-31")).resolves.toMatchObject({
      version: "ENGAGE-2025-v1.0",
      rule: { requiredTotal: 52 },
    });
    await expect(readPolicy(2024, "2099-01-01")).resolves.toMatchObject({
      version: "fixture-future",
      rule: null,
    });
  });

  it("lets a bound app profile read the policy and catalogue but rejects anonymous reads", async () => {
    const {
      rows: [account],
    } = await db.query<{ id: string }>(
      "select id from public.app_users where email = 't3-fixture-student-ti@unpar.ac.id'",
    );
    await withFixtureIdentity(db, account.id, async (tx) => {
      await tx.query("select public.claim_app_profile()");
      const { rows } = await tx.query(
        "select public.read_eac_policy(2025, '2025-11-01') as policy",
      );
      expect(rows).toMatchObject([{ policy: { version: "ENGAGE-2025-v1.0" } }]);
      const catalogue = await tx.query(
        "select count(*)::integer as count from public.catalogue_entries",
      );
      expect(catalogue.rows).toEqual([{ count: 65 }]);
    });
    await expect(
      db.transaction(async (tx) => {
        await tx.exec("set local role anon");
        await tx.query("select public.read_eac_policy(2025, '2025-11-01')");
      }),
    ).rejects.toMatchObject({ code: "42501" });
  });

  it.each([
    [2021, 23],
    [2022, 23],
    [2023, 35],
    [2024, 52],
  ])(
    "uses the confirmed total for cohort %i and excludes unapproved or replaced decisions",
    async (year, requiredTotal) => {
      const policy = await readPolicy(year);
      const decisions = [
        { status: "approved", bucket: "social", points: requiredTotal - 1 },
        { status: "submitted", bucket: "leadership", points: 99 },
        { status: "approved", bucket: "social", points: 99, superseded: true },
      ] as const;
      expect(evaluateEligibility(policy, decisions)).toMatchObject({
        status: "active",
        approvedTotal: requiredTotal - 1,
        totalShortfall: 1,
        minimumShortfalls: {},
      });
      expect(
        evaluateEligibility(policy, [
          ...decisions,
          { status: "approved", bucket: "competitive", points: 1 },
        ]),
      ).toMatchObject({ status: "eligible", totalShortfall: 0 });
    },
  );

  it("shows a one-point pillar shortfall but keeps the actual 2025 policy pending", async () => {
    const policy = await readPolicy(2025);
    if (!policy?.rule)
      throw new Error("Expected handbook rules for cohort 2025");
    const decisions = [
      { status: "approved", bucket: "siap", points: 5 },
      { status: "approved", bucket: "fye", points: 15 },
      { status: "approved", bucket: "intellectual", points: 10 },
      { status: "approved", bucket: "leadership", points: 10 },
      { status: "approved", bucket: "social", points: 14 },
      { status: "approved", bucket: "competitive", points: 16 },
    ] as const;
    const allMinima = [
      ...decisions,
      { status: "approved", bucket: "social", points: 1 },
    ] as const;
    expect(evaluateEligibility(policy, decisions)).toMatchObject({
      status: "pending_policy",
      approvedTotal: 70,
      totalShortfall: 0,
      minimumShortfalls: {
        intellectual: 0,
        leadership: 0,
        social: 1,
        competitive: 0,
      },
    });
    expect(evaluateEligibility(policy, allMinima).status).toBe(
      "pending_policy",
    );
    // Simulate a complete fixture rule without modifying the real 2025 policy.
    const complete = { ...policy, rule: { ...policy.rule, reviewNote: null } };
    expect(evaluateEligibility(complete, decisions).status).toBe("active");
    expect(evaluateEligibility(complete, allMinima).status).toBe("eligible");
  });

  it("keeps unlisted cohorts and evaluations before the effective date pending", async () => {
    for (const policy of [
      await readPolicy(2026),
      await readPolicy(2025, "2025-10-31"),
    ]) {
      const result = evaluateEligibility(policy, [
        { status: "approved", bucket: "intellectual", points: 80 },
      ]);
      expect(result).toMatchObject({
        status: "pending_policy",
        approvedTotal: 80,
        totalShortfall: null,
        pendingReason: expect.any(String),
      });
    }
  });

  it("loads every handbook catalogue row with its printed provenance", async () => {
    const { rows: counts } = await db.query(`
      select source_table as table, count(*)::integer as rows
      from public.catalogue_entries group by source_table
      order by source_table
    `);
    expect(counts).toEqual([
      { table: 1, rows: 2 },
      { table: 2, rows: 26 },
      { table: 3, rows: 19 },
      { table: 4, rows: 6 },
      { table: 5, rows: 12 },
    ]);

    const { rows } = await db.query(`
      select bucket, source_table as table, source_row as row,
        source_page as page, points, review_note
      from public.catalogue_entries where
        (source_table, source_row) in ((1, 2), (2, 26), (3, 19), (4, 6), (5, 11))
      order by source_table
    `);
    expect(rows).toEqual([
      {
        bucket: "fye",
        table: 1,
        row: 2,
        page: 5,
        points: 15,
        review_note: expect.any(String),
      },
      {
        bucket: "intellectual",
        table: 2,
        row: 26,
        page: 6,
        points: 15,
        review_note: null,
      },
      {
        bucket: "leadership",
        table: 3,
        row: 19,
        page: 7,
        points: 4,
        review_note: null,
      },
      {
        bucket: "social",
        table: 4,
        row: 6,
        page: 7,
        points: 20,
        review_note: null,
      },
      {
        bucket: "competitive",
        table: 5,
        row: 11,
        page: 7,
        points: 35,
        review_note: null,
      },
    ]);
  });
});
