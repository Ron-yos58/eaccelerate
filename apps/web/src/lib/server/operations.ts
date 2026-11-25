import { z } from "zod";
import { creditBuckets } from "../eac/eligibility";
import type { SessionAccess } from "./access";
import {
  processEacWork,
  renderEacPdf,
  type DocumentSnapshot,
  type EacWorker,
} from "./eac-worker";

const id = z.uuid();
const reason = z.string().trim().max(1500);
const operation = z.discriminatedUnion("action", [
  z.object({ action: z.literal("scope") }),
  z.object({
    action: z.literal("workspace"),
    programme: id,
    term: id.nullable(),
  }),
  z.object({
    action: z.literal("review"),
    submission: id,
    decision: z.enum(["approved", "rejected", "revision_requested"]),
    reason,
    points: z.number().int().min(0).max(1000).optional(),
    bucket: z.enum(creditBuckets).optional(),
    policyReference: z.string().trim().max(240).optional(),
  }),
  z.object({
    action: z.literal("roster"),
    programme: id,
    change: z.discriminatedUnion("type", [
      z.object({
        type: z.literal("import"),
        rows: z
          .array(
            z.object({
              npm: z.string().max(30),
              name: z.string().max(150),
              email: z.string().max(254),
              year: z.number().int(),
            }),
          )
          .min(1)
          .max(100),
      }),
      z.object({
        type: z.literal("assign"),
        studentId: id,
        advisorId: id,
        termId: id,
      }),
      z.object({ type: z.literal("term"), termId: id, open: z.boolean() }),
    ]),
  }),
  z.object({
    action: z.literal("record"),
    record: id,
    change: z.enum(["preview", "finalize", "publish", "reopen"]),
    term: id.nullable(),
    reason: reason.optional(),
  }),
  z.object({
    action: z.literal("documents"),
    programme: id.nullable(),
    query: z.string().trim().max(120),
  }),
  z.object({
    action: z.literal("batch"),
    programme: id,
    term: id,
    records: z.array(id).min(1).max(100),
  }),
  z.object({ action: z.literal("batches"), programme: id }),
  z.object({ action: z.literal("run"), programme: id, retry: z.boolean() }),
  z.object({ action: z.literal("advisor"), term: id.nullable() }),
  z.object({ action: z.literal("recap"), term: id }),
  z.object({
    action: z.literal("report"),
    programme: id,
    term: id,
    change: z.enum(["read", "prepare", "approve"]),
    reason: reason.optional(),
  }),
  z.object({ action: z.literal("insights") }),
]);

export interface OperationsGateway {
  access: SessionAccess;
  rpc(name: string, parameters: Record<string, unknown>): Promise<unknown>;
  worker(): EacWorker;
  download(key: string): Promise<Blob | null>;
}

