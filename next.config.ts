import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The workspace parent also has a lockfile; anchor Turbopack to this app.
  turbopack: { root: process.cwd() },
};

export default nextConfig;
