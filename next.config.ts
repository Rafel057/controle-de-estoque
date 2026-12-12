import type { NextConfig } from "next";

const isGitHubPages = process.env.GITHUB_PAGES === "true";

const nextConfig: NextConfig = isGitHubPages
  ? {
      output: "export",
      basePath: "/controle-de-estoque",
      images: { unoptimized: true },
    }
  : {};

export default nextConfig;
