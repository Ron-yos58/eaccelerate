import {
  redirectToApp,
  sameAppOrigin,
  usesLocalAuth,
} from "@/lib/server/auth-config";

export async function POST(request: Request) {
  if (!usesLocalAuth(request)) return new Response(null, { status: 404 });
  if (!sameAppOrigin(request)) return new Response(null, { status: 403 });

  const { startLocalSession } = await import("@/lib/server/local-auth");
  const form = await request.formData();
  const started = await startLocalSession(form.get("account"));
  return redirectToApp(started ? "/" : "/?auth=failed");
}
