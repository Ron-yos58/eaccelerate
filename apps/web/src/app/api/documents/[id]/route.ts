import { documentResponse } from "@/lib/server/operations";
import { resolveOperations } from "@/lib/server/request-operations";

export async function GET(
  request: Request,
  context: RouteContext<"/api/documents/[id]">,
) {
  const { id } = await context.params;
  return documentResponse(await resolveOperations(request), id);
}
