import { timingSafeEqual } from "node:crypto";
import { processEacWork } from "@/lib/server/eac-worker";
import { getServerEnv } from "@/lib/server/env";
import { supabaseWorker } from "@/lib/server/supabase-operations";

export async function POST(request: Request) {
  const secret = getServerEnv().EAC_WORKER_SECRET;
  if (!secret) return new Response(null, { status: 404 });
  const expected = Buffer.from(`Bearer ${secret}`);
  const actual = Buffer.from(request.headers.get("Authorization") ?? "");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected))
    return new Response(null, { status: 403 });
  return Response.json(await processEacWork(supabaseWorker(), null), {
    headers: { "Cache-Control": "private, no-store" },
  });
}
