import { sameAppOrigin } from "@/lib/server/auth-config";
import { resolveStudentWorkflow } from "@/lib/server/request-student-workflow";
import {
  downloadEvidenceResponse,
  uploadEvidenceResponse,
} from "@/lib/server/student-workflow";

type EvidenceRoute = RouteContext<"/api/student/submissions/[id]/evidence">;

export async function POST(request: Request, context: EvidenceRoute) {
  if (!sameAppOrigin(request)) return new Response(null, { status: 403 });
  const { id } = await context.params;
  return uploadEvidenceResponse(
    await resolveStudentWorkflow(request),
    id,
    request,
  );
}

export async function GET(request: Request, context: EvidenceRoute) {
  const { id } = await context.params;
  const evidenceId = new URL(request.url).searchParams.get("evidenceId");
  return downloadEvidenceResponse(
    await resolveStudentWorkflow(request),
    id,
    evidenceId,
  );
}
