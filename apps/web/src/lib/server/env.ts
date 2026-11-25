import { z } from "zod";

const serverEnvSchema = z
  .object({
    NEXT_PUBLIC_APP_URL: z.string().url().optional(),
    NEXT_PUBLIC_SUPABASE_URL: z.string().url().optional(),
    NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1).optional(),
    SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional(),
    EAC_LOCAL_AUTH: z.literal("1").optional(),
    EAC_MAIL_API_KEY: z.string().min(1).optional(),
    EAC_MAIL_FROM: z.string().min(1).optional(),
    EAC_WORKER_SECRET: z.string().min(32).optional(),
  })
  .superRefine((env, context) => {
    const hasSupabaseUrl = Boolean(env.NEXT_PUBLIC_SUPABASE_URL);
    const hasAnonKey = Boolean(env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

    if (hasSupabaseUrl !== hasAnonKey) {
      context.addIssue({
        code: "custom",
        message:
          "NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY must be configured together.",
        path: ["NEXT_PUBLIC_SUPABASE_URL"],
      });
    }

    if (env.SUPABASE_SERVICE_ROLE_KEY && !hasSupabaseUrl) {
      context.addIssue({
        code: "custom",
        message: "SUPABASE_SERVICE_ROLE_KEY requires NEXT_PUBLIC_SUPABASE_URL.",
        path: ["SUPABASE_SERVICE_ROLE_KEY"],
      });
    }
  });

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export function getServerEnv(
  source: Record<string, string | undefined> = process.env,
): ServerEnv {
  const result = serverEnvSchema.safeParse(source);

  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("\n");

    throw new Error(`Invalid server environment:\n${details}`);
  }

  return result.data;
}
