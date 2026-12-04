import type { NextConfig } from "next";

const apiUrl = process.env.HANDBOOK_API_URL ?? "http://127.0.0.1:8090";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Diagrams are served by the API; the browser only ever talks to this site.
  async rewrites() {
    return [{ source: "/assets/:path*", destination: `${apiUrl}/api/v1/assets/:path*` }];
  },
};

export default nextConfig;
