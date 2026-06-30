import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@diet-app/ui", "@diet-app/analytics"],
};

export default nextConfig;
