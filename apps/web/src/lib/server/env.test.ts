import { describe, expect, it } from "vitest";
import { getServerEnv } from "./env";

describe("server environment configuration", () => {
  it("allows local startup before Supabase credentials are configured", () => {
    expect(
      getServerEnv({ NEXT_PUBLIC_APP_URL: "http://localhost:3000" }),
    ).toEqual({ NEXT_PUBLIC_APP_URL: "http://localhost:3000" });
  });

  it("requires Supabase URL and public key together", () => {
    expect(() =>
      getServerEnv({ NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co" }),
    ).toThrow("must be configured together");
  });

  it("keeps the service role key dependent on a configured Supabase project", () => {
    expect(() =>
      getServerEnv({ SUPABASE_SERVICE_ROLE_KEY: "server-secret" }),
    ).toThrow("requires NEXT_PUBLIC_SUPABASE_URL");
  });
});
