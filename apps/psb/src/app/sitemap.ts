import type { MetadataRoute } from "next";
import { PSB_CONFIG } from "@/lib/psb-config";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: PSB_CONFIG.siteUrl,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 1,
    },
  ];
}
