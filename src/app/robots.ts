import type { MetadataRoute } from "next";

// The site is private (and /santa is shared by link only): ask every crawler to stay out.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } };
}
