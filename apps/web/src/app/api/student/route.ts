import { resolveStudentWorkflow } from "@/lib/server/request-student-workflow";
import { studentPortalResponse } from "@/lib/server/student-workflow";

export async function GET(request: Request) {
  return studentPortalResponse(await resolveStudentWorkflow(request));
}
