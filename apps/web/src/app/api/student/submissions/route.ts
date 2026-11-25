import { sameAppOrigin } from "@/lib/server/auth-config";
import { resolveStudentWorkflow } from "@/lib/server/request-student-workflow";
import { submissionCommandResponse } from "@/lib/server/student-workflow";

export async function POST(request: Request) {
  if (!sameAppOrigin(request)) return new Response(null, { status: 403 });
  return submissionCommandResponse(
    await resolveStudentWorkflow(request),
    request,
  );
}
