import { sameAppOrigin } from "@/lib/server/auth-config";
import { operationResponse } from "@/lib/server/operations";
import { resolveOperations } from "@/lib/server/request-operations";

export async function POST(request: Request) {
  if (!sameAppOrigin(request)) return new Response(null, { status: 403 });
  return operationResponse(await resolveOperations(request), request);
}
