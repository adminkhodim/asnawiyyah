import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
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
  async redirects() {
    return [
      {
        source: "/administrator",
        destination: "https://admin.asnawiyyah.or.id",
        permanent: true,
      },
      {
        source: "/admin",
        destination: "https://admin.asnawiyyah.or.id",
        permanent: true,
      },
      {
        source: "/admin/:path*",
        destination: "https://admin.asnawiyyah.or.id/:path*",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
