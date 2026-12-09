import type { MetadataRoute } from "next";
import { BLOG_POSTS } from "@/data/blog-posts";

// Public surface only — the (main) and (auth) groups are app-internal and
// explicitly disallowed in robots.ts.
const PUBLIC_PATHS = [
  "",
  "about",
  "blog",
  "contact",
  "dosha-test",
  "faq",
  "how-it-works",
  "practice",
  "practice/meditation",
  "learn",
  "events",
  "panchang",
  "10x-vedic",
  "pillars-overview",
  "testimonials",
  "privacy",
  "terms",
];

export default function sitemap(): MetadataRoute.Sitemap {
  // Default to the canonical custom domain — the old CloudFront URL
  // (d1wkrhl40vhx82) was deleted during the StaticSite→Nextjs migration
  // and any sitemap pointing at it would link Google to dead URLs.
  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL || "https://10x.vedics.net";

  const lastModified = new Date();

  const corePages = PUBLIC_PATHS.map((path) => ({
    url: path ? `${baseUrl}/${path}/` : `${baseUrl}/`,
    lastModified,
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1 : 0.7,
  }));

  const blogPages = BLOG_POSTS.map((post) => ({
    url: `${baseUrl}/blog/${post.slug}/`,
    lastModified: post.date ? new Date(post.date) : lastModified,
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));

  // Per-dosha SEO landing pages — high-intent, indexable, shareable.
  const doshaPages = ["vata", "pitta", "kapha"].map((dosha) => ({
    url: `${baseUrl}/dosha-test/${dosha}/`,
    lastModified,
    changeFrequency: "monthly" as const,
    priority: 0.8,
  }));

  return [...corePages, ...blogPages, ...doshaPages];
}
