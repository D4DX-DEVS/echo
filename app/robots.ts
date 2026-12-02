import type { MetadataRoute } from "next";
import { abs } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    // AI search/citation bots are named so the policy is explicit; they follow the same blocks as everyone else.
    rules: [{ userAgent: ["*", "OAI-SearchBot", "ChatGPT-User", "Claude-SearchBot", "PerplexityBot"], allow: "/", disallow: ["/admin", "/api/", "/share", "/search"] }],
    sitemap: [abs("/sitemap.xml"), abs("/news-sitemap.xml")],
  };
}
