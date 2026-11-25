import { randomUUID } from "node:crypto";
import { z } from "zod";
import { evaluateEligibility } from "../eac/eligibility";
import {
  activityDraft,
  evidenceKinds,
  maxEvidenceBytes,
  type StudentPortal,
} from "../eac/student";
import type { SessionAccess } from "./access";

export type SubmissionAction =
  "save" | "submit" | "check_editable" | "attach" | "remove";
export type EvidenceLocation = { objectKey: string; filename: string };

export interface StudentWorkflow {
  access: SessionAccess;
  portal(): Promise<StudentPortal | null>;
  command(
    action: SubmissionAction,
    id: string | null,
    data: Record<string, unknown>,
  ): Promise<string | null>;
  evidence(id: string, evidenceId: string): Promise<EvidenceLocation | null>;
  files: {
    upload(key: string, file: File): Promise<void>;
    download(key: string): Promise<Blob | null>;
    discard(key: string): Promise<void>;
  };
}

class StudentRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

const workflowErrors: Record<string, number> = {
  evidence_required: 422,
  external_evidence_required: 422,
  activity_incomplete: 422,
  catalogue_selection_required: 422,
  evidence_limit: 422,
  evidence_missing: 422,
  submission_locked: 409,
  record_finalized: 409,
  term_inactive: 409,
  storage_unavailable: 503,
};

function json(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

async function authenticated(
  workflow: StudentWorkflow | null,
  run: (service: StudentWorkflow) => Promise<Response>,
) {
  try {
    if (!workflow || !(await workflow.access.readSession()))
      return json({ error: "authentication_required" }, 401);
    return await run(workflow);
  } catch (error) {
    if (error instanceof StudentRequestError)
      return json({ error: error.message }, error.status);
    const key =
      typeof error === "object" && error && "message" in error
        ? error.message
        : null;
    if (typeof key === "string" && Object.hasOwn(workflowErrors, key)) {
      return json({ error: key }, workflowErrors[key]);
    }
    console.error(
      "Student workflow failed",
      error instanceof Error ? error.name : "adapter error",
    );
    return json({ error: "workflow_unavailable" }, 500);
  }
}

const uuid = z.uuid();
const submissionRequest = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("save"),
    id: uuid.nullable(),
    draft: activityDraft,
  }),
  z.object({ action: z.literal("submit"), id: uuid }),
  z.object({ action: z.literal("remove"), id: uuid, evidenceId: uuid }),
]);

async function boundedBody(request: Request, sizeLimit: number) {
  if (!request.body) throw new StudentRequestError("invalid_request", 400);
  const reader = request.body.getReader();
  const chunks: ArrayBuffer[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > sizeLimit) {
        await reader.cancel();
        throw new StudentRequestError("payload_too_large", 413);
      }
      chunks.push(value.slice().buffer);
    }
  } finally {
    reader.releaseLock();
  }
  return new Response(new Blob(chunks), {
    headers: { "Content-Type": request.headers.get("Content-Type") ?? "" },
  });
}

export function studentPortalResponse(workflow: StudentWorkflow | null) {
  return authenticated(workflow, async (service) => {
    const portal = await service.portal();
    if (!portal) return json({ error: "not_found" }, 404);
    const decisions = portal.submissions.flatMap((item) =>
      item.approved_bucket && item.approved_points !== null
        ? [
            {
              status: item.status,
              bucket: item.approved_bucket,
              points: item.approved_points,
            },
          ]
        : [],
    );
    return json({
      ...portal,
      progress: evaluateEligibility(portal.policy, decisions),
    });
  });
}

