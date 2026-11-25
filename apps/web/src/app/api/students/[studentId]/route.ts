import { studentResponse } from "@/lib/server/access";
import { resolveRequestAccess } from "@/lib/server/request-access";

export async function GET(
  request: Request,
  context: RouteContext<"/api/students/[studentId]">,
) {
  const { studentId } = await context.params;
  return studentResponse(await resolveRequestAccess(request), studentId);
}
