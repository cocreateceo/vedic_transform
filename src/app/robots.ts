import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  // Default to the canonical custom domain — the old CloudFront URL
  // (d1wkrhl40vhx82) was deleted during the StaticSite→Nextjs migration.
  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL || "https://10x.vedics.net";

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // App-internal route groups. They aren't linked publicly, but
        // guard against speculative crawlers and prevent indexing of
        // login / dashboard shells.
        disallow: [
          "/dashboard",
          // Trailing slash: "/pillars" would also block the public /pillars-overview/.
          "/pillars/",
          "/journal",
          "/goals",
          "/progress",
          "/reports",
          "/mood",
          "/insights",
          "/library",
          "/sessions",
          "/reminders",
          "/settings",
          "/achievements",
          "/wisdom",
          "/dosha-assessment",
          "/training",
          "/login",
          "/register",
          "/onboarding",
          "/forgot-password",
          "/reset-password",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
