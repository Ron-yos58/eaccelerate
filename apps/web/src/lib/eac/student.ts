import { z } from "zod";
import {
  creditBuckets,
  type CreditBucket,
  type EffectivePolicy,
} from "./eligibility";

export const submissionStatuses = [
  "draft",
  "submitted",
  "revision_requested",
  "approved",
  "rejected",
  "locked",
] as const;
export type SubmissionStatus = (typeof submissionStatuses)[number];
export type EvidenceKind = "certificate" | "supporting";
export const evidenceKinds = z.enum(["certificate", "supporting"]);
export const maxEvidenceBytes = 3 * 1024 * 1024;

const optionalText = (max: number) => z.string().trim().max(max).optional();
export const activityDraft = z
  .object({
    termId: z.uuid().optional(),
    title: optionalText(150),
    description: optionalText(2000),
    activityDate: z.iso.date().nullable().optional(),
    activityRole: optionalText(100),
    activityLevel: optionalText(100),
    duration: optionalText(100),
    result: optionalText(150),
    bucket: z.enum(creditBuckets).nullable().optional(),
    catalogueEntryId: z.uuid().nullable().optional(),
    outsideCatalogue: z.boolean().optional(),
    courseRelated: z.boolean().optional(),
    mbkmRelated: z.boolean().optional(),
    multiPillar: z.boolean().optional(),
    externalOrganiser: z.boolean().optional(),
  })
  .refine((draft) => !(draft.catalogueEntryId && draft.outsideCatalogue), {
    message: "Pilih katalog atau nyatakan kegiatan di luar katalog.",
  });

export type ActivityDraft = z.infer<typeof activityDraft>;

export type Submission = {
  id: string;
  term_id: string;
  term_code: string;
  term_active: boolean;
  status: SubmissionStatus;
  title: string;
  description: string;
  activity_date: string | null;
  activity_role: string;
  activity_level: string;
  duration: string;
  result: string;
  bucket: CreditBucket | null;
  catalogue_entry_id: string | null;
  outside_catalogue: boolean;
  course_related: boolean;
  mbkm_related: boolean;
  multi_pillar: boolean;
  external_organiser: boolean;
  approved_bucket: CreditBucket | null;
  approved_points: number | null;
  evidence: { id: string; filename: string; kind: EvidenceKind }[];
  history: {
    id: number;
    status: SubmissionStatus;
    occurred_at: string;
    note: string | null;
  }[];
};

export type StudentPortal = {
  profile: {
    name: string;
    npm: string;
    programme: string;
    cohort: number;
    recordStatus: string;
  };
  terms: { id: string; code: string }[];
  policy: EffectivePolicy | null;
  catalogue: {
    id: string;
    bucket: CreditBucket;
    title: string;
    points: number;
    reviewNote: string | null;
  }[];
  submissions: Submission[];
};
