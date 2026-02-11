import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@prisma/client", "unpdf"],
  turbopack: { root: process.cwd() },
};

export default nextConfig;
