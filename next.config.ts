import type { NextConfig } from "next";
import { existsSync, readdirSync } from "node:fs";
const media = existsSync("public/projects")
  ? readdirSync("public/projects").map((file) => "/projects/" + file)
  : [];
const nextConfig: NextConfig = {
  devIndicators: false,
  env: { NEXT_PUBLIC_PROJECT_MEDIA: JSON.stringify(media) },
};
export default nextConfig;
