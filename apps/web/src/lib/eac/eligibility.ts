export const creditBuckets = [
  "siap",
  "fye",
  "intellectual",
  "leadership",
  "social",
  "competitive",
] as const;

export type CreditBucket = (typeof creditBuckets)[number];

export type EffectivePolicy = {
  id: string;
  version: string;
  effectiveFrom: string;
  sourceDecree: string;
  evidenceGuidance: string;
  reviewGuidance: string;
  rule: {
    requiredTotal: number;
    minimums: Partial<Record<CreditBucket, number>>;
    reviewNote: string | null;
    sourcePage: number;
  } | null;
};

export type CreditDecision = {
  status:
    | "draft"
    | "submitted"
    | "revision_requested"
    | "approved"
    | "rejected"
    | "locked";
  bucket: CreditBucket;
  points: number;
  superseded?: boolean;
};

export type EligibilityStatus = "active" | "eligible" | "pending_policy";

export function evaluateEligibility(
  policy: EffectivePolicy | null,
  decisions: readonly CreditDecision[],
) {
  const approvedByBucket: Record<CreditBucket, number> = {
    siap: 0,
    fye: 0,
    intellectual: 0,
    leadership: 0,
    social: 0,
    competitive: 0,
  };
  let approvedTotal = 0;
  for (const decision of decisions) {
    if (decision.status !== "approved" || decision.superseded) continue;
    if (
      !Number.isSafeInteger(decision.points) ||
      decision.points < 0 ||
      !Number.isSafeInteger(approvedTotal + decision.points)
    ) {
      throw new RangeError(
        "Approved EAC points must add up to a safe, nonnegative integer.",
      );
    }
    approvedByBucket[decision.bucket] += decision.points;
    approvedTotal += decision.points;
  }

  const rule = policy?.rule;
  const totalShortfall = rule
    ? Math.max(0, rule.requiredTotal - approvedTotal)
    : null;
  const minimumShortfalls: Partial<Record<CreditBucket, number>> = {};
  for (const bucket of creditBuckets) {
    const minimum = rule?.minimums[bucket];
    if (minimum !== undefined) {
      minimumShortfalls[bucket] = Math.max(
        0,
        minimum - approvedByBucket[bucket],
      );
    }
  }
  const pendingReason = rule
    ? rule.reviewNote
    : policy
      ? "Angkatan ini belum memiliki aturan pada versi kebijakan yang berlaku."
      : "Belum ada kebijakan EAC pada tanggal evaluasi.";
  const meetsRequirements =
    totalShortfall === 0 &&
    Object.values(minimumShortfalls).every((shortfall) => shortfall === 0);
  const status: EligibilityStatus =
    pendingReason !== null
      ? "pending_policy"
      : meetsRequirements
        ? "eligible"
        : "active";

  return {
    status,
    approvedTotal,
    approvedByBucket,
    totalShortfall,
    minimumShortfalls,
    pendingReason,
    policyVersionId: policy?.id ?? null,
    policyVersion: policy?.version ?? null,
  };
}