function json(value: unknown, status = 200) {
  return Response.json(value, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

async function pdfResponse(bytes: Blob | Uint8Array, filename?: string) {
  const content =
    "arrayBuffer" in bytes
      ? await bytes.arrayBuffer()
      : Uint8Array.from(bytes).buffer;
  return new Response(content, {
    headers: {
      "Content-Type": "application/pdf",
      "Cache-Control": "private, no-store",
      ...(filename
        ? { "Content-Disposition": `attachment; filename="${filename}"` }
        : {}),
      "X-Content-Type-Options": "nosniff",
    },
  });
}

const businessErrors = new Set([
  "review_locked",
  "review_reason_required",
  "review_score_required",
  "policy_reference_required",
  "invalid_roster",
  "invalid_assignment",
  "invalid_term",
  "record_not_finalized",
  "record_not_ready",
  "reason_required",
  "invalid_batch",
  "invalid_batch_scope",
  "report_missing",
]);

function failure(error: unknown) {
  const message =
    typeof error === "object" && error && "message" in error
      ? error.message
      : null;
  if (
    typeof message === "string" &&
    (businessErrors.has(message) ||
      /^roster_(invalid|duplicate):[0-9]+$/.test(message))
  ) {
    return json({ error: message }, 422);
  }
  console.error(
    "EAC operations request failed",
    error instanceof Error ? error.name : "adapter error",
  );
  if (
    process.env.NODE_ENV === "development" &&
    process.env.EAC_LOCAL_AUTH === "1"
  ) {
    console.error(error);
  }
  return json({ error: "operation_unavailable" }, 500);
}

export async function operationResponse(
  gateway: OperationsGateway | null,
  request: Request,
) {
  try {
    if (!gateway || !(await gateway.access.readSession()))
      return json({ error: "authentication_required" }, 401);
    const source = await request.text();
    if (source.length > 65536) return json({ error: "payload_too_large" }, 413);
    let data: unknown;
    try {
      data = JSON.parse(source);
    } catch {
      return json({ error: "invalid_request" }, 400);
    }
    const parsed = operation.safeParse(data);
    if (!parsed.success) return json({ error: "invalid_request" }, 400);
    const input = parsed.data;
    const run = gateway.rpc.bind(gateway);
    let result: unknown;
    switch (input.action) {
      case "scope":
        result = await run("eac_scope", {});
        break;
      case "workspace":
        result = await run("admin_workspace", {
          p_programme: input.programme,
          p_term: input.term,
        });
        break;
      case "review":
        result = await run("review_eac_submission", {
          p_submission: input.submission,
          p_decision: input,
        });
        break;
      case "roster":
        result = await run("manage_eac_roster", {
          p_programme: input.programme,
          p_action: input.change.type,
          p_input: input.change,
        });
        break;
      case "record":
        result = await run("official_eac_record", {
          p_record: input.record,
          p_action: input.change,
          p_term: input.term,
          p_reason: input.reason ?? null,
        });
        if (result && input.change === "preview") {
          const { snapshot } = result as { snapshot: DocumentSnapshot };
          return pdfResponse(await renderEacPdf(snapshot));
        }
        break;
      case "documents":
        result = await run("eac_documents", {
          p_programme: input.programme,
          p_query: input.query,
        });
        break;
      case "batch":
        result = await run("create_eac_batch", {
          p_programme: input.programme,
          p_term: input.term,
          p_records: input.records,
        });
        break;
      case "batches":
        result = await run("eac_batches", { p_programme: input.programme });
        break;
      case "run":
        if (
          !(await run("admin_workspace", {
            p_programme: input.programme,
            p_term: null,
          }))
        )
          return json({ error: "not_found" }, 404);
        if (input.retry)
          await run("retry_eac_work", { p_programme: input.programme });
        result = await processEacWork(gateway.worker(), input.programme);
        break;
      case "advisor":
        result = await run("advisor_dashboard", { p_term: input.term });
        break;
      case "recap":
        result = await run("prepare_advisor_recap", { p_term: input.term });
        break;
      case "report":
        result = await run("semester_report", {
          p_programme: input.programme,
          p_term: input.term,
          p_action: input.change,
          p_reason: input.reason ?? null,
        });
        break;
      case "insights":
        result = await run("eac_aggregate_insights", {});
        break;
    }
    return result === null ? json({ error: "not_found" }, 404) : json(result);
  } catch (error) {
    return failure(error);
  }
}

export async function documentResponse(
  gateway: OperationsGateway | null,
  document: string,
) {
  try {
    if (!gateway || !(await gateway.access.readSession()))
      return json({ error: "authentication_required" }, 401);
    if (!id.safeParse(document).success)
      return json({ error: "not_found" }, 404);
    const key = await gateway.rpc("eac_document_location", {
      p_document: document,
    });
    const file = typeof key === "string" && (await gateway.download(key));
    return file
      ? pdfResponse(file, `eac-${document}.pdf`)
      : json({ error: "not_found" }, 404);
  } catch (error) {
    return failure(error);
  }
}
