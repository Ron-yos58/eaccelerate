import { sessionResponse } from "@/lib/server/access";
import { resolveRequestAccess } from "@/lib/server/request-access";

export async function GET(request: Request) {
  return sessionResponse(await resolveRequestAccess(request));
}