export function submissionCommandResponse(
  workflow: StudentWorkflow | null,
  request: Request,
) {
  return authenticated(workflow, async (service) => {
    const body = await boundedBody(request, 16 * 1024);
    const input = submissionRequest.safeParse(
      await body.json().catch(() => null),
    );
    if (!input.success) return json({ error: "invalid_request" }, 400);
    const { action, id } = input.data;
    if (action === "save" && !id && !input.data.draft.termId)
      return json({ error: "term_required" }, 422);
    const data =
      action === "save"
        ? input.data.draft
        : action === "remove"
          ? { evidenceId: input.data.evidenceId }
          : {};
    const savedId = await service.command(action, id, data);
    return savedId
      ? json({ id: savedId }, id ? 200 : 201)
      : json({ error: "not_found" }, 404);
  });
}

async function matchesFileType(file: File) {
  const signatures: Record<string, number[]> = {
    "application/pdf": [37, 80, 68, 70, 45],
    "image/jpeg": [255, 216, 255],
    "image/png": [137, 80, 78, 71, 13, 10, 26, 10],
  };
  if (!Object.hasOwn(signatures, file.type)) return false;
  const signature = signatures[file.type];
  const prefix = new Uint8Array(
    await file.slice(0, signature.length).arrayBuffer(),
  );
  return signature.every((byte, index) => byte === prefix[index]);
}

export function uploadEvidenceResponse(
  workflow: StudentWorkflow | null,
  id: string,
  request: Request,
) {
  return authenticated(workflow, async (service) => {
    if (
      !uuid.safeParse(id).success ||
      !(await service.command("check_editable", id, {}))
    ) {
      return json({ error: "not_found" }, 404);
    }
    if (
      !request.headers
        .get("Content-Type")
        ?.toLowerCase()
        .startsWith("multipart/form-data;")
    ) {
      return json({ error: "invalid_request" }, 400);
    }
    const body = await boundedBody(request, maxEvidenceBytes + 32 * 1024);
    const form = await body.formData().catch(() => null);
    const kind = evidenceKinds.safeParse(form?.get("kind"));
    const file = form?.get("file");
    if (!file || typeof file === "string" || !kind.success || file.size === 0)
      return json({ error: "invalid_evidence" }, 422);
    if (file.size > maxEvidenceBytes)
      return json({ error: "payload_too_large" }, 413);
    if (!(await matchesFileType(file)))
      return json({ error: "invalid_evidence" }, 422);

    const filename =
      file.name
        .replace(/[\\/\u0000-\u001f\u007f]/g, "_")
        .trim()
        .slice(0, 160) || "bukti";
    const objectKey = `${id}/${randomUUID()}`;
    await service.files.upload(objectKey, file);
    let attached: string | null;
    try {
      attached = await service.command("attach", id, {
        objectKey,
        filename,
        kind: kind.data,
      });
    } catch (error) {
      // Only clean up a definite business rejection. An ambiguous RPC failure
      // may have committed even if the response was lost.
      const key =
        typeof error === "object" && error && "message" in error
          ? error.message
          : null;
      if (typeof key === "string" && Object.hasOwn(workflowErrors, key)) {
        await service.files.discard(objectKey).catch(() => undefined);
      }
      throw error;
    }
    if (attached) return json({ id: attached }, 201);
    await service.files.discard(objectKey).catch(() => undefined);
    return json({ error: "not_found" }, 404);
  });
}

export function downloadEvidenceResponse(
  workflow: StudentWorkflow | null,
  id: string,
  evidenceId: string | null,
) {
  return authenticated(workflow, async (service) => {
    if (
      !uuid.safeParse(id).success ||
      !evidenceId ||
      !uuid.safeParse(evidenceId).success
    )
      return json({ error: "not_found" }, 404);
    const evidence = await service.evidence(id, evidenceId);
    const file = evidence && (await service.files.download(evidence.objectKey));
    if (!evidence || !file) return json({ error: "not_found" }, 404);
    const filename = encodeURIComponent(
      evidence.filename.toWellFormed(),
    ).replace(
      /['()*]/g,
      (character) => `%${character.charCodeAt(0).toString(16)}`,
    );
    return new Response(file, {
      headers: {
        "Cache-Control": "private, no-store",
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename*=UTF-8''${filename}`,
        "X-Content-Type-Options": "nosniff",
      },
    });
  });
}
