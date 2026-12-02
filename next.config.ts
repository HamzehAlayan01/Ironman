import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // 42k moved under /42k on 2 Dec (the root is now the umbrella home) — old bookmarks still land
  async redirects() {
    return ["progress", "train", "rewards", "plan", "vision", "poster", "race", "more"].map((p) => ({
      source: `/${p}`,
      destination: `/42k/${p}`,
      permanent: false,
    }));
  },
  experimental: {
    staleTimes: {
      dynamic: 300,
      static: 300,
    },
  },
};

export default nextConfig;
