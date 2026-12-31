import type { MetadataRoute } from "next";
import { PSB_CONFIG } from "@/lib/psb-config";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
    },
    sitemap: `${PSB_CONFIG.siteUrl}/sitemap.xml`,
  };
}
