import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/api/proxy/:path*",
        destination: "/:path*",
      },
      {
        source: "/v1/public/:path*",
        destination: "/api/v1/public/:path*",
      },
    ]
  },
};

export default nextConfig;
