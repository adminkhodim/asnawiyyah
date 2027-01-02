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
      {
        source: "/sd-islam-unggulan",
        destination: "https://app.asnawiyyah.or.id/sd-islam-unggulan",
        permanent: true,
      },
      {
        source: "/sd-islam-unggulan/:path*",
        destination: "https://app.asnawiyyah.or.id/sd-islam-unggulan/:path*",
        permanent: true,
      },
      {
        source: "/calendar.ics",
        destination: "/kalender.ics",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
