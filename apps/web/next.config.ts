import type { NextConfig } from "next";
import { getServerEnv } from "./src/lib/server/env";

getServerEnv();

const nextConfig: NextConfig = {
  serverExternalPackages: ["@electric-sql/pglite"],
};

export default nextConfig;
